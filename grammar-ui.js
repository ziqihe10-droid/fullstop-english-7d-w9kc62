(() => {
  'use strict';
  const S=window.Study, topics=window.GRAMMAR_TOPICS;
  if (!S || !topics?.length) return;
  const byId=new Map(topics.map(t=>[t.id,t]));
  const groups=[...new Set(topics.map(t=>t.group))];
  const modes=['识别结构','语境填空','改错','词块组句','翻译'];
  const legacy={
    'be-description':['linking'],'svo-core':['sv','linking','svo','svoo','svoc'],'present-agreement':['agreement','simple-present'],
    'do-question':['questions'],'past-simple':['simple-past'],'progressive':['present-progressive','past-progressive'],
    'there-be':['there'],'modal-rules':['modal'],'present-perfect':['present-perfect'],'passive-focus':['passive'],
    'infinitive-purpose':['inf-purpose','adv-purpose'],'verb-patterns':['verb-complement','gerund'],
    'defining-relative':['defining-relative','relative-adverb','relative-prep'],'embedded-question':['indirect-question','object-clause'],
    'reason-result':['adv-cause','adv-result'],'concession':['adv-concession'],'real-condition':['adv-condition'],
    'comparisons':['comparison','adv-comparison'],'it-subject':['dummy-it','subject-clause'],
    'past-counterfactual':['hyp-past','past-perfect'],'participle-noun':['part-noun'],'participle-opening':['part-adv'],
    'noun-clause':['appositive-clause','defining-relative'],'which-comment':['nondefining-relative'],
    'only-inversion':['inversion'],'evidence-hedging':['hedging'],'layered-research':['adv-concession','object-clause','defining-relative'],
    'layered-comparison':['defining-relative','adv-comparison']
  };
  const e=S.esc, path=t=>'grammar/'+t.id, direct=(t,i,review=false)=>path(t)+'?q='+(i+1)+(review?'&review=1':'');
  const testCount=topics.reduce((n,t)=>n+t.questions.length,0);
  const bankEntry=()=>'<section class="card stack"><div><p class="eyebrow">语法专项</p><h2>按考点做题</h2><p class="meta">'+topics.length+' 个考点 · 每点 50 题。可以单练一种从句，也可以从五种基本句型入手。</p></div>'+dailyNotice()+'<div class="actions">'+S.link('grammar','打开考点题库','primary')+S.link('grammar/errors','专项错题')+'</div></section>';
  window.GrammarDrills={entry:bankEntry,related(id){
    const ids=legacy[id] || [];
    return ids.length?'<aside class="card stack"><h2>练这个考点</h2><div class="actions">'+ids.map(k=>S.link(path(byId.get(k)),byId.get(k).title+' · 50题')).join('')+'</div></aside>':'';
  }};
  let topic=null,index=null,review=false,reviewSubmitted=false;
  function profile(){
    const drills=S.state.patterns.drills||(S.state.patterns.drills={});
    const track=S.state.goal?.track || 'cet4';
    return drills[track]||(drills[track]={topics:{}});
  }
  function planned(){
    return !!S.state.goal && S.tasksFor(S.state.goal,S.today()).includes('patterns');
  }
  function dailyNotice(){
    const n=profile().dailyNew?.[S.today()]?.length||0;
    if(!planned())return '<p class="meta">今日专项新题 '+n+' 道。本日计划可在学习首页查看。</p>';
    return '<p class="meta">新做 5 道专项也算今日语法任务 · 今日 '+Math.min(n,5)+' / 5 道。翻译完成自评后计入，订正单独记录。</p>';
  }
  function creditFirst(q){
    const p=profile(),day=S.today();p.dailyNew||={};
    const ids=p.dailyNew[day]||(p.dailyNew[day]=[]);
    if(!ids.includes(q.id))ids.push(q.id);
    if(ids.length>=5 && planned())S.complete('patterns');
  }
  function book(t){
    const p=profile();
    return p.topics[t.id]||(p.topics[t.id]={items:{},last:0});
  }
  function entry(t,n){
    const b=book(t);return b.items[n]||(b.items[n]={draft:'',chips:[],status:'draft'});
  }
  function stats(t){
    const list=Object.values(profile().topics[t.id]?.items||{});
    return {done:list.filter(a=>a.first).length,correct:list.filter(a=>a.first==='exact').length,
      self:list.filter(a=>a.first==='self-pass'||a.first==='self-review').length,weak:list.filter(a=>a.weak).length};
  }
  function resume(t,first=0,last=t.questions.length-1){
    const b=book(t), start=b.last>=first && b.last<=last?b.last:first;
    for(let offset=0;offset<=last-first;offset++){
      const i=first+(start-first+offset)%(last-first+1);
      if(b.items[i]?.status!=='graded')return i;
    }
    return first;
  }
  function btn(key,label,cls='secondary',extra=''){
    return '<button type="button" data-gram="'+key+'" class="'+cls+'" '+extra+'>'+e(label)+'</button>';
  }
  function allErrors(){
    return topics.flatMap(t=>Object.entries(profile().topics[t.id]?.items||{}).filter(([,r])=>r.weak).map(([i])=>({t,i:Number(i)})));
  }
  function listTopics(group){
    const data=topics.filter(t=>!group||t.group===group);
    return groups.filter(g=>data.some(t=>t.group===g)).map(g=>'<section class="stack"><h2>'+e(g)+'</h2><div class="catalog pat-list">'+data.filter(t=>t.group===g).map(t=>{
      const counts=stats(t);
      return '<a class="entry pat-entry" href="#/'+path(t)+'"><strong>'+e(t.title)+'</strong><span>'+counts.done+' / '+t.questions.length+' 题 ›</span></a>';
    }).join('')+'</div></section>').join('');
  }
  function library(query){
    const g=query.get('group')||'',selected=groups.includes(g)?g:'';
    const total=topics.reduce((n,t)=>n+stats(t).done,0);
    S.view({title:'语法考点题库',kicker:'按考点专项练习',back:'patterns',wide:true,body:'<div class="stack"><section class="card stack"><h2>'+topics.length+' 个考点 · '+testCount.toLocaleString('zh-CN')+' 题</h2><p>每点 50 个不同的完整英语例句。识别、填空、改错、组句、翻译各 10 题。每组 10 题混合五种操作。</p><p class="meta">句子由原创情境和句式组合编写。分类供学习使用，考试要求和语法参考见页末。</p><div class="actions">'+S.link('grammar/errors','专项错题 · '+allErrors().length,'secondary')+'<span class="meta">已完成 '+total+' 题</span></div></section>'+
      dailyNotice()+'<label class="pat-select">按语法类别筛选<select data-gram-group><option value="">全部类别</option>'+groups.map(x=>'<option value="'+e(x)+'" '+(x===selected?'selected':'')+'>'+e(x)+'</option>').join('')+'</select></label>'+
      listTopics(selected)+S.linkSources(window.GRAMMAR_SOURCES)+'</div>'});
  }
  function details(t){
    const counts=stats(t),b=book(t),n=resume(t);
    const batches=Array.from({length:5},(_,i)=>{
      const lo=i*10, hi=lo+9, set=t.questions.slice(lo,hi+1), done=set.filter(q=>b.items[q.index]?.first).length;
      return '<details class="card gram-batch"><summary>第 '+(lo+1)+'–'+(hi+1)+' 题 <span class="meta">'+done+' / 10</span></summary><p class="meta">识别、填空、改错、组句、翻译各两题。</p><div class="gram-numbers">'+set.map(q=>{
        const r=b.items[q.index],label=r?.weak?'待订正':r?.first?'已做':r?.draft?'草稿':'未做';
        return '<a href="#/'+direct(t,q.index)+'" class="secondary" aria-label="第'+(q.index+1)+'题 '+modes[q.mode]+' '+label+'">'+(q.index+1)+'<small>'+label+'</small></a>';
      }).join('')+'</div></details>';
    }).join('');
    S.view({title:t.title,kicker:t.group+' · 50 道原创专项题',back:'grammar',body:'<div class="stack"><section class="card stack"><h2>怎么判断</h2><p>'+e(t.rule)+'</p><p class="meta">已做 '+counts.done+' / 50 · 客观首答匹配 '+counts.correct+' · 开放表达首答自评 '+counts.self+' · 待订正 '+counts.weak+'</p><div class="actions">'+
      S.link(direct(t,n),counts.done===50?'回看第 1 题':b.items[n]?.draft?'接着写第 '+(n+1)+' 题':'从第 '+(n+1)+' 题练起','primary')+
      (counts.weak?S.link('grammar/errors?topic='+t.id,'重练本考点错题'):'')+'</div></section>'+batches+'</div>'});
  }
  function errors(query){
    const id=query.get('topic'), filter=byId.get(id), rows=allErrors().filter(x=>!filter || x.t===filter);
    S.view({title:filter?filter.title+' · 错题':'专项错题',kicker:'按题订正',back:filter?path(filter):'grammar',body:rows.length?'<div class="stack"><p class="meta">'+rows.length+' 道待订正。重新独立作答后更新复习状态，保留首答记录。</p><div class="catalog">'+rows.map(({t,i})=>'<a class="entry pat-entry" href="#/'+direct(t,i,true)+'"><div><small>'+e(t.title)+'</small><strong>第 '+(i+1)+' 题 · '+modes[t.questions[i].mode]+'</strong></div><span>订正 ›</span></a>').join('')+'</div></div>':'<div class="card stack"><h2>这份错题清单已清空</h2><div>'+S.link('grammar','选择考点','primary')+'</div></div>'});
  }
  // Fold typography and sentence-ending punctuation. Internal words and word order remain significant.
  function norm(s){
    return String(s||'').normalize('NFKC').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/[“”]/g,'"')
      .replace(/[,，]/g,' ').replace(/[.!?。？！]+$/g,'').replace(/\s+/g,' ').trim();
  }
  const compare=s=>norm(s).replace(/\bpractic(e|ed|ing)\b/g,'practis$1')
    .replace(/\b(labell|travell)(ed|ing)\b/g,(_,v,end)=>v.slice(0,-1)+end)
    .replace(/\b(recogn|organ)iz/g,'$1is').replace(/\bcolours?\b/g,m=>m.endsWith('s')?'colors':'color')
    .replace(/\btyres\b/g,'tires').replace(/\blearnt\b/g,'learned')
    .replace(/\bdidn't\b/g,'did not').replace(/\bdoesn't\b/g,'does not').replace(/\bdon't\b/g,'do not');
  function answer(q){return q.mode<=2?q.focus:q.mode===3||q.toEnglish?q.sentence:q.zh;}
  function chunks(q){
    const words=q.sentence.split(/\s+/), size=Math.max(1,Math.ceil(words.length/5)), original=[];
    for(let i=0;i<words.length;i+=size)original.push(words.slice(i,i+size).join(' '));
    const mixed=original.slice();let seed=0;
    for(const c of q.id) seed=(seed*31+c.charCodeAt(0))>>>0;
    for(let i=mixed.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[mixed[i],mixed[j]]=[mixed[j],mixed[i]];}
    if(mixed.join(' ')===q.sentence && mixed.length>1)mixed.push(mixed.shift());
    return mixed;
  }
  function instruction(t,q){
    const n=q.focus.split(/\s+/).length;
    if(q.mode===0)return t.ask+' 按原句抄写 '+n+' 个英文词。';
    if(q.mode===1)return '结合中文填入目标表达。参考写法共 '+n+' 个英文词，首词以 '+q.focus[0].toUpperCase()+' 开头。';
    if(q.mode===2)return '根据中文和本题要求的结构，改写【】内的词形或语序。只写修正后的部分。';
    if(q.mode===3)return '用下列词块组成与中文对应的完整句子。可以依次点选，也可以直接输入。';
    return q.toEnglish?'将中文译成英文，尽量用本考点的结构。':'把英文译成自然的中文，保留句中各部分的关系。';
  }
  function visibleStem(q){
    if(q.mode===0)return '<p class="passage" lang="en">'+e(q.sentence)+'</p>';
    if(q.mode===1||q.mode===2)return '<p class="passage" lang="en">'+e(q.mode===1?q.gap:q.faulty)+'</p><p>'+e(q.zh)+'</p>';
    if(q.mode===3||q.toEnglish)return '<p class="passage">'+e(q.zh)+'</p>';
    return '<p class="passage" lang="en">'+e(q.sentence)+'</p>';
  }
  function clauseNote(t,q){
    if(q.explain!==t.rule)return q.explain;
    const outside=q.sentence.replace(q.focus,'［…］');
    if(t.group==='状语从句')return '从句「'+q.focus+'」交代'+t.title.replace('状语从句','')+'关系。其余部分「'+outside+'」说明主句发生的事。';
    if(t.group==='名词性从句'||t.group==='定语从句')return '在「'+outside+'」缺口里，整段「'+q.focus+'」起'+t.title.split('（')[0]+'的作用。先确认它在主句里的位置，再读内部的主语和谓语。';
    return '在「'+outside+'」中填回「'+q.focus+'」，才能按本课结构表达“'+q.zh.replace(/[。？！]$/,'')+'”。';
  }
  function model(t,q){
    return '<section class="gram-model"><strong>参考答案</strong><p>'+e(answer(q))+'</p><details open class="pat-details"><summary>本题解析</summary><p>'+e(clauseNote(t,q))+'</p><p>'+e(t.rule)+'</p><p lang="en">'+e(q.sentence)+'</p><p>'+e(q.zh)+'</p></details></section>';
  }
  const gradeLabel={exact:'答案匹配',miss:'需要订正','self-pass':'自评符合','self-review':'自评待练'};
  function exercise(t,n){
    const q=t.questions[n],b=book(t),r=entry(t,n);if(b.last!==n){b.last=n;S.save();}
    const redo=review && !reviewSubmitted && r.weak && r.status==='graded';
    const next=n<t.questions.length-1?S.link(direct(t,n+1),'下一题','primary'):S.link(path(t),'查看本考点进度','primary');
    const submitted=r.status==='graded'||r.status==='compare';
    let panel='';
    if(redo){
      panel='<p>这道题上次需要订正。重新作答时会先收起参考答案。</p><div>'+btn('retry','开始独立订正','primary')+'</div>';
    }else if(submitted){
      panel='<div class="gram-own"><strong>本次作答</strong><p>'+e(r.draft)+'</p></div>'+model(t,q);
      if(r.status==='compare'){
        panel+='<p>核对意思、句法和时间关系。同义表达或合乎语境的其他写法可自评符合。</p><div class="actions">'+btn('self-pass','意思和结构都符合','primary')+btn('self-review','还需要再练')+'</div>';
      }else{
        panel+='<p role="status"><strong>'+e(gradeLabel[r.latest]||'已记录')+'</strong> · 首答'+e(gradeLabel[r.first]||'已记录')+'</p><div class="actions">'+(review?S.link('grammar/errors?topic='+t.id,'回错题清单','primary'):next)+btn('retry','重新做这一题')+((r.latest==='miss'&&q.mode!==0)?btn('alternative','我用了另一种表达','text-link'):'')+'</div>';
      }
    }else{
      if(q.mode===3){
        const parts=chunks(q);
        panel+='<div class="gram-chips" aria-label="可选词块">'+parts.map((c,i)=>btn('chip',c,'secondary','data-chip="'+i+'" '+(r.chips?.includes(i)?'disabled':''))).join('')+'</div><div>'+btn('clear','清空重组','text-link')+'</div>';
      }
      panel+='<details class="pat-details"><summary>查看考点提示</summary><p>'+e(t.rule)+'</p></details><label class="field">我的答案<textarea lang="'+(q.mode===4&&!q.toEnglish?'zh-CN':'en')+'" data-gram-draft rows="3" maxlength="2000" spellcheck="false">'+e(r.draft)+'</textarea></label><div class="actions">'+
        btn('submit',q.mode===4?'对照译文并自评':'核对答案','primary',r.draft.trim()?'':'disabled')+S.link(path(t),'保存并回目录')+'</div>';
    }
    S.view({title:t.title,kicker:'第 '+(n+1)+' / 50 题 · '+modes[q.mode],back:path(t),body:'<div class="stack"><section class="card stack"><h2>'+e(modes[q.mode])+'</h2><p>'+e(instruction(t,q))+'</p>'+visibleStem(q)+panel+'</section>'+dailyNotice()+'</div>'});
  }
  function finish(r,outcome){
    const first=!r.first;
    r.first=r.first||outcome;r.latest=outcome;r.weak=outcome==='miss'||outcome==='self-review';
    r.status='graded';r.date=S.today();
    if(first)creditFirst(topic.questions[index]);
  }
  function refresh(){exercise(topic,index);}
  S.register('grammar',({id,query})=>{
    topic=null;index=null;review=false;reviewSubmitted=false;
    if(!id){library(query);return;}
    if(id==='errors'){errors(query);return;}
    topic=byId.get(id);
    if(!topic){library(query);return;}
    const raw=query.get('q');
    if(!/^(?:[1-9]|[1-4][0-9]|50)$/.test(raw||'')){details(topic);return;}
    index=Number(raw)-1;review=query.get('review')==='1';exercise(topic,index);
  });
  document.addEventListener('change',ev=>{if(ev.target.matches('[data-gram-group]'))S.go('grammar'+(ev.target.value?'?group='+encodeURIComponent(ev.target.value):''));});
  document.addEventListener('input',ev=>{
    if(!ev.target.matches('[data-gram-draft]')||!topic||index===null)return;
    const r=entry(topic,index);if(r.status!=='draft')return;
    r.draft=ev.target.value;r.chips=[];
    document.querySelectorAll('[data-gram="chip"]').forEach(b=>b.disabled=false);
    const submit=document.querySelector('[data-gram="submit"]');if(submit)submit.disabled=!r.draft.trim();
    S.save();
  });
  document.addEventListener('click',ev=>{
    const b=ev.target.closest('button[data-gram]');if(!b||b.disabled||!topic||index===null)return;
    const r=entry(topic,index),q=topic.questions[index],key=b.dataset.gram;
    if(key==='retry' && r.status==='graded'){r.status='draft';r.draft='';r.chips=[];}
    else if(key==='alternative' && r.status==='graded' && r.latest==='miss'){r.status='compare';}
    else if(key==='clear' && r.status==='draft'){r.draft='';r.chips=[];}
    else if(key==='chip' && r.status==='draft' && q.mode===3){
      const parts=chunks(q),i=Number(b.dataset.chip);if(!parts[i]||r.chips.includes(i))return;
      r.chips.push(i);r.draft=(r.draft.trim()+' '+parts[i]).trim();
    }else if(key==='submit' && r.status==='draft' && r.draft.trim()){
      if(q.mode===4)r.status='compare';
      else finish(r,compare(r.draft)===compare(answer(q))?'exact':'miss');
    }else if((key==='self-pass'||key==='self-review') && r.status==='compare'){finish(r,key);}
    else return;
    if(key==='submit'||key==='self-pass'||key==='self-review')reviewSubmitted=review;
    S.save();refresh();
  });
})();
