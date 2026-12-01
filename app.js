(() => {
  'use strict';
  const course = window.COURSE;
  const app = document.getElementById('app');
  const member=window.FULLSTOP_MEMBER;
  if(!member||member!==window.MemberAppAPI?.memberId||member!==window.ProgressSync?.member)return;
  const storageKey=window.ProgressSync.key('fullstop-campus-v1');
  const labels = {word:'情境记词', grammar:'语法拆句', listen:'听力练习', read:'短篇阅读', order:'动手组句', recall:'温故知新'};
  const exams=window.FULLSTOP_EXAMS;
  const receipts=[
    ['RENEWED','续借成功','归还日顺延 7 天'],
    ['WEEKDAYS','工作日菜单','周一至周五'],
    ['FOUND','失物已登记','一把雨伞已送达招领处'],
    ['SCIENCE BUILDING','已标记位置','理科楼'],
    ['POSTER','海报印单','招新海报已选中'],
    ['GYM','已切换场地','活动移至室内体育馆'],
    ['BORROW','借用申请','相机借用请求已发出']
  ];
  const modeName = {lesson:'每日一课',replay:'重练本课',review:'错题复习',listen:'听力专项',read:'阅读专项',exam:'备考练习'};
  const encode = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const two = n => String(n).padStart(2,'0');
  const keyOf = (day, index) => day + '.' + index;
  const validDay = day => Number.isInteger(day) && day >= 0 && day < course.length;
  function resolveKey(key) {
    const [unit,index]=key.split('.'), exam=unit.startsWith('e');
    const d=Number(exam?unit.slice(1):unit), i=Number(index);
    return {d,i,exam,unit:(exam?exams:course)[d]};
  }
  const itemFor = key => { const {unit,i}=resolveKey(key); return unit?.questions[i]; };
  const empty = () => ({ active:0, lessons:{}, mistakes:{} });
  let data = empty(), storageOK = true;
  function readProgress() {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return saved && typeof saved.lessons === 'object' && saved.lessons && typeof saved.mistakes === 'object' && saved.mistakes ? Object.assign(empty(),saved) : empty();
  }
  try {data=readProgress();} catch { storageOK = false; }
  const save = () => {
    try {
      const serialized=JSON.stringify(data);
      if(localStorage.getItem(storageKey)===serialized)return;
      if(member&&window.ProgressSync?.saveClassic)window.ProgressSync.saveClassic(serialized);
      else localStorage.setItem(storageKey,serialized);
      window.dispatchEvent(new Event('fullstop-classic-saved'));
    } catch {storageOK=false;}
  };
  function lesson(d) {
    return data.lessons[d] || (data.lessons[d] = {pos:0, done:false, records:{}, draft:null});
  }
  const completed = () => course.filter((_,d)=>lesson(d).done).length;
  const misses = () => Object.keys(data.mistakes).filter(k=>itemFor(k)).sort((a,b)=>data.mistakes[a].last-data.mistakes[b].last);
  function currentDay() {
    if(validDay(data.active) && !lesson(data.active).done) return data.active;
    const next=course.findIndex((_,d)=>!lesson(d).done);
    return next < 0 ? 0 : next;
  }
  let screen='home', run=null, hint=false, selection=[], chosen=null, transcript=false, slow=false, sound=null;
  function stopSound() { if(sound){sound.onended=null; sound.onerror=null; sound.pause();sound=null;} }
  function resetQuestion() { stopSound();hint=false;selection=[];chosen=null;transcript=false;slow=false; }
  function btn(action, label, cls='secondary', value='', extra='') {
    return '<button type="button" class="'+cls+'" data-act="'+action+'" data-value="'+encode(value)+'" '+extra+'>'+label+'</button>';
  }
  function shell(content) {
    const home=screen==='home';
    app.innerHTML='<div class="shell"><header class="topbar">'+btn('home','<span class="brand-mark" aria-hidden="true"></span><span class="brand-name">句点</span><span class="brand-en" lang="en">FULL STOP</span>','brand','','aria-label="句点英语首页"')+
      (home?btn('practice','专项练习','nav-action'):btn('home','回首页','nav-action'))+'</header>'+content+
      (!storageOK?'<p class="hint" role="status">当前浏览器无法保存进度。请用手机自带浏览器打开，或在本次打开期间继续学习。</p>':'')+'</div>';
  }
  function scrollStart() {window.scrollTo(0,0);}
  function showHome() {
    resetQuestion();run=null;screen='home';
    const d=currentDay(), unit=course[d], allDone=completed()===course.length, pos=lesson(d).pos, count=misses().length;
    const rows=course.map((u,i)=>{
      const record=lesson(i), state=record.done?'已完成':record.pos?'学习中':i===d?'今日':'可学习';
      return btn('lesson','<span class="day-num">'+two(i+1)+'</span><span class="day-info"><span class="day-name">'+encode(u.scene)+'</span><span class="day-topic">'+encode(u.title)+'</span></span><span class="day-state">'+state+'</span>', 'day-row '+(record.done?'is-done':i===d?'is-current':''),i);
    }).join('');
    shell('<div class="home-grid enter"><section class="hero"><div class="hero-copy"><p class="eyebrow">'+(allDone?'七天课程已完成':'第 '+two(d+1)+' / 07 天　·　'+encode(unit.title))+'</p><h1 class="hero-title">'+(allDone?'七天，学完了<em>。</em>':encode(unit.scene)+'<em>。</em>')+'</h1><p class="hero-desc">'+(allDone?'再做一道曾经卡住的题，看看这次能不能独立答对。':encode(unit.intro))+'</p></div><div class="hero-art" aria-hidden="true"></div><div class="hero-footer">'+
      (allDone?btn(count?'review':'practice',count?'复习错题':'去做专项练习','primary'):btn('lesson',pos||lesson(d).draft?'继续第 '+(pos+1)+' 题':'开始今天的练习','primary',d))+'</div></section><section class="week-panel"><div class="section-head"><h2>七天学习计划</h2><small>'+completed()+' / 7 天完成</small></div><div class="week-list">'+rows+'</div></section></div><div class="home-bottom">'+btn('review','<strong>我的错题</strong><span>'+count+' 道待复习</span>','review-link')+'</div>');scrollStart();
  }
  function practice() {
    resetQuestion();screen='practice';run=null;
    shell('<section class="study-wrap enter"><div class="section-head"><h1 class="plan-title">专项练习</h1></div><div class="home-bottom">'+
      btn('drill','<strong>听力练习</strong><span>7 段校园对话与独白</span>','review-link','listen')+
      btn('drill','<strong>短篇阅读</strong><span>7 篇通知与短文</span>','review-link','read')+
      btn('review','<strong>我的错题</strong><span>'+misses().length+' 道待复习</span>','review-link')+'</div><section class="exam-list"><div class="section-head"><h2>考前练习</h2><small>原创基础题</small></div><div class="home-bottom">'+exams.map((u,i)=>btn('exam','<strong>'+encode(u.scene)+'</strong><span>4 道</span>','review-link',i)).join('')+'</div><p class="exam-note">专升本练习覆盖通用基础，具体题型以报考地当年大纲为准。</p></section></section>');scrollStart();
  }
  function review() {
    screen='review';resetQuestion();const keys=misses();
    shell('<section class="study-wrap enter"><div class="section-head"><h1 class="plan-title">我的错题</h1><small>'+keys.length+' 道</small></div><div class="question-card"><h2 class="q-title">'+(keys.length?'换个例子，再试一次。':'这里还没有待复习的题。')+'</h2><p class="hero-desc">'+(keys.length?'答错或用过提示的题会留在这里。独立做对后，这一题就学过关了。':'答错的题和看提示才答对的题，会自动收在这里。')+'</p><div class="button-row">'+(keys.length?btn('review-start','开始复习','primary'):btn('home','回到今天的课','primary'))+'</div></div></section>');scrollStart();
  }
  function start(mode,d=0) {
    let keys=[],pos=0;
    if(mode==='lesson'){
      const state=lesson(d);
      if(state.done){ finishLesson(d);return; }
      keys=course[d].questions.map((q,i)=>keyOf(d,i));pos=state.pos;data.active=d;
    } else if(mode==='replay'){keys=course[d].questions.map((_,i)=>keyOf(d,i));}
    else if(mode==='exam'){keys=exams[d].questions.map((_,i)=>'e'+d+'.'+i);}
    else if(mode==='review'){ keys=misses();if(!keys.length){review();return;} }
    else {course.forEach((u,d)=>u.questions.forEach((q,i)=>{if(q.kind===mode)keys.push(keyOf(d,i));}));}
    run={mode,keys,pos,good:0};screen='study';resetQuestion();
    if(mode==='lesson'){
      const draft=lesson(d).draft;
      if(draft && draft.pos===pos){chosen=draft.chosen??null;hint=!!draft.hint;selection=draft.selection||[];}
    }
    save();renderQuestion();scrollStart();
  }
  function activeItem(){
    const key=run.keys[run.pos], {d,i,unit,exam}=resolveKey(key), original=unit.questions[i];
    const q=run.mode==='review'&&original.transfer?{...original.transfer,kind:'recall'}:original;
    return {key,d,i,q,unit,exam};
  }
  function keepDraft(){
    if(run?.mode==='lesson'){const {d}=activeItem();lesson(d).draft={pos:run.pos,chosen,hint,selection:[...selection]};save();}
  }
  function orderOK(arr, answer) {return arr.length===answer.length&&arr.every((v,i)=>v===answer[i]);}
  function check(value) {
    if(chosen!==null)return;
    const {key,d,i,q}=activeItem();
    const correct = Array.isArray(q.answer)?orderOK(value,q.answer):q.answer===value;
    chosen={value,correct};
    if(correct&&!hint)run.good++;
    if(run.mode==='lesson')lesson(d).records[i]={correct,assisted:hint};
    if(!correct||hint) data.mistakes[key]={last:Date.now()};
    else if(run.mode==='review') delete data.mistakes[key];
    keepDraft();save();renderQuestion();
    const feedback=app.querySelector('.feedback');
    if(feedback && feedback.getBoundingClientRect().bottom>window.innerHeight)feedback.scrollIntoView({block:'nearest'});
  }
  function next(){
    if(!chosen)return;
    const {d}=activeItem();run.pos++;resetQuestion();
    if(run.mode==='lesson'){
      const l=lesson(d);l.pos=run.pos;l.draft=null;
      if(run.pos>=run.keys.length){l.done=true;data.active=currentDay();save();finishLesson(d);return;}
      save();
    }
    if(run.pos>=run.keys.length){
      screen='finish';const mode=run.mode;
      shell('<section class="study-wrap"><div class="finish enter"><p class="eyebrow">'+modeName[mode]+'</p><h1 class="q-title">这组练完了。</h1><p class="hero-desc">'+run.keys.length+' 道里，你独立答对了 '+run.good+' 道。'+(misses().length?'待复习的题已收进错题本。':'')+'</p><div class="button-row">'+btn('home','回到首页','primary')+'</div></div></section>');scrollStart();return;
    }
    renderQuestion();scrollStart();
  }
  function finishLesson(d){
    screen='finish';resetQuestion();const l=lesson(d),u=course[d],score=Object.values(l.records).filter(a=>a.correct&&!a.assisted).length;
    shell('<section class="study-wrap"><div class="finish enter"><p class="eyebrow">第 '+two(d+1)+' 天 · '+encode(u.title)+'</p><h1 class="q-title">'+encode(u.scene)+'，完成。</h1><p>独立答对 '+score+' / '+u.questions.length+' 道</p><div class="passage" lang="en">'+encode(u.pattern)+'</div><p class="lesson-note">'+encode(u.rule)+'</p><div class="button-row">'+btn('home','回到学习计划','primary')+btn('retry','再练本课','secondary',d)+'</div></div></section>');scrollStart();
  }
  function audioMarkup(q){
    return '<div class="audio-panel">'+btn('play',sound&&!sound.paused?'暂停播放':'播放听力','audio-button')+btn('slow',slow?'切回正常速度':'慢一点','quiet')+btn('transcript',transcript?'收起原文':'看原文','quiet')+'</div><p class="sr-only" id="audio-status" role="status"></p>'+(transcript?'<div class="passage" lang="en">'+encode(q.audioText)+'</div>':'');
  }
  function orderMarkup(q) {
    const disabled=chosen?'disabled':'';
    return '<div class="answer-tray" aria-label="已排列的词块">'+(selection.length?selection.map((v,i)=>btn('remove',encode(q.options[v]),'chip',i,disabled+' aria-label="移除 '+encode(q.options[v])+'"')).join(''):'依次点下面的词块组句')+'</div><div class="word-bank">'+q.options.map((w,i)=>btn('chip',encode(w),'chip '+(selection.includes(i)?'chip-taken':''),i,selection.includes(i)||chosen?'disabled':'')).join('')+'</div>'+(!chosen?btn('order-check','检查句子','primary','',selection.length===q.answer.length?'':'disabled'):'');
  }
  function renderQuestion() {
    const {d,q,unit,exam}=activeItem(),total=run.keys.length;
    const options = q.kind==='order'?orderMarkup(q):'<div class="options">'+q.options.map((o,i)=>{
      const state=!chosen?'':i===q.answer?' correct':i===chosen.value?' wrong':'';
      const tag=state===' correct'?'✓':state===' wrong'?'×':String.fromCharCode(65+i);
      return btn('pick','<span class="opt-letter" aria-hidden="true">'+tag+'</span><span>'+encode(o)+'</span>','option'+state,i,chosen?'disabled':'');}).join('')+'</div>';
    const expected=Array.isArray(q.answer)?q.answer.map(i=>q.options[i]).join(' '):q.options[q.answer];
    const receipt=q.kind==='word'&&chosen?.correct&&!exam?'<div class="receipt"><span lang="en">'+receipts[d][0]+'</span><strong>'+receipts[d][1]+'</strong><span>'+receipts[d][2]+'</span></div>':'';
    const explanation=chosen?'<div class="feedback '+(chosen.correct?'correct':'wrong')+'" role="status"><strong class="feedback-title">'+(chosen.correct?'答对了':'再看一眼')+'</strong>'+(!chosen.correct?'<p>正确答案　'+encode(expected)+'</p>':'')+'<p>'+encode(q.explain)+'</p>'+receipt+'</div>':'';
    shell('<section class="study-wrap"><div class="study-top"><span class="caption">'+modeName[run.mode]+'</span><div class="meter" role="progressbar" aria-label="本组进度" aria-valuemin="0" aria-valuemax="'+total+'" aria-valuenow="'+(run.pos+(chosen?1:0))+'"><div class="meter-fill" style="width:'+((run.pos+(chosen?1:0))/total*100)+'%"></div></div><span>'+(run.pos+1)+' / '+total+'</span></div><article class="question-card"><div class="q-meta"><span class="q-type">'+labels[q.kind]+'</span><span>'+(exam?'备考 · ':'第 '+two(d+1)+' 天 · ')+encode(unit.title)+'</span></div><h1 class="q-title">'+encode(q.prompt)+'</h1>'+(q.text?'<div class="passage">'+encode(q.text)+'</div>':'')+(q.audioText?audioMarkup(q):'')+options+
      (hint?'<div class="hint" role="status"><strong>提示</strong><p>'+encode(q.hint)+'</p></div>':'')+explanation+
      '<div class="button-row">'+(chosen?btn('next',run.pos===total-1?'查看学习小结':'下一题','primary'):!hint?btn('hint','给我个提示','quiet'):'')+'</div></article></section>');
  }
  function play() {
    const {d}=activeItem();
    if(!sound){
      sound = new Audio(window.FULLSTOP_AUDIO?.[d] || './audio/day-'+(d+1)+'.mp3');
      sound.onended=()=>{ const b=app.querySelector('[data-act="play"]');if(b)b.textContent='再听一遍'; };
      sound.onerror=audioFail;
    }
    const b=app.querySelector('[data-act="play"]');
    if(!sound.paused){sound.pause();b.textContent='继续播放';return;}
    sound.playbackRate=slow?0.8:1;
    sound.play().then(()=>{if(b.isConnected)b.textContent='暂停播放';}).catch(audioFail);
  }
  function audioFail(){
    const el=document.getElementById('audio-status');
    if(el){el.className='hint';el.textContent='音频暂时未能播放，可以再点一次，或点「看原文」。';}
  }
  app.addEventListener('click',event=>{
    const b=event.target.closest('[data-act]');if(!b||b.disabled)return;
    const act=b.dataset.act, val=b.dataset.value, idx=Number(val);
    switch(act){
      case 'home':showHome();break;
      case 'practice':practice();break;
      case 'review':review();break;
      case 'review-start':start('review');break;
      case 'drill':start(val);break;
      case 'lesson':if(validDay(idx))start('lesson',idx);break;
      case 'retry':if(validDay(idx))start('replay',idx);break;
      case 'exam':if(exams[idx])start('exam',idx);break;
      case 'hint':hint=true;keepDraft();renderQuestion();break;
      case 'pick':check(idx);break;
      case 'next':next();break;
      case 'chip':if(!selection.includes(idx)){selection.push(idx);keepDraft();renderQuestion();}break;
      case 'remove':selection.splice(idx,1);keepDraft();renderQuestion();break;
      case 'order-check':check([...selection]);break;
      case 'play':play();break;
      case 'slow':slow=!slow;if(sound)sound.playbackRate=slow?0.8:1;renderQuestion();break;
      case 'transcript':transcript=!transcript;if(transcript&&!chosen){hint=true;keepDraft();}renderQuestion();break;
    }
  });
  window.fullstopStopLegacyAudio=stopSound;
  window.addEventListener('fullstop-classic-restored',()=>{
    try {data=readProgress();} catch {return;}
    // Resume the authoritative lesson and draft without writing it back as a new edit.
    if(screen==='study'&&run?.mode==='lesson'){
      const d=resolveKey(run.keys[run.pos]).d,s=lesson(d);
      if(s.done){finishLesson(d);return;}
      if(Number.isInteger(s.pos)&&s.pos>=0&&s.pos<run.keys.length){
        resetQuestion();run.pos=s.pos;
        if(s.draft?.pos===s.pos){chosen=s.draft.chosen??null;hint=!!s.draft.hint;selection=s.draft.selection||[];}
        renderQuestion();return;
      }
    }
    if(screen==='study'&&run?.keys?.[run.pos]&&run.mode!=='lesson'){renderQuestion();return;}
    if(screen==='review')review();else if(screen==='practice')practice();else showHome();
  });
  showHome();
})();
