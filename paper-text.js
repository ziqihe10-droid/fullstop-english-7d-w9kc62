(() => {
  'use strict';
  const supports=id=>/^owned-cet[46]-\d{6}-[1-3]$/.test(id);
  const directory=new URL('books/text-v1/',document.baseURI);
  let current;
  function clear(){
    current?.control.abort();
    current=null;
  }
  for(const event of ['fullstop-account-closing','pagehide'])window.addEventListener(event,clear);
  async function read(entry) {
    const {control,id,token}=entry;
    const bytes=Uint8Array.from(atob(token.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0));
    const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt']);
    const response=await fetch(new URL(id+'.bin',directory),{cache:'no-cache',credentials:'omit',redirect:'error',
      referrerPolicy:'no-referrer',signal:control.signal});
    if(!response.ok)throw Error('暂时无法下载本套试卷的文字。');
    const blob=new Uint8Array(await response.arrayBuffer());
    if(blob.length<29)throw Error('题面文字下载不完整。');
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:blob.subarray(0,12),
      additionalData:new TextEncoder().encode('fullstop/paper-text/v1/'+id)},key,blob.subarray(12));
    const result=JSON.parse(new TextDecoder().decode(plain));
    if(result.id!==id||!result.sections)throw Error('试卷文字与所选卷不匹配。');
    return result;
  }
  async function load(id,{signal}={}){
    const member=window.MemberAppAPI?.memberId;
    const token=window.PrivatePapers?.textKey(id);
    if(!member||!supports(id)||!token||!/^[A-Za-z0-9_-]{43}$/.test(token))throw Error('暂未取得本套试卷的文字。');
    if(signal?.aborted)throw new DOMException('已取消','AbortError');
    if(!current || current.id!==id || current.member!==member || current.token!==token){
      clear();
      const entry=current={id,member,token,control:new AbortController()};
      const timer=setTimeout(()=>entry.control.abort(),30000);
      entry.task=read(entry).catch(error=>{if(current===entry)clear();throw error;}).finally(()=>clearTimeout(timer));
    }
    const entry=current;
    const result=await entry.task;
    if(signal?.aborted||entry!==current||member!==window.MemberAppAPI.memberId)throw new DOMException('已取消','AbortError');
    return result;
  }
  window.PaperText=Object.freeze({supports,load});
})();
