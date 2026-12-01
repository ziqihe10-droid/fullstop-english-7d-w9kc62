/* This worker caches the public sign-in page. Member documents and API responses go directly to the service. */
const scope=self.registration.scope, prefix='fullstop:'+new URL(scope).pathname+':';
const gateCache=prefix+'member-gate-6',appCache=prefix+'device-app-6',legacyAssets=prefix+'academy-20261130-voice4';
const assetVersion='device6',protocol='fullstop-member-gate-6';
const url=name=>new URL(name,scope).href;
const navigation=new Set(['index.html','study.html','exam.html'].map(url));
const gateFiles=new Set(['device-enrollment.js','member-app-gate.js','member-app-api.js','member-app-gate.css'].map(url));
// Fixed public program files only. The purchased library, encrypted books and
// every account/API response take the ordinary network or enrolled-device path.
const publicScripts=['course','exam','member-papers/entry-progress','progress-sync','member-app-legacy','app','words','lexicon','word-audio','voice-index','voice-player','patterns','grammar-bank','academy','words-ui','patterns-ui','grammar-ui','device-paper-library','private-papers','paper-text','paper-dictionary','paper-sections','papers-ui','writing','offline-practice','settings','course-player','overview','paper-reader'];
const publicStyles=['style','academy','words','patterns','papers','paper-reader','paper-sections','paper-dictionary','course-player','settings','overview'];
const appFiles=new Set([...publicScripts.map(n=>n+'.js'),...publicStyles.map(n=>n+'.css')].map(url));
const immutableAudio=new Set(Array.from({length:7},(_,i)=>url('audio/day-'+(i+1)+'.mp3')));
const revisedFiles=new Map([[url('course-player.js'),'courses4'],[url('device-paper-library.js'),'library5'],[url('member-app-api.js'),'library5']]);
const currentURL=address=>address+'?v='+(revisedFiles.get(address)||assetVersion);
async function refreshOfflineFiles(){
  const cacheKeys=await caches.keys();
  const previousAppCache=['device-app-5','device-app-4','device-app-3','device-app-2','device-app-1'].map(name=>prefix+name).find(name=>cacheKeys.includes(name));
  if(!previousAppCache)return;
  const previous=await caches.open(previousAppCache),next=await caches.open(appCache);
  const remaining=[...appFiles];
  async function refresh(){
    while(remaining.length){
      const address=remaining.pop(),saved=await previous.match(address);
      if(!saved)continue;
      const headers={};
      const etag=saved.headers.get('ETag'),modified=saved.headers.get('Last-Modified');
      if(etag)headers['If-None-Match']=etag;
      else if(modified)headers['If-Modified-Since']=modified;
      const result=await fetch(currentURL(address),{cache:'no-store',headers});
      if(result.status===304)await next.put(address,saved);
      else if(result.ok)await next.put(address,result);
      else throw Error('Public study files could not be updated');
    }
  }
  // Retire the previous cache only once every previously downloaded module is
  // available in this release. Validators avoid another transfer for unchanged files.
  await Promise.all(Array.from({length:4},refresh));
}
self.addEventListener('message',event=>{
  if([protocol,'fullstop-member-gate-5','fullstop-member-gate-4','fullstop-member-gate-3','fullstop-member-gate-2'].includes(event.data))event.ports[0]?.postMessage(event.data);
  if(event.data==='fullstop-opened-device-app')event.waitUntil((async()=>{
    const cache=await caches.open(appCache);
    await Promise.all([...appFiles].filter(address=>!address.endsWith('/paper-reader.js')).map(async address=>{
      if(await cache.match(address))return;
      try {
        const response=await fetch(currentURL(address),{cache:'force-cache'});
        if(response.ok)await cache.put(address,response);
      }catch{}
    }));
  })());
});
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(gateCache);
    await Promise.all([...navigation,...gateFiles].map(async address=>{
      const response=await fetch(currentURL(address),{cache:'reload'});
      if(!response.ok)throw Error('Sign-in page unavailable');
      if(navigation.has(address)&&!(await response.clone().text()).includes('member-app-gate.js?v='+assetVersion))throw Error('Previous entry page');
      await cache.put(address,response);
    }));
    await refreshOfflineFiles();
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==gateCache&&k!==appCache&&k!==legacyAssets).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const key=new URL(event.request.url);key.search='';key.hash='';
  const address=key.href===scope?url('index.html'):key.href;
  if(navigation.has(address)||gateFiles.has(address)){
    event.respondWith((async()=>{
      const cache=await caches.open(gateCache);
      // The cached page is a birthday gate even without connectivity.
      const cached=await cache.match(address);
      return cached||fetch(event.request);
    })());return;
  }
  if(appFiles.has(address)){
    event.respondWith((async()=>{
      const cache=await caches.open(appCache);
      const old=await cache.match(address);if(old)return old;
      // Older tabs can still request an earlier version while this worker is active.
      const res=await fetch(currentURL(address));
      if(res.ok)await cache.put(address,res.clone()).catch(()=>{});
      return res;
    })());return;
  }
  if(immutableAudio.has(address)){
    event.respondWith((async()=>{
      const cache=await caches.open(legacyAssets);
      const cached=await cache.match(address);
      if(!cached)return fetch(event.request);
      const range=event.request.headers.get('Range');
      if(range)return readAudioRange(cached,range);
      return cached;
    })());
  }
});

async function readAudioRange(cached, range) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return cached;
  const audio = await cached.arrayBuffer();
  const start = match[1] ? Number(match[1]) : Math.max(0, audio.byteLength - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), audio.byteLength - 1) : audio.byteLength - 1;
  if (start > end || start >= audio.byteLength) {
    return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + audio.byteLength } });
  }
  return new Response(audio.slice(start, end + 1), {
    status: 206,
    headers: {
      "Accept-Ranges": "bytes",
      "Content-Type": "audio/mpeg",
      "Content-Length": String(end - start + 1),
      "Content-Range": "bytes " + start + "-" + end + "/" + audio.byteLength
    }
  });
}
