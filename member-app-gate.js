(() => {
  'use strict';
  if(location.search==='?gate=device1')history.replaceState(history.state,'',location.pathname+location.hash);
  const id=name=>document.getElementById(name);
  const gate=id('member-gate'),workspace=id('member-workspace'),form=id('member-login'),field=id('gate-birthday');
  const submit=id('gate-submit'),note=id('gate-status'),error=id('gate-error'),retry=id('gate-retry');
  const reload=id('gate-reload'),switchUser=id('gate-switch'),api=window.MemberAppAPI;
  const version='device6',workerProtocol='fullstop-member-gate-6';
  const styles=['style','academy','words','patterns','papers','paper-reader','paper-sections','paper-dictionary','course-player','settings','overview'];
  const scripts=['course','exam','member-papers/entry-progress','progress-sync','member-app-legacy','app','words','lexicon','word-audio',
    'voice-index','voice-player','patterns','grammar-bank','academy','words-ui','patterns-ui','grammar-ui',
    'device-paper-library','private-papers','paper-text','paper-dictionary','paper-sections','papers-ui','writing','offline-practice','settings','course-player','overview'];
  const sessionKey='fullstop-member-day-v1:'+api?.origin, legacyKey='fullstop-paper-session:'+api?.origin;
  const enteredKey='fullstop-member-app-entered:'+api?.origin,expiredKey='fullstop-member-app-expired:'+api?.origin;
  const offline='设备当前离线。生日仍在输入框中，联网后点重试即可。';
  let run=0, candidate, signing=false, booting=false, application=false, leaving=false, midnightTimer=0,device=false;
  const enrollment=window.DeviceEnrollment,setup=id('gate-setup'),setupField=id('gate-setup-url');
  const networkOptions={cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',mode:'cors'};
  const temporary=status=>[502,503,504].includes(status);
  function read(key){try{return sessionStorage.getItem(key);}catch{return null;}}
  function store(key,value){try{if(value===null)sessionStorage.removeItem(key);else sessionStorage.setItem(key,value);}catch{}}
  function valid(value){return value&&/^[a-f0-9]{30}$/.test(value.memberId)&&typeof value.token==='string'&&/^[A-Za-z0-9._~-]{16,2048}$/.test(value.token);}
  const shanghaiOffset=8*3600000, dayLength=86400000;
  const shanghaiDay=()=>new Date(Date.now()+shanghaiOffset).toISOString().slice(0,10);
  const nextMidnight=()=>dayLength-(Date.now()+shanghaiOffset)%dayLength+15;
  function getCandidate(){
    let value;try{value=localStorage.getItem(sessionKey);}catch{}
    try{const s=JSON.parse(value||read(sessionKey));return valid(s)?s:null;}catch{return null;}
  }
  function persist(value){
    const data=JSON.stringify(value);
    try{localStorage.setItem(sessionKey,data);store(sessionKey,null);}
    catch{store(sessionKey,data);}
  }
  function clearCredential(){
    const current=getCandidate();
    if(!current || current.token===candidate?.token){
      try{localStorage.removeItem(sessionKey);}catch{}store(sessionKey,null);
    }
    store(legacyKey,null);
  }
  function checkDay(){
    if(candidate && candidate.day!==shanghaiDay() && !leaving)expire();
  }
  function watchDay(){
    clearTimeout(midnightTimer);
    midnightTimer=setTimeout(()=>{checkDay();if(candidate&&!leaving)watchDay();},nextMidnight());
  }
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function showForm(message=''){
    workspace.hidden=true;gate.hidden=false;form.hidden=false;switchUser.hidden=true;retry.hidden=true;reload.hidden=true;
    signing=false;field.readOnly=false;submit.disabled=false;submit.textContent='登录并查看总览';
    id('gate-heading').textContent='生日登录';note.textContent='';error.textContent=message;
    id('gate-intro').textContent=device?'输入生日，打开保存在这台设备上的个人学习记录。':'已有在线账号可用生日登录。本机学习首次需要分享者给的私人链接。';
    setup.hidden=device;
  }
  function loading(message){
    form.hidden=true;gate.hidden=false;workspace.hidden=true;error.textContent='';note.textContent=message;
    retry.hidden=true;reload.hidden=true;switchUser.hidden=true;
    setup.hidden=true;
  }
  async function diagnose(serial){
    if(!navigator.onLine)return offline;
    async function probe(url,method){
      const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),4500);
      try{const r=await fetch(url,{...networkOptions,method,signal:ctl.signal});r.body?.cancel().catch(()=>{});return r.status;}
      catch{return 0;}finally{clearTimeout(timer);}
    }
    const [pages,service]=await Promise.all([probe(location.pathname,'HEAD'),probe(api.origin+'/api/session','GET')]);
    if(run!==serial)return '';
    if(!navigator.onLine)return offline;
    if(service===401)return '生日验证服务可以连通，但这次登录提交没有成功。生日仍在输入框中，点重试即可。';
    return pages>=200&&pages<300?'原学习页已打开，但这次没连上生日验证服务。生日仍在输入框中，点重试即可。':
      '原学习页已打开，但这次没连上生日验证。请检查网络，再用已填的生日重试。';
  }
  // Control the whole body read, so a stalled JSON response does not block a mobile retry.
  async function authRequest(make,serial,reconnect){
    for(let attempt=0;attempt<2;attempt++){
      if(run!==serial)throw new Error();
      const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),30000);
      try{
        const res=await make(ctl.signal);
        if(!res.ok){
          res.body?.cancel().catch(()=>{});
          if(!temporary(res.status))return {status:res.status};
        }else{
          const data=await res.json();
          return {status:res.status,data};
        }
      }catch(err){
        if(err instanceof SyntaxError)throw Object.assign(Error(),{format:true});
        if(!ctl.signal.aborted && !(err instanceof TypeError) && !['AbortError','NetworkError'].includes(err.name))throw err;
      }finally{clearTimeout(timer);}
      if(attempt || !navigator.onLine || run!==serial)break;
      note.textContent=reconnect;await wait(1000);
    }
    throw Object.assign(new Error(),{connection:true});
  }
  const sw=window.isSecureContext && navigator.serviceWorker;
  // An older worker cached unauthenticated scripts under these same filenames and
  // ignored query strings. Wait for the member-aware worker before running any.
  const registration=sw?sw.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
    if(sw.controller)reg.update().catch(()=>{});
    return reg;
  }).catch(()=>null):Promise.resolve(null);
  async function hasMemberWorker(){
    if(!sw?.controller)return true;
    const channel=new MessageChannel();
    return new Promise(resolve=>{
      const finish=value=>{clearTimeout(timer);channel.port1.close();resolve(value);};
      const timer=setTimeout(()=>finish(false),300);
      channel.port1.onmessage=e=>finish(e.data===workerProtocol);
      try{sw.controller.postMessage(workerProtocol,[channel.port2]);}catch{finish(false);}
    });
  }
  async function waitForWorker(){
    if(await hasMemberWorker())return;
    const until=Date.now()+16000;
    await Promise.race([registration,wait(1500)]);
    while(Date.now()<until){if(await hasMemberWorker())return;await wait(240);}
    throw Object.assign(Error(),{worker:true});
  }
  function asset(name,type){
    const el=document.createElement(type==='css'?'link':'script'),url='./'+name+'.'+type+'?v='+version;
    if(type==='css'){el.rel='stylesheet';el.href=url;}else{el.async=false;el.src=url;}
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('asset')),90000);
      el.onload=()=>{clearTimeout(timer);resolve();};el.onerror=()=>{clearTimeout(timer);reject(Error('asset'));};
      document.head.append(el);
    });
  }
  async function openApp(serial){
    if(booting||leaving)return;
    booting=true;loading('身份已确认，正在打开个人学习总览…');
    try{
      await waitForWorker();if(run!==serial)return;
      checkDay();if(run!==serial)return;
      const first=read(enteredKey)!==candidate.memberId;
      const courseLink=location.hash==='#/courses' || (location.hash.startsWith('#/courses?') &&
        ['cet4','cet6'].includes(new URLSearchParams(location.hash.split('?')[1]).get('track')));
      if(first&&!courseLink)history.replaceState(history.state,'',location.pathname+location.search+'#/overview');
      await Promise.all([...styles.map(name=>asset(name,'css')),...scripts.map(name=>asset(name,'js'))]);
      checkDay();
      if(run!==serial)return;
      if(typeof window.Study?.boot!=='function' || window.ProgressSync?.member!==candidate.memberId)throw Error('application');
      window.Study.boot();
      store(enteredKey,candidate.memberId);
      application=true;workspace.hidden=false;gate.hidden=true;document.title='句点英语 · 我的学习';
      if(device && sw)sw.ready.then(reg=>reg.active?.postMessage('fullstop-opened-device-app')).catch(()=>{});
    }catch(e){
      if(run!==serial)return;
      loading(e.worker?'学习入口正在更新。请刷新页面，再打开你的学习总览。':'本次未能加载完整的学习页面。请检查网络后刷新，无需重新填写生日。');
      reload.hidden=false;switchUser.hidden=false;
    }
  }
  async function verify(){
    const serial=++run;loading('正在核验账号…');
    try{
      const res=await authRequest(signal=>api.request('/api/session',{signal}),serial,'正在重新连接… 正在核验账号。');
      if(run!==serial)return;
      if([401,403].includes(res.status) || res.data && res.data.memberId!==candidate.memberId){expire();return;}
      if(res.data?.memberId!==candidate.memberId)throw Error();
      checkDay();if(run!==serial)return;
      persist(candidate);
      await openApp(serial);
    }catch{
      if(run!==serial)return;
      note.textContent=navigator.onLine?'这次没能核验账号。可点重新连接，无需重新输入生日。':'设备当前离线。联网后可重新核验账号。';
      retry.hidden=false;switchUser.hidden=false;
    }
  }
  function resume(value){
    candidate={memberId:value.memberId,token:value.token,day:value.day||shanghaiDay()};
    if(candidate.day!==shanghaiDay()){expire();return;}
    try{api.activate(candidate,{onExpired:expire});}catch{expire();return;}
    watchDay();verify();
  }
  function resumeDevice(value){
    if(!value||!/^[a-f0-9]{30}$/.test(value.memberId)||!Number.isSafeInteger(value.expiresAt)||value.expiresAt<=Date.now()/1000){
      showForm('今天请重新输入生日。');return;
    }
    const serial=++run;
    candidate={mode:'device',memberId:value.memberId,expiresAt:value.expiresAt,day:shanghaiDay()};
    try{api.activateDevice(candidate,{onExpired:expire});}
    catch{expire();return;}
    watchDay();openApp(serial);
  }
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(signing||leaving)return;
    const serial=++run;
    if(device){
      signing=true;submit.disabled=true;field.readOnly=true;error.textContent='';note.textContent='正在打开本机学习记录…';
      try{
        const match=await enrollment.verify(field.value.trim());
        if(run!==serial)return;
        if(!match){note.textContent='';error.textContent='生日与本机登记不符，请检查月日。';return;}
        field.value='';store(enteredKey,null);resumeDevice(match);
      }catch{if(run===serial){note.textContent='';error.textContent='未能读取本机学习登记，请检查浏览器是否允许保存网站数据。';}}
      finally{if(run===serial){signing=false;submit.disabled=false;field.readOnly=false;}}
      return;
    }
    if(!navigator.onLine){note.textContent='';error.textContent=offline;submit.textContent='重试登录';return;}
    signing=true;submit.disabled=true;field.readOnly=true;error.textContent='';note.textContent='正在验证生日…';
    try{
      const res=await authRequest(signal=>fetch(api.origin+'/api/entry/login',{...networkOptions,method:'POST',
        body:new URLSearchParams({birthday:field.value.trim()}),signal}),serial,'正在重新连接… 正在再次验证生日。');
      if(run!==serial)return;
      if(!valid(res.data)){
        error.textContent=res.status===429?'尝试次数较多，请稍后再试。':[400,401,403].includes(res.status)?
          '生日未获准或输入有误，请检查月日。':'登录服务未能完成验证，请稍后重试。';
        note.textContent='';return;
      }
      field.value='';store(enteredKey,null);resume(res.data);
    }catch(e){
      if(run!==serial)return;
      note.textContent='';
      if(e.connection){
        signing=false;submit.disabled=false;field.readOnly=false;submit.textContent='重试登录';
        error.textContent=navigator.onLine?'原学习页已打开，但这次没连上生日验证。生日仍在输入框中，点重试即可。':offline;
        const message=await diagnose(serial);if(run===serial)error.textContent=message;
        if(run===serial){setup.hidden=false;setup.open=true;}
      }else error.textContent='登录服务返回异常，请稍后重试。';
    }finally{if(run===serial){signing=false;submit.disabled=false;field.readOnly=false;}}
  });
  function closeWorkspace(){
    workspace.hidden=true;gate.hidden=false;
    window.dispatchEvent(new Event('fullstop-account-closing'));
    document.querySelectorAll('audio,video').forEach(el=>el.pause());
    window.fullstopStopLegacyAudio?.();window.PaperSections?.close();window.PrivatePapers?.clear();
  }
  function forget(){
    run++;clearTimeout(midnightTimer);
    if(device){
      const current=enrollment.restore();
      if(!current||current.memberId===candidate?.memberId)enrollment.clearSession();
    }else clearCredential();
    api?.deactivate();candidate=null;store(enteredKey,null);field.value='';
  }
  function expire(){
    if(leaving)return;
    const reason=candidate && candidate.day!==shanghaiDay()?'已进入新的一天，请重新输入生日。':'登录已过期，请重新输入生日。';
    leaving=true;closeWorkspace();forget();
    if(booting||application){store(expiredKey,reason);location.reload();return;}
    leaving=false;showForm(reason);
  }
  async function logout(){
    if(leaving)return;
    leaving=true;run++;closeWorkspace();loading('正在退出账号…');
    if(application && window.ProgressSync)await Promise.race([window.ProgressSync.flush().catch(()=>{}),wait(5000)]);
    forget();location.reload();
  }
  window.MemberAppGate=Object.freeze({expired:expire,logout});
  retry.onclick=verify;switchUser.onclick=logout;
  id('gate-setup-form').onsubmit=async e=>{
    e.preventDefault();
    const bad=id('gate-setup-error'),button=e.currentTarget.querySelector('button');
    if(button.disabled)return;
    bad.textContent='';button.disabled=true;
    const value=setupField.value.trim();setupField.value='';
    try{
      if(!await enrollment.importLink(value))throw Error();
      location.reload();
    }catch{bad.textContent='请粘贴分享者发来的本站完整私人学习链接，并允许浏览器保存网站数据。';button.disabled=false;}
  };
  window.addEventListener('fullstop-device-link-invalid',()=>{
    if(booting||application||leaving)return;
    loading('这条私人学习链接未通过验证。请重新打开分享者发来的完整链接。');setup.hidden=false;setup.open=true;
  });
  window.addEventListener('pagehide',()=>{if(application){workspace.hidden=true;gate.hidden=false;note.textContent='正在核验账号…';}});
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();else checkDay();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDay();});
  window.addEventListener('focus',checkDay);
  window.addEventListener('storage',e=>{
    if(leaving)return;
    const enrollmentChange=['fullstop-device-cohort-v1','fullstop-device-unlock-v1'].includes(e.key);
    if(enrollmentChange || device && e.key===null){
      leaving=true;run++;clearTimeout(midnightTimer);closeWorkspace();api?.deactivate();location.reload();return;
    }
    if(device || (e.key!==null && e.key!==sessionKey))return;
    const fresh=getCandidate();
    if((!fresh&&!candidate)||fresh?.token===candidate?.token)return;
    leaving=true;run++;clearTimeout(midnightTimer);closeWorkspace();api?.deactivate();store(sessionKey,null);location.reload();
  });
  async function start(){
    if(!api || !enrollment){loading('登录组件未能加载，请检查网络后刷新。');reload.hidden=false;return;}
    try{device=await enrollment.ready;}
    catch{
      loading('这条私人学习链接未能在本机完成开通。请使用分享者给的完整链接，并允许浏览器保存网站数据。');
      setup.hidden=false;setup.open=true;return;
    }
    store(legacyKey,null);
    if(device){
      try{localStorage.removeItem(sessionKey);}catch{}store(sessionKey,null);
      const saved=enrollment.restore();
      if(saved)resumeDevice(saved);else showForm(read(expiredKey)||'');
    }else{
      const saved=getCandidate();
      if(saved)resume(saved);else showForm(read(expiredKey)||'');
    }
    store(expiredKey,null);
  }
  start();
})();
