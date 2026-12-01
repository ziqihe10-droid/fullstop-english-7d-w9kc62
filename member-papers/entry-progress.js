(() => {
  'use strict';
  const object = v => v!==null && typeof v==='object' && !Array.isArray(v);
  const copy = v => v===undefined ? undefined : JSON.parse(JSON.stringify(v));
  const safe = key => typeof key==='string' && key.length>0 && key.length<=280 && !['constructor','prototype','__proto__'].includes(key);
  function equal(a,b) {
    if(a===b)return true;
    if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length && a.every((v,i)=>equal(v,b[i]));
    return object(a)&&object(b) && Object.keys(a).length===Object.keys(b).length &&
      Object.keys(a).every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
  }
  // Expanding object additions and removals to their known leaves preserves a sibling answer added elsewhere.
  function changes(before,after,path=[],out=[]) {
    if(equal(before,after))return out;
    if(object(after) || after===undefined && object(before)) {
      for(const k of new Set([...Object.keys(before||{}),...Object.keys(after||{})])) {
        if(safe(k))changes(before?.[k],after?.[k],[...path,k],out);
      }
    }else if(path.length) {
      const edit = after===undefined ? {path,remove:true} : {path,value:copy(after)};
      if(path.at(-1)==='dates' && Array.isArray(after))edit.priorDates=Array.isArray(before)?copy(before):[];
      out.push(edit);
    }
    return out;
  }
  function apply(papers,edit) {
    let obj=papers;
    for(const k of edit.path.slice(0,-1)) {
      if(!object(obj[k])){if(edit.remove)return;obj[k]={};}
      obj=obj[k];
    }
    const k=edit.path.at(-1);
    if(edit.remove)delete obj[k];
    else if(k==='dates' && Array.isArray(edit.priorDates) && Array.isArray(edit.value)) {
      const old=new Set(edit.priorDates), wanted=new Set(edit.value);
      const dates=(Array.isArray(obj[k])?obj[k]:[]).filter(d=>!old.has(d)||wanted.has(d));
      for(const date of wanted)if(!old.has(date)&&!dates.includes(date))dates.push(date);
      obj[k]=dates.sort();
    }else obj[k]=copy(edit.value);
  }
  function create({memberId,request,onRestore=()=>{},onStatus=()=>{}}) {
    if(!/^[a-f0-9]{30}$/.test(memberId)||typeof request!=='function')throw Error('真题账号无效');
    const prefix='fullstop-private-paper-edits-v1:'+memberId+':';
    const tab=Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(16)).join('-');
    const memory=new Map(), volatile=new Set();
    let disk=true, seq=0, lastTime=0, latest=null, sending=new Set(), revision=-1, cloud={}, view={};
    let loaded=false, stopped=false, expired=false, timer, active, firstLoad, busy, backoff=1200;
    const live=()=>!stopped&&!expired;
    const notify=message=>{if(!stopped)onStatus(message);};
    function entries() {
      const rows=new Map(memory);
      try{
        const found=new Set();
        for(let i=0;i<localStorage.length;i++){
          const k=localStorage.key(i);
          if(!k?.startsWith(prefix))continue;
          found.add(k);
          if(rows.has(k))continue;
          let row;try{row=JSON.parse(localStorage.getItem(k));}catch{continue;}
          if(row && Array.isArray(row.edits) && row.edits.every(e=>Array.isArray(e.path) && e.path.length>0 && e.path.length<=20 &&
              e.path.every(safe) && (e.remove===true)!==Object.hasOwn(e,'value'))){rows.set(k,row);memory.set(k,row);}
        }
        // Another tab may already have received the acknowledgement and cleared the same immutable record.
        for(const k of rows.keys())if(!found.has(k)&&!volatile.has(k)){rows.delete(k);memory.delete(k);}
      }catch{disk=false;}
      return [...rows].sort(([a],[b])=>a.localeCompare(b));
    }
    function drop(key) {
      memory.delete(key);volatile.delete(key);
      try{localStorage.removeItem(key);}catch{disk=false;}
      if(latest===key)latest=null;
    }
    function projected(rows=entries()) {
      const result=copy(cloud);
      for(const [,row] of rows)for(const edit of row.edits)apply(result,edit);
      return result;
    }
    function restore() {
      const value=projected();
      if(!equal(value,view)){view=copy(value);onRestore(value);}
    }
    function schedule(ms) {
      if(!live()||!loaded)return;
      clearTimeout(timer);timer=setTimeout(()=>{flush().catch(()=>{});},ms);
    }
    async function exchange(body) {
      if(!live())throw Error('会话已关闭');
      const ctl=new AbortController();active=ctl;
      // A read can reconnect once after its per-attempt deadline in the shell.
      const deadline=setTimeout(()=>ctl.abort(),body?15000:75000);
      try{
        const response=await request('/api/progress',{method:body?'POST':'GET',cache:'no-store',signal:ctl.signal,
          headers:{Accept:'application/json','X-Fullstop-Member':memberId,...(body?{'Content-Type':'application/json'}:{})},
          ...(body?{body:JSON.stringify(body)}:{})});
        if(!live())throw Error('会话已关闭');
        if(response.status===401 || response.status===403){expired=true;throw Error('请重新用生日登录');}
        if(!response.ok && response.status!==409)throw Error('暂时连接不上学习进度');
        const result=await response.json();
        if(!live())throw Error('会话已关闭');
        const owner=response.headers.get('X-Fullstop-Member');
        if(result.memberId!==memberId || owner && owner!==memberId){expired=true;throw Error('请重新用生日登录');}
        if(!Number.isSafeInteger(result.revision) || result.revision<0 ||
            !(result.state===null || object(result.state)&&result.state.version===2))throw Error('学习进度格式异常');
        revision=result.revision;
        cloud=object(result.state?.papers)?copy(result.state.papers):{};
        return response.status===409;
      }finally{clearTimeout(deadline);if(active===ctl)active=null;}
    }
    function load() {
      if(!live())return Promise.reject(Error('请重新用生日登录'));
      if(loaded)return Promise.resolve(copy(view));
      if(firstLoad)return firstLoad;
      firstLoad=(async()=>{
        await exchange();
        view=projected();loaded=true;
        const pending=entries().length>0;
        notify(pending?'有待同步的作答':'进度已同步');
        if(pending)schedule(0);
        return copy(view);
      })().catch(e=>{notify(e.message);throw e;}).finally(()=>{firstLoad=null;});
      return firstLoad;
    }
    function save(papers) {
      if(!loaded||stopped||!object(papers))return;
      const edits=changes(view,papers);
      if(!edits.length)return;
      // The reader updates its object in place, including during the next keystroke.
      view=copy(papers);
      const priorKey=latest, prior=memory.get(priorKey);
      const compact=prior && !sending.has(priorKey) && prior.edits.length===edits.length &&
        edits.every((e,i)=>equal(e.path,prior.edits[i].path) && !e.priorDates && !prior.edits[i].priorDates);
      const now=Math.max(Date.now(),lastTime);lastTime=now;
      const key=prefix+String(now).padStart(14,'0')+'-'+tab+'-'+String(++seq).padStart(10,'0');
      const row={edits};memory.set(key,row);latest=key;
      try{localStorage.setItem(key,JSON.stringify(row));disk=true;}catch{volatile.add(key);disk=false;}
      if(compact && (disk||volatile.has(priorKey)))drop(priorKey);
      notify(expired?'请重新用生日登录，作答待同步':disk&&!volatile.size?'作答待同步':'本次作答暂存在此页，联网同步后再关闭');
      schedule(450);
    }
    async function sync() {
      let conflicts=0;
      if(!entries().length)await exchange();
      while(live()){
        const rows=entries();
        if(!rows.length){restore();backoff=1200;notify('进度已同步');return;}
        const edits=changes(cloud,projected(rows));
        sending=new Set(rows.map(([k])=>k));
        if(edits.length){
          const batch=edits.slice(0,100).map(e=>e.remove?{path:['state','papers',...e.path],remove:true}:{path:['state','papers',...e.path],value:e.value});
          const conflict=await exchange({baseRevision:revision,changes:batch});
          if(conflict){
            restore();
            if(++conflicts>=6)throw Error('另一台设备正在保存，稍后重试');
            continue;
          }
          conflicts=0;
          if(batch.length<edits.length){restore();continue;}
        }
        for(const [key] of rows)drop(key);
        restore();
      }
    }
    function flush() {
      if(!live())return Promise.reject(Error('请重新用生日登录'));
      if(!loaded)return load().then(flush);
      if(busy)return busy;
      clearTimeout(timer);
      busy=Promise.resolve().then(sync).catch(e=>{
        if(live()){
          notify(disk&&!volatile.size?'网络暂未同步，作答已保存在本设备':'暂未同步，请保留此页');
          schedule(backoff);backoff=Math.min(60000,backoff*2);
        }else notify(e.message);
        throw e;
      }).finally(()=>{busy=null;sending=new Set();});
      return busy;
    }
    const online=()=>schedule(0);
    const visible=()=>{if(!document.hidden)schedule(0);};
    window.addEventListener('online',online);
    document.addEventListener('visibilitychange',visible);
    function destroy() {
      stopped=true;clearTimeout(timer);active?.abort();
      window.removeEventListener('online',online);document.removeEventListener('visibilitychange',visible);
    }
    return {load,save,flush,destroy};
  }
  window.EntryPaperProgress={create};
})();
