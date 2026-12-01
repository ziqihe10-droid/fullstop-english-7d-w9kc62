(() => {
  'use strict';
  const origin='https://fullstop-exams-w9kc62.olo1017.chatgpt.site';
  const pdf=/^\/api\/media\/assets\/[0-9a-f]{64}\.pdf$/;
  const playable=/^\/api\/media\/assets\/[0-9a-f]{64}\.(?:mp3|wav|ogg|m4a|opus|mp4|m4v|webm)$/;
  const methods={
    '/api/session':['GET'],'/api/library':['GET'],'/api/progress':['GET','POST'],
    '/api/play':['POST'],'/api/feedback':['POST']
  };
  let current=null,expiryTimer=0;
  function deactivate(){
    clearTimeout(expiryTimer);
    const previous=current;
    if(previous)window.dispatchEvent(new CustomEvent('fullstop-account-closing',{detail:previous.memberId}));
    current=null;
    previous?.controller.abort();
    delete window.FULLSTOP_MEMBER;
  }
  function expired(owner){
    if(!owner||owner!==current)return;
    deactivate();
    owner.onExpired?.();
  }
  function activate(value,{onExpired}={}){
    const id=value?.memberId,token=value?.token;
    if(!/^[a-f0-9]{30}$/.test(id)||typeof token!=='string'||!/^[A-Za-z0-9._~-]{16,2048}$/.test(token))
      throw Error('帐号信息无效，请重新验证生日。');
    const parts=/^e[12]\.([a-f0-9]{30})\.(\d{10})\.[a-f0-9]{32}\.[a-f0-9]{64}$/.exec(token);
    if(/^e[12]\./.test(token)&&(!parts||parts[1]!==id||value.expiresAt!=null&&value.expiresAt!==Number(parts[2])))throw Error('帐号信息不一致，请重新验证生日。');
    if(window.ProgressSync?.member && window.ProgressSync.member!==id)throw Error('切换账号需重新打开学习页。');
    deactivate();
    const owner={mode:'cloud',memberId:id,token,controller:new AbortController(),onExpired};
    current=owner;window.FULLSTOP_PRIVATE=true;window.FULLSTOP_MEMBER=id;
    if(parts){
      // The service validates the MAC and expiry. Local expiry also closes an idle private page.
      const until=Number(parts[2]);
      const midnight=(Math.floor(((token.startsWith('e1.')?until-14400:until-1)+28800)/86400)+1)*86400-28800;
      const delay=Math.min(until,midnight)*1000-Date.now();
      expiryTimer=setTimeout(()=>expired(owner),Math.min(2147483647,Math.max(0,delay)));
    }
  }
  function activateDevice(value,{onExpired}={}){
    const memberId=value?.memberId,expiresAt=value?.expiresAt;
    const midnight=(Math.floor((Date.now()/1000+28800)/86400)+1)*86400-28800;
    if(!/^[a-f0-9]{30}$/.test(memberId)||!Number.isSafeInteger(expiresAt)||expiresAt!==midnight)
      throw Error('请重新验证今天的生日。');
    if(window.ProgressSync?.member&&window.ProgressSync.member!==memberId)throw Error('切换账号需重新打开学习页。');
    deactivate();
    const owner={mode:'device',memberId,expiresAt,controller:new AbortController(),onExpired};
    current=owner;window.FULLSTOP_PRIVATE=true;window.FULLSTOP_MEMBER=memberId;
    expiryTimer=setTimeout(()=>expired(owner),Math.max(0,expiresAt*1000-Date.now()));
  }
  function ownerNow(){
    const owner=current;
    if(owner?.mode==='device'&&owner.expiresAt*1000<=Date.now())expired(owner);
    if(!current)throw Error('请先验证生日。');
    return current;
  }
  function target(value){
    if(typeof value!=='string' && !(value instanceof URL))throw Error('不支持的学习服务地址。');
    const u=new URL(value,origin);
    if(u.origin!==origin||u.username||u.password||u.hash)throw Error('不支持的学习服务地址。');
    return u;
  }
  function signedURL(value,source){
    const owner=ownerNow();
    if(owner.mode==='device'){
      if(!playable.test(source||'')||typeof value!=='string')throw Error('本机没有此媒体。');
      const candidate=window.DevicePaperLibrary?.playbackURL?.(value,source,owner.memberId);
      if(typeof candidate!=='string'||!candidate)throw Error('本机播放地址已过期。');
      const url=new URL(candidate,location.origin);
      if(url.origin!==location.origin||url.username||url.password||!['blob:','https:','http:'].includes(url.protocol))
        throw Error('本机播放地址无效。');
      return url.href;
    }
    const u=target(value),exp=Number(u.searchParams.get('exp')),now=Math.floor(Date.now()/1000);
    if(!playable.test(u.pathname)||(source&&u.pathname!==target(source).pathname)||
       u.searchParams.size!==3||u.searchParams.get('member')!==current.memberId||
       !Number.isSafeInteger(exp)||exp<=now||exp>now+21630||!/^[0-9a-f]{64}$/.test(u.searchParams.get('sig')||''))
      throw Error('录音播放地址已失效，请重新载入。');
    return u.href;
  }
  // A fallback for browsers without AbortSignal.any. Release the listeners when the response body closes.
  function joined(owner,signal){
    if(!signal)return {signal:owner.controller.signal,done(){}};
    const signals=[owner.controller.signal,signal];
    if(typeof AbortSignal.any==='function')return {signal:AbortSignal.any(signals),done(){}};
    const ctl=new AbortController(),stop=()=>ctl.abort();
    for(const s of signals){s.addEventListener('abort',stop,{once:true});if(s.aborted)stop();}
    return {signal:ctl.signal,done(){for(const s of signals)s.removeEventListener('abort',stop);},fallback:true};
  }
  async function request(path,options={}){
    const owner=ownerNow(),device=owner.mode==='device';
    const u=device?new URL(path,location.origin):target(path),endpoint=u.pathname,method=(options.method||'GET').toUpperCase();
    if(device&&(u.origin!==location.origin||u.username||u.password||u.hash)||
       u.search || !(methods[endpoint]?.includes(method)||pdf.test(endpoint)&&['GET','HEAD'].includes(method)))
      throw Error('不支持的学习服务请求。');
    const incoming=new Headers(options.headers),headers=new Headers();
    for(const name of ['Accept','Content-Type','Range','If-Range'])if(incoming.has(name))headers.set(name,incoming.get(name));
    if(endpoint==='/api/progress'){
      if(incoming.has('X-Fullstop-Member')&&incoming.get('X-Fullstop-Member')!==owner.memberId)throw Error('学习账号已更换。');
      headers.set('X-Fullstop-Member',owner.memberId);
    }
    const lifetime=joined(owner,options.signal);
    try{
      if(device){
        if(lifetime.signal.aborted)throw new DOMException('学习账号已更换。','AbortError');
        const local=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
        if(endpoint==='/api/session'){lifetime.done();return local({mode:'device',memberId:owner.memberId,expiresAt:owner.expiresAt});}
        if(endpoint==='/api/feedback'||endpoint==='/api/progress'){lifetime.done();return local({mode:'device',error:'学习记录保存在本机。'},409);}
        const library=window.DevicePaperLibrary;
        if(typeof library?.request!=='function'){
          lifetime.done();
          return endpoint==='/api/library'?local({mode:'device',error:'本机资料模块暂未就绪，请重新打开学习页。'},503):local({mode:'device',error:'本机暂未提供这份资料。'},404);
        }
        const r=await library.request(endpoint,{method,headers,body:options.body,signal:lifetime.signal,memberId:owner.memberId});
        if(owner!==current||lifetime.signal.aborted)throw new DOMException('学习账号已更换。','AbortError');
        lifetime.done();return r;
      }
      headers.set('Authorization','Bearer '+owner.token);
      const r=await fetch(u,{method,headers,body:options.body,signal:lifetime.signal,credentials:'omit',mode:'cors',
        redirect:'error',cache:'no-store',referrerPolicy:'no-referrer'});
      if(owner!==current)throw new DOMException('学习账号已更换。','AbortError');
      if(r.status===401||r.status===403&&['/api/session','/api/progress'].includes(endpoint)){
        lifetime.done();expired(owner);return r;
      }
      if(endpoint==='/api/progress'&&[200,409].includes(r.status)&&r.headers.get('X-Fullstop-Member')!==owner.memberId){
        await r.body?.cancel();expired(owner);throw Error('学习进度的账号不一致。');
      }
      if(!lifetime.fallback||!r.body){lifetime.done();return r;}
      const reader=r.body.getReader();
      return new Response(new ReadableStream({
        async pull(control){
          try{const item=await reader.read();if(item.done){control.close();lifetime.done();}else control.enqueue(item.value);}
          catch(e){lifetime.done();control.error(e);}
        },
        cancel(reason){lifetime.done();return reader.cancel(reason);}
      }),{status:r.status,statusText:r.statusText,headers:r.headers});
    }catch(e){lifetime.done();throw e;}
  }
  window.MemberAppAPI=Object.freeze({origin,activate,activateDevice,deactivate,request,signedURL,
    get mode(){return current?.mode||'';},get expiresAt(){return current?.expiresAt||0;},get memberId(){return current?.memberId||'';}});
  window.EntryPaperAPI=Object.freeze({get origin(){return current?.mode==='device'?location.origin:origin;},request});
})();
