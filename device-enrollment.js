(() => {
  'use strict';
  const ownerPublicKey='MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE1DdgYcssm1erXJQYYJZBcH6UKaGN9NveOGUjvR8sucao1eB7oP2uYsWEXB4t5Y5FNNC--yEu3Era_Y2sKN9rIA';
  const origin='https://ziqihe10-droid.github.io',base='/fullstop-english-7d-w9kc62/';
  const context='fullstop/device/1'+origin+base;
  const stored='fullstop-device-cohort-v1',session='fullstop-device-unlock-v1';
  const recordSize=91, iterations=600000, utf=new TextEncoder();
  function capture(){
    if(!location.hash.startsWith('#enroll='))return null;
    const code=location.hash.length<=1400?location.hash.slice(8):'';
    history.replaceState(history.state,'',location.pathname+location.search+'#/overview');
    return code;
  }
  const cat=(...parts)=>{
    const out=new Uint8Array(parts.reduce((len,p)=>len+p.byteLength,0));
    let offset=0;for(const part of parts){out.set(part,offset);offset+=part.byteLength;}return out;
  };
  const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
  const decode=value=>{
    if(typeof value!=='string'||!value||value.length>1400||!/^[\w-]+$/.test(value))throw Error('invalid');
    const bytes=Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
    if(b64(bytes)!==value)throw Error('invalid');return bytes;
  };
  const aes=(iv,purpose)=>({name:'AES-GCM',iv,additionalData:utf.encode(context+'/'+purpose)});
  const aesKey=(bits,uses)=>crypto.subtle.importKey('raw',bits,'AES-GCM',false,uses);
  const expiry=()=>86400*(Math.floor((Date.now()/1000+28800)/86400)+1)-28800;
  const read=key=>{try{return localStorage.getItem(key);}catch{return null;}};
  let cohort,active,sequence=0;
  function discard(mark){try{if(mark&&read(session)===mark)localStorage.removeItem(session);}catch{}}
  function clearSession(){
    sequence++;const mark=active?.mark;active=null;discard(mark);
  }
  function birthday(value){
    const s=String(value??'').normalize('NFKC').trim();
    const m=/^(\d{1,2})[月./-](\d{1,2})日?$/.exec(s)||/^(\d{1,2})(\d{2})$/.exec(s);
    if(!m)return null;
    const month=Number(m[1]),day=Number(m[2]),d=new Date(Date.UTC(2000,month-1,day));
    return d.getUTCMonth()===month-1&&d.getUTCDate()===day?String(month).padStart(2,'0')+String(day).padStart(2,'0'):null;
  }
  async function open(code){
    if(location.origin!==origin||!location.pathname.startsWith(base))throw Error('origin');
    const all=decode(code),length=all.length-1-32-12-16-64;
    if(all[0]!==1||length<recordSize||length>8*recordSize||length%recordSize)throw Error('size');
    const signed=all.slice(0,-64),signature=all.slice(-64),wrap=all.slice(1,33);
    const pin=await crypto.subtle.importKey('spki',decode(ownerPublicKey),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
    if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},pin,signature,cat(utf.encode(context+'/signed'),signed)))throw Error('signature');
    const key=await aesKey(wrap,['encrypt','decrypt']);
    const records=new Uint8Array(await crypto.subtle.decrypt(aes(all.slice(33,45),'roster'),key,signed.slice(45)));
    if(records.length!==length)throw Error('size');
    return {key,wrap,records,code};
  }
  function current(){
    if(!active||!cohort)return null;
    if(active.expiresAt!==expiry()){discard(active.mark);active=null;return null;}
    if(read(stored)!==cohort.code||read(session)!==active.mark){active=null;return null;}
    return {memberId:active.memberId,expiresAt:active.expiresAt};
  }
  async function activate(bytes,until,mark){
    if(bytes.length!==47||until!==expiry())return null;
    const memberId=Array.from(bytes.subarray(0,15),b=>b.toString(16).padStart(2,'0')).join('');
    const key=await aesKey(bytes.subarray(15),['decrypt']);
    return {memberId,expiresAt:until,mark,key};
  }
  async function boot(incoming=capture()){
    const code=incoming??read(stored);
    if(code===null)return false;
    const verified=await open(code);
    if(incoming!==null&&read(stored)!==code){
      localStorage.setItem(stored,code);
      if(read(stored)!==code)throw Error('storage');
      discard(read(session));clearSession();
    }
    cohort=verified;
    const mark=read(session);
    if(mark){
      try{
        const packed=decode(mark);if(packed.length!==12+4+47+16)throw Error('size');
        const data=new Uint8Array(await crypto.subtle.decrypt(aes(packed.slice(0,12),'session'),cohort.key,packed.slice(12)));
        try{active=await activate(data.subarray(4),new DataView(data.buffer).getUint32(0),mark);}
        finally{data.fill(0);}
        if(!active)discard(mark);
      }catch{discard(mark);}
    }
    return true;
  }
  let ready=boot();
  ready.catch(()=>{}); // The gate decides how to display a damaged link or unavailable device storage.
  async function importLink(text){
    const prefix=origin+base+'exam.html#enroll=';
    if(typeof text!=='string'||text.length>1500||!text.trim().startsWith(prefix))throw Error('invalid');
    const imported=await boot(text.trim().slice(prefix.length));
    if(imported)ready=Promise.resolve(true);
    return imported;
  }
  window.addEventListener('hashchange',()=>{
    if(!location.hash.startsWith('#enroll='))return;
    ready=boot();
    ready.then(()=>{location.reload();},()=>{window.dispatchEvent(new Event('fullstop-device-link-invalid'));});
  });
  async function verify(value){
    const pin=birthday(value);if(!await ready||!cohort||!pin||read(stored)!==cohort.code)return null;
    const request=++sequence,kit=cohort;
    const pass=await crypto.subtle.importKey('raw',utf.encode(pin),'PBKDF2',false,['deriveKey']);
    const attempts=[];
    for(let i=0;i<kit.records.length;i+=recordSize){
      const row=kit.records.subarray(i,i+recordSize),salt=cat(kit.wrap,row.subarray(0,16));
      attempts.push((async()=>{
        const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations,salt},pass,{name:'AES-GCM',length:256},false,['decrypt']);
        try{return new Uint8Array(await crypto.subtle.decrypt(aes(row.subarray(16,28),'member'),key,row.subarray(28)));}
        catch{return null;}
      })());
    }
    const results=(await Promise.all(attempts)).filter(Boolean);
    try{
      if(results.length!==1||request!==sequence||read(stored)!==kit.code)return null;
      const until=expiry(),stamp=new Uint8Array(4);new DataView(stamp.buffer).setUint32(0,until);
      const iv=crypto.getRandomValues(new Uint8Array(12));
      const mark=b64(cat(iv,new Uint8Array(await crypto.subtle.encrypt(aes(iv,'session'),kit.key,cat(stamp,results[0])))));
      const unlocked=await activate(results[0],until,mark);
      if(!unlocked||request!==sequence||read(stored)!==kit.code)return null;
      localStorage.setItem(session,mark);if(read(session)!==mark)throw Error('storage');
      active=unlocked;return current();
    }finally{for(const bytes of results)bytes.fill(0);}
  }
  window.addEventListener('storage',e=>{
    if(e.key===stored&&cohort&&e.newValue!==cohort.code){sequence++;active=null;cohort=null;}
    if(e.key===session&&active&&e.newValue!==active.mark){sequence++;active=null;}
  });
  window.DeviceEnrollment=Object.freeze({get ready(){return ready;},importLink,verify,restore:current,clearSession,
    get enrolled(){return !!cohort&&read(stored)===cohort.code;},
    async contentKey(){return current()?active.key:null;}
  });
})();
