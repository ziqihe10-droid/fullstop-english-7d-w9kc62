(() => {
  'use strict';
  const S = window.Study;
  const library = window.WORD_LIBRARY;
  const byId = new Map(library.map(card => [card.id, card]));
  const bands = {base: '基础', cet4: '四级巩固', cet6: '六级拓展'};
  const intervals = [1, 3, 7, 14, 30];
  const filters = { search: '', level: '', topic: '', saved: false, limit: 20 };
  const esc = value => S.esc(String(value == null ? '' : value));
  let path = '';
  let voice = null;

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
  function newBatch() {
    const m = memory(), date = S.today();
    const topics = [...new Set(library.map(card => card.topic))];
    const track = S.state.goal?.track;
    const newBands = track === 'cet6' ? ['cet4','cet6','base','cet6','cet4','cet6']
      : track === 'hubei' ? ['base','base','cet4','base','base','cet4'] : ['base','cet4','base','cet4','base','cet4'];
    const due = library.filter(card => m.progress[card.id]?.due <= date).sort((a,b) =>
      m.progress[a.id].due.localeCompare(m.progress[b.id].due) || m.progress[a.id].step - m.progress[b.id].step);
    const ids = due.slice(0,6).map(card => card.id);
    const seen = Object.keys(m.progress).length;
    for (let n = ids.length; n < 6; n++) {
      const fresh = library.filter(card => !m.progress[card.id] && !ids.includes(card.id));
      const topic = topics[(seen+n)%topics.length];
      const level = newBands[n];
      const pick = fresh.find(card => card.topic === topic && card.level === level)
        || fresh.find(card => card.level === level) || fresh[0]
        || library.filter(card => !ids.includes(card.id)).sort((a,b) =>
          m.progress[a.id].due.localeCompare(m.progress[b.id].due))[0];
      if (pick) ids.push(pick.id);
    }
    return { date, ids, index: 0, phase: 'front', draft: '', grade: null, score: 0, done: false };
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
    const start = library.indexOf(card);
    const alternatives = library.slice(start+1).concat(library.slice(0,start)).filter(other =>
      other.topic !== card.topic && other.meaning !== card.meaning && other.pos === card.pos);
    const fallback = library.filter(other => other.topic !== card.topic && other.meaning !== card.meaning);
    const pool = [...new Set([...alternatives, ...fallback].map(other=>other.meaning))];
    const options = [pool[0],pool[Math.max(1,Math.floor(pool.length/2))]];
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
    return b.done ? '查看今日结果' : '继续今日 6 词';
  }
  function wordList() {
    const term = filters.search.toLowerCase().trim();
    const match = library.filter(card => (!filters.level || card.level === filters.level) &&
      (!filters.topic || card.topic===filters.topic) && (!filters.saved || memory().favorites[card.id]) &&
      (!term || [card.word,card.meaning,card.phrase,card.topic].some(v=>v.toLowerCase().includes(term))));
    const entries=match.slice(0,filters.limit).map(card =>
      '<a class="entry word-entry" href="#/words/'+encodeURIComponent(card.id)+'"><span><strong lang="en">'+esc(card.word)+'</strong><small>'+esc(card.pos)+' · '+esc(card.meaning)+'</small></span><span class="meta">'+esc(status(card))+'</span></a>').join('');
    return '<p class="meta" role="status">'+match.length+' 个词'+(filters.saved?' · 已收藏':'')+'</p>'+
      (entries?'<div class="catalog">'+entries+'</div>':'<p class="card">当前没有匹配的词。可以换个关键词，或查看全部词。</p>')+
      (match.length>filters.limit?button('more','再看 '+Math.min(match.length-filters.limit,20)+' 个词'):'');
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
    const due=Object.values(memory().progress).filter(p=>p.due<=S.today()).length;
    const topics=[...new Set(library.map(card=>card.topic))].map(topic=>[topic,topic]);
    S.view({title:'单词',kicker:'词汇学习',back:'',body:'<div class="stack word-module"><section class="card word-day-card"><p class="eyebrow">每日 6 词</p><h2>看懂，还要能写出。</h2><p>先认词，再用一句话回想拼写。'+(due?'今天有 '+due+' 个词到期，优先复习。':'今天的词会按你的备考目标安排。')+'</p><div class="actions">'+S.link('words/today',dailyLabel(),'primary')+S.link('words/sources','词库依据','secondary')+'</div></section>'+
      '<section class="card stack"><div class="split"><h2>主题词库</h2><span class="meta">'+library.length+' 词 · '+topics.length+' 个主题</span></div><label class="word-filter">找一个词<input type="search" data-word-search value="'+esc(filters.search)+'" placeholder="输入英文、中文或搭配" autocomplete="off"></label>'+
      '<div class="word-filters">'+select('学习阶段','level',Object.entries(bands),filters.level,'全部阶段')+select('主题','topic',topics,filters.topic,'全部主题')+'</div>'+
      '<div class="actions">'+button('scope','全部词','pill '+(!filters.saved?'active':''),'all','aria-pressed="'+!filters.saved+'"')+button('scope','我的生词（'+Object.keys(memory().favorites).length+'）','pill '+(filters.saved?'active':''),'saved','aria-pressed="'+filters.saved+'"')+'</div><div class="stack" data-word-list>'+wordList()+'</div></section></div>'});
  }
  function sources() {
    const rows=window.WORD_SOURCES.map(s=>'<article class="card"><h2><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.title)+'</a></h2><p>'+esc(s.note)+'</p></article>').join('');
    S.view({title:'选词与资料',kicker:'单词',back:'words',body:'<div class="stack word-module"><p>三个阶段共 '+library.length+' 个精选词。每张卡训练一个常见义项，例句和译文配套编写。</p>'+rows+'</div>'});
  }
  function current() {
    if (path==='today') {const batch=daily();return {card:byId.get(batch.ids[batch.index]),state:batch,isDaily:true};}
    return {card:byId.get(path),state:solo(path),isDaily:false};
  }
  function example(card) {
    return '<div class="passage word-example"><span lang="en">'+esc(card.example)+'</span><p>'+esc(card.translation)+'</p></div>';
  }
  function studyCard() {
    const {card,state,isDaily}=current();
    if (isDaily && state.done) {
      S.view({title:'今日单词完成',kicker:'每日 6 词',back:'words',body:'<section class="card stack word-module"><h2>独立拼对 '+state.score+' / '+state.ids.length+' 个词</h2><p>点词可以回看释义，薄弱词明天优先复习。</p><div class="catalog">'+state.ids.map(id=>'<a class="entry word-entry" href="#/words/'+encodeURIComponent(id)+'"><strong lang="en">'+esc(byId.get(id).word)+'</strong><span>'+esc(status(byId.get(id)))+'</span></a>').join('')+'</div>'+S.link('words','回到词库','primary')+'</section>'});return;
    }
    if (!card) {catalogue();return;}
    const fav=!!memory().favorites[card.id];
    const reviewing = state.phase==='back';
    const feedback = state.phase==='graded';
    const spelling = state.phase==='spell' || feedback;
    const progress=isDaily?'第 '+(state.index+1)+' / '+state.ids.length+' 个词':card.topic;
    const top='<div class="split"><span class="meta">'+esc(bands[card.level])+' · '+esc(card.pos)+'</span>'+button('favorite',fav?'已收藏':'收藏生词','pill '+(fav?'active':''),'','aria-pressed="'+fav+'"')+'</div>';
    let inner;
    if (!spelling) {
      const guessing = state.phase==='guess';
      const guessFeedback = state.guessResult===undefined ? '' : '<p class="meta" role="status">'+(state.guessResult?'猜对了。':'再看一眼这个词的用法。')+'</p>';
      inner='<div class="word-flash '+(reviewing?'is-open':'')+'"><h2 lang="en" class="word-head">'+esc(card.word)+'</h2>'+
        button('audio','听发音','secondary')+'<span class="meta" data-word-voice role="status"></span>'+
        (reviewing?'<div class="word-back">'+guessFeedback+'<h3>'+esc(card.meaning)+'</h3><p lang="en">'+esc(card.phrase)+'</p>'+example(card)+'</div>':'<p class="meta">先想一想，它在这个搭配里是什么意思？</p><p class="passage" lang="en">'+esc(card.phrase)+'</p>')+'</div>'+
        (guessing?'<div class="stack">'+choices(card).map((text,i)=>button('meaning',text,'secondary',i)).join('')+'</div>':
          '<div class="actions">'+button(reviewing?'spell':'flip',reviewing?'用句子练拼写':'翻开看词义','primary')+(reviewing?'':button('guess','猜一猜词义')+button('spell','直接练拼写'))+'</div>');
    } else {
      inner='<h2>把句子补完整</h2><p class="meta">'+esc(card.pos)+' · '+esc(card.meaning)+'</p><p class="passage" lang="en">'+esc(card.cloze)+'</p><p>'+esc(card.translation)+'</p>';
      if (!feedback) {
        inner+='<form data-word-form class="stack"><label class="word-filter">填入这个词<input type="text" data-word-answer value="'+esc(state.draft)+'" placeholder="输入英文单词" autocapitalize="none" autocomplete="off" spellcheck="false" aria-describedby="word-input-status"></label>'+
        '<div id="word-input-status" class="meta" role="status"></div><div class="actions"><button type="submit" class="primary">检查拼写</button>'+button('skip','想不起来，看答案')+'</div></form>';
      } else {
        const g=state.grade;
        inner+='<div role="status" class="feedback '+(g.correct?'correct':'wrong')+'"><strong>'+esc(g.correct?'拼对了':g.value?'再记一次':'一起读一遍')+'</strong>'+
          (!g.correct&&g.value?'<p>你填写了 <span lang="en">'+esc(g.value)+'</span></p>':'')+
          '<p><span lang="en">'+esc(card.word)+'</span> · '+esc(card.meaning)+'</p><p lang="en">'+esc(card.example)+'</p><p>搭配 <span lang="en">'+esc(card.phrase)+'</span></p></div><div class="actions">'+button(isDaily?'next':'again',isDaily?(state.index+1===state.ids.length?'完成今日单词':'下一个词'):'再练一次','primary')+button('audio','听发音')+'</div><span class="meta" data-word-voice role="status"></span>';
      }
    }
    S.view({title:isDaily?'今日单词':'单词卡',kicker:progress,back:'words',body:'<section class="card stack word-module">'+top+inner+'</section>'});
  }
  function stopVoice(){if(voice){voice.onended=null;voice.pause();voice=null;}}
  function playWord(){
    const {card}=current();
    const note=document.querySelector('[data-word-voice]');
    stopVoice();
    const source=window.WORD_AUDIO?.[card.word];
    if (!source) {if(note)note.textContent='暂时无法播放，请重试。';return;}
    voice=new Audio(source);
    if(note)note.textContent='正在播放';
    voice.onended=()=>{if(note.isConnected)note.textContent='';};
    voice.play().catch(()=>{if(note.isConnected)note.textContent='没有播放成功，请再点一次。';});
  }
  function grade(skipped) {
    const {card,state,isDaily}=current();
    if (!card || state.phase!=='spell') return;
    const input=document.querySelector('[data-word-answer]');
    const value=skipped?'':input.value.trim();
    if (!skipped&&!value) {document.getElementById('word-input-status').textContent='先输入一个词，或点「想不起来」。';input.focus();return;}
    const correct=!skipped && value.toLowerCase()===card.word;
    state.grade={correct,value};state.phase='graded';state.draft='';
    if (isDaily && correct) state.score++;
    schedule(card,correct);
    S.save();studyCard();
  }
  function route({id}) {
    stopVoice();path=id||'';
    if (path==='sources') sources();
    else if (path==='today'||byId.has(path)) studyCard();
    else catalogue();
  }
  document.addEventListener('input',ev=>{
    if (ev.target.matches('[data-word-search]')) {filters.search=ev.target.value;filters.limit=20;updateList();}
    if (ev.target.matches('[data-word-answer]')) {current().state.draft=ev.target.value;S.save();}
  });
  document.addEventListener('change',ev=>{
    if (ev.target.matches('[data-word-filter]')) {filters[ev.target.dataset.wordFilter]=ev.target.value;filters.limit=20;updateList();}
  });
  document.addEventListener('submit',ev=>{
    if(ev.target.matches('[data-word-form]')) {ev.preventDefault();grade(false);}
  });
  document.addEventListener('click',ev=>{
    const b=ev.target.closest('[data-word-act]');if(!b)return;
    const act=b.dataset.wordAct;
    if (act==='more'){filters.limit+=20;updateList();return;}
    if (act==='scope'){filters.saved=b.dataset.value==='saved';filters.limit=20;catalogue();return;}
    if (act==='audio'){playWord();return;}
    const {card,state,isDaily}=current();
    if (!card)return;
    stopVoice();
    if (act==='favorite'){const fav=memory().favorites;if(fav[card.id])delete fav[card.id];else fav[card.id]=true;}
    if (act==='flip') {state.phase='back';delete state.guessResult;}
    if (act==='guess') {state.phase='guess';delete state.guessResult;}
    if (act==='meaning' && state.phase==='guess') {state.guessResult=choices(card)[Number(b.dataset.value)]===card.meaning;state.phase='back';}
    if (act==='spell'||act==='again'){state.phase='spell';state.draft='';state.grade=null;}
    if (act==='skip'){grade(true);return;}
    if (act==='next'&&isDaily&&state.phase==='graded'&&!state.done){
      if (state.index+1===state.ids.length) {state.done=true;S.complete('words');}
      else {state.index++;state.phase='front';state.draft='';state.grade=null;delete state.guessResult;}
    }
    S.save();studyCard();
  });
  window.addEventListener('hashchange',stopVoice);
  S.register('words',route);
})();
