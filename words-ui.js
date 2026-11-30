(() => {
  'use strict';
  const S = window.Study;
  const library = window.WORD_LIBRARY;
  const byId = new Map(library.map(card => [card.id, card]));
  const pools={
    cet4:library.filter(w=>w.examBand==='c4'),
    cet6:library.filter(w=>w.examBand),
    added:library.filter(w=>w.examBand==='c6'),
    hubei:library.filter(w=>w.hubei),
    rich:library.filter(w=>w.enriched)
  };
  const scopes={cet4:'四级',cet6:'六级累计',added:'六级新增',hubei:'湖北通用基础',rich:'双语精讲'};
  const labelFor=card=>card.examBand==='c6'?'六级新增':card.examBand==='c4'?'四六级共用':'补充词';
  const trackNow=()=>S.state.goal?.track||'cet4';
  const cardRoute=id=>'words/w/'+encodeURIComponent(id);
  const nameOf=w=>w.display||w.word;
  const pageSize=24;
  const intervals = [1, 3, 7, 14, 30];
  const filters = {search:'',level:'',topic:'',scope:'all',page:1,lastTrack:''};
  const esc = value => S.esc(String(value == null ? '' : value));
  let path = '';

  function memory() {
    const m = S.state.words || (S.state.words = {});
    m.progress ||= {};
    m.favorites ||= {};
    return m;
  }
  function afterDays(date, n) {
    const [y,m,d] = date.split('-').map(Number);
    const next = new Date(y, m-1, d+n, 12);
    return [next.getFullYear(),String(next.getMonth()+1).padStart(2,'0'),String(next.getDate()).padStart(2,'0')].join('-');
  }
  function schedule(card, correct) {
    const memoryState = memory(), today = S.today();
    const previous = memoryState.progress[card.id];
    if (correct && previous && (previous.last === today || previous.due > today)) return;
    const step = correct ? Math.min((previous?.step || 0) + 1, intervals.length) : 0;
    memoryState.progress[card.id] = { step, last: today, due: afterDays(today, step ? intervals[step-1] : 1) };
  }
  function newBatch(excluded = new Set()) {
    const m = memory(), date = S.today();
    const track=trackNow(), pool=(pools[track]||library).filter(card=>!excluded.has(card.id) && (!excluded.size || m.progress[card.id]?.last!==date));
    const due = pool.filter(card => m.progress[card.id]?.due <= date).sort((a,b) =>
      m.progress[a.id].due.localeCompare(m.progress[b.id].due) || m.progress[a.id].step - m.progress[b.id].step);
    const ids = due.slice(0,6).map(card => card.id);
    for (let n = ids.length; n < 6; n++) {
      const fresh = pool.filter(card => !m.progress[card.id] && !ids.includes(card.id));
      const enhanced=n%3===0, addition=track==='cet6' && n%3!==1;
      const pick = fresh.find(card => card.enriched===enhanced &&
        (track!=='cet6'||(card.examBand==='c6')===addition))
        || fresh.find(card=>card.enriched===enhanced) || fresh[0]
        || pool.filter(card => !ids.includes(card.id)).sort((a,b) =>
          (m.progress[a.id]?.due||'').localeCompare(m.progress[b.id]?.due||''))[0];
      if (!pick) break;
      ids.push(pick.id);
    }
    return { date, ids, index: 0, phase: 'front', draft: '', grade: null, score: 0, missed:[], done: false };
  }
  function daily() {
    const m=memory(), track=S.state.goal?.track||'cet4';
    m.paused ||= {};
    if(m.daily && !m.daily.track)m.daily.track=track;
    if(m.daily && m.daily.track!==track) {
      m.paused[m.daily.track]=m.daily;
      m.daily=m.paused[track]||null;
      delete m.paused[track];
      S.save();
    }
    if (m.daily?.date !== S.today() || !Array.isArray(m.daily.ids)) {m.daily={...newBatch(),track};S.save();}
    return m.daily;
  }
  function groups(day) {return [day,...(day.extras||[])];}
  function activeGroup(day) {return day.extras?.at(-1)||day;}
  function solo(id) {
    const m = memory();
    if (m.solo?.id !== id || m.solo?.date !== S.today()) {
      m.solo = { id, date:S.today(), phase:'front', draft:'', grade:null };
      S.save();
    }
    return m.solo;
  }
  function button(action, label, cls='secondary', value='', extra='') {
    return '<button type="button" data-word-act="'+action+'" data-value="'+esc(value)+'" class="'+cls+'" '+extra+'>'+esc(label)+'</button>';
  }
  function choices(card) {
    const start = library.indexOf(card), rich=pools.rich;
    const eligible=rich.filter(other=>other.id!==card.id && other.meaning!==card.meaning &&
      !other.meaning.split(/[；，、]/).some(part=>part.length>1 && card.meaning.includes(part)));
    const similar=eligible.filter(other=>other.pos===card.pos);
    const pool=(similar.length>4?similar:eligible).map(other=>other.meaning);
    const pivot=start%pool.length;
    const options=[pool[pivot],pool[(pivot+Math.floor(pool.length/2))%pool.length]];
    options.splice(start%3,0,card.meaning);
    return options;
  }
  function status(card) {
    const p = memory().progress[card.id];
    if (!p) return '新词';
    return p.due <= S.today() ? '待复习' : '下次 '+p.due.slice(5).replace('-','/');
  }
  function dailyLabel() {
    const m=memory(), track=S.state.goal?.track||'cet4';
    const b=m.daily?.track===track||!m.daily?.track ? m.daily : m.paused?.[track];
    if (!b || b.date !== S.today()) return '开始今日 6 词';
    return b.done ? (activeGroup(b).done?'查看今日结果':'继续今日加练') : '继续今日 6 词';
  }
  function wordList() {
    const term=filters.search.toLowerCase().trim(), m=memory(),today=S.today(),pool=pools[filters.level]||library;
    const match=pool.filter(card=>(!filters.topic||card.topic===filters.topic) &&
      (filters.scope==='all'||(filters.scope==='saved'?m.favorites[card.id]:m.progress[card.id]?.due<=today)) &&
      (!term || [card.word,card.meaning,card.phrase,card.parent,...(card.aliases||[])].some(value=>value&&value.toLowerCase().includes(term))));
    if(term){let idx=match.findIndex(card=>card.id===term);if(idx<0)idx=match.findIndex(card=>card.aliases?.includes(term));if(idx>0)match.unshift(match.splice(idx,1)[0]);}
    const pages=Math.max(1,Math.ceil(match.length/pageSize));filters.page=Math.min(Math.max(1,filters.page),pages);
    const start=(filters.page-1)*pageSize;
    const entries=match.slice(start,start+pageSize).map(card =>
      '<a class="entry word-entry" href="#/'+cardRoute(card.id)+'"><span><strong lang="en">'+esc(nameOf(card))+'</strong><small>'+esc(card.pos)+' · '+esc(card.meaning)+'</small></span><span class="meta">'+esc(status(card))+'</span></a>').join('');
    const pageNav=pages>1?'<div class="actions word-page">'+button('page','上一页','secondary',filters.page-1,filters.page===1?'disabled':'')+'<span>第 '+filters.page+' / '+pages+' 页</span>'+button('page','下一页','secondary',filters.page+1,filters.page===pages?'disabled':'')+'</div>':'';
    return '<p class="meta" data-word-total role="status">'+match.length+' 个词</p>'+
      (entries?'<div class="catalog">'+entries+'</div>':'<p class="card">当前没有匹配的词。可以换个关键词，或查看全部词。</p>')+
      pageNav;
  }
  function updateList() {
    const el = document.querySelector('[data-word-list]');
    if (el) el.innerHTML=wordList();
  }
  function select(label, name, values, active, all) {
    return '<label class="word-filter">'+esc(label)+'<select data-word-filter="'+name+'"><option value="">'+esc(all)+'</option>'+
      values.map(([key,title])=>'<option value="'+esc(key)+'"'+(key===active?' selected':'')+'>'+esc(title)+'</option>').join('')+'</select></label>';
  }
  function catalogue() {
    const track=trackNow(), today=S.today(),m=memory();
    if(filters.lastTrack!==track){filters.level=track;filters.lastTrack=track;filters.page=1;filters.topic='';}
    const due=(pools[track]||library).filter(w=>m.progress[w.id]?.due<=today).length;
    const topics=[...new Set(library.map(card=>card.topic))].map(topic=>[topic,topic]);
    const audioControls=window.FullStopPronunciation?.controls?.()||'';
    S.view({title:'单词',kicker:'词汇学习',back:'',body:'<div class="stack word-module"><section class="card word-day-card"><p class="eyebrow">每日 6 词</p><h2>今天学哪几个词？</h2><p>'+(due?'当前目标有 '+due+' 个词到期，今天优先复习。':'先认词义，再遮住英文回想拼写。')+'</p><div class="actions">'+S.link('words/today',dailyLabel(),'primary')+S.link('words/sources','查看范围与来源','secondary')+'</div></section>'+
      '<section class="card stack"><div class="split"><h2>查词与练习</h2><span class="meta">'+library.length+' 个不同拼写</span></div><p class="meta">四级 '+pools.cet4.length+' 个，六级在此基础上增加 '+pools.added.length+' 个。词族派生词按不同拼写收录。</p><label class="word-filter">找一个词<input type="search" data-word-search value="'+esc(filters.search)+'" placeholder="输入英文、中文或搭配" autocomplete="off"></label>'+
      '<div class="word-filters">'+select('词库范围','level',Object.entries(scopes).map(([k,v])=>[k,v+' · '+pools[k].length]),filters.level,'全部词库')+select('卡片类型或主题','topic',topics,filters.topic,'全部类型与主题')+'</div>'+
      '<div class="actions">'+[['all','全部'],['saved','我的生词'],['due','到期复习']].map(([v,title])=>button('scope',title,'pill '+(filters.scope===v?'active':''),v,'aria-pressed="'+(filters.scope===v)+'"')).join('')+'</div><div class="stack" data-word-list>'+wordList()+'</div></section>'+(audioControls?'<details class="card"><summary>离线发音</summary>'+audioControls+'</details>':'')+'</div>'});
  }
  function sources() {
    const rows=window.WORD_SOURCES.map(s=>'<article class="card"><h2><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.title)+'</a></h2><p>'+esc(s.note)+'</p></article>').join('');
    const meta=window.WORD_LEXICON;
    S.view({title:'词库范围与来源',kicker:'单词',back:'words',body:'<div class="stack word-module"><section class="card stack"><h2>怎么数这些词？</h2><p>官方 2016 年大纲说明列有 5418 个词目，六级增补带星号。这里将同形词合并，词族派生词及列出的完整拼法分别做卡。学习卡统计的是不同拼写。</p><p>四级 '+pools.cet4.length+' 个（词目拼写 '+meta.headwords4+'，词族 '+meta.family4+'）。六级新增 '+pools.added.length+' 个（词目拼写 '+meta.headwords6+'，词族 '+meta.family6+'），六级累计 '+pools.cet6.length+' 个。两个补充词也进入全库。</p><p>湖北通用基础 '+pools.hubei.length+' 个，根据大纲未加星词及 ECDICT 基础标签并补充校园用词选取。湖北官方考试要求未在所引文件中给出逐词清单，这里作为备考自选范围。</p><p>其中 '+pools.rich.length+' 张精讲卡含原创搭配、双语例句与语境拼写。其他词卡提供释义、认词和听音回想拼写。</p></section>'+rows+'<details class="card"><summary>词典许可与文件校验</summary><pre class="word-license">'+esc(meta.license)+'</pre><p class="meta">词典 CSV SHA-256<br>'+esc(meta.dictionarySha256)+'</p><p class="meta">考试大纲 PDF SHA-256<br>'+esc(meta.syllabusSha256)+'</p></details></div>'});
  }
  function current() {
    if (path==='today') {const day=daily(),batch=activeGroup(day);return {card:byId.get(batch.ids[batch.index]),state:batch,isDaily:true,isExtra:batch!==day};}
    const id=path.startsWith('w/')?path.slice(2):path;
    return {card:byId.get(id),state:solo(id),isDaily:false};
  }
  function example(card) {
    return '<div class="passage word-example"><span lang="en">'+esc(card.example)+'</span><p>'+esc(card.translation)+'</p></div>';
  }
  function related(card) {
    if(card.parent){
      const parent=byId.get(card.parent);
      if(parent)return '<p class="meta">同词族的词目　<a href="#/'+cardRoute(parent.id)+'" lang="en">'+esc(nameOf(parent))+'</a> · '+esc(parent.meaning)+'</p>';
    }
    if(card.page)return '<p class="meta">大纲词表 · 印刷页 '+card.page+'</p>';
    return '';
  }
  function studyCard() {
    const {card,state,isDaily,isExtra}=current();
    if (isDaily && state.done) {
      const day=daily(),finished=groups(day),seen=new Set(finished.flatMap(group=>group.ids));
      const hasMore=(pools[trackNow()]||library).some(w=>!seen.has(w.id)&&memory().progress[w.id]?.last!==S.today());
      const results=group=>group.ids.map(id=>{
        const w=byId.get(id),missed=group.missed?.includes(id)??(memory().progress[id]?.step===0);
        return '<a class="entry word-entry" href="#/'+cardRoute(id)+'"><strong lang="en">'+esc(nameOf(w))+'</strong><span>'+esc(missed?'再巩固':status(w))+'</span></a>';
      }).join('');
      const history=finished.slice(0,-1).map((g,i)=>'<details class="card"><summary>'+(i===0?'今日首组':'加练第 '+i+' 组')+' · 拼对 '+g.score+' / '+g.ids.length+'</summary><div class="catalog">'+results(g)+'</div></details>').join('');
      S.view({title:isExtra?'本组加练完成':'今日单词完成',kicker:'今日已打卡 · 已练 '+seen.size+' 个词',back:'words',body:'<div class="stack word-module"><section class="card stack"><h2>独立拼对 '+state.score+' / '+state.ids.length+' 个词</h2><p>点词可以回看释义。标为「再巩固」的词将从明天开始复习。</p><div class="actions">'+(hasMore?button('more','再学 6 个词','primary'):'')+S.link('words','回到词库','secondary')+'</div><div class="catalog">'+results(state)+'</div></section>'+history+'</div>'});return;
    }
    if (!card) {catalogue();return;}
    const fav=!!memory().favorites[card.id];
    const reviewing = state.phase==='back';
    const feedback = state.phase==='graded';
    const spelling = state.phase==='spell' || feedback;
    const progress=isDaily?(isExtra?'额外加练 · ':'')+'第 '+(state.index+1)+' / '+state.ids.length+' 个词':card.topic;
    const top='<div class="split"><span class="meta">'+esc(labelFor(card))+' · '+esc(card.pos)+'</span>'+button('favorite',fav?'已收藏':'收藏生词','pill '+(fav?'active':''),'','aria-pressed="'+fav+'"')+'</div>';
    let inner;
    if (!spelling) {
      const guessing = state.phase==='guess';
      const guessFeedback = state.guessResult===undefined ? '' : '<p class="meta" role="status">'+(state.guessResult?'猜对了。':'再看一眼这个词的用法。')+'</p>';
      inner='<div class="word-flash '+(reviewing?'is-open':'')+'"><h2 lang="en" class="word-head">'+esc(nameOf(card))+'</h2>'+
        '<p class="word-phonetic" aria-label="参考标音">'+esc(card.phonetic)+'</p>'+
        button('audio','听发音','secondary')+'<span class="meta" data-word-voice role="status"></span>'+
        (reviewing?'<div class="word-back">'+guessFeedback+'<h3>'+esc(card.meaning)+'</h3>'+
          (card.aliases?.length?'<p class="meta">本卡也接受　<span lang="en">'+esc(card.aliases.join(' / '))+'</span></p>':'')+
          (card.enriched?'<p lang="en">'+esc(card.phrase)+'</p>'+example(card):related(card))+'</div>':(card.enriched?'<p class="meta">先想一想，它在这个搭配里是什么意思？</p><p class="passage" lang="en">'+esc(card.phrase)+'</p>':'<p class="meta">读一遍这个词，回忆它的一种常见含义。</p>'))+'</div>'+
        (guessing?'<div class="stack">'+choices(card).map((text,i)=>button('meaning',text,'secondary',i)).join('')+'</div>':
          '<div class="actions">'+button(reviewing?'spell':'flip',reviewing?(card.enriched?'用句子练拼写':'遮住单词，练拼写'):'翻开看词义','primary')+(reviewing?'':button('guess','猜一猜词义')+button('spell','直接练拼写'))+'</div>');
    } else {
      inner='<h2>'+(card.enriched?'把句子补完整':'写出刚才学过的词')+'</h2><p class="meta">'+esc(card.pos)+' · '+esc(card.meaning)+'</p>'+(card.enriched?'<p class="passage" lang="en">'+esc(card.cloze)+'</p><p>'+esc(card.translation)+'</p>':'<p class="meta">开头字母 '+esc(nameOf(card).slice(0,1))+' · '+card.id.replace(/[^\p{L}]/gu,'').length+' 个字母</p>'+(!feedback?'<div>'+button('audio','听发音')+'<span class="meta" data-word-voice role="status"></span></div>':''));
      if (!feedback) {
        inner+='<form data-word-form class="stack"><label class="word-filter">填入这个词<input type="text" data-word-answer value="'+esc(state.draft)+'" placeholder="输入英文单词" autocapitalize="none" autocomplete="off" spellcheck="false" aria-describedby="word-input-status"></label>'+
        '<div id="word-input-status" class="meta" role="status"></div><div class="actions"><button type="submit" class="primary">检查拼写</button>'+button('skip','想不起来，看答案')+'</div></form>';
      } else {
        const g=state.grade;
        inner+='<div role="status" class="feedback '+(g.correct?'correct':'wrong')+'"><strong>'+esc(g.correct?'拼对了':g.value?'再记一次':'一起读一遍')+'</strong>'+
          (!g.correct&&g.value?'<p>你填写了 <span lang="en">'+esc(g.value)+'</span></p>':'')+
          '<p><span lang="en">'+esc(nameOf(card))+'</span> · '+esc(card.meaning)+'</p>'+(card.enriched?'<p lang="en">'+esc(card.example)+'</p><p>搭配 <span lang="en">'+esc(card.phrase)+'</span></p>':related(card))+'</div><div class="actions">'+button(isDaily?'next':'again',isDaily?(state.index+1===state.ids.length?(isExtra?'完成本组加练':'完成今日单词'):'下一个词'):'再练一次','primary')+button('audio','听发音')+'</div><span class="meta" data-word-voice role="status"></span>';
      }
    }
    const help='<details class="word-audio-help" data-voice-help><summary>听不到声音？</summary><p class="meta">用下面的播放器直接播放这个词。</p><audio data-native-word controls preload="none" aria-label="备用单词播放器"></audio><p class="meta">也可以测试一声短音。若进度条在走却听不到，请在播放时调大媒体音量，并确认声音从手机还是耳机输出。</p><button type="button" class="secondary" data-tone>测试提示音</button><p class="meta" role="status" data-tone-status></p></details>';
    S.view({title:isDaily?'今日单词':'单词卡',kicker:progress,back:'words',body:'<section class="card stack word-module">'+top+inner+(inner.includes('data-word-voice')?help:'')+'</section>'});
    prepareVoice(card.id);
  }
  let prepared, context, media, manual, playingNode, testTone, generation=0, feedbackTimer, deadline;
  // Keep the media playback route used by iPhone/iPad, including their media-volume behavior.
  const appleMobile=/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
  function bounded(promise,ms,fallback){
    let timer;
    return Promise.race([promise,new Promise(ok=>{timer=setTimeout(()=>ok(fallback),ms);})]).finally(()=>clearTimeout(timer));
  }
  function audioContext(){
    if(context===undefined){
      try{const C=window.AudioContext||window.webkitAudioContext;context=new C({latencyHint:'interactive'});}
      catch{context=null;}
    }
    return context;
  }
  function nativeMedia(src){
    if(!media){media=new Audio();media.preload='auto';}
    if(media.getAttribute('src')!==src){media.src=src;media.load();}
    return media;
  }
  function startOffset(buffer){
    // Preserve a short lead-in before the first signal, including soft consonants.
    const samples=buffer.getChannelData(0),rate=buffer.sampleRate;
    const limit=Math.min(samples.length,Math.floor(rate*0.24));
    for(let i=0;i<limit;i++)if(Math.abs(samples[i])>0.0004)return Math.max(0,i/rate-0.012);
    return 0;
  }
  function prepareVoice(id){
    if(prepared?.id===id && !prepared.failed)return prepared;
    if(prepared?.blobUrl)URL.revokeObjectURL(prepared.blobUrl);
    const clip=prepared={id,src:'',buffer:null,offset:0,failed:false};
    const ctx=audioContext();
    clip.sourceReady=(async()=>{
      const src=window.WORD_AUDIO?.[id] || await window.FullStopPronunciation?.get(id);
      if(!src)throw Error('missing audio');
      if(prepared!==clip)return;
      clip.src=src;
      const raw=atob(src.slice(src.indexOf(',')+1));
      clip.bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
      if(URL.createObjectURL){
        clip.blobUrl=URL.createObjectURL(new Blob([clip.bytes],{type:'audio/mpeg'}));
        clip.src=clip.blobUrl;
      }
      nativeMedia(clip.src);
      const panel=document.querySelector('[data-voice-help][open]');
      if(panel)refreshNative(panel,clip);
    })().catch(()=>{clip.failed=true;});
    clip.ready=clip.sourceReady.then(async()=>{
      if(prepared!==clip||!clip.src)return;
      if(ctx){
        try{
          clip.buffer=await ctx.decodeAudioData(clip.bytes.buffer);
          clip.offset=startOffset(clip.buffer);
          return;
        }catch{/* Some mobile browsers can play an MP3 even when Web Audio cannot decode it. */}
      }
    });
    return clip;
  }
  function stopVoice(keep){
    generation++;clearTimeout(feedbackTimer);clearTimeout(deadline);
    if(playingNode){
      playingNode.onended=null;
      playingNode.stop();playingNode.disconnect();playingNode=null;
    }
    if(media){media.onended=null;media.pause();}
    if(manual && manual!==keep){manual.pause();manual=null;}
    if(testTone){testTone.onended=null;testTone.pause();}
  }
  function leaveVoice(){
    stopVoice();
    if(prepared?.blobUrl)URL.revokeObjectURL(prepared.blobUrl);
    prepared=null;
  }
  async function playWord(){
    const note=document.querySelector('[data-word-voice]');
    if(!note)return;
    stopVoice();
    document.querySelector('[data-native-word]')?.pause();
    const token=generation,clip=prepareVoice(current().card.id),ctx=context;
    const active=()=>token===generation && note.isConnected;
    const ended=()=>{if(active())note.textContent='';};
    note.textContent='';
    feedbackTimer=setTimeout(()=>{if(active())note.textContent=clip.src?'正在开启声音…':'正在载入这个词的发音…';},180);
    const showHelp=message=>{
      if(!active())return;
      note.textContent=message;
      const panel=document.querySelector('[data-voice-help]');if(panel)panel.open=true;
    };
    deadline=setTimeout(()=>{
      if(!active())return;
      showHelp(clip.src?'手机还没开始播放。请试下方备用播放器。':'发音还没载入，请联网后再点一次。');
      stopVoice();
    },7500);
    // Request the output device in the tap handler, while user activation is available.
    try{
      if(appleMobile && clip.src){
        const audio=nativeMedia(clip.src);
        audio.currentTime=0;audio.onended=ended;
        const opened=await bounded(audio.play().then(()=>true,()=>false),600,false);
        if(!active())return;
        if(opened){note.textContent='正在播放';return;}
        audio.pause();
      }
      const running=ctx && ctx.state!=='running' ? bounded(ctx.resume().then(()=>ctx.state==='running',()=>false),450,false) : null;
      if(!clip.src)await clip.sourceReady;
      if(!active())return;
      if(!clip.src){showHelp('首次播放这个词需要联网，请联网后再点一次。');return;}
      if(ctx && !clip.buffer)await bounded(clip.ready,180,null);
      if(!active())return;
      let started=false;
      if(clip.buffer && (ctx.state==='running'||(running && await running))){
        if(!active())return;
        try{
          const node=ctx.createBufferSource();
          node.buffer=clip.buffer;node.connect(ctx.destination);
          node.onended=()=>{node.disconnect();if(playingNode===node)playingNode=null;ended();};
          node.start(0,clip.offset);playingNode=node;started=true;
        }catch{/* Try the device's media player in the same tap. */}
      }
      if(!started){
        if(!active())return;
        const audio=nativeMedia(clip.src);
        audio.currentTime=0;audio.onended=ended;await audio.play();
      }
      if(active())note.textContent='正在播放';
    }catch{showHelp('手机没有开始播放，请试下方备用播放器。');}
    finally{if(active()){clearTimeout(feedbackTimer);clearTimeout(deadline);}}
  }
  // A local PCM tone tests media output independently of the MP3 recording and the network.
  function toneUrl(){
    const rate=16000,count=5120,b=new ArrayBuffer(44+count*2),v=new DataView(b);
    const ascii=(at,s)=>{for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i));};
    ascii(0,'RIFF');v.setUint32(4,b.byteLength-8,true);ascii(8,'WAVEfmt ');v.setUint32(16,16,true);
    v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);
    v.setUint16(32,2,true);v.setUint16(34,16,true);ascii(36,'data');v.setUint32(40,count*2,true);
    for(let i=0;i<count;i++)v.setInt16(44+2*i,6500*Math.sin(i*2*Math.PI*640/rate)*Math.min(1,i/180,(count-i)/180),true);
    return URL.createObjectURL(new Blob([b],{type:'audio/wav'}));
  }
  function refreshNative(panel,clip){
    const attach=()=>{
      const player=panel.querySelector('[data-native-word]');
      if(panel.open&&panel.isConnected&&prepared===clip&&clip.src&&player.getAttribute('src')!==clip.src)player.src=clip.src;
    };
    if(clip.src)attach();else clip.sourceReady.then(attach);
  }
  document.addEventListener('toggle',event=>{
    if(event.target.matches?.('[data-voice-help]')&&event.target.open)refreshNative(event.target,prepareVoice(current().card.id));
  },true);
  document.addEventListener('play',event=>{if(event.target.matches?.('[data-native-word]')){stopVoice(event.target);manual=event.target;}},true);
  document.addEventListener('click',async event=>{
    if(!event.target.closest('[data-tone]'))return;
    stopVoice();document.querySelector('[data-native-word]')?.pause();
    const status=document.querySelector('[data-tone-status]'),token=generation;
    try{
      testTone||=new Audio(toneUrl());testTone.currentTime=0;
      status.textContent='正在测试…';
      if(!await bounded(testTone.play().then(()=>true),2500,false))throw Error();
      if(token===generation)status.textContent='已开始播放提示音。若听不到，请检查媒体音量和输出设备。';
    }catch{if(token===generation){testTone?.pause();status.textContent='浏览器没有启动提示音。可用系统浏览器重新打开再试。';}}
  });
  function grade(skipped) {
    const {card,state,isDaily}=current();
    if (!card || state.phase!=='spell') return;
    const input=document.querySelector('[data-word-answer]');
    const value=skipped?'':input.value.trim();
    if (!skipped&&!value) {document.getElementById('word-input-status').textContent='先输入一个词，或点「想不起来」。';input.focus();return;}
    const normalize=s=>s.trim().normalize('NFC').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ');
    const correct=!skipped && [card.id,...(card.aliases||[])].some(spelling=>normalize(value)===normalize(spelling));
    state.grade={correct,value};state.phase='graded';state.draft='';
    if (isDaily && correct) state.score++;
    if (isDaily && !correct) (state.missed||=[]).push(card.id);
    schedule(card,correct);
    S.save();studyCard();
  }
  function route({id}) {
    stopVoice();path=id||'';
    if (path==='sources') sources();
    else if (path==='today'||byId.has(path.startsWith('w/')?path.slice(2):path)) studyCard();
    else catalogue();
  }
  document.addEventListener('input',ev=>{
    if (ev.target.matches('[data-word-search]')) {filters.search=ev.target.value;filters.page=1;updateList();}
    if (ev.target.matches('[data-word-answer]')) {current().state.draft=ev.target.value;S.save();}
  });
  document.addEventListener('change',ev=>{
    if (ev.target.matches('[data-word-filter]')) {filters[ev.target.dataset.wordFilter]=ev.target.value;filters.page=1;updateList();}
  });
  document.addEventListener('submit',ev=>{
    if(ev.target.matches('[data-word-form]')) {ev.preventDefault();grade(false);}
  });
  document.addEventListener('click',ev=>{
    const b=ev.target.closest('[data-word-act]');if(!b)return;
    const act=b.dataset.wordAct;
    if (act==='page'){filters.page=Number(b.dataset.value);updateList();document.querySelector('[data-word-list]').scrollIntoView({block:'start'});return;}
    if (act==='scope'){filters.scope=b.dataset.value;filters.page=1;catalogue();return;}
    if (act==='audio'){playWord();return;}
    const {card,state,isDaily,isExtra}=current();
    if (!card)return;
    stopVoice();
    if(act==='more' && isDaily && state.done){
      const day=daily(),seen=new Set(groups(day).flatMap(group=>group.ids));
      const batch=newBatch(seen);
      if(batch.ids.length)(day.extras||=[]).push(batch);
      S.save();studyCard();return;
    }
    if (act==='favorite'){const fav=memory().favorites;if(fav[card.id])delete fav[card.id];else fav[card.id]=true;}
    if (act==='flip') {state.phase='back';delete state.guessResult;}
    if (act==='guess') {state.phase='guess';delete state.guessResult;}
    if (act==='meaning' && state.phase==='guess') {state.guessResult=choices(card)[Number(b.dataset.value)]===card.meaning;state.phase='back';}
    if (act==='spell'||act==='again'){state.phase='spell';state.draft='';state.grade=null;}
    if (act==='skip'){grade(true);return;}
    if (act==='next'&&isDaily&&state.phase==='graded'&&!state.done){
      if (state.index+1===state.ids.length) {state.done=true;if(!isExtra)S.complete('words');}
      else {state.index++;state.phase='front';state.draft='';state.grade=null;delete state.guessResult;}
    }
    S.save();studyCard();
  });
  window.addEventListener('hashchange',leaveVoice);
  window.addEventListener('pagehide',leaveVoice);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice();});
  S.register('words',route);
})();
