(() => {
  'use strict';
  const packs=window.FULLSTOP_VOICE_INDEX;
  const cacheName='fullstop-voice-v3:'+new URL('.',location.href).pathname;
  const recentPacks=new Map(), recentWords=new Map(), wordRequests=new Map(), fullRequests=new Map();
  const cacheReads=new Map(), cacheWrites=new Map(), bulkRequests=new Map(), probes=new Map(), modes=new Map(), offsets=new Map();
  const wordBudget=6500,rangeBudget=3500,bulkBudget=90000;
  let sortedWords=null, downloading=false, cancelled=false, status='', bulkController=null;
  const totalMB=Math.ceil(packs.reduce((n,p)=>n+p[3],0)/1000000);
  const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
  const absolute=path=>new URL(path,location.href).href;
  const asAudio=base64=>base64?'data:audio/mpeg;base64,'+base64:'';
  const asciiJSON=value=>JSON.stringify(value).replace(/[\u007f-\uffff]/g,char=>'\\u'+char.charCodeAt(0).toString(16).padStart(4,'0'));
  const wordUrl=(pack,word)=>absolute('__fullstop_voice__/'+pack[5]+'/'+encodeURIComponent(word));

  function remember(map,key,value,limit){
    map.delete(key);map.set(key,value);
    if(map.size>limit)map.delete(map.keys().next().value);
    return value;
  }
  function once(map,key,fn){
    if(!map.has(key))map.set(key,Promise.resolve().then(fn).finally(()=>map.delete(key)));
    return map.get(key);
  }
  function before(deadline,fn,onTimeout){
    const left=deadline-Date.now();if(left<=0)return Promise.reject(Error('发音请求超时'));
    let timer;
    const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{onTimeout?.();reject(Error('发音请求超时'));},left);});
    return Promise.race([Promise.resolve().then(fn),timeout]).finally(()=>clearTimeout(timer));
  }
  async function network(url,options,deadline,reader,bulk=false){
    const controller=new AbortController();
    if(bulk)bulkController=controller;
    try{
      return await before(deadline,async()=>{
        const res=await fetch(url,{...options,signal:controller.signal});
        return reader(res);
      },()=>controller.abort());
    }finally{if(bulk&&bulkController===controller)bulkController=null;}
  }
  async function storage(){try{return await before(Date.now()+900,()=>window.caches?.open(cacheName))||null;}catch{return null;}}
  async function match(cache,url){try{return cache?await before(Date.now()+900,()=>cache.match(url)):null;}catch{return null;}}
  async function put(cache,url,body,type){
    if(!cache)return false;
    return once(cacheWrites,url,async()=>{
      try{
        await before(Date.now()+6000,()=>cache.put(url,new Response(body,{headers:{'Content-Type':type}})));
        return true;
      }catch{return false;}
    });
  }
  function validAudio(value,length){
    if(typeof value!=='string'||!value.length||(length && value.length!==length)||value.length%128!==0||!/^\/\/[MN][A-Za-z0-9+/]+$/.test(value))return false;
    const head=atob(value.slice(0,4));
    return head.charCodeAt(0)===255 && head.charCodeAt(1)===243;
  }
  function rangesFor(pack){
    const path=pack[2];
    if(offsets.has(path))return offsets.get(path);
    // A previous index still supports whole dictionaries during an app/SW upgrade.
    if(!pack[4]||!pack[5]||!Array.isArray(window.WORD_LIBRARY)||!window.WORD_AUDIO)return null;
    let result=null;
    try{
      sortedWords||=[...new Set(window.WORD_LIBRARY.map(card=>card.id).filter(w=>typeof w==='string'&&!own(window.WORD_AUDIO,w)))].sort();
      let lo=0,hi=sortedWords.length;
      while(lo<hi){const mid=(lo+hi)>>>1;if(sortedWords[mid]<pack[0])lo=mid+1;else hi=mid;}
      const units=atob(pack[4]),map=new Map();let position=1;
      for(let i=0;i<units.length;i++){
        const word=sortedWords[lo+i],length=units.charCodeAt(i)*128;
        if(typeof word!=='string'||!length||word>pack[1])return null;
        // Fetch the key, its quotes and the value together, excluding the adjacent comma/braces.
        const end=position+asciiJSON(word).length+3+length-1;
        map.set(word,{start:position,end,length});position=end+2;
      }
      if(sortedWords[lo]===pack[0]&&sortedWords[lo+units.length-1]===pack[1]&&position===pack[3])result=map;
    }catch{/* Use a complete pack if a mismatched index or dictionary is installed. */}
    offsets.set(path,result);return result;
  }
  function parsePack(raw,pack){
    if(raw.length!==pack[3])throw Error('发音包长度不符');
    const values=JSON.parse(raw),keys=Object.keys(values);
    if(keys[0]!==pack[0]||keys[keys.length-1]!==pack[1]||!keys.every(key=>validAudio(values[key])))throw Error('发音包内容不完整');
    return values;
  }
  async function cachedPack(pack,cache){
    const path=pack[2];
    if(recentPacks.has(path))return recentPacks.get(path);
    if(!cache)return null;
    return once(cacheReads,path,async()=>{
      const response=await match(cache,absolute(path));if(!response||response.status!==200)return null;
      try{return remember(recentPacks,path,parsePack(await before(Date.now()+1400,()=>response.text()),pack),3);}catch{return null;}
    });
  }
  async function acceptFull(response,pack,cache){
    if(response.status!==200)throw Error('未能取得完整发音包');
    const raw=await response.text(),values=parsePack(raw,pack);
    remember(recentPacks,pack[2],values,3);
    void put(cache,absolute(pack[2]),raw,'application/json');
    return values;
  }
  function getFull(pack,cache,deadline,bulk=false){
    return once(bulk?bulkRequests:fullRequests,pack[2],async()=>{
      const cached=await cachedPack(pack,cache);if(cached)return cached;
      return network(absolute(pack[2]),{cache:'force-cache'},deadline,res=>acceptFull(res,pack,cache),bulk);
    });
  }
  function discard(response){if(response.body)response.body.cancel().catch(()=>{});}
  async function getRange(pack,word,r,cache,deadline){
    const path=pack[2],url=absolute(path);
    let wholeOnly=false;
    try{
      return await network(url,{headers:{Range:'bytes='+r.start+'-'+r.end},cache:'no-store'},Math.min(deadline,Date.now()+rangeBudget),async res=>{
      if(res.status===200){
        const existing=fullRequests.get(path);if(existing)discard(res);
        const dict=existing?await existing:await acceptFull(res,pack,cache);
        modes.set(path,'full');return dict[word]||'';
      }
      const range=/^bytes\s+(\d+)-(\d+)\/(\d+)$/i.exec(res.headers.get('Content-Range')||'');
      const encoding=(res.headers.get('Content-Encoding')||'identity').toLowerCase();
      if(res.status!==206||encoding!=='identity'||!range||Number(range[1])!==r.start||Number(range[2])!==r.end||Number(range[3])!==pack[3]){
        wholeOnly=res.status===206||res.status===416;
        discard(res);throw Error('服务器未返回原始字节区间');
      }
      const raw=await res.text();
      if(raw.length!==r.end-r.start+1)throw Error('发音片段长度不符');
      const entry=JSON.parse('{'+raw+'}');
      if(Object.keys(entry).length!==1||!own(entry,word)||!validAudio(entry[word],r.length))throw Error('词条校验失败');
      modes.set(path,'range');remember(recentWords,word,entry[word],48);
      void put(cache,wordUrl(pack,word),entry[word],'text/plain');
      return entry[word];
      });
    }catch{
      // Caches and proxies may provide compressed ranges or malformed/truncated partial bodies.
      // Only a validated, complete 200 response can be saved under the whole-pack URL.
      const dict=await getFull(pack,cache,deadline);
      if(wholeOnly)modes.set(path,'full');
      return dict[word]||'';
    }
  }
  async function loadWord(pack,word,deadline){
    const path=pack[2],embedded=document.getElementById(path);
    if(embedded){
      const dict=recentPacks.get(path)||remember(recentPacks,path,JSON.parse(embedded.textContent),3);
      return dict[word]||'';
    }
    if(recentPacks.has(path))return recentPacks.get(path)[word]||'';
    if(recentWords.has(word))return recentWords.get(word);
    const cache=await storage(),cached=await cachedPack(pack,cache);
    if(cached)return cached[word]||'';
    const rangeIndex=rangesFor(pack),r=rangeIndex?.get(word);
    if(rangeIndex&&!r)return '';
    if(!r)return (await getFull(pack,cache,deadline))[word]||'';
    const saved=await match(cache,wordUrl(pack,word));
    if(saved){try{const value=await before(Math.min(deadline,Date.now()+1200),()=>saved.text());if(validAudio(value,r.length))return remember(recentWords,word,value,48);}catch{/* Retry the network. */}}
    if(fullRequests.has(path))return (await fullRequests.get(path))[word]||'';
    if(probes.has(path)){
      await probes.get(path);
      if(recentPacks.has(path))return recentPacks.get(path)[word]||'';
    }
    if(modes.get(path)==='full')return (await getFull(pack,cache,deadline))[word]||'';
    if(modes.get(path)==='range')return getRange(pack,word,r,cache,deadline);
    // Probe once per dictionary, so a host ignoring ranges does not download the same full pack for every simultaneous tap.
    return once(probes,path,()=>getRange(pack,word,r,cache,deadline));
  }
  async function get(word){
    if(typeof word!=='string')return '';
    if(window.WORD_AUDIO&&own(window.WORD_AUDIO,word))return window.WORD_AUDIO[word];
    const pack=packs.find(p=>word>=p[0]&&word<=p[1]);
    if(!pack)return '';
    const deadline=Date.now()+wordBudget;
    const value=await once(wordRequests,word,()=>before(deadline,()=>loadWord(pack,word,deadline)));
    return asAudio(value);
  }
  function controls(){
    if(window.FULLSTOP_DESKTOP)return '<p class="meta">全部词卡发音已随桌面文件保存，断网也能听。</p>';
    return '<p class="meta">点单词就能听。也可以连接 Wi-Fi，一次保存全部发音，约 '+totalMB+' MB。</p>'+
      '<button type="button" class="secondary" data-save-voice>'+(downloading?'暂停下载':'保存全部发音')+'</button>'+
      '<p class="meta" role="status" data-save-voice-status>'+status+'</p>';
  }
  function update(message){
    status=message;
    const out=document.querySelector('[data-save-voice-status]'),btn=document.querySelector('[data-save-voice]');
    if(out)out.textContent=message;
    if(btn)btn.textContent=downloading?'暂停下载':'保存全部发音';
  }
  document.addEventListener('click',async event=>{
    if(!event.target.closest('[data-save-voice]'))return;
    if(downloading){cancelled=true;bulkController?.abort();return;}
    downloading=true;cancelled=false;let completed=0;
    try{
      const cache=await storage();if(!cache)throw Error('本机存储不可用');
      for(const pack of packs){
        if(cancelled)break;
        update('已保存 '+completed+' / '+packs.length+' 个发音包');
        const url=absolute(pack[2]);
        const saved=await match(cache,url);
        let valid=false;
        if(saved){try{parsePack(await before(Date.now()+6000,()=>saved.text()),pack);valid=true;}catch{/* Replace an unreadable entry. */}}
        if(!valid){
          const dict=await getFull(pack,cache,Date.now()+bulkBudget,true);
          const raw=asciiJSON(dict);
          if(raw.length!==pack[3]||!await put(cache,url,raw,'application/json'))throw Error('发音包未能保存');
        }
        completed++;
      }
      downloading=false;
      update(completed===packs.length?'全部发音已保存，这台设备断网也可以听。':'已暂停。再次点击可从已保存的位置继续。');
    }catch{downloading=false;update(cancelled?'已暂停。再次点击可从已保存的位置继续。':'保存到第 '+completed+' 包。请检查网络、浏览器存储权限和剩余空间，再点击继续。');}
  });
  window.FullStopPronunciation={get,controls};
})();
