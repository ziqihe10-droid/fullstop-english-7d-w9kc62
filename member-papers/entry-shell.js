(() => {
  'use strict';
  const view = document.getElementById('paper-view');
  const tools = document.querySelector('.member-tools');
  const status = document.getElementById('sync-note');
  const logoutButton = document.getElementById('member-logout');
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let origin = '';
  try { if (parent !== window && parent.location.origin === location.origin) origin = parent.FullStopPaperService?.origin || ''; } catch {}
  const storageKey = 'fullstop-paper-session:' + origin;
  const state = {papers:{records:{}}};
  let session, progress, route, active = true, generation = 0, controller = new AbortController(), ready = false, initialising = false;
  let retryingLogout = false, pendingRender = false;
  function valid(s) {
    return s && /^[0-9a-f]{30}$/.test(s.memberId) && typeof s.token === 'string' && /^[\x21-\x7e]{16,2048}$/.test(s.token);
  }
  function remember(s) {
    try { if (s) sessionStorage.setItem(storageKey,JSON.stringify({memberId:s.memberId,token:s.token})); else sessionStorage.removeItem(storageKey); } catch {}
  }
  function stored() {
    try { const s=JSON.parse(sessionStorage.getItem(storageKey)); return valid(s)?s:null; } catch { return null; }
  }
  function notice(s) { status.textContent = s || ''; }
  function clearSession() {
    generation++; controller.abort(); controller = new AbortController();
    ready = false; initialising = false; pendingRender = false;
    progress?.destroy(); progress = null;
    window.PaperSections?.close(); window.PrivatePapers?.clear();
    session = null; delete window.FULLSTOP_MEMBER; remember(null);
    state.papers = {records:{}}; tools.hidden = true; notice('');
    retryingLogout = false; logoutButton.textContent = '退出账号';
  }
  const temporary = status => [502,503,504].includes(status);
  const abortError = () => new DOMException('请求已取消。','AbortError');
  const offlineMessage = '设备当前离线。生日仍在输入框中，联网后点重试即可。';
  function waitForReconnect(signals) {
    return new Promise((resolve,reject)=>{
      function finish() { clearTimeout(timer); for(const s of signals)s.removeEventListener('abort',stop); }
      function stop() { finish(); reject(abortError()); }
      const timer=setTimeout(()=>{finish();resolve();},1000);
      for(const s of signals)s.addEventListener('abort',stop,{once:true});
      if(signals.some(s=>s.aborted))stop();
    });
  }
  // A failed body read is also a failed attempt. Retain caller cancellation during
  // both attempts and the delay. Only callers that explicitly opt in can retry.
  async function fetchLimited(url,options,{timeout,signals=[],retry=false,onRetry=()=>{}}) {
    for(let attempt=0;;attempt++){
      if(signals.some(s=>s.aborted))throw abortError();
      const task=new AbortController(), abort=()=>task.abort();
      const timer=setTimeout(abort,timeout);
      for(const s of signals)s.addEventListener('abort',abort,{once:true});
      try{
        const res=await fetch(url,{...options,signal:task.signal});
        if(!res.body || !res.ok && res.status!==409) {
          if(!(retry && !attempt && temporary(res.status) && navigator.onLine))return res;
          res.body?.cancel().catch(()=>{});
        } else {
          const body=await res.blob();
          return new Response(body,{status:res.status,statusText:res.statusText,headers:res.headers});
        }
      }catch(error){
        if(signals.some(s=>s.aborted))throw abortError();
        if(!(error instanceof TypeError) && !task.signal.aborted && error.name!=='NetworkError')throw error;
        if(!retry || attempt || !navigator.onLine)throw Object.assign(new Error('连接服务失败。'),{connection:true});
      }finally{clearTimeout(timer);for(const s of signals)s.removeEventListener('abort',abort);}
      onRetry();
      await waitForReconnect(signals);
    }
  }
  async function loginDiagnosis() {
    if(!navigator.onLine)return offlineMessage;
    const probe=async(url,method)=>{
      const ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(),4500);
      try{
        const res=await fetch(url,{method,signal:ctl.signal,mode:'cors',cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
        res.body?.cancel().catch(()=>{});
        return res.status;
      }catch{return 0;}finally{clearTimeout(timer);}
    };
    const [pageStatus,serviceStatus]=await Promise.all([probe(location.pathname,'HEAD'),probe(origin+'/api/session','GET')]);
    if(!navigator.onLine)return offlineMessage;
    if(serviceStatus===401)return '生日验证服务可以连通，但这次登录提交没有成功。生日仍在输入框中，点重试即可。';
    if(pageStatus>=200 && pageStatus<300)return '原学习页已打开，但这次没连上生日验证服务。生日仍在输入框中，点重试即可。';
    return '原学习页已打开，但这次没连上生日验证。请检查网络，再用已填的生日重试。';
  }
  async function transport(caller, address, options={}) {
    if (!origin || !caller || caller !== session) throw new Error('请重新登录。');
    const url = new URL(address,origin), method = (options.method||'GET').toUpperCase();
    const endpoint = url.pathname, apiGet = ['/api/session','/api/library','/api/progress'].includes(endpoint);
    const pdf = /^\/api\/media\/assets\/[0-9a-f]{64}\.pdf$/.test(endpoint);
    const permitted = (method === 'GET' && (apiGet || pdf)) || (method === 'HEAD' && pdf) ||
      (method === 'POST' && (endpoint === '/api/progress' || endpoint === '/api/play'));
    if (url.origin !== origin || url.search || url.hash || url.username || url.password || !permitted) throw new Error('无效的资料请求。');
    const headers = new Headers();
    const input = new Headers(options.headers);
    for (const key of ['Accept','Content-Type','Range']) if (input.has(key)) headers.set(key,input.get(key));
    headers.set('Authorization','Bearer '+caller.token);
    if (endpoint === '/api/progress') headers.set('X-Fullstop-Member',caller.memberId);
    const read=method==='GET' && apiGet;
    const target={'/api/library':'试卷目录','/api/progress':'学习进度','/api/session':'账号状态'}[endpoint];
    const reconnect='正在重新连接… 正在读取'+target+'。';
    try {
      const result = await fetchLimited(url,{method,headers,body:options.body,cache:'no-store',
        mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',keepalive:options.keepalive===true},
        {timeout:pdf?120000:read?35000:18000,signals:[controller.signal,options.signal].filter(Boolean),retry:read,
          onRetry:()=>{if(active&&session===caller)notice(reconnect);}});
      if (session !== caller) throw new Error('登录状态已更换。');
      if (result.status===401 || (endpoint==='/api/session' && result.status===403)) {
        clearSession(); if (active) login('登录已过期，请再输入一次生日。');
        return result;
      }
      if(endpoint==='/api/library' && temporary(result.status))notice('已登录，但试卷目录服务暂时不可用。可以点重新加载。');
      return result;
    }catch(error){
      if(session===caller && endpoint==='/api/library' && error.connection)notice(navigator.onLine?'已登录，但这次没连上试卷目录。可以点重新加载。':'当前离线，联网后可重新加载试卷目录。');
      throw error;
    }finally{if(status.textContent===reconnect)notice('');}
  }
  window.EntryPaperAPI = {origin, request:(url,options)=>transport(session,url,options)};
  function link(path,label,cls='secondary') { return '<a class="'+esc(cls)+'" href="#/'+esc(path)+'">'+esc(label)+'</a>'; }
  function renderView({title,back,body}) {
    if (!active || !ready) return;
    view.innerHTML='<header class="paper-heading">'+(back==='papers'?link('papers','返回选卷'):'')+'<h1>'+esc(title)+'</h1></header>'+body;
  }
  function go(path) {
    if (!/^papers(?:\/[^?#]*)?$/.test(path)) path='papers';
    if (location.hash==='#/'+path) render(); else location.hash='/'+path;
  }
  window.Study = {
    state,esc,link,view:renderView,go,register:(name,fn)=>{if(name==='papers')route=fn;},
    today:()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');},
    save:()=>{if(ready&&progress) progress.save(state.papers);}, complete:()=>{}
  };
  function render() {
    if (!active || !ready || !route) return;
    if (location.hash==='#/login') {
      clearSession(); history.replaceState(null,'','#/papers'); login('请重新输入生日以打开资料。'); return;
    }
    pendingRender=false;
    let id='';try{id=decodeURIComponent(location.hash.match(/^#\/papers\/([^?#]*)/)?.[1] || '');}catch{}
    route({id}); window.scrollTo(0,0);
  }
  function login(message='') {
    if (!active) return;
    view.innerHTML='<form class="card stack member-login"><h1>生日登录</h1><p>登录后可在本页打开已购真题、听力和解析。</p>'+
      '<label for="member-birthday">登记过的生日（月日）</label><input class="field" id="member-birthday" name="birthday" type="text" inputmode="numeric" maxlength="12" autocomplete="off" placeholder="例如 3 月 8 日填 0308" required>'+
      '<p role="status"></p><p role="alert">'+esc(message)+'</p><button type="submit" class="primary">登录并打开真题</button>'+
      '<a hidden target="_blank" rel="noopener noreferrer">尝试单独打开生日页</a></form>';
    const form=view.querySelector('form'), error=form.querySelector('[role=alert]'), note=form.querySelector('[role=status]'), field=form.elements.birthday, button=form.querySelector('button');
    const alternate=form.querySelector('a');
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(button.disabled)return;
      const serial=++generation;
      const current=()=>serial===generation && active && form.isConnected;
      alternate.hidden=true;alternate.removeAttribute('href');
      if(!navigator.onLine){note.textContent='';error.textContent=offlineMessage;button.textContent='重试登录';return;}
      button.disabled=true;field.readOnly=true;error.textContent='';note.textContent='正在验证生日…';
      try {
        const result=await fetchLimited(origin+'/api/entry/login',{method:'POST',mode:'cors',credentials:'omit',redirect:'error',cache:'no-store',
          referrerPolicy:'no-referrer',body:new URLSearchParams({birthday:field.value.trim()})},
          {timeout:30000,signals:[controller.signal],retry:true,onRetry:()=>{if(current())note.textContent='正在重新连接… 正在再次验证生日。';}});
        if(!current())return;
        if(!result.ok){
          if(temporary(result.status))throw Object.assign(new Error(),{connection:true});
          throw new Error(result.status===429?'尝试次数较多，请稍后再试。':[400,401,403].includes(result.status)?'生日未获准或输入有误，请检查月日。':'登录服务未能完成验证，请稍后重试。');
        }
        const data=await result.json();
        if(!valid(data))throw new Error('登录服务返回异常，请稍后重试。');
        if(!current())return;
        field.value='';
        session={memberId:data.memberId,token:data.token};remember(session);await start();
      }catch(e){
        if(!current())return;
        note.textContent='';button.disabled=false;field.readOnly=false;
        if(e.connection){
          button.textContent='重试登录';
          error.textContent=navigator.onLine?'原学习页已打开，但这次没连上生日验证。生日仍在输入框中，点重试即可。':offlineMessage;
          if(navigator.onLine){
            const invite=new URL('/invite',origin);invite.searchParams.set('next','/#/papers');
            alternate.href=invite.href;alternate.hidden=false;
          }
          const message=await loginDiagnosis();if(current())error.textContent=message;
        }else{
          button.textContent='登录并打开真题';
          error.textContent=e instanceof SyntaxError?'登录服务返回异常，请稍后重试。':e.message;
        }
      }
    });
  }
  function startError(stage){
    if(!active)return;
    const reason=navigator.onLine?'这次未能读取'+stage+'。可点重新加载，无需重新输入生日。':'设备当前离线。联网后可重新加载'+stage+'。';
    view.innerHTML='<div class="card stack"><p role="status">'+esc(reason)+'</p><div class="actions"><button class="primary" type="button">重新加载</button></div></div>';
    view.querySelector('button').onclick=start;
  }
  function reconcile(old, fresh) {
    for(const k of Object.keys(old))if(!Object.hasOwn(fresh,k))delete old[k];
    for(const [k,v] of Object.entries(fresh)) {
      if(Object.hasOwn(Object.prototype,k)||k==='prototype')continue;
      if(v&&typeof v==='object'&&!Array.isArray(v)&&old[k]&&typeof old[k]==='object'&&!Array.isArray(old[k]))reconcile(old[k],v);
      else old[k]=v;
    }
  }
  function refreshRestored() {
    if(!pendingRender||!active||!ready)return;
    // An active edit or audio passage must be allowed to finish before a remote
    // merge replaces the form. The merged records already back subsequent saves.
    if(view.contains(document.activeElement)&&document.activeElement?.matches('input,select,textarea'))return;
    if([...view.querySelectorAll('audio')].some(a=>!a.paused))return;
    render();
  }
  view.addEventListener('focusout',()=>{if(pendingRender)setTimeout(refreshRestored,0);});
  view.addEventListener('pause',refreshRestored,true);
  async function start(){
    if(!active||initialising)return;
    if(!origin){view.innerHTML='<p>请从原学习网址进入真题。</p>';return;}
    if(!session){login();return;}
    if(ready){render();return;}
    initialising=true; const serial=generation, caller=session;let stage='账号状态';
    tools.hidden=false; logoutButton.disabled=false;
    view.innerHTML='<p role="status">正在读取云端学习进度…</p>';
    try{
      const response=await transport(caller,'/api/session');
      if(!response.ok)throw new Error();
      const identity=await response.json();if(serial!==generation)return;
      if(identity.memberId!==caller.memberId){clearSession();login('登录身份已变更，请重新登录。');return;}
      window.FULLSTOP_MEMBER=caller.memberId;
      stage='云端学习进度';
      progress?.destroy();
      progress=window.EntryPaperProgress.create({memberId:caller.memberId,request:(url,opts)=>transport(caller,url,opts),
        onStatus:msg=>{if(session===caller)notice(msg);},onRestore:p=>{
          if(session!==caller||!ready||!p)return;
          reconcile(state.papers,p);pendingRender=true;refreshRestored();
        }});
      const restored=await progress.load();if(serial!==generation)return;
      state.papers=restored||{records:{}};ready=true;render();
    }catch{if(serial===generation && session===caller)startError(stage);}
    finally{if(serial===generation)initialising=false;}
  }
  logoutButton.onclick=async()=>{
    if(!retryingLogout && progress){
      logoutButton.disabled=true;
      try{await progress.flush();}catch{logoutButton.disabled=false;retryingLogout=true;logoutButton.textContent='仍退出账号';notice('最新作答尚未上传。请联网重试，或退出本次会话。');return;}
    }
    clearSession();logoutButton.disabled=false;history.replaceState(null,'','#/papers');login();
  };
  window.EntryPaperShell={
    resume(){active=true;start();if(ready)progress?.flush().catch(()=>{});},
    suspend(){active=false;if(!session){generation++;controller.abort();controller=new AbortController();}window.PaperSections?.close();window.PrivatePapers?.clear();view.replaceChildren();progress?.flush().catch(()=>{});}
  };
  window.addEventListener('hashchange',render);
  window.addEventListener('pagehide',()=>{window.PaperSections?.close();progress?.flush().catch(()=>{});});
  window.addEventListener('offline',()=>{window.PrivatePapers?.clear();if(ready)notice('当前离线，联网后可同步作答。');});
  session=stored();
  document.addEventListener('DOMContentLoaded',start,{once:true});
})();
