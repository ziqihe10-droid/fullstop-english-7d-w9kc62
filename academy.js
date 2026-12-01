(() => {
  'use strict';
  const root = document.getElementById('academy');
  const classic = document.getElementById('classic-shell');
  const routes = new Map();
  const sync=window.ProgressSync;
  if(!sync?.member||sync.member!==window.MemberAppAPI?.memberId)return;
  const scoped=name=>sync.key(name);
  const key=scoped('fullstop-exam-v2'), classicKey=scoped('fullstop-campus-v1'),setupKey=scoped('fullstop-setup');
  const tracks = {
    cet4:{label:'大学英语四级',short:'四级',code:'CET-4',description:'积累核心词汇，听懂校园对话，读懂考试文章。'},
    cet6:{label:'大学英语六级',short:'六级',code:'CET-6',description:'拆解长句，训练论证阅读、翻译和写作。'},
    hubei:{label:'湖北普通专升本',short:'湖北专升本',code:'湖北',description:'从基础语法起步，练习自己填词、改写和翻译。'}
  };
  const phases = [
    {name:'单词与语法',brief:'记住词义和搭配，找准句子的主干。'},
    {name:'应试与真题',brief:'对照原卷限时作答，回看错题的证据。'},
    {name:'作文与冲刺',brief:'独立写一篇，再按结构、语法和用词修改。'}
  ];
  const taskDefs={
    words:{label:'今日单词',desc:'有词到期时，可以先复习，也可以直接学新词。',href:'words/task'},
    patterns:{label:'今日句型',desc:'拆一句，练三题，再自己写一句。',href:'patterns/today'},
    papers:{label:'真题练习',desc:'看原卷，做本次指定练习，记录错因。',href:'papers/today'},
    writing:{label:'作文训练',desc:'读题、起草、对照范文，留下一次修改。',href:'writing/today'}
  };
  const fresh=()=>({version:2,goal:null,words:{},patterns:{},papers:{},writing:{},days:{}});
  let state=fresh(), storageOK=true;
  try{const old=JSON.parse(localStorage.getItem(key));if(old?.version===2)state={...state,...old};}
  catch{storageOK=false;}
  let draft=null, editing=false, lastPath='',currentName='',renderDay='';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function save(){
    try{if(sync?.member)sync.save(state);else localStorage.setItem(key,JSON.stringify(state));storageOK=true;}
    catch{storageOK=false;let notice=document.getElementById('save-warning');if(!notice){notice=document.createElement('div');notice.id='save-warning';notice.setAttribute('role','alert');notice.className='hint';document.body.prepend(notice);}notice.textContent='浏览器未能保存这次进度。可以在「计划与存档」导出本机记录。';}
  }
  const pad=n=>String(n).padStart(2,'0');
  const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());};
  function dayNum(s){return Math.floor(Date.parse(s+'T00:00:00Z')/86400000);}
  const dateAt=n=>new Date(n*86400000).toISOString().slice(0,10);
  const plus=(s,n)=>dateAt(dayNum(s)+n);
  function validDate(s){return /^\d{4}-\d\d-\d\d$/.test(s||'')&&Number.isFinite(dayNum(s))&&dateAt(dayNum(s))===s;}
  function validGoal(g){return !!g && Object.hasOwn(tracks,g.track)&&validDate(g.exam)&&validDate(g.start)&&g.start<=g.exam;}
  if(!validGoal(state.goal))state.goal=null;
  function niceDate(s,year=false){const [y,m,d]=s.split('-').map(Number);return (year?y+'年':'')+m+'月'+d+'日';}
  function allocations(n){
    if(n<=0)return [0,0,0];
    if(n===1)return [0,0,1];
    if(n===2)return [0,1,1];
    const foundation=Math.max(1,Math.min(n-2,Math.round(n*.55)));
    const practice=Math.max(1,Math.min(n-foundation-1,Math.round(n*.30)));
    return [foundation,practice,n-foundation-practice];
  }
  function schedule(goal,on=today()){
    const length=Math.max(0,dayNum(goal.exam)-dayNum(goal.start)), remaining=dayNum(goal.exam)-dayNum(on);
    const durations=allocations(length);let offset=0;
    const blocks=durations.map((days,i)=>{const start=plus(goal.start,offset);offset+=days;return {...phases[i],days,start,end:plus(goal.start,offset-1)};});
    const index=remaining<=0?-1:blocks.findIndex(b=>b.days&&on>=b.start&&on<=b.end);
    return {length,remaining,blocks,index};
  }
  function tasksFor(goal,date=today()){
    const s=schedule(goal,date);
    if(s.remaining<=0||date<goal.start)return [];
    return [['words','patterns'],['papers','patterns'],['writing','words']][s.index]||[];
  }
  const dayKey=()=>state.goal.track+'/'+today();
  const done=()=>state.days[dayKey()]||{};
  function complete(kind,source){
    if(!state.goal||!taskDefs[kind])return;
    const record=state.days[dayKey()]||(state.days[dayKey()]={});
    if(source==='offline' && record[kind]!==true)record[kind]='offline';
    else if(source!=='offline')record[kind]=true;
    save();
  }
  function link(route,label,cls='secondary'){return '<a class="'+esc(cls)+'" href="#/'+esc(route)+'">'+esc(label)+'</a>';}
  function action(name,label,cls='secondary',value=''){return '<button type="button" class="'+cls+'" data-ac="'+name+'" data-value="'+esc(value)+'">'+esc(label)+'</button>';}
  function go(path){const h='#/'+path.replace(/^#?\/?/,'');if(location.hash===h)render();else location.hash=h;}
  const brand='<span class="brand-mark" aria-hidden="true"></span><span class="brand-name">句点</span><span class="brand-en">FULL STOP</span>';
  const tabs=[['today','今日'],['words','单词'],['patterns','句型'],['papers','真题'],['courses','课程']];
  function view({title='',kicker='',back='',body='',wide=false}){
    const setup=currentName==='setup',navActive=currentName==='grammar'?'patterns':tabs.some(x=>x[0]===currentName)?currentName:'today';
    root.innerHTML='<div class="shell academy-shell"><header class="topbar"><a class="brand" href="#/overview" aria-label="我的学习进度">'+brand+'</a>'+
      (setup?(window.FULLSTOP_DESKTOP?'<button class="nav-action" type="button" id="phone-open">手机扫码学习</button>':'<span class="top-private">本机学习</span>'):'<nav class="wide-nav" aria-label="主要模块">'+tabs.map(([k,n])=>link(k,n,'nav-item '+(navActive===k?'selected':''))).join('')+'</nav>'+link('plan','学习计划','nav-action'))+'</header>'+
      '<div class="academy-content '+(wide?'roomy':'')+'">'+
      (title||back?'<div class="view-heading">'+(back?link(back,'返回','back'):'')+'<div>'+(kicker?'<p class="eyebrow">'+esc(kicker)+'</p>':'')+(title?'<h1>'+esc(title)+'</h1>':'')+'</div></div>':'')+body+'</div>'+
      (!setup?'<nav class="mobile-nav" aria-label="底部导航">'+tabs.map(([k,n])=>'<a class="'+(navActive===k?'selected':'')+'" href="#/'+k+'"><i class="nav-icon n-'+k+'" aria-hidden="true"></i>'+n+'</a>').join('')+'</nav>':'')+'</div>';
  }
  function linkSources(items=[]){
    return '<details class="sources"><summary>资料与编写依据</summary>'+items.map(s=>'<p><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.title)+'</a> '+esc(s.note||'')+'</p>').join('')+'</details>';
  }
  function phaseList(plan){
    return '<ol class="phase-list">'+plan.blocks.map((b,i)=>'<li class="'+(plan.index===i?'now':'')+'"><div class="phase-k"><span>'+['基础','应试','冲刺'][i]+'</span><b>'+b.days+' 天</b></div><div><strong>'+b.name+'</strong><p>'+(!b.days?'本次短期计划跳过此阶段':niceDate(b.start)+' — '+niceDate(b.end))+'</p></div></li>').join('')+'</ol>';
  }
  function startSetup(reset=false){
    if(!draft&&!reset){try{const saved=JSON.parse(sessionStorage.getItem(setupKey));if(saved&&[1,2,3].includes(saved.step)&&validDate(saved.month+'-01')&&(saved.step===1||tracks[saved.track])&&(saved.step<3||validDate(saved.exam)&&saved.exam>=today()))draft=saved;}catch{}}
    if(!draft||reset){const g=state.goal;draft={step:1,track:g?.track||'',exam:g?.exam>=today()?g.exam:'',month:(g?.exam>=today()?g.exam:today()).slice(0,7)};}
  }
  function proposedGoal(){
    return state.goal?.track===draft.track&&state.goal?.exam===draft.exam
      ? state.goal : {track:draft.track,exam:draft.exam,start:today()};
  }
  function calendar(){
    const first=draft.month+'-01', initial=new Date(first+'T12:00:00Z'), offset=(initial.getUTCDay()+6)%7;
    const days=new Date(Date.UTC(initial.getUTCFullYear(),initial.getUTCMonth()+1,0)).getUTCDate();
    const prev=draft.month<=today().slice(0,7);
    return '<div class="calendar"><div class="calendar-head"><strong>'+initial.getUTCFullYear()+' 年 '+(initial.getUTCMonth()+1)+' 月</strong><div><button type="button" data-ac="month" data-value="-1" aria-label="上个月" '+(prev?'disabled':'')+'>‹</button><button type="button" data-ac="month" data-value="1" aria-label="下个月">›</button></div></div><div class="calendar-grid">'+
      '一二三四五六日'.split('').map(c=>'<small>'+c+'</small>').join('')+'<i></i>'.repeat(offset)+Array.from({length:days},(_,i)=>{const date=draft.month+'-'+pad(i+1);return '<button type="button" aria-label="'+date+'" aria-pressed="'+(draft.exam===date)+'" data-ac="date" data-value="'+date+'" class="'+(date===draft.exam?'picked ':'')+(date===today()?'current-date':'')+'" '+(date<today()?'disabled':'')+'>'+(i+1)+'</button>';}).join('')+'</div></div>';
  }
  function onboarding(){
    currentName='setup';startSetup();const step=draft.step;
    const titles=['','先选你的考试','考试定在哪天？','你的备考安排'];
    const captions=['','之后可以在学习计划里更换目标。','以你的报考通知为准，日期也可以以后修改。','每天打开首页，就能看到当日要做的练习。'];
    try{sessionStorage.setItem(setupKey,JSON.stringify(draft));}catch{}
    const left='<div class="setup-intro"><p class="eyebrow">备考设置　/　0'+step+' · 03</p><h1>'+titles[step].replace(/？$/,'')+'<em>'+(step===2?'？':'。')+'</em></h1><p>'+captions[step]+'</p><div class="setup-art" aria-hidden="true"></div><div class="step-line" aria-hidden="true">'+[1,2,3].map(n=>'<i class="'+(n<=step?'filled':'')+'"></i>').join('')+'</div></div>';
    let panel='';
    if(step===1)panel='<div class="target-grid">'+Object.entries(tracks).map(([k,t])=>'<button class="target-card" data-ac="target" data-value="'+k+'"><span class="target-code">'+t.code+'</span><span><strong>'+t.label+'</strong><small>'+t.description+'</small></span><i aria-hidden="true">›</i></button>').join('')+'</div>'+(editing?action('cancel-setup','保留现有计划','quiet'):'<label class="quiet file-pick">已有备份？恢复进度<input id="restore-progress" aria-label="恢复学习进度" type="file" accept=".json,application/json"></label><p id="backup-status" role="status"></p>');
    if(step===2)panel='<div class="calendar-box"><label class="date-line">'+tracks[draft.track].label+'<input type="date" id="exam-date" aria-label="考试日期" min="'+today()+'" value="'+esc(draft.exam)+'"></label>'+calendar()+'<div class="actions">'+action('prev','上一步','quiet')+'<button class="primary" data-ac="preview" '+(!validDate(draft.exam)||draft.exam<today()?'disabled':'')+'>看我的备考安排</button></div></div>';
    if(step===3){
      const target=proposedGoal(),plan=schedule(target);
      panel='<div class="plan-preview"><div class="countdown"><span>'+esc(tracks[draft.track].label)+' · '+niceDate(draft.exam,true)+'</span><div><b>'+plan.remaining+'</b> 天</div></div>'+(target.start<today()?'<p class="meta">沿用 '+niceDate(target.start)+' 开始的计划。以下是各阶段的完整日期。</p>':'')+phaseList(plan)+(plan.remaining===0?'<p>今天就是考试日，可以直接进入单项复习。</p>':'')+'<div class="actions">'+action('prev','修改日期','quiet')+action('commit','进入今天的任务','primary')+'</div></div>';
    }
    view({wide:true,body:'<div class="setup-layout enter">'+left+'<section class="setup-panel">'+panel+'</section></div>'});
  }
  function home(){
    const g=state.goal,plan=schedule(g),tasks=tasksFor(g),doneTasks=done(),stepsDone=tasks.filter(t=>doneTasks[t]).length;
    const next=tasks.find(t=>!doneTasks[t]), label=tracks[g.track].label;
    const status=plan.remaining>0?'距 '+niceDate(g.exam)+' 考试':plan.remaining===0?'今天是考试日':'本次计划已结束';
    const items=tasks.map(k=>'<a class="task '+(doneTasks[k]?'achieved':'')+'" href="#/'+taskDefs[k].href+'"><span class="tick">'+(doneTasks[k]?'✓':'')+'</span><span><strong>'+taskDefs[k].label+'</strong><small>'+(doneTasks[k]==='offline'?'已完成原创离线替代练习':taskDefs[k].desc)+'</small></span><b>'+(doneTasks[k]?'已完成':'去练习')+'</b></a>').join('');
    const cards=[['words','单词','词义、搭配、拼写与到期复习','Aa'],['patterns','句型','划分主干，自己写出完整句子','S+V'],['papers','真题','按目标查卷，限时作答与订正','01']].map(([k,a,b,c])=>'<a href="#/'+k+'" class="module"><span class="module-icon">'+c+'</span><div><h3>'+a+'</h3><p>'+b+'</p></div></a>').join('');
    view({wide:true,body:'<div class="dash-top enter"><section class="dash-main"><div class="eyebrow">'+esc(label)+'　/　'+(plan.index>=0?phases[plan.index].name:'自主复习')+'</div><h1>今天练什么<em>。</em></h1><p>'+niceDate(today(),true)+'　·　'+(tasks.length?'已完成 '+stepsDone+' / '+tasks.length+' 项':'可自由选择练习')+'</p><div class="actions">'+(next?link(taskDefs[next].href,'开始'+taskDefs[next].label,'primary'):link(tasks.length?'patterns':'plan',tasks.length?'自主练习':'查看学习计划','primary'))+'</div></section><aside class="dash-count"><span>'+status+'</span><strong>'+Math.max(0,plan.remaining)+'<small> 天</small></strong>'+link('plan','查看三阶段安排','text-link')+'</aside></div><div class="dash-lower"><section><div class="section-head"><h2>今天的任务</h2></div><div class="task-list">'+(items||'<p class="card">计划内的学习日已结束。可自由练习，也可以设置下次考试。</p>')+'</div></section><section><div class="section-head"><h2>自主练习</h2></div><div class="module-list">'+cards+'</div></section></div><div class="extra-links">'+link('overview','我的学习进度','text-link')+link('writing','作文练习','text-link')+link('basics','听力、阅读与七天基础课','text-link')+(window.FULLSTOP_DESKTOP?'<button class="text-link" type="button" id="phone-open">手机扫码学习</button>':'')+'</div>'+link('settings','设置 · 外观与意见反馈','profile-settings')});
  }
  let installPrompt;
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;});
  document.addEventListener('click',async event=>{
    if(!event.target.closest('[data-install-course]'))return;
    const help=document.querySelector('[data-install-help]');
    if(!installPrompt){if(help)help.hidden=false;return;}
    const prompt=installPrompt;installPrompt=null;
    try{await prompt.prompt();await prompt.userChoice;}catch{if(help)help.hidden=false;}
  });
  function homeEntry(){
    if(window.FULLSTOP_DESKTOP||window.matchMedia('(display-mode: standalone)').matches)return '';
    return '<section class="card stack"><h2>放到手机桌面</h2><div><button class="secondary" type="button" data-install-course>添加桌面入口</button></div><p class="meta" data-install-help hidden>苹果手机用 Safari 打开，点分享按钮，再点「添加到主屏幕」。小米手机用浏览器打开，在菜单里点「添加到桌面」或「安装应用」。从微信打开时，可以先点右上角菜单，选择用浏览器打开。</p></section>';
  }
  function planPage(){
    const g=state.goal,plan=schedule(g),tasks=tasksFor(g),history=Object.entries(state.days).filter(([k])=>k.startsWith(g.track+'/')).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,7);
    const backupNote=window.MemberAppAPI.mode==='device'?'学习记录保存在这台设备的当前浏览器。换手机或清理浏览器前，请先导出；在新设备用相同生日登录后导入。':'用同一个生日登录，可以在手机和电脑接着学。离线更改会在重新联网后同步。导出备份只包含学习记录。';
    view({title:'学习计划',kicker:tracks[g.track].label,back:'today',body:'<div class="split"><article class="card stack"><div class="section-head"><h2>'+niceDate(g.exam,true)+' 考试</h2></div><p class="meta">'+(plan.remaining>0?'距离考试还有 '+plan.remaining+' 天':plan.remaining===0?'今天考试':'本次考试日期已过')+'。按日历天分配，考试当天单独留出。</p>'+phaseList(plan)+'<div>'+action('change','调整目标或日期','secondary')+'</div></article><aside class="stack"><div class="card stack"><h2>最近学习</h2>'+(history.length?history.map(([date,record])=>'<p><strong>'+niceDate(date.split('/')[1])+'</strong>　'+Object.keys(record).filter(k=>taskDefs[k]).map(k=>taskDefs[k].label).join('、')+'</p>').join(''):'<p class="meta">完成今日练习后，会在这里留下记录。</p>')+'</div><div class="card stack"><h2>个人学习存档</h2><p class="meta">'+backupNote+'</p><div class="actions">'+action('backup','导出进度')+'<label class="secondary file-pick">导入进度<input id="restore-progress" type="file" accept=".json,application/json"></label></div><p id="backup-status" role="status"></p></div>'+homeEntry()+'</aside></div>'});
  }
  function exportData(){
    let classicData=null;try{classicData=localStorage.getItem(classicKey);}catch{}
    const file=new Blob([JSON.stringify({format:'fullstop-study-export',version:2,memberId:sync.member,data:state,classic:classicData})],{type:'application/json'});
    const a=document.createElement('a'),url=URL.createObjectURL(file);
    a.href=url;a.download='句点学习进度-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function importData(file){
    const msg=document.getElementById('backup-status');if(!file||!msg)return;
    try{
      if(file.size>20*1024*1024)throw Error();
      const content=JSON.parse(await file.text()),v=content.data;
      if(content.memberId!=null&&content.memberId!==sync.member){msg.textContent='这份备份属于另一个学习账号，请先切换账号。';return;}
      const dict=x=>x!==null && typeof x==='object' && !Array.isArray(x);
      if(content.format!=='fullstop-study-export'||v.version!==2||(v.goal!==null&&!validGoal(v.goal))||!['days','papers','writing','patterns','words'].every(k=>dict(v[k])))throw Error();
      for(const [bucket,fields] of [[v.words,['progress','favorites','paused']],[v.patterns,['profiles']],[v.papers,['records']],[v.writing,['days','drafts','latest','counts']]]){
        if(fields.some(field=>bucket[field]!==undefined&&!dict(bucket[field])))throw Error();
      }
      const question=content.memberId?'要用这份备份恢复当前账号的学习进度吗？':'这份旧备份没有账号标记。确认它是你自己的，并导入当前账号吗？';
      if(!window.confirm(question)){msg.textContent='已保留当前进度。';return;}
      let classicData=null;if(content.classic){const c=JSON.parse(content.classic);if(!dict(c.lessons)||!dict(c.mistakes))throw Error();classicData=content.classic;}
      if(window.MemberAppAPI.memberId!==sync.member){msg.textContent='请重新登录自己的账号再导入。';return;}
      const previous=localStorage.getItem(key), previousClassic=localStorage.getItem(classicKey);
      try{
        if(sync?.member){sync.save(v);if(classicData)sync.saveClassic(classicData);}
        else{localStorage.setItem(key,JSON.stringify(v));if(classicData)localStorage.setItem(classicKey,classicData);}
      }catch(err){
        if(previous===null)localStorage.removeItem(key);else localStorage.setItem(key,previous);
        if(previousClassic===null)localStorage.removeItem(classicKey);else localStorage.setItem(classicKey,previousClassic);
        throw err;
      }
      location.reload();
    }catch{msg.textContent='没有导入成功，请选择从句点导出的学习进度文件。';}
  }
  function render(){
    const path=location.hash.replace(/^#\/?/,'')||'today', [part,queryString='']=path.split('?');
    const components=part.split('/'), name=components[0];let id='';
    try{id=decodeURIComponent(components.slice(1).join('/'));}catch{}
    if(currentName==='basics'&&name!=='basics')window.fullstopStopLegacyAudio?.();
    currentName=name;
    root.hidden=false;classic.hidden=true;
    if(name==='overview' && routes.has('overview'))routes.get('overview')();
    else if(name==='today'&&!state.goal&&routes.has('overview'))routes.get('overview')();
    else if(name==='setup'||(!state.goal&&!['words','settings','papers','courses','basics','patterns','grammar','writing'].includes(name)))onboarding();
    else if(name==='today')home();
    else if(name==='plan')planPage();
    else if(name==='basics'){root.hidden=true;classic.hidden=false;}
    else if(routes.has(name))routes.get(name)({id,query:new URLSearchParams(queryString)});
    else home();
    if(lastPath!==path){window.scrollTo(0,0);lastPath=path;}
    renderDay=today();
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-ac]');if(!b||b.disabled)return;
    switch(b.dataset.ac){
      case 'target':if(tracks[b.dataset.value]){draft.track=b.dataset.value;draft.step=2;onboarding();}break;
      case 'date':draft.exam=b.dataset.value;onboarding();break;
      case 'month':{const x=new Date(draft.month+'-01T12:00:00Z');x.setUTCMonth(x.getUTCMonth()+Number(b.dataset.value));draft.month=x.toISOString().slice(0,7);onboarding();break;}
      case 'prev':draft.step=Math.max(1,draft.step-1);onboarding();break;
      case 'preview':if(validDate(draft.exam)&&draft.exam>=today()){draft.step=3;onboarding();}break;
      case 'commit':
        if(!validDate(draft.exam)||draft.exam<today()){draft.step=2;onboarding();break;}
        state.goal=proposedGoal();
        save();draft=null;editing=false;try{sessionStorage.removeItem(setupKey);}catch{}go('today');break;
      case 'change':editing=true;startSetup(true);go('setup');break;
      case 'cancel-setup':draft=null;editing=false;go('plan');break;
      case 'backup':exportData();break;
    }
  });
  document.addEventListener('input',e=>{
    if(e.target.id!=='exam-date'||!draft)return;
    const value=e.target.value,okay=validDate(value)&&value>=today();
    draft.exam=okay?value:'';
    const next=document.querySelector('[data-ac=preview]');if(next)next.disabled=!okay;
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='exam-date'){draft.exam=validDate(e.target.value)&&e.target.value>=today()?e.target.value:'';if(draft.exam)draft.month=draft.exam.slice(0,7);onboarding();}
    if(e.target.id==='restore-progress')importData(e.target.files[0]);
  });
  function reconcile(target,source){
    for(const k of Object.keys(target))if(!Object.hasOwn(source,k))delete target[k];
    for(const [k,value] of Object.entries(source)){
      if(['__proto__','constructor','prototype'].includes(k))continue;
      const old=target[k];
      if(old && value && typeof old==='object' && typeof value==='object' && !Array.isArray(old) && !Array.isArray(value))reconcile(old,value);
      else target[k]=value;
    }
  }
  function applyRemote(value){
    if(value.version!==2||!(value.goal===null||validGoal(value.goal)))return;
    const changedGoal=JSON.stringify(state.goal)!==JSON.stringify(value.goal);
    reconcile(state,{...fresh(),...value});
    if(currentName && (changedGoal||currentName==='today'||currentName==='overview'||currentName==='plan'))render();
    window.dispatchEvent(new Event('fullstop-progress-restored'));
  }
  function boot(){
    if(window.FULLSTOP_PRIVATE && !sync?.member){
      window.MemberAppGate?.expired();return;
    }
    const begin=()=>{
      window.addEventListener('hashchange',render);
      const newDay=()=>{if(!document.hidden&&today()!==renderDay)render();};
      document.addEventListener('visibilitychange',newDay);setInterval(newDay,30000);
      if(!sync?.member)window.addEventListener('storage',e=>{
        if(e.key!==key||!e.newValue)return;
        try{applyRemote(JSON.parse(e.newValue));}catch{}
      });
      render();
    };
    if(!sync?.member){begin();return;}
    window.addEventListener('fullstop-sync-status',()=>{
      if(sync.status==='auth')window.MemberAppGate?.expired();
    });
    root.innerHTML='<div class="card" role="status">正在读取你的学习进度…</div>';
    sync.start({getState:()=>state,defaults:fresh(),applyRemote}).then(()=>{
      if(sync.status==='auth')return;
      let local=false;try{local=!!localStorage.getItem(key);}catch{}
      if(sync.status==='device'||sync.status==='storage-error'||sync.status==='synced'||local){begin();return;}
      root.innerHTML='<div class="card stack"><p role="status">这台设备还没有你的存档，请联网读取学习进度。</p><button type="button" class="secondary" data-retry-progress>重新读取</button></div>';
      root.querySelector('[data-retry-progress]').onclick=()=>sync.flush();
      const resume=()=>{if(sync.status==='synced'){window.removeEventListener('fullstop-sync-status',resume);begin();}};
      window.addEventListener('fullstop-sync-status',resume);
    });
  }
  window.Study={state,save,today,complete,register:(name,fn)=>routes.set(name,fn),esc,go,link,view,linkSources,tracks,schedule,tasksFor,plus,boot};
})();
