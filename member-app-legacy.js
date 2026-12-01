(() => {
  'use strict';
  const marker='fullstop-legacy-device-claim-v1', tracks=['cet4','cet6','hubei'];
  const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const safe=k=>typeof k==='string'&&k.length>0&&k.length<=250&&!['__proto__','prototype','constructor'].includes(k);
  const at=(doc,p)=>p.reduce((o,k)=>object(o)&&Object.hasOwn(o,k)?o[k]:undefined,doc);
  const own=()=>window.MemberAppAPI?.memberId&&window.ProgressSync?.member===window.MemberAppAPI.memberId?window.MemberAppAPI.memberId:'';
  const day=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
  const copy=v=>JSON.parse(JSON.stringify(v));
  function read(k){
    try{
      const raw=localStorage.getItem(k);
      if(!raw||raw.length>8*1024*1024)return null;
      return JSON.parse(raw,(key,value)=>!key||safe(key)?value:undefined);
    }catch{return null;}
  }
  function rows(map){return object(map)?Object.entries(map).filter(([k])=>safe(k)):[];}
  function source(){
    // These are the only two old unowned keys. Namespaced keys belonging to other members are never enumerated.
    const former=read('fullstop-exam-v2'),classic=read('fullstop-campus-v1');
    const found=[];
    function record(part,path,value){found.push({part,path,value});}
    if(former?.version===2){
      for(const [key,v] of rows(former.words?.progress))if(object(v)&&day(v.due)&&Number.isInteger(v.step)&&v.step>=0)
        record('state',['words','progress',key],v);
      for(const [key,v] of rows(former.words?.favorites))if(v===true)record('state',['words','favorites',key],true);
      for(const t of tracks){
        for(const [key,v] of rows(former.patterns?.profiles?.[t]?.history))if(object(v)&&day(v.day))
          record('state',['patterns','profiles',t,'history',key],v);
        for(const [topic,v] of rows(former.patterns?.drills?.[t]?.topics))for(const [n,item] of rows(v?.items)){
          if(/^\d{1,4}$/.test(n)&&object(item)&&(item.first||item.draft||item.weak||item.chips?.length))
            record('state',['patterns','drills',t,'topics',topic,'items',n],item);
        }
      }
      for(const [key,v] of rows(former.writing?.drafts))if(key.includes('/')&&object(v)&&
        (typeof v.text==='string'&&v.text.length||typeof v.submitted==='string'&&v.submitted.length))
        record('state',['writing','drafts',key],{...v,text:typeof v.text==='string'?v.text:'',checks:Array.isArray(v.checks)?v.checks:[]});
      for(const [key,v] of rows(former.days)){
        if(!/^(cet4|cet6|hubei)\/\d{4}-\d{2}-\d{2}$/.test(key))continue;
        for(const task of ['words','papers','patterns','writing'])if(v?.[task]===true||v?.[task]==='offline')record('state',['days',key,task],v[task]);
      }
      for(const [key,v] of rows(former.papers?.records)){
        if(!object(v)||!(v.notes||v.mistake||v.finished||v.dates?.length||v.history?.length||
          rows(v.answers).length||rows(v.fullAnswers).length||rows(v.sectionStudy?.groups).length))continue;
        const answer={};
        for(const k of ['notes','mistake','tasks','answers','fullAnswers','graded','fullGraded','dates','history','finished','total','sectionStudy'])
          if(Object.hasOwn(v,k))answer[k]=v[k];
        record('state',['papers','records',key],answer);
      }
    }
    for(const [n,l] of rows(classic?.lessons)){
      if(!/^[0-6]$/.test(n)||!object(l))continue;
      const records={};
      for(const [index,result] of rows(l.records))if(/^\d{1,2}$/.test(index)&&typeof result?.correct==='boolean')
        records[index]={correct:result.correct,assisted:!!result.assisted};
      if(!l.done&&!Object.keys(records).length)continue;
      let pos=0;while(Object.hasOwn(records,String(pos)))pos++;
      record('classic',['lessons',n],{done:l.done===true,records,pos,draft:null});
    }
    for(const [key,v] of rows(classic?.mistakes))if(/^e?\d{1,2}\.\d{1,2}$/.test(key)&&Number.isFinite(v?.last))record('classic',['mistakes',key],{last:v.last});
    return found;
  }
  function parseClassic(value){try{return value?JSON.parse(value):null;}catch{return null;}}
  function add(destination,path,value){
    let obj=destination;
    for(const key of path.slice(0,-1)){
      if(!Object.hasOwn(obj,key))obj[key]={};
      if(!object(obj[key]))return false;
      obj=obj[key];
    }
    const key=path.at(-1);
    if(Object.hasOwn(obj,key))return false;
    obj[key]=copy(value);return true;
  }
  function include(list,destination,personal,defaults,free){
    let lessons=parseClassic(destination.classic),oldLessons=parseClassic(personal.classic),updated=false;
    const validClassic=!destination.classic||object(lessons);
    for(const row of list){
      const {part,path,value}=row;
      if(!free(part,path))continue;
      if(part==='classic'){
        if(!validClassic)continue;
        if(at(oldLessons,path)!==undefined||at(lessons,path)!==undefined)continue;
        lessons||={active:0,lessons:{},mistakes:{}};
        if(add(lessons,path,value))updated=true;
      }else{
        if(at(personal.state,path)!==undefined||at(destination.state,path)!==undefined)continue;
        destination.state||=copy(defaults||{version:2,goal:null,words:{},patterns:{},papers:{},writing:{},days:{}});
        if(!add(destination.state,path,value))continue;
        if(path[0]==='patterns'&&path[1]==='profiles'){
          const profile=at(destination.state,path.slice(0,3));
          for(const k of ['sessions','errors','daily'])if(!Object.hasOwn(profile,k))profile[k]={};
        }
        if(path[0]==='patterns'&&path[1]==='drills'){
          const book=at(destination.state,path.slice(0,5));if(!Object.hasOwn(book,'last'))book.last=0;
        }
      }
    }
    if(updated)destination.classic=JSON.stringify(lessons);
    return destination;
  }
  function markerSummary(){
    const value=read(marker);
    return object(value)&&/^[a-f0-9]{30}$/.test(value.owner)?value:null;
  }
  function available(){
    const id=own(),row=markerSummary();
    return !!id&&(!row||row.owner===id&&!row.done)&&source().length>0;
  }
  // A single read/write transaction elects one owner even if two browser tabs confirm simultaneously.
  function ledger(id,finish=false){
    return new Promise((resolve,reject)=>{
      const open=indexedDB.open(marker,1);
      open.onupgradeneeded=()=>open.result.createObjectStore('claim');
      open.onerror=()=>reject(Error('无法访问此设备的认领记录。'));
      open.onsuccess=()=>{
        const db=open.result,tx=db.transaction('claim','readwrite'),s=tx.objectStore('claim'),req=s.get('owner');
        let row;
        req.onsuccess=()=>{
          row=req.result||markerSummary()||{owner:id,done:false};
          if(row.owner===id&&finish)row={owner:id,done:true};
          if(!req.result||finish&&row.owner===id)s.put(row,'owner');
        };
        tx.oncomplete=()=>{db.close();try{localStorage.setItem(marker,JSON.stringify(row));}catch{}resolve(row);};
        tx.onabort=tx.onerror=()=>{db.close();reject(Error('此设备暂时无法保存认领记录。'));};
      };
    });
  }
  const result=(status,message)=>({status,message});
  let active=null;
  async function perform(){
    const id=own(),seen=markerSummary();
    if(!id||seen&&(seen.owner!==id||seen.done))return result('unavailable','这份旧记录已处理。');
    const list=source();
    if(!list.length)return result('empty','没有找到可以补入的旧学习成果。');
    if(!window.confirm('确认这台设备上生日登录之前的学习记录属于你吗？确认后仅可补入当前账号，已有记录优先保留。'))
      return result('cancelled','已保留原记录。');
    try{
      if(own()!==id)return result('unavailable','账号已切换。');
      const row=await ledger(id);
      if(row.owner!==id||row.done)return result('unavailable','这份旧记录已处理。');
      if(own()!==id)return result('retry','请用刚才确认的账号重新登录后继续。');
      await window.ProgressSync.addLegacy((cloud,personal,defaults,free)=>include(list,cloud,personal,defaults,free));
      await ledger(id,true);
      window.dispatchEvent(new Event('fullstop-legacy-updated'));
      return result('merged',window.MemberAppAPI.mode==='device'?'旧学习记录已补入你的本机档案。':'已核对旧学习记录并同步到当前账号。');
    }catch{return result('retry',window.MemberAppAPI.mode==='device'?'未能保存到本机，请检查浏览器能否保存数据后重试。旧记录仍然保留。':'暂未完成。联网后用当前账号再点一次即可继续，旧记录仍留在这台设备。');}
  }
  function claim(){if(!active)active=perform().finally(()=>{active=null;});return active;}
  window.FullStopLegacy=Object.freeze({available,claim});
})();
