(() => {
  'use strict';
  const packs = window.FULLSTOP_VOICE_INDEX;
  const cacheName = 'fullstop-voice-v3:' + new URL('.', location.href).pathname;
  const recent = new Map(), pending = new Map();
  let downloading = false, cancelled = false, status = '';
  const totalMB = Math.ceil(packs.reduce((n, p) => n + p[3], 0) / 1000000);

  async function getPack(path) {
    const tag = document.getElementById(path);
    if (tag) return JSON.parse(tag.textContent);
    const url = new URL(path, location.href).href;
    const cache = window.caches ? await caches.open(cacheName).catch(() => null) : null;
    const saved = cache && await cache.match(url);
    if (saved) return saved.json();
    const received = await fetch(url, {cache:'force-cache'});
    if (!received.ok) throw Error('发音文件未下载');
    const clone = received.clone();
    const result = await received.json();
    if (cache) await cache.put(url, clone).catch(() => {});
    return result;
  }
  async function get(word) {
    if (window.WORD_AUDIO?.[word]) return window.WORD_AUDIO[word];
    const pack = packs.find(p => word >= p[0] && word <= p[1]);
    if (!pack) return '';
    const path = pack[2];
    if (!recent.has(path)) {
      if (!pending.has(path)) pending.set(path, getPack(path).finally(() => pending.delete(path)));
      const contents = await pending.get(path);
      if (recent.size >= 3) recent.delete(recent.keys().next().value);
      recent.set(path, contents);
    }
    const data = recent.get(path)[word];
    return data ? 'data:audio/mpeg;base64,' + data : '';
  }
  function controls() {
    if (window.FULLSTOP_DESKTOP) return '<p class="meta">全部词卡发音已随桌面文件保存，断网也能听。</p>';
    return '<p class="meta">点单词就能听。也可以连接 Wi-Fi，一次保存全部发音，约 '+totalMB+' MB。</p>'+
      '<button type="button" class="secondary" data-save-voice>'+(downloading?'暂停下载':'保存全部发音')+'</button>'+
      '<p class="meta" role="status" data-save-voice-status>'+status+'</p>';
  }
  function update(message) {
    status=message;
    const out=document.querySelector('[data-save-voice-status]'),btn=document.querySelector('[data-save-voice]');
    if(out)out.textContent=message;
    if(btn)btn.textContent=downloading?'暂停下载':'保存全部发音';
  }
  document.addEventListener('click',async e=>{
    if(!e.target.closest('[data-save-voice]'))return;
    if(downloading){cancelled=true;return;}
    downloading=true;cancelled=false;
    let completed=0;
    try {
      const cache=await caches.open(cacheName);
      for(const pack of packs){
        if(cancelled)break;
        update('已保存 '+completed+' / '+packs.length+' 个发音包');
        const url=new URL(pack[2],location.href).href;
        if(!(await cache.match(url))) {
          const res=await fetch(url,{cache:'force-cache'});
          if(!res.ok)throw Error();
          const buf=await res.clone().arrayBuffer();
          if(buf.byteLength!==pack[3])throw Error();
          await cache.put(url,res);
        }
        completed++;
      }
      downloading=false;
      update(completed===packs.length?'全部发音已保存，这台设备断网也可以听。':'已暂停。再次点击可从已保存的位置继续。');
    } catch {downloading=false;update('保存到第 '+completed+' 包。请检查网络、浏览器存储权限和剩余空间，再点击继续。');}
  });
  window.FullStopPronunciation={get,controls};
})();
