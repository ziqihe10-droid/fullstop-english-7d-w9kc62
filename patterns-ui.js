(() => {
  'use strict';
  const S = window.Study;
  const lessons = window.PATTERN_LIBRARY;
  const byId = new Map(lessons.map(item => [item.id, item]));
  const levels = {base:'基础起步', cet4:'四级进阶', cet6:'六级提高'};
  const esc = S.esc;
  let current = {id:'', query:new URLSearchParams()};
  let reviewResult = null;

  function profile() {
    const track = S.state.goal?.track || 'cet4';
    const profiles = S.state.patterns.profiles || (S.state.patterns.profiles = {});
    return profiles[track] || (profiles[track] = {sessions:{}, history:{}, daily:{}, errors:{}});
  }
  function available(track) {
    return track === 'cet6' ? lessons : lessons.filter(item => item.level !== 'cet6');
  }
  function fresh() {
    return {stage:'learn', pos:0, picks:[], draft:'', revealed:false, rating:null};
  }
  function daily(p) {
    const day = S.today();
    if (!p.daily[day]) {
      const pool = available(S.state.goal?.track || 'cet4').slice();
      const selected = pool.find(item => !p.history[item.id]) ||
        pool.sort((a, b) => p.history[a.id].day.localeCompare(p.history[b.id].day))[0];
      p.daily[day] = {id:selected.id, done:false};
      if (p.sessions[selected.id]?.stage === 'done') p.sessions[selected.id] = fresh();
      S.save();
    }
    return p.daily[day];
  }
  function button(action, label, className='secondary', value='', extra='') {
    return '<button type="button" class="'+className+'" data-pat-act="'+action+'" data-pat-val="'+esc(value)+'" '+extra+'>'+esc(label)+'</button>';
  }
  function refresh() { render(current); }
  function openLesson(p) {
    return byId.get(current.id === 'today' ? daily(p).id : current.id);
  }
  function session(p, item) { return p.sessions[item.id] || (p.sessions[item.id] = fresh()); }
  function keyFor(id, index) { return id+'/'+index; }
  function score(item, run) {
    return item.questions.reduce((sum, question, index) => sum + Number(run.picks[index] === question.answer), 0);
  }
  function finish(p, item, run) {
    if (run.stage === 'done' || !run.rating || run.picks.length !== item.questions.length) return;
    const assignment = daily(p);
    run.stage = 'done';
    const previous = p.history[item.id];
    p.history[item.id] = {day:S.today(), score:score(item,run), rating:run.rating, times:(previous?.times || 0)+1};
    if (assignment.id === item.id && !assignment.done) {
      assignment.done = true;
      S.complete('patterns');
    }
    S.save();
  }
  function routeWithFilters(level, group) {
    const params = new URLSearchParams();
    if (level) params.set('level',level);
    if (group) params.set('group',group);
    const query = params.toString();
    return 'patterns'+(query?'?'+query:'');
  }
  function catalog(p) {
    const level = current.query.get('level') || '';
    const group = current.query.get('group') || '';
    const selected = daily(p);
    const todayLesson = byId.get(selected.id);
    const groups = [...new Set(lessons.map(item => item.group))];
    const shown = lessons.filter(item => (!level || item.level===level) && (!group || item.group===group));
    const filters = '<div class="card stack pattern-filters"><div><label>学习层级</label><div class="actions">'+
      S.link(routeWithFilters('',group),'全部','pill '+(!level?'active':''))+Object.entries(levels).map(([k,v])=>S.link(routeWithFilters(k,group),v,'pill '+(level===k?'active':''))).join('')+
      '</div></div><label class="pat-select">主题<select data-pat-group><option value="">全部主题</option>'+
      groups.map(g=>'<option '+(group===g?'selected ':'')+'value="'+esc(g)+'">'+esc(g)+'</option>').join('')+'</select></label></div>';
    const grouped = Object.entries(levels).map(([key,title])=>{
      const items = shown.filter(item => item.level === key);
      if (!items.length) return '';
      return '<section class="stack"><h2>'+title+' <span class="meta">'+items.length+' 个句型</span></h2><div class="catalog pat-list">'+
        items.map(item=>{
          const result=p.history[item.id], run=p.sessions[item.id];
          const status=run && run.stage !== 'done' && (run.stage !== 'learn' || run.draft)?'继续学习':result?'首答 '+result.score+'/3 · 写句已自评':'开始学习';
          return '<a class="entry pat-entry" href="#/patterns/'+item.id+'"><div><small>'+esc(item.group)+'</small><strong>'+esc(item.title)+'</strong></div><span>'+esc(status)+' ›</span></a>';
        }).join('')+'</div></section>';
    }).join('');
    S.view({title:'句型训练',kicker:'语法 · 拆句 · 写译',wide:true,body:'<div class="stack"><section class="card pat-today"><div><p class="eyebrow">今日句型</p><h2>'+esc(todayLesson.title)+'</h2><p class="meta">'+
      Object.keys(p.history).length+' / '+lessons.length+' 个结构已完成</p></div><div class="actions">'+S.link('patterns/today',selected.done?'回看今日训练':'进入今日训练','primary')+S.link('patterns/mistakes','错题重练 · '+Object.keys(p.errors).length)+'</div></section>'+
      (window.GrammarDrills?.entry() || '')+filters+(grouped || '<p class="card">这个组合还没有句型。'+S.link('patterns','查看全部','text-link')+'</p>')+S.linkSources(window.PATTERN_SOURCES)+'</div>'});
  }
  function explanation(item) {
    return '<article class="card stack"><h2>先拆这句话</h2><p class="meta">点一段英文，看看它在句中起什么作用。</p><div class="pat-sentence" lang="en">'+item.parts.map((part,i)=>
      button('part',part.en,'pat-chunk',i,'aria-pressed="false"')).join(' ')+'</div><div class="pat-role" data-pat-role aria-live="polite">选择一个句子成分</div>'+
      '<details class="pat-details"><summary>查看中文意思</summary><p>'+esc(item.translation)+'</p></details></article>'+
      '<section class="card stack"><h2>怎么用</h2><p>'+esc(item.rule)+'</p><p class="pat-formula">'+esc(item.formula)+'</p><p class="meta">'+esc(item.trap)+'</p></section>';
  }
  function options(question, picked) {
    const answered = Number.isInteger(picked);
    return '<div class="pat-choices">'+question.options.map((label,index)=>{
      const correct=answered && index===question.answer, wrong=answered && index===picked && !correct;
      return button('pick',label+(correct?'　✓ 正确答案':wrong?'　× 你的选择':''),'pat-option'+(correct?' pat-correct':wrong?' pat-wrong':''),index,answered?'disabled':'');
    }).join('')+'</div>';
  }
  function questionPanel(question, picked, prefix, action) {
    const hasPick=Number.isInteger(picked);
    return '<article class="card stack"><p class="eyebrow">'+esc(prefix)+'</p><h2>'+esc(question.prompt)+'</h2><p class="pat-prompt">'+esc(question.text)+'</p>'+
      options(question,picked)+(hasPick?'<div class="feedback '+(picked===question.answer?'pat-good':'pat-review')+'" role="status"><strong>'+(picked===question.answer?'答对了':'再看这一步')+'</strong><p>'+esc(question.explain)+'</p></div>'+action:
      '<details class="pat-details"><summary>给我一个提示</summary><p>'+esc(question.hint)+'</p></details>')+'</article>';
  }
  function writingPanel(item, run, label) {
    const task=item.writing;
    return '<article class="card stack"><p class="eyebrow">'+esc(label)+'</p><h2>自己写一句</h2><p class="pat-prompt">'+esc(task.prompt)+'</p>'+
      '<label class="field">我的英文答案<textarea class="pat-draft" data-pat-draft rows="3" maxlength="2000" lang="en" spellcheck="false" '+(run.revealed?'readonly':'')+'>'+esc(run.draft)+'</textarea></label>'+
      (run.revealed?'<div class="pat-reference"><strong>参考表达</strong><p lang="en">'+esc(task.reference)+'</p><p>逐项核对。意思和结构符合时，同义写法也可以。</p><ul>'+task.criteria.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></div><div class="actions">'+
      button('rate','我已做到','primary','met')+button('rate','这句还要练','secondary','again')+button('edit-draft','回去修改','text-link')+'</div>':
      '<div class="actions">'+button('reveal','对照参考表达','primary','',run.draft.trim()?'':'disabled')+'</div>')+'</article>';
  }
  function finishedPanel(item, run) {
    const hit=score(item,run);
    const answers=item.questions.map((question,i)=>'<details class="pat-details"><summary>'+esc(question.prompt)+' · '+(run.picks[i]===question.answer?'答对':'答错')+'</summary><p>'+esc(question.text)+'</p><p>你的首答：'+esc(question.options[run.picks[i]])+'</p><p>答案：'+esc(question.options[question.answer])+'</p><p>'+esc(question.explain)+'</p></details>').join('');
    return '<section class="card stack"><p class="eyebrow">练习记录</p><h2>首答正确 '+hit+' / '+item.questions.length+' 题</h2><p>独立写句自评 · '+(run.rating==='met'?'已达到要求':'需要再练')+'</p>'+answers+
      '<details class="pat-details"><summary>查看我的写句和参考</summary><p lang="en">'+esc(run.draft)+'</p><p>参考：'+esc(item.writing.reference)+'</p></details><div class="actions">'+S.link('patterns/mistakes','复习错题','primary')+S.link('patterns','回到句型目录')+button('restart','重新做一轮','text-link')+'</div></section>';
  }
  function detail(p,item) {
    const run=session(p,item);
    let body;
    if (run.stage==='quiz') {
      const q=item.questions[run.pos];
      body=questionPanel(q,run.picks[run.pos],'客观题 · '+(run.pos+1)+' / '+item.questions.length,
        '<div class="actions">'+button('next',run.pos+1===item.questions.length?'接着自己写一句':'下一题','primary')+'</div>')+
        '<details class="card pat-details"><summary>回看句型讲解</summary><p>'+esc(item.rule)+'</p><p lang="en">'+esc(item.example)+'</p><p>'+esc(item.translation)+'</p></details>';
    } else if (run.stage==='write') {
      body=writingPanel(item,run,S.state.goal?.track==='hubei'?'湖北专升本 · 独立作答':'翻译与改写 · 自评');
    } else if (run.stage==='done') {
      body=finishedPanel(item,run)+explanation(item);
    } else {
      body=explanation(item)+'<div class="actions">'+button('start','开始练习 · 3 题 + 1 句','primary')+'</div>';
    }
    const todayLabel=current.id==='today'?'今日句型 · ':'';
    S.view({title:item.title,kicker:todayLabel+levels[item.level]+' / '+item.group,back:'patterns',body:'<div class="stack">'+body+(window.GrammarDrills?.related(item.id) || '')+'</div>'});
  }
  function currentReview(p) {
    const id=current.query.get('item'), index=current.query.get('n');
    const item=byId.get(id);
    if (!item || !(index==='write' || /^[0-2]$/.test(index||''))) return null;
    return {item,index,key:keyFor(id,index)};
  }
  function mistakes(p) {
    const rows=Object.entries(p.errors).map(([key,error])=>{
      const [id,index]=key.split('/'), item=byId.get(id);
      if (!item) return '';
      const writing=index==='write', name=writing?'独立写句':item.questions[Number(index)]?.prompt;
      return '<a class="entry pat-entry" href="#/patterns/review?item='+esc(id)+'&amp;n='+esc(index)+'"><div><small>'+esc(item.title)+'</small><strong>'+esc(name)+'</strong></div><span>重练 ›</span></a>';
    }).join('');
    S.view({title:'句型错题',kicker:'订正与回顾',back:'patterns',body:rows?'<div class="stack"><p class="meta">答错的题和自评需要再练的句子都会在这里，再次独立答对后移出。</p><div class="catalog pat-list">'+rows+'</div></div>':'<div class="card stack"><h2>目前没有待重练的句型题</h2><div>'+S.link('patterns','去选一个句型','primary')+'</div></div>'});
  }
  function review(p) {
    const target=currentReview(p);
    if (!target || (!p.errors[target.key] && reviewResult?.key!==target.key)) { mistakes(p); return; }
    const {item,index,key}=target;
    const result=reviewResult?.key===key?reviewResult:null;
    const back='<div class="actions">'+S.link('patterns/mistakes','回错题列表','primary')+(!result?.passed?button('retry','重新作答'): '')+'</div>';
    let body;
    if (index==='write') {
      if (result) {
        body='<div class="card stack"><h2>'+(result.passed?'已完成这句订正':'已保留这道写句题')+'</h2><p>你的作答：'+esc(result.draft)+'</p><p>参考：'+esc(item.writing.reference)+'</p>'+back+'</div>';
      } else {
        const error=p.errors[key];
        body=writingPanel(item,error,'错题重练 · 独立作答');
      }
    } else {
      body=questionPanel(item.questions[Number(index)],result?.picked,'错题重练 · '+item.title,back);
    }
    S.view({title:'重新作答',kicker:levels[item.level]+' / '+item.group,back:'patterns/mistakes',body:'<div class="stack">'+body+'</div>'});
  }
  function render(route) {
    current=route;
    if (route.id!=='review' || reviewResult?.key!==currentReview(profile())?.key) reviewResult=null;
    const p=profile();
    if (!route.id) catalog(p);
    else if (route.id==='mistakes') mistakes(p);
    else if (route.id==='review') review(p);
    else {const item=openLesson(p); if (item) detail(p,item); else catalog(p);}
  }
  function recordError(p, id, index) {
    const key=keyFor(id,index);
    if (!p.errors[key]) p.errors[key]={draft:'',revealed:false};
  }
  function activeWriting(p) {
    if (current.id==='review') {
      const target=currentReview(p);
      return target?.index==='write' && !reviewResult?p.errors[target.key]:null;
    }
    const item=openLesson(p);
    if (!item) return null;
    const run=session(p,item);
    return run.stage==='write'?run:null;
  }
  document.addEventListener('input', event=>{
    if (!event.target.matches('[data-pat-draft]')) return;
    const run=activeWriting(profile());
    if (!run || run.revealed) return;
    run.draft=event.target.value;
    const reveal=document.querySelector('[data-pat-act="reveal"]');
    if (reveal) reveal.disabled=!run.draft.trim();
    S.save();
  });
  document.addEventListener('change',event=>{
    if (event.target.matches('[data-pat-group]')) S.go(routeWithFilters(current.query.get('level')||'',event.target.value));
  });
  document.addEventListener('click',event=>{
    const b=event.target.closest('[data-pat-act]');
    if (!b || b.disabled) return;
    const p=profile(), action=b.dataset.patAct, value=b.dataset.patVal;
    if (current.id==='review') {
      const target=currentReview(p);
      if (!target) return;
      const {item,index,key}=target, error=p.errors[key];
      if (action==='retry' && error) {reviewResult=null; error.draft=''; error.revealed=false;}
      else if (!error || reviewResult) return;
      else if (action==='pick' && index!=='write') {
        const picked=Number(value), question=item.questions[Number(index)];
        if (!Number.isInteger(picked) || picked<0 || picked>=question.options.length) return;
        const passed=picked===question.answer;
        reviewResult={key,picked,passed};
        if (passed) delete p.errors[key];
      } else if (action==='reveal' && index==='write' && error.draft.trim()) error.revealed=true;
      else if (action==='edit-draft' && index==='write') error.revealed=false;
      else if (action==='rate' && index==='write' && error.revealed && ['met','again'].includes(value)) {
        const passed=value==='met';
        reviewResult={key,passed,draft:error.draft};
        if (passed) delete p.errors[key];
        else {error.draft=''; error.revealed=false;}
      } else return;
      S.save(); refresh(); return;
    }
    const item=openLesson(p);
    if (!item) return;
    const run=session(p,item);
    if (action==='part') {
      const chunk=item.parts[Number(value)];
      if (!chunk) return;
      const box=b.closest('article');
      box.querySelectorAll('[data-pat-act="part"]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
      box.querySelector('[data-pat-role]').textContent=chunk.role;
      return;
    }
    if (action==='start' && run.stage==='learn') run.stage='quiz';
    else if (action==='pick' && run.stage==='quiz' && !Number.isInteger(run.picks[run.pos])) {
      const picked=Number(value), question=item.questions[run.pos];
      if (!Number.isInteger(picked) || picked<0 || picked>=question.options.length) return;
      run.picks[run.pos]=picked;
      if (picked!==question.answer) recordError(p,item.id,run.pos);
    } else if (action==='next' && run.stage==='quiz' && Number.isInteger(run.picks[run.pos])) {
      if (run.pos+1<item.questions.length) run.pos++; else run.stage='write';
    } else if (action==='reveal' && run.stage==='write' && run.draft.trim()) run.revealed=true;
    else if (action==='edit-draft' && run.stage==='write') run.revealed=false;
    else if (action==='rate' && run.stage==='write' && run.revealed && ['met','again'].includes(value)) {
      run.rating=value;
      if (value==='again') recordError(p,item.id,'write');
      finish(p,item,run);
    } else if (action==='restart' && run.stage==='done') p.sessions[item.id]=fresh();
    else return;
    S.save(); refresh();
  });
  S.register('patterns',render);
})();
