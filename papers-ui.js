(() => {
  'use strict';
  const S = window.Study;
  const papers = window.PAPER_LIBRARY;
  const tracks = {cet4:'大学英语四级', cet6:'大学英语六级', hubei:'湖北普通专升本'};
  const types = {past:'往年真题', sample:'样题', guide:'考试要求'};
  const esc = value => S.esc(String(value ?? ''));
  let filters = {track:'', type:''};
  let active = '';
  let tickId = 0;
  let dbPromise;
  const assets = new Map();
  let mediaVisit = 0;
  function memory() {
    const m = S.state.papers ||= {};
    m.records ||= {};
    return m;
  }
  function book(paper) {
    const records = memory().records;
    const r=records[paper.id] ||= {tasks:{}, answers:{}, notes:'', mistake:'', graded:false, total:0, since:0, dates:[]};
    if(r.finished && r.finished!==S.today()) {
      (r.history ||= []).push({date:r.finished,answers:{...r.answers},notes:r.notes,mistake:r.mistake,total:r.total});
      Object.assign(r,{tasks:{},answers:{},notes:'',mistake:'',graded:false,total:0,since:0,finished:''});
      S.save();
    }
    return r;
  }
  function todayPaper() {
    const m = memory();
    const date = S.today(), track = S.state.goal?.track;
    if (m.daily?.date !== date) m.daily = {date, ids:{}};
    const key = tracks[track] ? track : 'cet4';
    let paper = papers.find(p => p.id === m.daily.ids[key]);
    if (!paper) {
      const pool = papers.filter(p => p.type === 'past' && p.track === key);
      // Prefer an unused paper with a local answer card, then the least recently practised.
      pool.sort((a,b) => {
        const ad = m.records[a.id]?.dates?.slice(-1)[0] || '';
        const bd = m.records[b.id]?.dates?.slice(-1)[0] || '';
        return ad.localeCompare(bd) || Number(Boolean(b.checks)) - Number(Boolean(a.checks));
      });
      paper = pool[0];
      if (paper) { m.daily.ids[key] = paper.id; S.save(); }
    }
    return paper;
  }
  function notice(text) {
    const box = document.querySelector('[data-paper-notice]');
    if (box) box.textContent = text;
  }
  function external(url, label, cls='secondary', download) {
    if (!url) return '';
    return '<a class="'+cls+'" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer"'
      +(download?' download="'+esc(download)+'"':'')+'>'+esc(label)+'</a>';
  }
  function button(act, label, cls='secondary') {
    return '<button type="button" class="'+cls+'" data-paper-action="'+act+'">'+esc(label)+'</button>';
  }
  function tagged(text) {return '<span class="paper-tag">'+esc(text)+'</span>';}
  function offlinePractice(){
    return '<div class="paper-offline">'+S.link('offline','做离线应试练习','secondary')+'<p class="meta">原创替代练习，无需原卷，单独记录进度。</p></div>';
  }
  function filtersFor(label, kind, options) {
    return '<label class="field">'+label+'<select data-paper-filter="'+kind+'"><option value="">全部</option>'+
      Object.entries(options).map(([id,name])=>'<option value="'+id+'"'+(filters[kind]===id?' selected':'')+'>'+name+'</option>').join('')+'</select></label>';
  }
  function list() {
    const selected = papers.filter(p=>(!filters.track || filters.track===p.track)&&(!filters.type || filters.type===p.type));
    return '<p class="meta" aria-live="polite">'+selected.length+' 份资料</p>'+
      (selected.length?'<div class="catalog">'+selected.map(p=>{
        const practiced=memory().records[p.id]?.dates?.length;
        return '<a class="entry paper-entry" href="#/papers/'+p.id+'"><span><small>'+esc(p.session)+' · '+esc(types[p.type])+'</small><strong>'+
          esc(p.title)+'</strong><small>'+esc(p.format)+'</small></span><span class="meta">'+(practiced?'已练':'查看')+'</span></a>';
      }).join('')+'</div>':'<p class="empty">这组筛选暂时没有资料。切换到“往年真题”或“考试要求”即可继续。</p>');
  }
  function catalog() {
    active = '';
    const today = todayPaper();
    S.view({title:'真题练习室',kicker:'考试练习',back:'today',body:
      '<div class="stack papers">'+(today?'<section class="card"><p class="eyebrow">今日选卷</p><h2>'+esc(today.title)+'</h2><p class="meta">'+esc(today.session)+' · '+esc(today.skills.join(' / '))+' · 建议 '+today.minutes+' 分钟</p>'+
        S.link('papers/today',book(today).dates.includes(S.today())?'查看今日练习':'开始今日练习','primary')+'</section>':'')+
      '<section class="stack"><div class="grid2">'+filtersFor('考试','track',tracks)+filtersFor('资料类型','type',types)+'</div>'+
      '<div data-paper-list>'+list()+'</div></section>'+offlinePractice()+'</div>'});
  }
  function duration(rec) {
    const ms = (rec.total || 0) + (rec.since ? Math.max(0, Date.now()-rec.since) : 0);
    const seconds = Math.floor(ms/1000);
    return Math.floor(seconds/60).toString().padStart(2,'0') + ':' + (seconds%60).toString().padStart(2,'0');
  }
  function pause(rec) {
    if (!rec.since) return;
    rec.total = (rec.total||0) + Math.max(0, Date.now()-rec.since);
    rec.since = 0;
  }
  function stopClock() {
    clearInterval(tickId);
    if (!active) return;
    const rec=memory().records[active];
    if (rec?.since) {pause(rec);S.save();}
  }
  function syncClock(rec) {
    clearInterval(tickId);
    const label=document.querySelector('[data-paper-clock]');
    const btn=document.querySelector('[data-paper-action="timer"]');
    if (!label || !btn) return;
    label.textContent=duration(rec);
    btn.textContent=rec.since?'暂停计时':rec.total?'继续计时':'开始计时';
    if(rec.since) tickId=setInterval(()=>{if(label.isConnected) label.textContent=duration(rec); else stopClock();},500);
  }
  function marked(p,rec) {
    const count = p.checks.filter(q=>rec.answers[q.number]===q.answer).length;
    return '<h3>答对 '+count+' / '+p.checks.length+' 题</h3>'+
      p.checks.map(q=>'<p class="paper-explain"><strong>第 '+q.number+' 题 · '+(rec.answers[q.number]===q.answer?'答对了':'你选 '+esc(rec.answers[q.number])+'，参考 '+q.answer)+'</strong>'+esc(q.why)+'</p>').join('');
  }
  function checkCard(p,rec) {
    if (!p.checks?.length) return '';
    return '<section class="card stack"><div><h2>按原卷题号作答</h2><p class="meta">在原卷阅读题干与选项，回来选字母。只批改以下 '+p.checks.length+' 题。</p></div>'+
      p.checks.map(q=>'<fieldset class="paper-q"><legend>第 '+q.number+' 题</legend><div class="paper-choices">'+
        ['A','B','C','D'].map(opt=>'<label><input type="radio" name="paper-q-'+q.number+'" data-paper-q="'+q.number+'" value="'+opt+'"'+
          (rec.answers[q.number]===opt?' checked':'')+'><span>'+opt+'</span></label>').join('')+'</div></fieldset>').join('')+
      button('grade','核对这 '+p.checks.length+' 题')+
      '<div data-paper-feedback aria-live="polite" tabindex="-1">'+(rec.graded?marked(p,rec):'')+'</div></section>';
  }
  function attachmentSection() {
    return '<details class="card paper-import"><summary>用我自己的试卷或听力</summary><p class="meta">选取已有文件可保存在本机；离线也能使用。外部学校网址需要联网。</p>'+
      '<label class="field">导入试卷 PDF<input type="file" accept=".pdf,application/pdf" data-paper-upload="pdf"></label>'+
      '<label class="field">导入听力文件<input type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac" data-paper-upload="audio"></label>'+
      '<p role="status" data-paper-file-status></p><div data-paper-files></div></details>';
  }
  function archiveView(r) {
    if(!r.history?.length)return '';
    return '<details class="card paper-import"><summary>以前的练习记录（'+r.history.length+'）</summary>'+
      r.history.slice().reverse().map(attempt=>'<div class="paper-explain"><strong>'+esc(attempt.date)+' · '+duration(attempt)+'</strong>'+
        esc(Object.entries(attempt.answers).map(([n,a])=>n+'. '+a).join('　'))+
        (attempt.notes?'<p>'+esc(attempt.notes)+'</p>':'')+(attempt.mistake?'<p>'+esc(attempt.mistake)+'</p>':'')+'</div>').join('')+'</details>';
  }
  function detail(p) {
    active=p.id;
    const r=book(p);
    const today=todayPaper()?.id===p.id;
    const done=r.dates.includes(S.today());
    const offline=navigator.onLine===false;
    const audioZip = p.audioUrl?.endsWith('.zip');
    const pdfUrl=/\.pdf(?:$|[?#])/i.test(p.url);
    const body='<div class="stack papers" data-paper-current="'+p.id+'"><nav class="paper-nav" aria-label="练习页定位">'+button('goto-source','查看原卷')+button('goto-answers','作答与笔记')+'</nav>'+
      '<div class="paper-workbench"><aside class="stack paper-left" aria-label="原卷与资料" tabindex="-1" data-paper-anchor="source"><section class="card stack"><div class="paper-tags">'+tagged(p.session)+tagged(types[p.type])+tagged(p.skills.join(' / '))+'</div>'+
      '<p>'+esc(p.note)+'</p><div class="actions">'+(pdfUrl?button('open-reader','在本页看 PDF','primary'):'')+external(p.url,pdfUrl?'在新窗口打开原卷':'打开原站试题',pdfUrl?'secondary':'primary')+
      external(p.answerUrl,p.answerUrl===p.url?'原站核对答案':'查看配套解析')+external(p.audioUrl,audioZip?'下载听力 ZIP':'播放配套录音')+'</div>'+
      '<p class="meta">'+external(p.sourceUrl||p.url,p.source,'paper-source')+' · '+esc(p.format)+'</p>'+
      '<p class="meta">'+(p.answerUrl?'配套答案可查':p.checks?'本站提供部分逐题解析':'未附配套答案')+' · '+(p.audioUrl?(audioZip?'附听力压缩包':'附配套音频'):p.type==='guide'?'无需音频':'此条未单列听力音频')+'</p>'+
      (p.brief?'<details class="paper-import"><summary>查看离线导读</summary><ul>'+p.brief.map(item=>'<li>'+esc(item)+'</li>').join('')+'</ul></details>':'')+
      (offline?'<p class="paper-status">当前离线，可以继续使用已导入的试卷和本地答题卡。</p>':'')+
      '<div class="paper-reader" data-paper-reader></div></section>'+attachmentSection()+offlinePractice()+'</aside>'+
      '<div class="stack paper-right" tabindex="-1" data-paper-anchor="answers"><section class="card stack"><div class="split"><div><h2>本次练习</h2><p class="meta">建议 '+p.minutes+' 分钟 · 可中途暂停</p></div><span class="paper-clock" data-paper-clock>'+duration(r)+'</span></div>'+
      '<div class="actions">'+button('timer',r.since?'暂停计时':r.total?'继续计时':'开始计时')+'</div>'+
      '<div class="paper-tasks">'+p.tasks.map((t,i)=>'<label><input type="checkbox" data-paper-step="'+i+'"'+(r.tasks[i]?' checked':'')+'><span>'+esc(t)+'</span></label>').join('')+'</div></section>'+
      checkCard(p,r)+'<section class="card stack"><h2>我的作答与复盘</h2>'+
      '<label class="field">答案草稿<textarea rows="3" data-paper-note="notes" placeholder="写题号和答案，或者写下你的译句">'+esc(r.notes)+'</textarea></label>'+
      '<label class="field">这次想记住什么<textarea rows="2" data-paper-note="mistake" placeholder="例如：我看漏了表示转折的 but">'+esc(r.mistake)+'</textarea></label>'+
      '<small class="meta">输入时自动保存在当前设备。</small></section>'+archiveView(r)+
      '<div class="actions">'+button('done',done?'今日已记录':'记录本次练习','primary')+S.link('papers','返回选卷','secondary')+'</div>'+
      '<p class="paper-status" role="status" data-paper-notice>'+(done?'今日练习已保存。':today?'完成今日练习后会记入今日计划。':'')+'</p></div></div></div>';
    S.view({title:p.title,kicker:p.session+' · '+types[p.type],back:'papers',body,wide:true});
    syncClock(r);
  }
  function db() {
    if (!window.indexedDB) return Promise.reject(new Error('浏览器未提供本地文件存储。'));
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve,reject)=>{
      const req=indexedDB.open('fullstop-paper-files-v1',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('files');
      req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();dbPromise=null;};resolve(req.result);};
      req.onerror=()=>{dbPromise=null;reject(req.error);};
      req.onblocked=()=>{dbPromise=null;reject(new Error('请关闭其他学习窗口后重试。'));};
    });
    return dbPromise;
  }
  async function localFile(key, payload) {
    const database=await db();
    return new Promise((resolve,reject)=>{
      const tx=database.transaction('files',payload===undefined?'readonly':'readwrite');
      const store=tx.objectStore('files');
      const req=payload===undefined?store.get(key):payload===null?store.delete(key):store.put(payload,key);
      let result;
      req.onsuccess=()=>{result=req.result;};
      tx.oncomplete=()=>resolve(result);
      tx.onerror=tx.onabort=()=>reject(tx.error||new Error('本机文件保存失败。'));
    });
  }
  async function showFiles(p) {
    const panel=document.querySelector('[data-paper-files]');
    if(!panel) return;
    const visit=++mediaVisit;
    try{
      const blocks=await Promise.all(['pdf','audio'].map(async kind=>{
        const key=p.id+'-'+kind;
        let a=assets.get(key);
        if(!a){const item=await localFile(key); if(!item) return ''; a={name:item.name,url:URL.createObjectURL(item.blob)};assets.set(key,a);}
        return '<div class="paper-local"><p><strong>'+esc(kind==='pdf'?'本地试卷':'本地听力')+'</strong> · '+esc(a.name)+'</p>'+
          (kind==='pdf'?'<object title="本地试卷预览" type="application/pdf" data="'+esc(a.url)+'"></object>'+
            '<div class="actions">'+external(a.url,'单独打开 PDF')+external(a.url,'保存 PDF 副本','secondary',a.name)+'</div>':
            '<audio aria-label="本机导入的听力" controls preload="metadata" src="'+esc(a.url)+'"></audio>')+
            '<button type="button" class="quiet" data-paper-remove="'+kind+'">移除本机'+(kind==='pdf'?'试卷':'听力')+'副本</button></div>';
      }));
      if(visit===mediaVisit && panel.isConnected) panel.innerHTML=blocks.join('');
    }catch{if(panel.isConnected) panel.textContent='此浏览器暂时无法读取本地文件。可以用设备上的阅读器打开原卷，再回来答题。';}
  }
  async function removeFile(p,kind) {
    if(!['audio','pdf'].includes(kind))return;
    const key=p.id+'-'+kind;
    const status=document.querySelector('[data-paper-file-status]');
    if(!window.confirm('从本软件移除这份本地副本？设备上原先选取的文件仍可使用。'))return;
    try {
      await localFile(key,null);
      if(assets.has(key))URL.revokeObjectURL(assets.get(key).url);
      assets.delete(key);
      if(status?.isConnected){status.textContent='已移除本地副本。';await showFiles(p);}
    } catch {if(status?.isConnected)status.textContent='移除失败，请重新打开本页再试。';}
  }
  async function importFile(input,p) {
    const file=input.files?.[0], kind=input.dataset.paperUpload;
    if(!file) return;
    const status=document.querySelector('[data-paper-file-status]');
    if(!status)return;
    status.textContent='正在保存到本机…';
    try {
      let blob=file;
      if(kind==='pdf') {
        if(!new TextDecoder('latin1').decode(await file.slice(0,1024).arrayBuffer()).includes('%PDF-')) throw new Error('请选择 PDF 格式的试卷。');
        blob=file.slice(0,file.size,'application/pdf');
      } else if(!file.type.startsWith('audio/')&&!/\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(file.name)) throw new Error('请选择 MP3、M4A、WAV 等音频文件。');
      if(!file.size)throw new Error('所选文件是空的。');
      const key=p.id+'-'+kind;
      await localFile(key,{name:file.name,blob});
      if(assets.has(key))URL.revokeObjectURL(assets.get(key).url);
      assets.delete(key);
      if(status.isConnected){status.textContent='已保存到本机，可以离线使用。';await showFiles(p);}
    } catch(error) {
      if(status.isConnected)status.textContent=error.name==='QuotaExceededError'?'本机存储空间不足，文件尚未保存。':error.message||'保存失败，请重试。';
    } finally {input.value='';}
  }
  function current() {
    const node=document.querySelector('[data-paper-current]');
    return node ? papers.find(p=>p.id===node.dataset.paperCurrent) : null;
  }
  document.addEventListener('toggle',event=>{
    if(event.target.matches?.('.paper-import')&&event.target.open){const p=current();if(p)showFiles(p);}
  },true);
  document.addEventListener('input',event=>{
    const key=event.target.dataset.paperNote;
    const p=current();
    if(p && (key==='notes'||key==='mistake')){book(p)[key]=event.target.value;S.save();}
  });
  document.addEventListener('change',event=>{
    const el=event.target, f=el.dataset.paperFilter;
    if(f==='track'||f==='type'){filters[f]=el.value; const listEl=document.querySelector('[data-paper-list]');if(listEl)listEl.innerHTML=list();return;}
    const p=current(); if(!p)return;
    const r=book(p);
    if(el.dataset.paperStep!==undefined){r.tasks[el.dataset.paperStep]=el.checked;S.save();}
    if(el.dataset.paperQ){r.answers[el.dataset.paperQ]=el.value;r.graded=false;S.save();const out=document.querySelector('[data-paper-feedback]');if(out)out.textContent='';}
    if(el.dataset.paperUpload)importFile(el,p);
  });
  document.addEventListener('click',event=>{
    const el=event.target.closest?.('[data-paper-action]'),p=current();
    const removal=event.target.closest?.('[data-paper-remove]');
    if(p && removal){removeFile(p,removal.dataset.paperRemove);return;}
    if(!el||!p)return;
    const r=book(p), act=el.dataset.paperAction;
    if(act==='goto-source'||act==='goto-answers') {
      const section=document.querySelector('[data-paper-anchor="'+(act==='goto-source'?'source':'answers')+'"]');
      section?.focus({preventScroll:true});section?.scrollIntoView({block:'start'});return;
    }
    if(act==='open-reader') {
      const pane=document.querySelector('[data-paper-reader]');
      if(navigator.onLine===false){pane.textContent='当前离线，请展开“用我自己的试卷或听力”查看本机 PDF。';return;}
      if(!pane.querySelector('object'))pane.innerHTML='<div class="paper-local"><object title="原站 PDF 预览" type="application/pdf" data="'+esc(p.url)+'"></object><p class="meta">若源站或浏览器未能显示预览，使用上方“在新窗口打开原卷”。</p></div>';
      return;
    }
    if(act==='timer'){if(r.since)pause(r);else r.since=Date.now(); S.save();syncClock(r);return;}
    if(act==='grade'){
      const missing=p.checks.find(q=>!r.answers[q.number]);
      if(missing){const box=document.querySelector('[data-paper-feedback]');box.textContent='第 '+missing.number+' 题还没选答案。';document.querySelector('[data-paper-q="'+missing.number+'"]')?.focus();return;}
      r.graded=true;S.save();const result=document.querySelector('[data-paper-feedback]');result.innerHTML=marked(p,r);result.focus();return;
    }
    if(act==='done'){
      if(r.dates.includes(S.today())){notice('今天这份练习已经记录。');return;}
      if(p.tasks.some((_,i)=>!r.tasks[i])){notice('请完成并勾选上面的练习步骤。');return;}
      if(p.checks?.length&&!r.graded){notice('请先完成并核对本页的答题卡。');return;}
      if(!p.checks?.length && !(r.notes.trim()||r.mistake.trim())){notice('写下一条答案或收获，就能保存这次练习。');return;}
      pause(r);r.finished=S.today();r.dates.push(r.finished);S.save();
      if(p.type==='past'&&todayPaper()?.id===p.id)S.complete('papers');
      el.textContent='今日已记录';syncClock(r);notice('已记录今天的练习，答案和复盘都保存在本机。');
    }
  });
  addEventListener('pagehide',stopClock);
  addEventListener('hashchange',()=>{if(!location.hash.startsWith('#/papers/') || !document.querySelector('[data-paper-current]')) stopClock();});
  S.register('papers',({id})=>{
    stopClock();
    if(!id){catalog();return;}
    const p=id==='today'?todayPaper():papers.find(paper=>paper.id===id);
    if(p)detail(p);else catalog();
  });
})();
