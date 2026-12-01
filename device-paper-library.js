(() => {
  'use strict';
  const directory=new URL('./books/v1/',location.href);
  let generation=0, pendingIndex, indexController, cachedIndex, indexETag, audio;
  function clearAudio(){
    if(audio)URL.revokeObjectURL(audio.url);
    audio=null;
  }
  function clear(){
    generation++;
    indexController?.abort();
    indexController=null;
    pendingIndex=null;
    cachedIndex=null;
    indexETag=null;
    clearAudio();
  }
  window.addEventListener('fullstop-account-closing',clear);
  window.addEventListener('pagehide',clear);
  window.addEventListener('hashchange',clearAudio);
  const note=(status,error)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
  function authorized(id,version){
    return version===generation && id && window.MemberAppAPI?.mode==='device' && window.MemberAppAPI.memberId===id;
  }
  function download(name,signal,headers){
    if(name!=='index'&&!/^[a-f0-9]{64}$/.test(name))throw Error('资料名称无效。');
    const target=new URL(name==='index'?'index.bin?v=series1':name+'.bin',directory);
    return fetch(target,{signal,headers,cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
  }
  async function decrypt(reply,name,key){
    if(!reply.ok)throw Error('暂时无法读取这份试卷，请联网后重试。');
    const bytes=new Uint8Array(await reply.arrayBuffer());
    if(bytes.length<29)throw Error('试卷下载不完整。');
    return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12),
      additionalData:new TextEncoder().encode('fullstop-books/v1/'+name)},key,bytes.subarray(12));
  }
  function libraryIndex(key,version,revalidate){
    if(pendingIndex)return pendingIndex;
    if(cachedIndex && (!revalidate || navigator.onLine===false))return cachedIndex;
    const control=indexController=new AbortController();
    const timeout=setTimeout(()=>control.abort(),60000);
    // A cancelled course or paper view must not cancel the index another view is awaiting.
    const task=download('index',control.signal,indexETag?{'If-None-Match':indexETag}:{}).then(async reply=>{
      if(reply.status===304 && cachedIndex)return cachedIndex;
      const index=JSON.parse(new TextDecoder().decode(await decrypt(reply,'index',key)));
      if(index.version!==1||!index.entries||!Array.isArray(index.catalog?.papers))throw Error('试卷目录无效。');
      if(version===generation){
        cachedIndex=index;
        indexETag=reply.headers.get('ETag');
      }
      return index;
    }).finally(()=>{
      clearTimeout(timeout);
      if(indexController===control){pendingIndex=null;indexController=null;}
    });
    pendingIndex=task;
    return task;
  }
  async function request(path,{method='GET',headers={},body,signal,memberId}={}){
    const version=generation;
    if(!authorized(memberId,version))return note(401,'请重新输入生日。');
    try {
      const key=await window.DeviceEnrollment.contentKey();
      if(!key||!authorized(memberId,version))return note(401,'请重新输入生日。');
      const {catalog,entries}=await libraryIndex(key,version,path==='/api/library'&&method==='GET');
      if(!authorized(memberId,version))return note(401,'账号已更换。');
      if(signal?.aborted)throw new DOMException('已取消','AbortError');
      if(path==='/api/library'&&method==='GET')return Response.json(catalog,{headers:{'Cache-Control':'no-store'}});
      const sound=path==='/api/play'&&method==='POST';
      const source=sound?JSON.parse(body||'{}').url:path;
      if(typeof source!=='string'||!Object.hasOwn(entries,source))return note(404,'找不到这份资料。');
      const item=entries[source];
      if(sound?!item.type.startsWith('audio/'):!(item.type==='application/pdf'&&['GET','HEAD'].includes(method)))
        return note(404,'资料类型无效。');
      if(sound&&audio?.source===source && audio.member===memberId)return Response.json({url:audio.url});
      const meta={'Cache-Control':'no-store','Content-Type':item.type,'Content-Length':String(item.bytes),'Accept-Ranges':'bytes'};
      if(method==='HEAD')return new Response(null,{headers:meta});
      const bytes=await decrypt(await download(item.name,signal),item.name,key);
      if(signal?.aborted)throw new DOMException('已取消','AbortError');
      if(!authorized(memberId,version))return note(401,'账号已更换。');
      if(bytes.byteLength!==item.bytes)throw Error('试卷长度校验失败。');
      if(sound){
        clearAudio();
        audio={source,member:memberId,url:URL.createObjectURL(new Blob([bytes],{type:item.type}))};
        return Response.json({url:audio.url});
      }
      const range=new Headers(headers).get('Range');
      if(!range)return new Response(bytes,{headers:meta});
      const match=/^bytes=(\d+)-(\d*)$/.exec(range);
      const from=match?Number(match[1]):NaN,end=match?.[2]?Math.min(item.bytes-1,Number(match[2])):item.bytes-1;
      if(!Number.isSafeInteger(from)||from<0||from>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+item.bytes}});
      return new Response(bytes.slice(from,end+1),{status:206,headers:{...meta,'Content-Range':'bytes '+from+'-'+end+'/'+item.bytes,'Content-Length':String(end-from+1)}});
    }catch(error){
      if(signal?.aborted)throw error;
      if(!authorized(memberId,version))return note(401,'账号已更换。');
      return note(503,'未能读取加密资料，请检查网络后重试。');
    }
  }
  function playbackURL(value,source,memberId){
    const path=new URL(source,location.origin).pathname;
    if(!authorized(memberId,generation)||!audio||audio.url!==value||audio.source!==path||audio.member!==memberId)
      throw Error('听力已关闭，请重新播放。');
    return value;
  }
  window.DevicePaperLibrary=Object.freeze({request,playbackURL});
})();
