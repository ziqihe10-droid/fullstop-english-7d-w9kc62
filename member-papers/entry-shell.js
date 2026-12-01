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
    const task = new AbortController(), binding = controller.signal;
    const timer=setTimeout(()=>task.abort(),pdf?120000:18000);
    const abort=()=>task.abort();
    if (options.signal?.aborted || binding.aborted) abort();
    else { binding.addEventListener('abort',abort,{once:true}); options.signal?.addEventListener('abort',abort,{once:true}); }
    try {
      const result = await fetch(url,{method,headers,body:options.body,signal:task.signal,cache:'no-store',
        mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',keepalive:options.keepalive===true});
      if (session !== caller) throw new Error('登录状态已更换。');
      if (result.status===401 || (endpoint==='/api/session' && result.status===403)) {
        clearSession(); if (active) login('登录已过期，请再输入一次生日。');
        return result;
      }
      if (!result.body) return result;
      // Hold the request deadline and account-change cancellation through body reads.
      const blob=await result.blob();
      if (session !== caller) throw new Error('登录状态已更换。');
      return new Response(blob,{status:result.status,statusText:result.statusText,headers:result.headers});
    } finally { clearTimeout(timer);binding.removeEventListener('abort',abort); options.signal?.removeEventListener('abort',abort); }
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
      '<p role="alert">'+esc(message)+'</p><button type="submit" class="primary">登录并打开真题</button></form>';
    const form=view.querySelector('form'), error=form.querySelector('[role=alert]'), field=form.elements.birthday, button=form.querySelector('button');
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(button.disabled)return;button.disabled=true;error.textContent='';
      const value=field.value.trim();field.value='';
      const serial=++generation;
      const aborter=new AbortController(), timer=setTimeout(()=>aborter.abort(),15000);
      try {
        const result=await fetch(origin+'/api/entry/login',{method:'POST',mode:'cors',credentials:'omit',redirect:'error',cache:'no-store',
          referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify({birthday:value}),signal:aborter.signal});
        if(serial!==generation||!form.isConnected||!active)return;
        if(!result.ok)throw new Error(result.status===429?'尝试次数较多，请稍后再试。':result.status===401||result.status===403?'生日未获准或输入有误，请检查月日。':'登录服务暂时不可用。');
        const data=await result.json();
        if(!valid(data))throw new Error('登录服务返回异常，请稍后重试。');
        if(serial!==generation||!form.isConnected||!active)return;
        session={memberId:data.memberId,token:data.token};remember(session);await start();
      }catch(e){if(serial===generation && form.isConnected){error.textContent=e instanceof TypeError||e.name==='AbortError'?'暂时连不上登录服务，请联网后重试。':e.message;button.disabled=false;field.focus();}}
      finally{clearTimeout(timer);}
    });
  }
  function startError(){
    if(!active)return;
    view.innerHTML='<div class="card stack"><p role="status">暂时读不到账号或云端进度，请检查网络后重试。</p><div class="actions"><button class="primary" type="button">重新加载</button></div></div>';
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
    initialising=true; const serial=generation, caller=session;
    tools.hidden=false; logoutButton.disabled=false;
    view.innerHTML='<p role="status">正在读取云端学习进度…</p>';
    try{
      const response=await transport(caller,'/api/session');
      if(!response.ok)throw new Error();
      const identity=await response.json();if(serial!==generation)return;
      if(identity.memberId!==caller.memberId){clearSession();login('登录身份已变更，请重新登录。');return;}
      window.FULLSTOP_MEMBER=caller.memberId;
      progress?.destroy();
      progress=window.EntryPaperProgress.create({memberId:caller.memberId,request:(url,opts)=>transport(caller,url,opts),
        onStatus:msg=>{if(session===caller)notice(msg);},onRestore:p=>{
          if(session!==caller||!ready||!p)return;
          reconcile(state.papers,p);pendingRender=true;refreshRestored();
        }});
      const restored=await progress.load();if(serial!==generation)return;
      state.papers=restored||{records:{}};ready=true;render();
    }catch{if(serial===generation && session===caller)startError();}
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
    suspend(){active=false;window.PaperSections?.close();window.PrivatePapers?.clear();view.replaceChildren();progress?.flush().catch(()=>{});}
  };
  window.addEventListener('hashchange',render);
  window.addEventListener('pagehide',()=>{window.PaperSections?.close();progress?.flush().catch(()=>{});});
  window.addEventListener('offline',()=>{window.PrivatePapers?.clear();if(ready)notice('当前离线，联网后可同步作答。');});
  session=stored();
  document.addEventListener('DOMContentLoaded',start,{once:true});
})();
