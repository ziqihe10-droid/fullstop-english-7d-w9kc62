(() => {
  'use strict';
  const member=window.MemberAppAPI?.memberId;
  if(!member || member!==window.FULLSTOP_MEMBER)return;
  const key=name=>name+':'+member;
  const stateKey=key('fullstop-exam-v2'), classicKey=key('fullstop-campus-v1'), baseKey=key('fullstop-sync-v1');
  const appliedKey=key('fullstop-device-applied-v1'),device=window.MemberAppAPI.mode==='device';
  const active=()=>window.MemberAppAPI.memberId===member;
  const operationPrefix=key('fullstop-pending-v1')+':';
  const tabId=Array.from(crypto.getRandomValues(new Uint32Array(3)),x=>x.toString(36)).join('-');
  let sequence=0,lastOperation=null;
  const empty=()=>({state:null,classic:null});
  const dict=v=>v!==null && typeof v==='object' && !Array.isArray(v);
  const same=(a,b)=>a===b || JSON.stringify(a)===JSON.stringify(b);
  const copy=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
  const allowed=k=>!['__proto__','constructor','prototype'].includes(k);
  function read(k) {try{return localStorage.getItem(k);}catch{return null;}}
  function parse(value,fallback) {try{return value==null?fallback:JSON.parse(value);}catch{return fallback;}}
  function storageCopy(){return {state:parse(read(stateKey),null),classic:read(classicKey)};}
  function put(k,v) {
    if(v===null){if(read(k)!==null)localStorage.removeItem(k);}
    else if(read(k)!==v)localStorage.setItem(k,v);
  }
  function different(base,value,path=[],out=[]) {
    if(same(base,value))return out;
    if(dict(base)&&dict(value)){
      for(const k of new Set([...Object.keys(base),...Object.keys(value)]))if(allowed(k))different(base[k],value[k],[...path,k],out);
    }else out.push(value===undefined?{path,remove:true}:{path,value});
    return out;
  }
  function atPath(obj,path){for(const k of path)obj=obj?.[k];return obj;}
  function assign(obj,path,value){
    let node=obj;
    for(const k of path.slice(0,-1)){
      if(!dict(node[k]))node[k]={};
      node=node[k];
    }
    const last=path.at(-1);
    if(value===undefined)delete node[last];else node[last]=copy(value);
  }
  function operations(){
    const result=[];
    for(const k of Object.keys(localStorage))if(k.startsWith(operationPrefix)){
      const item=parse(read(k),null);
      if(Array.isArray(item?.edits)&&item.edits.every(e=>Array.isArray(e.path)&&
          ['state','classic'].includes(e.path[0])&&e.path.every(s=>typeof s==='string'&&allowed(s))))result.push({k,...item});
    }
    return result.sort((a,b)=>a.time-b.time||a.tab.localeCompare(b.tab)||a.seq-b.seq);
  }
  function unabsorbed(items){
    const acknowledged=parse(read(appliedKey),[]);
    if(!Array.isArray(acknowledged)||!acknowledged.length)return items;
    const applied=new Set(acknowledged);
    return items.filter(item=>!applied.has(item.k));
  }
  function journal(before,next){
    const changes=different(before,next);
    if(!changes.length)return;
    const stamp=Date.now(), seq=++sequence, k=operationPrefix+tabId+'-'+seq;
    const edits=changes.map(c=>({...c,old:atPath(before,c.path)}));
    const previous=lastOperation && read(lastOperation.k) ? lastOperation : null;
    // Repeated keystrokes in the same fields only need their first baseline and newest contents.
    const replaces=previous && previous.edits.length===edits.length &&
      edits.every((e,i)=>same(e.path,previous.edits[i].path)&&same(e.old,previous.edits[i].value));
    if(replaces)edits.forEach((e,i)=>{e.old=previous.edits[i].old;});
    const item={time:stamp,tab:tabId,seq,edits};
    put(k,JSON.stringify(item));
    if(replaces)localStorage.removeItem(previous.k);
    lastOperation={k,...item};
  }
  function replay(disk,items){
    let value=disk;
    for(const item of items){
      if(item.edits.every(e=>same(atPath(value,e.path),e.value)))continue;
      const old=copy(value),next=copy(value);
      for(const e of item.edits){assign(old,e.path,e.old);assign(next,e.path,e.value);}
      value=merge(old,next,value);
    }
    return value;
  }
  function ranges(a,b){
    const result=[];
    const rows=[...a,...b].filter(r=>Array.isArray(r)&&r.length===2&&r.every(Number.isFinite)&&r[1]>r[0]).map(r=>r.slice()).sort((x,y)=>x[0]-y[0]);
    for(const row of rows){const last=result.at(-1);if(last&&row[0]<=last[1]+.04)last[1]=Math.max(last[1],row[1]);else result.push(row);}
    return result;
  }
  function fingerprint(s){
    let hash=2166136261;
    for(let i=0;i<s.length;i++)hash=Math.imul(hash^s.charCodeAt(i),16777619);
    return (hash>>>0).toString(36)+'-'+s.length;
  }
  function merge(base,local,remote,path=[],conflicts=[]) {
    if(same(local,base))return copy(remote);
    if(same(remote,base)||same(local,remote))return copy(local);
    if(path.length===1&&path[0]==='classic'){
      const a=parse(local,null),b=parse(remote,null);
      if(dict(a)&&dict(b))return JSON.stringify(merge(parse(base,{}),a,b,['classicData'],conflicts));
    }
    if(dict(local)&&dict(remote)){
      const out={};
      for(const k of new Set([...Object.keys(remote),...Object.keys(local)])){
        if(!allowed(k))continue;
        const val=merge(dict(base)?base[k]:undefined,local[k],remote[k],[...path,k],conflicts);
        if(val!==undefined)out[k]=val;
      }
      if(path.length===4&&path[1]==='courses'&&path[2]==='progress' && remote.updatedAt>Number(local.updatedAt||0)){
        out.last=remote.last;out.updatedAt=remote.updatedAt;
      }
      if(path.length===4&&path[1]==='writing'&&path[2]==='drafts'&&remote.text&&local.text!==remote.text&&
          local.text!==(base?.text??'')&&remote.text!==(base?.text??'')){
        conflicts.push([path[3],remote]);
      }
      if(path.length===0 && conflicts.length && out.state?.writing?.drafts){
        const drafts=out.state.writing.drafts;
        for(const [id,other] of conflicts){
          const suffix='/'+id.split('/').at(-1),prefix='sync-'+fingerprint(other.text);
          let archive=prefix+suffix, index=1;
          while(drafts[archive] && drafts[archive].text!==other.text)archive=prefix+'-'+(++index)+suffix;
          if(!drafts[archive])drafts[archive]=copy(other);
        }
      }
      return out;
    }
    if(Array.isArray(local)&&Array.isArray(remote)){
      const field=path.at(-1);
      if(field==='ranges'&&path[1]==='courses')return ranges(local,remote);
      if(field==='checks')return Array.from({length:Math.max(local.length,remote.length)},(_,i)=>merge(base?.[i],local[i],remote[i],[...path,String(i)],conflicts)??false);
      if(['dates','history','versions'].includes(field)){
        const old=new Set((Array.isArray(base)?base:[]).map(x=>JSON.stringify(x)));
        const l=new Set(local.map(x=>JSON.stringify(x))),r=new Set(remote.map(x=>JSON.stringify(x)));
        const items=new Map();
        for(const x of [...remote,...local]){const k=JSON.stringify(x);if(!old.has(k)||(l.has(k)&&r.has(k)))items.set(k,x);}
        return Array.from(items.values());
      }
    }
    return copy(local);
  }
  let listener, seen=storageCopy(), busy=null, timer=0, backoff=1200, stopped=false, started=false, initial=true, template=null;
  let status=member?'loading':'local', resolveReady;
  const ready=new Promise(resolve=>resolveReady=resolve);
  if(!member)resolveReady();
  const meta=()=>parse(read(baseKey),null);
  function updateStatus(value){
    if(status===value)return;
    status=value;window.dispatchEvent(new CustomEvent('fullstop-sync-status',{detail:value}));
  }
  function store(snapshot){
    const oldClassic=seen.classic;
    put(stateKey,snapshot.state===null?null:JSON.stringify(snapshot.state));
    put(classicKey,snapshot.classic);
    const changed=!same(seen.state,snapshot.state);
    seen=copy(snapshot);
    if(changed && snapshot.state)listener?.applyRemote(snapshot.state);
    if(oldClassic!==snapshot.classic)window.dispatchEvent(new Event('fullstop-classic-restored'));
  }
  function writeLocal(next) {
    const disk=storageCopy(), old=seen;
    // In device mode the account snapshot is authoritative. Daily study does not create a growing cloud queue.
    if(!device)journal(old,next);
    const combined=merge(old,next,disk);
    // The app already holds its own edit. Only reconcile back changes contributed by a sibling tab.
    seen=copy(next);
    try{
      store(combined);
      if(device)updateStatus('device');
    }catch(error){
      if(device)updateStatus('storage-error');
      throw error;
    }
  }
  function save(state){if(!active())return;writeLocal({state,classic:seen.classic});schedule();}
  function saveClassic(value){
    if(!active())return;
    // The classic lesson has already saved the actual string in localStorage.
    writeLocal({state:seen.state,classic:value});
    schedule();
  }
  function schedule(ms=450){
    if(device||!started||!member||stopped)return;
    if(timer)clearTimeout(timer);
    timer=setTimeout(()=>{timer=0;flush();},ms);
  }
  async function remote(body) {
    const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),35000);
    let response;
    try{
      const init={method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',redirect:'error',signal:ctl.signal,
        headers:{'Accept':'application/json','X-Fullstop-Member':member}};
      if(body){init.headers['Content-Type']='application/json';init.body=JSON.stringify(body);}
      response=await window.MemberAppAPI.request('/api/progress',init);
      if(response.status===401||response.status===403)throw Object.assign(Error('account'),{auth:true});
      if(!response.ok&&response.status!==409)throw Error('unavailable');
      const data=await response.json(), owner=response.headers.get('X-Fullstop-Member')||data.memberId;
      if(owner!==member)throw Object.assign(Error('account'),{auth:true});
      if(!Number.isSafeInteger(data.revision)||data.revision<0 || !(data.state===null||dict(data.state)&&data.state.version===2) ||
          !(data.classic===null||typeof data.classic==='string'))throw Error('invalid snapshot');
      return {revision:data.revision,doc:{state:data.state,classic:data.classic},conflict:response.status===409};
    }finally{clearTimeout(timeout);}
  }
  function integrate(received,base,pending=[]){
    const latest=replay(storageCopy(),unabsorbed(pending)), prior=meta();
    if(prior?.revision>received.revision)return false;
    let merged;
    if(!prior && base.state===null && latest.state && received.doc.state && template){
      // Before the first response, untouched fields are still the empty application's defaults.
      merged=merge({...base,state:template},latest,received.doc);
    }else merged=merge(base,latest,received.doc);
    store(merged);
    put(baseKey,JSON.stringify({revision:received.revision,doc:received.doc}));
    return merged;
  }
  async function sync() {
    if(window.MemberAppAPI.memberId!==member)return;
    updateStatus('saving');
    try{
      const oldPrefix='fullstop-private-paper-edits-v1:'+member+':';
      if(window.EntryPaperProgress && Object.keys(localStorage).some(k=>k.startsWith(oldPrefix))){
        // The earlier paper-only client already journalled each edit with its owner's ID.
        const priorPapers=window.EntryPaperProgress.create({memberId:member,request:window.MemberAppAPI.request});
        try{await priorPapers.load();await priorPapers.flush();}finally{priorPapers.destroy();}
      }
      let result=await remote();
      for(let attempt=0;attempt<8;attempt++){
        const prior=meta(), pending=operations();
        const wanted=integrate(result,prior?.doc||empty(),pending);
        if(!wanted){result=await remote();continue;}
        const patch=different(result.doc,wanted);
        if(!patch.length){
          pending.forEach(item=>localStorage.removeItem(item.k));
          if(read(appliedKey))localStorage.removeItem(appliedKey);
          backoff=1200;updateStatus('synced');return;
        }
        const changes=patch.slice(0,100);
        const before=result.doc;
        result=await remote({baseRevision:result.revision,changes});
        if(result.conflict)continue;
        // An accepted response may arrive after another local edit. Rebase using the values actually sent.
        const sent=copy(before);
        for(const change of changes)assign(sent,change.path,change.value);
        if(changes.length===patch.length)pending.forEach(item=>localStorage.removeItem(item.k));
        if(!integrate(result,sent))result=await remote();
      }
      schedule(50);
    }catch(error){
      if(error.auth){stopped=true;updateStatus('auth');}
      else{updateStatus(navigator.onLine===false?'offline':'error');schedule(backoff);backoff=Math.min(60000,backoff*2);}
    }
  }
  function flush(){
    if(device)return Promise.resolve();
    if(!started||!member||stopped)return Promise.resolve();
    if(busy)return busy;
    if(timer){clearTimeout(timer);timer=0;}
    const action=()=>navigator.locks?.request?navigator.locks.request('fullstop-sync:'+member,sync):sync();
    busy=Promise.resolve().then(action).finally(()=>{busy=null;if(initial){initial=false;resolveReady();}});
    return busy;
  }
  async function addLegacy(build){
    if(device){
      if(!active()||status!=='device')throw Error('请先打开本机档案。');
      const adopt=()=>{
        if(!active())throw Error('学习账号已更换。');
        const disk=storageCopy();
        const reserved=operations().flatMap(row=>row.edits.map(edit=>edit.path));
        const free=(part,path)=>!reserved.some(edit=>{
          const target=part==='classic'?['classic']:['state',...path];
          return edit.slice(0,Math.min(edit.length,target.length)).every((key,i)=>target[i]===key);
        });
        const proposed=build(copy(disk),disk,template,free);
        store(proposed);
      };
      if(navigator.locks?.request)await navigator.locks.request('fullstop-sync:'+member,adopt);else adopt();
      return;
    }
    await flush();
    if(status!=='synced'||window.MemberAppAPI.memberId!==member)throw Error('请联网同步当前账号后再试。');
    // The builder proposes additions against both the latest server snapshot and pending personal edits.
    // Rebuild after every CAS conflict; never replay a stale addition over a newly created personal value.
    async function append(){
      let incoming=await remote(),conflicts=0;
      for(;;){
        if(window.MemberAppAPI.memberId!==member)throw Error('学习账号已更换。');
        const pending=operations(),personal=integrate(incoming,meta()?.doc||empty(),pending);
        if(!personal){if(++conflicts>=8)throw Error('请稍后继续。');incoming=await remote();continue;}
        const touched=pending.flatMap(row=>row.edits.map(edit=>edit.path));
        const free=(part,path)=>!touched.some(edit=>{
          const target=part==='classic'?['classic']:['state',...path];
          return edit.slice(0,Math.min(edit.length,target.length)).every((key,i)=>target[i]===key);
        });
        const proposed=build(copy(incoming.doc),personal,template,free);
        const changes=different(incoming.doc,proposed).slice(0,100);
        if(!changes.length)return;
        const before=incoming.doc;
        incoming=await remote({baseRevision:incoming.revision,changes});
        if(incoming.conflict){if(++conflicts>=8)throw Error('请稍后继续。');continue;}
        integrate(incoming,before,operations());
      }
    }
    if(busy)await busy;
    const run=()=>navigator.locks?.request?navigator.locks.request('fullstop-sync:'+member,append):append();
    busy=Promise.resolve().then(run).finally(()=>{busy=null;schedule(0);});
    return busy;
  }
  function start(handlers){
    if(started)return ready;
    started=true;listener=handlers;
    template=copy(handlers?.defaults||handlers?.getState?.()||null);
    if(!member){resolveReady();return ready;}
    window.addEventListener('fullstop-classic-saved',()=>saveClassic(read(classicKey)));
    if(!device){
      window.addEventListener('online',()=>schedule(0));
      window.addEventListener('offline',()=>updateStatus('offline'));
      document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule(0);});
    }
    window.addEventListener('storage',e=>{
      if(!active()||(e.key!==stateKey&&e.key!==classicKey))return;
      const disk=storageCopy();
      store(device?disk:replay(disk,unabsorbed(operations())));
    });
    if(device){
      try{
        const disk=storageCopy(),cached=meta()?.doc,all=operations();
        if(cached){
          if(!disk.state&&dict(cached.state)&&cached.state.version===2)disk.state=cached.state;
          if(disk.classic===null&&typeof cached.classic==='string')disk.classic=cached.classic;
        }
        // Materialize a previous cloud session's unsent changes once. Keep its journal until an intentional sync acknowledges it.
        store(replay(disk,unabsorbed(all)));
        if(all.length)put(appliedKey,JSON.stringify(all.map(row=>row.k)));
        updateStatus('device');
      }catch{updateStatus('storage-error');}
      initial=false;resolveReady();return ready;
    }
    flush();
    return ready;
  }
  window.ProgressSync={key,start,save,saveClassic,flush,addLegacy,ready,get status(){return status;},get member(){return member;}};
})();
