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
  const reviewThenNew='review?next=today';
  const entry=(map,id)=>map&&Object.hasOwn(map,id)?map[id]:undefined;
  const filters = {search:'',level:'',topic:'',scope:'all',page:1,lastTrack:''};
  const esc = value => S.esc(String(value == null ? '' : value));
  let path = '',shownCard='',continueAfterReview=false;

  function memory() {
    const m = S.state.words || (S.state.words = {});
    m.progress ||= {};
    m.favorites ||= {};
    return m;
  }
  function preferences(){
    const pref=memory().preferences?.[trackNow()];
    return {size:Math.max(1,Math.min((pools[trackNow()]||library).length,Number.isInteger(pref?.size)?pref.size:6)),mode:pref?.mode==='fast'?'fast':'deep'};
  }
  const bucketNames={all:'全部',fresh:'未学新词',due:'到期复习',learned:'已学',mastered:'已掌握',saved:'我的收藏',tricky:'易错词',excluded:'已移出'};
  const bucketNotes={fresh:'还没有做过记忆判断或拼写的词。',due:'今天或更早安排复习的词。',learned:'已做过记忆判断或拼写，含已掌握的词。',mastered:'连续五个学习阶段答对的词。',saved:'速过时点过「不会」，或自己收藏的词。',tricky:'最近一次记忆判断为「不会」或拼写答错的词。到期复习答对后会移出。',excluded:'已从当前考试目标移出。恢复后继续沿用原来的学习记录。'};
  function inBucket(card,scope,m,date,excluded){
    const p=entry(m.progress,card.id),paused=!!entry(excluded,card.id);
    switch(scope){
      case 'excluded':return paused;
      case 'fresh':return !paused&&!p;
      case 'due':return !paused&&!!p&&p.due<=date;
      case 'learned':return !!p;
      case 'mastered':return p?.step>=intervals.length;
      case 'tricky':return p?.step===0;
      case 'saved':return !!entry(m.favorites,card.id);
      default:return true;
    }
  }
  function overview(){
    const track=trackNow(),m=memory(),date=S.today(),pref=preferences();
    const pool=pools[track]||library,excluded=m.excluded?.[track]||{};
    const counts={track,quota:pref.size,mode:pref.mode,total:pool.length,newToday:0,due:0,fresh:0,learned:0,mastered:0,saved:0,tricky:0,excluded:0};
    for(const card of pool){
      const p=m.progress[card.id];
      if(p?.first===date)counts.newToday++;
      for(const key of ['due','fresh','learned','mastered','saved','tricky','excluded'])if(inBucket(card,key,m,date,excluded))counts[key]++;
    }
    return counts;
  }
  window.FullStopVocabulary={overview};
  function afterDays(date, n) {
    const [y,m,d] = date.split('-').map(Number);
    const next = new Date(y, m-1, d+n, 12);
    return [next.getFullYear(),String(next.getMonth()+1).padStart(2,'0'),String(next.getDate()).padStart(2,'0')].join('-');
  }
  function schedule(card, correct) {
    const memoryState = memory(), today = S.today();
    const previous = entry(memoryState.progress,card.id);
    if (correct && previous && (previous.last === today || previous.due > today)) return;
    const step = correct ? Math.min((previous?.step || 0) + 1, intervals.length) : 0;
    memoryState.progress[card.id] = { ...previous,...(!previous?{first:today}:{}),step, last: today, due: afterDays(today, step ? intervals[step-1] : 1) };
    if(!previous&&S.state.goal&&!S.state.days[trackNow()+'/'+today]?.words&&remainingNew()===0)S.complete('words');
  }
  function batch(ids,kind) {
    return { date:S.today(),kind,ids,index:0,phase:'front',draft:'',grade:null,score:0,missed:[],done:false };
  }
  function newBatch(seen=new Set(),size=preferences().size) {
    const m=memory(),track=trackNow(),excluded=m.excluded?.[track]||{};
    const fresh=(pools[track]||library).filter(c=>!seen.has(c.id)&&!entry(m.progress,c.id)&&!entry(excluded,c.id));
    const ids=[];
    const queues=new Map(),cursors=new Map();
    for(const c of fresh){
      const key=Number(c.enriched)*2+Number(c.examBand==='c6');
      if(!queues.has(key))queues.set(key,[]);queues.get(key).push(c.id);
    }
    while(ids.length<size){
      const rich=ids.length%3===0?2:0,plus=track==='cet6' && ids.length%3!==1?1:0;
      const keys=[rich+plus,rich+1-plus,2-rich+plus,2-rich+1-plus];
      const key=keys.find(k=>(cursors.get(k)||0)<(queues.get(k)?.length||0));
      if(key===undefined)break;
      const n=cursors.get(key)||0,id=queues.get(key)[n];ids.push(id);cursors.set(key,n+1);
    }
    return batch(ids,'new');
  }
  function dueIds() {
    const m=memory(),track=trackNow(),excluded=m.excluded?.[track]||{},today=S.today();
    return (pools[track]||library).filter(c=>inBucket(c,'due',m,today,excluded))
      .sort((a,b)=>m.progress[a.id].due.localeCompare(m.progress[b.id].due)||m.progress[a.id].step-m.progress[b.id].step).map(c=>c.id);
  }
  function review(){
    const m=memory(),track=trackNow(),sessions=m.reviewSessions||={};
    let r=sessions[track];
    if(!r || r.date!==S.today()){
      r=sessions[track]=batch(dueIds(),'review');
      S.save();
    }
    return r;
  }
  function remainingNew(){
    const stats=overview();
    return Math.max(0,stats.quota-stats.newToday);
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
    if (m.daily?.date !== S.today() || !Array.isArray(m.daily.ids)) {m.daily={...newBatch(new Set(),remainingNew()),track};S.save();}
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
    const m=memory(),p=entry(m.progress,card.id);
    if(entry(m.excluded?.[trackNow()],card.id))return '已移出';
    if (!p) return '新词';
    return p.due <= S.today() ? '待复习' : '下次 '+p.due.slice(5).replace('-','/');
  }
  function dailyLabel(stats) {
    const m=memory(), track=S.state.goal?.track||'cet4';
    const b=m.daily?.track===track||!m.daily?.track ? m.daily : m.paused?.[track];
    if (!b || b.date !== S.today()) return stats.newToday>=stats.quota?'查看今日结果':'开始今日新词';
    return b.done ? (activeGroup(b).done?'查看今日结果':'继续学习') : '继续今日新词';
  }
  function dailyTask() {
    const stats=overview();
    if(!stats.due){location.replace('#/words/today');return;}
    const remaining=Math.min(stats.fresh,Math.max(0,stats.quota-stats.newToday));
    const newLabel=remaining?'直接学新词':'查看今日新词';
    S.view({title:'今日单词',back:'today',body:'<section class="card stack word-module">'+
      '<h2>今天要先复习吗？</h2><p>有 <strong>'+stats.due+'</strong> 个词到期，今日还可学 <strong>'+remaining+'</strong> 个新词。</p>'+
      '<div class="actions">'+S.link('words/'+reviewThenNew,'先复习','primary')+S.link('words/today',newLabel,'secondary')+'</div>'+
      '<p class="meta">跳过的词会留在「待复习」里。</p></section>'});
  }
  function matchingCards() {
    const term=filters.search.toLowerCase().trim(), m=memory(),today=S.today(),pool=pools[filters.level]||library,excluded=m.excluded?.[trackNow()]||{};
    const match=pool.filter(card=>(!filters.topic||card.topic===filters.topic) &&
      inBucket(card,filters.scope,m,today,excluded) &&
      (!term || [card.word,card.meaning,card.phrase,card.parent,...(card.aliases||[])].some(value=>value&&value.toLowerCase().includes(term))));
    if(term){let idx=match.findIndex(card=>card.id===term);if(idx<0)idx=match.findIndex(card=>card.aliases?.includes(term));if(idx>0)match.unshift(match.splice(idx,1)[0]);}
    return match;
  }
  function wordList() {
    const match=matchingCards();
    const pages=Math.max(1,Math.ceil(match.length/pageSize));filters.page=Math.min(Math.max(1,filters.page),pages);
    const start=(filters.page-1)*pageSize;
    const entries=match.slice(start,start+pageSize).map(card =>
      '<div class="word-list-row"><a class="entry word-entry" href="#/'+cardRoute(card.id)+'"><span><strong lang="en">'+esc(nameOf(card))+'</strong><small>'+esc(card.pos)+' · '+esc(card.meaning)+'</small></span><span class="meta">'+esc(status(card))+'</span></a>'+
      (filters.scope==='excluded'?button('include','恢复','pill',card.id,'aria-label="恢复 '+esc(nameOf(card))+'"'):'')+'</div>').join('');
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
    const track=trackNow(),stats=overview();
    if(filters.lastTrack!==track){filters.level=track;filters.lastTrack=track;filters.page=1;filters.topic='';}
    const topics=[...new Set(library.map(card=>card.topic))].map(topic=>[topic,topic]);
    const audioControls=window.FullStopPronunciation?.controls?.()||'';
    const vocabList='<section class="card stack"><h2>查词与练习</h2><label class="word-filter">找一个词<input type="search" data-word-search value="'+esc(filters.search)+'" placeholder="输入英文、中文或搭配" autocomplete="off"></label>'+
      '<div class="word-filters">'+select('词库范围','level',Object.entries(scopes).map(([k,v])=>[k,v+' · '+pools[k].length]),filters.level,'全部词库')+select('卡片类型或主题','topic',topics,filters.topic,'全部类型与主题')+'</div>'+
      '<label class="word-filter">学习状态<select data-word-filter="scope">'+Object.entries(bucketNames).map(([key,label])=>'<option value="'+key+'"'+(filters.scope===key?' selected':'')+'>'+label+'</option>').join('')+'</select></label><div class="stack" data-word-list>'+wordList()+'</div></section>';
    if(path==='list'){
      const note=bucketNotes[filters.scope];
      S.view({title:bucketNames[filters.scope],back:'words',body:'<div class="stack word-module">'+(note?'<p class="meta">'+note+'</p>':'')+vocabList+'</div>'});return;
    }
    const bookLinks=['fresh','learned','mastered','tricky','saved','excluded'].map(key=>'<a href="#/words/list?scope='+key+'"><span>'+bucketNames[key]+'</span><strong>'+stats[key]+'</strong></a>').join('');
    const startAlt=stats.mode==='fast'?'deep':'fast';
    const preferredStart=S.link('words/today',dailyLabel(stats)+' · '+(stats.mode==='fast'?'速过':'精学'),'primary');
    const otherStart=button('start-mode','用'+(startAlt==='fast'?'速过':'精学')+'学习','secondary',startAlt);
    const hero='<section class="card word-day-card"><div class="word-card-heading"><span>'+esc(scopes[track]||'词库')+' · 今日新词</span>'+S.link('words/settings','调整词量与模式','text-link')+'</div><p class="word-count"><strong>'+stats.newToday+'</strong><span> / '+stats.quota+' 词</span></p><progress class="word-meter" aria-label="今日新词进度" value="'+Math.min(stats.newToday,stats.quota)+'" max="'+stats.quota+'"></progress><div class="actions">'+preferredStart+otherStart+'</div></section>';
    const reviewPanel='<section class="card word-review-card"><div><h2>到期复习</h2><p class="meta">'+(stats.due?stats.due+' 个词等你回忆':'今天的到期词已清空')+' · 单独计数</p></div>'+S.link('words/review',stats.due?'去复习':'查看复习','secondary')+'</section>';
    S.view({title:'单词',back:'',body:'<div class="stack word-module"><div class="word-training">'+hero+reviewPanel+'</div><section class="card stack"><h2>我的词库</h2><div class="word-buckets">'+bookLinks+'</div></section>'+vocabList+'<div class="extra-links">'+S.link('words/sources','词库范围与来源','text-link')+'</div>'+(audioControls?'<details class="card"><summary>离线发音</summary>'+audioControls+'</details>':'')+'</div>'});
  }
  function sources() {
    const rows=window.WORD_SOURCES.map(s=>'<article class="card"><h2><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.title)+'</a></h2><p>'+esc(s.note)+'</p></article>').join('');
    const meta=window.WORD_LEXICON;
    S.view({title:'词库范围与来源',kicker:'单词',back:'words',body:'<div class="stack word-module"><section class="card stack"><h2>怎么数这些词？</h2><p>官方 2016 年大纲说明列有 5418 个词目，六级增补带星号。这里将同形词合并，词族派生词及列出的完整拼法分别做卡。学习卡统计的是不同拼写。</p><p>四级 '+pools.cet4.length+' 个（词目拼写 '+meta.headwords4+'，词族 '+meta.family4+'）。六级新增 '+pools.added.length+' 个（词目拼写 '+meta.headwords6+'，词族 '+meta.family6+'），六级累计 '+pools.cet6.length+' 个。两个补充词也进入全库。</p><p>湖北通用基础 '+pools.hubei.length+' 个，根据大纲未加星词及 ECDICT 基础标签并补充校园用词选取。湖北官方考试要求未在所引文件中给出逐词清单，这里作为备考自选范围。</p><p>其中 '+pools.rich.length+' 张精讲卡含原创搭配、双语例句与语境拼写。其他词卡提供释义、认词和听音回想拼写。</p></section>'+rows+'<details class="card"><summary>词典许可与文件校验</summary><pre class="word-license">'+esc(meta.license)+'</pre><p class="meta">词典 CSV SHA-256<br>'+esc(meta.dictionarySha256)+'</p><p class="meta">考试大纲 PDF SHA-256<br>'+esc(meta.syllabusSha256)+'</p></details></div>'});
  }
  function current() {
    if (path==='today') {const day=daily(),batch=activeGroup(day);return {card:byId.get(batch.ids[batch.index]),state:batch,isDaily:true,isExtra:batch!==day};}
    if (path==='review'){const r=review();return {card:byId.get(r.ids[r.index]),state:r,isDaily:true,isExtra:false};}
    const id=path.startsWith('w/')?path.slice(2):path;
    return {card:byId.get(id),state:solo(id),isDaily:false};
  }
  let settingsBack='words';
  function wordSettings(from){
    const soloId=from.startsWith('w/')?from.slice(2):from;
    settingsBack=['today','review',reviewThenNew].includes(from)?'words/'+from:byId.has(soloId)?cardRoute(soloId):'words';
    const pref=preferences(),max=(pools[trackNow()]||library).length;
    function option(mode,title,detail){return '<label class="word-mode"><input type="radio" name="learnMode" value="'+mode+'" '+(pref.mode===mode?'checked':'')+'><span><strong>'+title+'</strong><small>'+detail+'</small></span></label>';}
    S.view({title:'单词学习设置',back:settingsBack,body:'<form class="card stack word-module" data-word-settings><label class="word-filter" for="word-goal">'+esc(scopes[trackNow()])+' · 每日新词量<input id="word-goal" type="number" inputmode="numeric" min="1" max="'+max+'" step="1" required value="'+pref.size+'"></label><div class="actions">'+[6,10,20,30,50,100].filter(n=>n<=max).map(n=>button('set-size',n+' 词','pill',n)).join('')+'</div><p class="meta">按当天第一次学过的不同单词计数。到期复习另算，已经开始的卡片可以接着做。</p><fieldset class="word-modes"><legend>默认学习模式</legend>'+option('fast','速过','只看英文判断会不会。不会的词可以看中文、听发音，自动加入收藏。')+option('deep','精学','回忆词义、翻卡看用法，再遮住英文练拼写。')+'</fieldset><button class="primary" type="submit">保存设置</button></form>'});
  }
  function untouched(g){return g.phase==='front'&&!g.draft&&g.guessResult===undefined&&!g.grade;}
  function reconcileQueue(g,fit,eligible,newIds) {
    if(g.done)return;
    const keep=g.ids.slice(0,g.index);
    const active=g.ids[g.index],pinned=active&&!untouched(g);
    if(pinned)keep.push(active);
    const tail=g.ids.slice(g.index+(pinned?1:0)).filter(eligible).slice(0,fit);
    if(tail.length<fit)tail.push(...newIds(new Set([...keep,...tail]),fit-tail.length));
    const ids=keep.concat(tail);
    if(ids.length===g.ids.length&&ids.every((id,i)=>id===g.ids[i]))return;
    g.ids=ids;
    if(!pinned && g.index>=ids.length){g.done=true;g.index=Math.max(0,ids.length-1);}
    S.save();
  }
  function reconcileNew(day) {
    const g=activeGroup(day);
    if(g.kind!=='new')return;
    if(g.done&&!g.ids.length&&remainingNew()>0&&overview().fresh>0)g.done=false;
    if(g.done)return;
    const m=memory(),excluded=m.excluded?.[trackNow()]||{};
    const eligible=id=>!entry(m.progress,id)&&!entry(excluded,id);
    let fit=g.voluntary?Math.max(0,g.ids.length-g.index):remainingNew();
    if(!untouched(g)&&(eligible(g.ids[g.index])||g.voluntary))fit=Math.max(0,fit-1);
    reconcileQueue(g,fit,eligible,(seen,n)=>newBatch(seen,n).ids);
    if(g===day&&g.done&&(g.ids.length||remainingNew()===0))S.complete('words');
  }
  function reconcileReview(){
    const g=review(),ids=dueIds(),available=new Set(ids);
    if(g.done){if(ids.length){Object.assign(g,batch(ids,'review'));S.save();}return;}
    const keep=new Set(g.ids.slice(0,g.index+(untouched(g)?0:1)));
    const remaining=ids.filter(id=>!keep.has(id));
    reconcileQueue(g,remaining.length,id=>available.has(id),(seen,n)=>remaining.filter(id=>!seen.has(id)).slice(0,n));
  }
  function changeSettings(size,mode) {
    const m=memory(),track=trackNow(),old=preferences();
    (m.preferences||={})[track]={size,mode};
    const day=m.daily?.track===track || !m.daily?.track?m.daily:m.paused?.[track];
    if(day?.date===S.today()){
      const g=activeGroup(day);
      if(g.kind==='new'){
        if(g.done&&size>old.size&&remainingNew()>0){
          const addition=newBatch(new Set(groups(day).flatMap(b=>b.ids)),remainingNew());
          if(addition.ids.length){
            (day.extras||=[]).push(addition);
            const marks=S.state.days[track+'/'+S.today()];
            if(marks?.words===true)delete marks.words;
          }
        }else reconcileNew(day);
      }else if(!g.done){
        // Keep the current version-one mixed deck, including a partially answered card.
        const limit=Math.max(size,g.index+(untouched(g)?0:1));
        if(g.ids.length>limit)g.ids.length=limit;
        if(g.ids.length<limit)g.ids.push(...newBatch(new Set(groups(day).flatMap(b=>b.ids)),limit-g.ids.length).ids);
        if(g.index===g.ids.length){g.index=Math.max(0,g.ids.length-1);finishGroup(g,g!==day);}
      }
      if(mode!==old.mode)applyMode(g);
    }
    if(mode!==old.mode){if(m.solo)applyMode(m.solo);if(m.reviewSessions?.[track])applyMode(m.reviewSessions[track]);}
    S.save();
  }
  function saveSettings(form){
    const size=form.querySelector('#word-goal').valueAsNumber,mode=form.elements.learnMode.value;
    if(!form.reportValidity()||!Number.isInteger(size)||!['fast','deep'].includes(mode))return;
    changeSettings(size,mode);S.go(settingsBack);
  }
  function applyMode(session){
    if(session.draft || session.guessResult!==undefined || ['quick-reveal','graded'].includes(session.phase))return;
    session.phase='front';
  }
  function finishGroup(group,isExtra){
    if(group.done)return;
    group.done=true;
    if(!isExtra&&group.kind!=='review')S.complete('words');
  }
  function nextCard(card,state,isDaily,isExtra){
    if(!isDaily){
      state.phase='front';delete state.guessResult;state.grade=null;state.draft='';S.save();
      const list=matchingCards(),n=list.findIndex(c=>c.id===card.id);
      S.go(n>=0&&n+1<list.length?cardRoute(list[n+1].id):'words');return;
    }
    if(state.index+1===state.ids.length)finishGroup(state,isExtra);
    else{state.index++;state.phase='front';state.draft='';state.grade=null;delete state.guessResult;}
    S.save();studyCard();
  }
  function groupResult(g){
    const quick=g.fastSeen||0;
    if(!quick)return '独立拼对 '+g.score+' / '+g.ids.length+' 个词';
    return '速过 '+quick+' 个，会 '+(g.fastKnown||0)+' 个'+(quick<g.ids.length?' · 精学拼对 '+g.score+' / '+(g.ids.length-quick):'');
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
  function cardStamp({card,state,isExtra}){
    const m=memory(),id=card?.id;
    return JSON.stringify([trackNow(),id,state.kind,state.index,state.ids?.length,state.phase,state.grade,state.draft,state.guessResult,state.done,state.score,state.fastSeen,isExtra,
      preferences().mode,entry(m.favorites,id),entry(m.excluded?.[trackNow()],id)]);
  }
  function studyCard() {
    const frame=current(),{card,state,isDaily,isExtra}=frame;
    shownCard=cardStamp(frame);
    const isReview=state.kind==='review';
    if(isReview&&(state.done||!card)){
      if(continueAfterReview){location.replace('#/words/today');return;}
      S.view({title:'到期复习',back:'words',body:'<section class="card stack word-module"><h2>今天的到期词已清空</h2><p>'+(state.ids.length?'本组复习了 '+state.ids.length+' 个词。':'有词到期时，会在这里出现。')+'</p><div class="actions">'+S.link('words/today','学今日新词','primary')+S.link('words','回到词库','secondary')+'</div></section>'});return;
    }
    if(isDaily&&!card&&!state.ids.length){
      const stats=overview(),met=stats.newToday>=stats.quota;
      if(met&&!state.done){state.done=true;S.complete('words');S.save();}
      S.view({title:'今日新词',back:'words',body:'<section class="card stack word-module"><h2>'+(met?'已达到今日新词目标':'当前词库没有待学的新词')+'</h2><p>今天已学 '+stats.newToday+' 个新词。</p><div class="actions">'+S.link('words/review','查看到期复习','primary')+S.link('words/list?scope=excluded','查看已移出的词','secondary')+'</div></section>'});return;
    }
    if (isDaily && state.done) {
      const day=daily(),finished=groups(day),seen=new Set(finished.flatMap(group=>group.ids));
      const hasMore=overview().fresh>0;
      const results=group=>group.ids.map(id=>{
        const w=byId.get(id),missed=group.missed?.includes(id)??(memory().progress[id]?.step===0);
        return '<a class="entry word-entry" href="#/'+cardRoute(id)+'"><strong lang="en">'+esc(nameOf(w))+'</strong><span>'+esc(missed?'再巩固':status(w))+'</span></a>';
      }).join('');
      const history=finished.slice(0,-1).map((g,i)=>'<details class="card"><summary>'+(i===0?'今日首组':'加练第 '+i+' 组')+' · '+groupResult(g)+'</summary><div class="catalog">'+results(g)+'</div></details>').join('');
      S.view({title:isExtra?'本组加练完成':'今日单词完成',kicker:'今日已打卡 · 已练 '+seen.size+' 个词',back:'words',body:'<div class="stack word-module"><section class="card stack"><h2>'+groupResult(state)+'</h2><p>点词可以回看释义。标为「再巩固」的词将从明天开始复习。</p><div class="actions">'+(hasMore?button('more','再学 '+preferences().size+' 个词','primary'):'')+S.link('words/settings?from=today','调整词量与模式','secondary')+S.link('words','回到词库','secondary')+'</div><div class="catalog">'+results(state)+'</div></section>'+history+'</div>'});return;
    }
    if (!card) {catalogue();return;}
    const fav=!!entry(memory().favorites,card.id);
    const reviewing = state.phase==='back';
    const feedback = state.phase==='graded';
    const spelling = state.phase==='spell' || feedback;
    const progress=isDaily?(isReview?'复习 · ':isExtra?'额外加练 · ':'')+'第 '+(state.index+1)+' / '+state.ids.length+' 个词':card.topic;
    const top='<div class="split"><span class="meta">'+esc(labelFor(card))+' · '+esc(card.pos)+'</span>'+button('favorite',fav?'已收藏':'收藏生词','pill '+(fav?'active':''),'','aria-pressed="'+fav+'"')+'</div>';
    let inner;
    const fast=state.phase==='quick-reveal'||(preferences().mode==='fast'&&state.phase==='front');
    if(fast){
      const revealed=state.phase==='quick-reveal';
      inner='<div class="word-flash fast-word"><h2 lang="en" class="word-head">'+esc(nameOf(card))+'</h2>'+
        (revealed?'<div class="word-back">'+button('favorite',fav?'★ 已加入我的生词':'☆ 收藏生词','pill '+(fav?'active':''),'','aria-pressed="'+fav+'"')+'<h3>'+esc(card.meaning)+'</h3><p class="word-phonetic">'+esc(card.phonetic)+'</p>'+button('audio','听发音')+'<span class="meta" data-word-voice role="status"></span></div>':'')+'</div><div class="actions">'+
        (revealed?button('quick-next','下一个','primary')+(!isDaily?button('restudy','重新学这个词'):''):button('quick-miss','不会','secondary')+button('quick-know','会，下一个','primary'))+'</div>';
    }else if (!spelling) {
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
          '<p><span lang="en">'+esc(nameOf(card))+'</span> · '+esc(card.meaning)+'</p>'+(card.enriched?'<p lang="en">'+esc(card.example)+'</p><p>搭配 <span lang="en">'+esc(card.phrase)+'</span></p>':related(card))+'</div><div class="actions">'+button(isDaily?'next':'again',isDaily?(state.index+1===state.ids.length?(isReview?'完成本组复习':isExtra?'完成本组加练':'完成今日单词'):'下一个词'):'再练拼写','primary')+(!isDaily?button('restudy','重新学这个词'):'')+button('audio','听发音')+'</div><span class="meta" data-word-voice role="status"></span>';
      }
    }
    const help='<details class="word-audio-help" data-voice-help><summary>听不到声音？</summary><p class="meta">用下面的播放器直接播放这个词。</p><audio data-native-word controls preload="none" aria-label="备用单词播放器"></audio><p class="meta">也可以测试一声短音。若进度条在走却听不到，请在播放时调大媒体音量，并确认声音从手机还是耳机输出。</p><button type="button" class="secondary" data-tone>测试提示音</button><p class="meta" role="status" data-tone-status></p></details>';
    const returnTo=continueAfterReview?reviewThenNew:isDaily?path:'w/'+card.id;
    const setting=S.link('words/settings?from='+encodeURIComponent(returnTo),'调整词量与模式','text-link');
    const skipped=entry(memory().excluded?.[trackNow()],card.id),canExclude=!isDaily&&(pools[trackNow()]||library).includes(card);
    const move=canExclude?button(skipped?'include':'exclude',skipped?'恢复到当前计划':'从当前计划移出','text-link',card.id):'';
    S.view({title:isReview?'到期复习':isDaily?'今日单词':'单词卡',kicker:progress,back:'words',body:'<section class="card stack word-module">'+(fast?'':top)+inner+(inner.includes('data-word-voice')?help:'')+'</section><div class="extra-links">'+setting+move+'</div>'});
    if(!fast||state.phase==='quick-reveal')prepareVoice(card.id);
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
  function route({id,query}) {
    stopVoice();path=id||'';
    continueAfterReview=path==='review'&&query?.get('next')==='today';
    if(path==='settings')wordSettings(query?.get('from')||'');
    else if (path==='sources') sources();
    else if(path==='task')dailyTask();
    else if(path==='today'){reconcileNew(daily());studyCard();}
    else if(path==='review'){reconcileReview();studyCard();}
    else if(path==='list'){
      filters.lastTrack=trackNow();filters.level=trackNow();filters.topic='';filters.search='';filters.page=1;
      const requested=query?.get('scope');filters.scope=Object.hasOwn(bucketNames,requested)?requested:'all';catalogue();
    }
    else if (byId.has(path.startsWith('w/')?path.slice(2):path)) studyCard();
    else catalogue();
  }
  document.addEventListener('input',ev=>{
    if (ev.target.matches('[data-word-search]')) {filters.search=ev.target.value;filters.page=1;updateList();}
    if (ev.target.matches('[data-word-answer]')) {const frame=current();frame.state.draft=ev.target.value;shownCard=cardStamp(frame);S.save();}
  });
  document.addEventListener('change',ev=>{
    if (ev.target.matches('[data-word-filter]')) {filters[ev.target.dataset.wordFilter]=ev.target.value;filters.page=1;updateList();}
    if(path==='list'&&ev.target.dataset.wordFilter==='scope')S.go('words/list?scope='+filters.scope);
  });
  document.addEventListener('submit',ev=>{
    if(ev.target.matches('[data-word-settings]')){ev.preventDefault();saveSettings(ev.target);return;}
    if(ev.target.matches('[data-word-form]')) {ev.preventDefault();grade(false);}
  });
  document.addEventListener('click',ev=>{
    const b=ev.target.closest('[data-word-act]');if(!b)return;
    const act=b.dataset.wordAct;
    if(act==='set-size'){document.getElementById('word-goal').value=b.dataset.value;return;}
    if(act==='start-mode'){
      changeSettings(preferences().size,b.dataset.value==='fast'?'fast':'deep');S.go('words/today');return;
    }
    if(act==='include'||act==='exclude'){
      const m=memory(),id=b.dataset.value,track=trackNow();
      if(!(pools[track]||library).some(card=>card.id===id))return;
      m.excluded||={};
      const excluded=m.excluded[track]||={};
      if(act==='exclude')excluded[id]=true;
      else delete excluded[id];
      S.save();
      if(path==='list'||!path)catalogue();else studyCard();return;
    }
    if (act==='page'){filters.page=Number(b.dataset.value);updateList();document.querySelector('[data-word-list]').scrollIntoView({block:'start'});return;}
    if (act==='scope'){filters.scope=b.dataset.value;filters.page=1;catalogue();return;}
    if (act==='audio'){playWord();return;}
    const {card,state,isDaily,isExtra}=current();
    if (!card)return;
    stopVoice();
    if((act==='quick-know'||act==='quick-miss')&&state.phase==='front'&&preferences().mode==='fast'){
      const known=act==='quick-know';
      schedule(card,known);
      if(isDaily){state.fastSeen=(state.fastSeen||0)+1;if(known)state.fastKnown=(state.fastKnown||0)+1;else(state.missed||=[]).push(card.id);}
      if(known){nextCard(card,state,isDaily,isExtra);return;}
      memory().favorites[card.id]=true;state.phase='quick-reveal';S.save();studyCard();return;
    }
    if(act==='quick-next'&&state.phase==='quick-reveal'){nextCard(card,state,isDaily,isExtra);return;}
    if(act==='restudy'&&!isDaily&&['graded','quick-reveal'].includes(state.phase)){
      state.phase='front';state.grade=null;state.draft='';delete state.guessResult;
      S.save();studyCard();return;
    }
    if(act==='more' && isDaily && state.done){
      const day=daily(),seen=new Set(groups(day).flatMap(group=>group.ids));
      const batch=newBatch(seen);
      if(batch.ids.length){batch.voluntary=true;(day.extras||=[]).push(batch);}
      S.save();studyCard();return;
    }
    if (act==='favorite'){const fav=memory().favorites;if(entry(fav,card.id))delete fav[card.id];else fav[card.id]=true;}
    if (act==='flip') {state.phase='back';delete state.guessResult;}
    if (act==='guess') {state.phase='guess';delete state.guessResult;}
    if (act==='meaning' && state.phase==='guess') {state.guessResult=choices(card)[Number(b.dataset.value)]===card.meaning;state.phase='back';}
    if (act==='spell'||act==='again'){state.phase='spell';state.draft='';state.grade=null;}
    if (act==='skip'){grade(true);return;}
    if(act==='next'&&isDaily&&state.phase==='graded'&&!state.done){nextCard(card,state,isDaily,isExtra);return;}
    S.save();studyCard();
  });
  window.addEventListener('hashchange',leaveVoice);
  window.addEventListener('fullstop-progress-restored',()=>{
    if(!S.state.goal||!/^#\/words(?:[/?]|$)/.test(location.hash)||path==='settings'||path==='sources')return;
    if(path==='task'){dailyTask();return;}
    const oldFocus=document.activeElement;
    const field=oldFocus?.matches('[data-word-answer]')?'[data-word-answer]':oldFocus?.matches('[data-word-search]')?'[data-word-search]':'';
    const start=field?oldFocus.selectionStart:null,end=field?oldFocus.selectionEnd:null;
    if(!path||path==='list')catalogue();
    else{
      const frame=current();
      if(cardStamp(frame)===shownCard)return;
      const same=frame.card?.id===JSON.parse(shownCard||'[]')[1];
      stopVoice();studyCard();
      if(!same)return;
    }
    const input=field&&document.querySelector(field);
    if(input){input.focus({preventScroll:true});if(start!==null)input.setSelectionRange(start,end);}
  });
  window.addEventListener('pagehide',leaveVoice);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice();});
  S.register('words',route);
})();
