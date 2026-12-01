(() => {
  'use strict';
  const S = window.Study, esc = S.esc;
  let current, readerLoad;
  const deviceDownloadMs=120000;
  const deviceBooks=()=>window.MemberAppAPI?.mode==='device';
  const normal = value => String(value??'').normalize('NFKC').trim().replace(/[’‘]/g,"'").replace(/\s+/g,' ').toLowerCase();
  const titleFor = q => q.label || (/^\d+$/.test(String(q.number)) ? '第 '+q.number+' 题' : String(q.number));

  function reader() {
    if (window.FullStopPDF) return Promise.resolve(window.FullStopPDF);
    if (!readerLoad) readerLoad = new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = './member-papers/paper-reader.js';
      script.onload = () => window.FullStopPDF ? resolve(window.FullStopPDF) : reject(new Error('暂时无法启动阅读器。'));
      script.onerror = () => { script.remove(); reject(new Error('暂时无法加载阅读器，请联网后重试。')); };
      document.head.append(script);
    }).catch(error => { readerLoad = null; throw error; });
    return readerLoad;
  }

  function questionTitle(q,section,side) {
    const isAnswer=side==='review', label=titleFor(q),pages=isAnswer?section.answerPages:section.pages;
    const index=isAnswer?q.answerRegion:q.paperRegion;
    if(!(isAnswer?section.answerUrl:section.url)||!Number.isInteger(index)||index<0||index>=pages.length)return esc(label);
    const action=isAnswer?'解析':'原题';
    return '<button type="button" class="sheet-question-link" data-sheet-ref="'+side+'" data-region="'+index+'" data-question-key="'+esc(q.number)+
      '" aria-label="查看'+esc(label)+action+'">'+esc(label)+' <span aria-hidden="true">'+action+' ↗</span></button>';
  }
  function question(q,index,answers,section) {
    const id=String(q.number), label=titleFor(q), value=answers[id]??'';
    const title=questionTitle(q,section,'paper');
    const wrapper=title===esc(label)?'label':'div';
    const attr=' data-answer="'+esc(id)+'" aria-label="'+esc(label)+'"';
    if (q.kind === 'choice') {
      if (q.options.length>5 || q.options.some(x=>x.length>8)) {
        return '<'+wrapper+' class="sheet-q select-q"><b>'+title+'</b><select'+attr+'><option value="">选择答案</option>'+
          q.options.map(x=>'<option value="'+esc(x)+'"'+(value===x?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select></'+wrapper+'>';
      }
      return '<fieldset class="sheet-q"><legend>'+title+'</legend><div class="sheet-choices">'+q.options.map(x=>
        '<label><input type="radio" data-answer="'+esc(id)+'" name="q-'+index+'" value="'+esc(x)+'"'+
        (value===x?' checked':'')+'><span>'+esc(x)+'</span></label>'
      ).join('')+'</div></fieldset>';
    }
    const input = q.kind==='draft'
      ? '<textarea rows="4"'+attr+'>'+esc(value)+'</textarea>'
      : '<input type="text"'+attr+' value="'+esc(value)+'" autocomplete="off" spellcheck="false">';
    return '<'+wrapper+' class="sheet-q written"><b>'+title+'</b>'+input+'</'+wrapper+'>';
  }

  function result(section,record) {
    let scored=0, hits=0;
    const rows=[];
    for (const q of section.questions) {
      const refs=[q.answer,...(q.accepted||[])].flat().filter(Boolean);
      const value=record.answers[q.number];
      const auto=q.kind!=='draft' && !q.selfCheck && refs.length>0;
      const ok=auto && refs.some(x=>normal(value)===normal(x));
      if (auto) { scored++; if(ok)hits++; }
      if (!refs.length && !q.why && !Number.isInteger(q.answerRegion)) continue;
      const detail=auto ? (ok?'✓ 答对':'你的答案 '+esc(value)+' · 参考 '+esc(refs.join(' / '))) : (refs.length?'参考 '+esc(refs.join(' / ')):'');
      rows.push('<li><strong>'+questionTitle(q,section,'review')+'</strong>　'+detail+(q.why?'<p>'+esc(q.why)+'</p>':'')+'</li>');
    }
    const rest=section.questions.length-scored;
    const mark=scored?'答对 '+hits+' / '+scored+' 题'+(rest?' · '+rest+' 项自行核对':''):'已保存作答，请自行核对。';
    const guidance=section.rubric?'<p>'+esc(section.rubric)+'</p>':'';
    const media=section.answerUrl?'<div class="sheet-media" data-media="answer"></div>':'';
    const empty=!rows.length&&!guidance&&!media?'<p class="meta">分享者还没有为这道大题添加参考答案。</p>':'';
    return '<h3>本大题解析</h3><p class="sheet-mark">'+mark+'</p>'+
      (rows.length?'<ul class="sheet-corrections">'+rows.join('')+'</ul>':'')+guidance+media+empty;
  }

  function block(section,i,saved) {
    const record=saved[section.id]||{}, answers=record.answers||{};
    const fields=section.questions.map((q,index)=>question(q,index,answers,section)).join('');
    const form=fields ? '<form class="sheet-form"><h3>答题卡</h3><div class="sheet-answers">'+fields+
      '</div><p class="meta" role="status" data-form-note></p><div class="actions"><button type="submit" class="primary">交这道大题看解析</button></div></form>'+
      '<section class="sheet-result" tabindex="-1" aria-label="本大题解析"'+(record.graded?'':' hidden')+'>'+
      (record.graded?result(section,record):'')+'</section>':'<p class="meta">这部分资料供阅读。</p>';
    const sound=section.audioUrl?'<div class="stack" data-sheet-listening><div><button type="button" class="secondary" data-sheet-play>播放本题听力</button></div>'+
      '<audio controls hidden preload="none" aria-label="本大题听力"></audio><p class="meta" role="status" data-sheet-sound-note></p></div>':'';
    return '<article class="card sheet-group" data-group="'+i+'"><header><p class="eyebrow">第 '+(i+1)+' 大题</p><h2>'+esc(section.title)+
      '</h2></header>'+(section.note?'<p class="meta">'+esc(section.note)+'</p>':'')+
      '<div class="sheet-media" data-media="paper"></div>'+sound+form+'</article>';
  }

  function release(ctx,host) {
    ctx.observer?.unobserve(host);
    ctx.handles.get(host)?.destroy();
    ctx.handles.delete(host);
  }
  function close() {
    if (!current) return;
    const ctx=current;
    current=null;
    ctx.aborter.abort();
    ctx.observer?.disconnect();
    ctx.closeNavigation?.();
    ctx.handles.forEach(handle=>handle.destroy());
    ctx.handles.clear();
    ctx.blobs.clear();
    for (const audio of ctx.root.querySelectorAll('audio')) {
      audio.pause(); audio.removeAttribute('src'); audio.load();
    }
  }
  async function loadWithin(ctx,limit,run,message) {
    const parent=ctx.aborter.signal;
    if(!limit)return run(parent);
    const controller=new AbortController(),cancel=()=>controller.abort();
    if(parent.aborted)cancel();else parent.addEventListener('abort',cancel,{once:true});
    let timedOut=false;
    const timer=setTimeout(()=>{timedOut=true;cancel();},limit);
    try{return await run(controller.signal);}
    catch(error){
      if(timedOut&&!parent.aborted)throw Object.assign(new Error(message),{code:'timeout'});
      throw error;
    }finally{clearTimeout(timer);parent.removeEventListener('abort',cancel);}
  }
  function source(ctx,address) {
    if (!ctx.blobs.has(address)) {
      const task=loadWithin(ctx,deviceBooks()?deviceDownloadMs:0,
        signal=>window.PrivatePapers.readPDF(address,{signal}),'试卷下载超时。请检查网络后重新读取。').catch(error=>{
        if(ctx.blobs.get(address)===task)ctx.blobs.delete(address);
        throw error;
      });
      ctx.blobs.set(address,task);
    }
    return ctx.blobs.get(address);
  }
  async function attach(ctx,host) {
    const active=()=>current===ctx && host.isConnected && ctx.root.contains(host);
    if (!active() || host.dataset.mounted) return;
    host.dataset.mounted='1';
    const section=ctx.groups[Number(host.closest('[data-group]').dataset.group)];
    const answer=host.dataset.media==='answer', address=answer?section.answerUrl:section.url;
    const pages=answer?section.answerPages:section.pages;
    if (!address) {host.textContent='这道大题还没有上传卷面。';return;}
    const status=document.createElement('p');status.className='meta';status.setAttribute('role','status');
    status.textContent=deviceBooks()?(answer?'正在下载解析文件，完成后会显示解析页。':'正在下载试卷文件，完成后会显示原题。'):(answer?'正在读取解析页…':'正在读取原卷…');
    host.replaceChildren(status);
    try {
      const [pdf,blob]=await Promise.all([reader(),source(ctx,address)]);
      if (!active()) return;
      host.replaceChildren();
      const handle=pdf.mount(host,{source:blob,pages:pages.length?pages:undefined,initialIndex:ctx.regions.get(host)??0,title:section.title+(answer?' · 解析':' · 原卷'),manageMobileMemory:true});
      ctx.handles.set(host,handle);
      await handle.ready;
    } catch(error) {
      if (!active()) return;
      release(ctx,host);
      const action=error.code==='invite'?'<a class="secondary" href="'+esc(window.PrivatePapers.inviteUrl())+'">用生日登录</a>':
        '<button type="button" class="secondary" data-retry-media>重新读取</button>';
      host.innerHTML='<p class="meta" role="status">'+esc(error.code?error.message:'这页暂时未能打开，请重试。')+'</p>'+action;
    }
  }
  function watch(ctx,host) {
    if (!host) return;
    if (ctx.observer) ctx.observer.observe(host); else attach(ctx,host);
  }
  function listening(ctx,box,group) {
    const audio=box.querySelector('audio'), button=box.querySelector('[data-sheet-play]'), note=box.querySelector('[data-sheet-sound-note]');
    const start=group.audioStart||0,end=group.audioEnd;
    let expires=0, resume=start,busy=false;
    const active=()=>current===ctx && box.isConnected;
    function retry(message) {
      note.textContent=message;button.textContent='重新加载听力';button.hidden=false;audio.hidden=true;
    }
    async function requestPlay() {
      if(busy||!active())return;
      busy=true;button.disabled=true;
      const device=deviceBooks();
      note.textContent=device?'正在下载整段听力，完成后就能播放。':'正在获取听力…';
      try{
        const grant=await loadWithin(ctx,device?deviceDownloadMs:15000,
          signal=>window.PrivatePapers.audioStream(group.audioUrl,{signal}),'听力加载超时。请检查网络后重新加载。');
        if(!active())return;
        expires=grant.expires;audio.crossOrigin='anonymous';audio.src=grant.url;audio.hidden=false;button.hidden=true;
        note.textContent='';audio.load();
        try{await audio.play();}
        catch{if(active()&&!audio.error)note.textContent='听力已就绪，点播放器中的播放键即可。';}
      }catch(error){
        if(!active())return;
        if(error.code==='invite'){
          button.hidden=true;audio.hidden=true;note.innerHTML='<a class="secondary" href="'+esc(window.PrivatePapers.inviteUrl())+'">用生日登录</a>';
        }else retry(error.code?error.message:'听力加载超时，请重试。');
      }finally{
        busy=false;button.disabled=false;
      }
    }
    button.addEventListener('click',requestPlay);
    audio.addEventListener('loadedmetadata',()=>{
      if(active() && resume>0){const target=Math.min(resume,Number.isFinite(audio.duration)?audio.duration:resume);try{audio.currentTime=target;}catch{}}
    });
    audio.addEventListener('play',()=>{
      if(!active())return;
      if(expires>0&&expires*1000<=Date.now()){
        resume=Math.max(start,audio.currentTime||0);audio.pause();requestPlay();return;
      }
      if(audio.currentTime<start||(Number.isFinite(end)&&audio.currentTime>=end))audio.currentTime=start;
    });
    audio.addEventListener('timeupdate',()=>{if(active()&&Number.isFinite(end)&&audio.currentTime>=end&&!audio.paused)audio.pause();});
    audio.addEventListener('error',()=>{
      if(!active()||!audio.getAttribute('src'))return;
      resume=Math.max(start,audio.currentTime||0);retry('听力未能播放，重新加载后可以继续。');
    });
  }
  function open(paper,{record,onSubmit}) {
    close();
    const groups=paper.sections;
    if (!groups.length) {
      S.view({title:paper.title,kicker:paper.session,back:'papers',body:'<div class="card"><p>分享者还没有整理这份试卷的大题。</p></div>'});
      return;
    }
    const details=record.sectionStudy||={groups:{}}, saved=details.groups||={};
    const actionable=groups.filter(g=>g.questions.length);
    const summary=()=>actionable.filter(g=>saved[g.id]?.graded).length+' / '+actionable.length+' 已交';
    S.view({title:paper.title,kicker:paper.session,back:'papers',body:'<div class="sheet" data-sheet><nav class="sheet-nav"><label>大题目录'+
      '<select aria-label="跳到大题" data-sheet-jump><option value="">选择大题</option>'+groups.map((s,i)=>'<option value="'+i+'">'+(i+1)+' · '+esc(s.title)+'</option>').join('')+
      '</select></label><span data-sheet-count>'+summary()+'</span><div class="sheet-shortcuts" role="group" aria-label="本大题定位">'+
      '<button type="button" data-sheet-to="paper">原题</button><button type="button" data-sheet-to="answers">答题卡</button>'+
      '<button type="button" data-sheet-to="review" disabled>解析</button></div></nav>'+groups.map((g,i)=>block(g,i,saved)).join('')+'</div>'});
    const root=document.querySelector('[data-sheet]');
    const ctx={root,groups,hash:location.hash,aborter:new AbortController(),handles:new Map(),blobs:new Map(),regions:new WeakMap()};
    current=ctx;
    if ('IntersectionObserver' in window) {
      ctx.observer=new IntersectionObserver(entries=>{
        for (const entry of entries) if (entry.isIntersecting) {
          ctx.observer.unobserve(entry.target);attach(ctx,entry.target);
        }
      },{rootMargin:'160px'});
    }
    root.querySelectorAll('[data-media]').forEach(host=>watch(ctx,host));
    const groupFor=el=>groups[Number(el.closest('[data-group]').dataset.group)];
    const nav=root.querySelector('.sheet-nav'), menu=nav.querySelector('[data-sheet-jump]'),articles=Array.from(root.querySelectorAll('[data-group]'));
    const answerButton=nav.querySelector('[data-sheet-to="answers"]'),reviewButton=nav.querySelector('[data-sheet-to="review"]');
    const recentQuestions=new Map();
    let scrollFrame=0;
    const navEdge=()=>nav.offsetHeight+(parseFloat(getComputedStyle(nav).top)||0);
    function visibleArticle(){
      const edge=navEdge()+18;
      let visible=articles[0];
      for(const article of articles){if(article.getBoundingClientRect().top>edge)break;visible=article;}
      return visible;
    }
    function refreshNavigation(article=visibleArticle()){
      const group=groupFor(article);
      menu.value=article.dataset.group;
      answerButton.disabled=!group.questions.length;
      reviewButton.disabled=!group.questions.length||!saved[group.id]?.graded;
    }
    function moveTo(article,target){
      if(!target)return;
      target.setAttribute('tabindex','-1');
      target.focus({preventScroll:true});
      window.scrollTo(0,window.scrollY+target.getBoundingClientRect().top-navEdge()-10);
      refreshNavigation(article);
    }
    function jump(article,place){
      const target=place==='answers' ? recentQuestions.get(article)||article.querySelector('.sheet-form h3')
        : place==='review' ? article.querySelector('.sheet-result:not([hidden])')
        : article.querySelector('h2');
      moveTo(article,target);
    }
    function onScroll(){
      if(!scrollFrame)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;if(current===ctx)refreshNavigation();});
    }
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('resize',onScroll);
    ctx.closeNavigation=()=>{window.removeEventListener('scroll',onScroll);window.removeEventListener('resize',onScroll);cancelAnimationFrame(scrollFrame);};
    root.addEventListener('focusin',event=>{
      const field=event.target.closest('[data-answer]');
      if(field)recentQuestions.set(field.closest('[data-group]'),field.closest('.sheet-q'));
    });
    refreshNavigation();
    const entryFor=section=>{
      const entry=saved[section.id]||={};
      entry.answers||={};
      return entry;
    };
    function clearFeedback(pane) {
      const host=pane.querySelector('[data-media]');
      if (host) release(ctx,host);
      pane.replaceChildren();pane.hidden=true;
    }
    function saveAnswer(event) {
      const input=event.target.closest('[data-answer]');
      if (!input || (input.type==='radio'&&!input.checked)) return;
      const article=input.closest('[data-group]'), entry=entryFor(groupFor(input));
      recentQuestions.set(article,input.closest('.sheet-q'));
      if (entry.answers[input.dataset.answer]===input.value) return;
      entry.answers[input.dataset.answer]=input.value;
      article.querySelector('[data-form-note]').textContent='';
      if (entry.graded) {
        entry.graded=false;
        clearFeedback(article.querySelector('.sheet-result'));
        root.querySelector('[data-sheet-count]').textContent=summary();
        refreshNavigation();
      }
      S.save();
    }
    root.addEventListener('input',saveAnswer);
    root.addEventListener('change',event=>{
      saveAnswer(event);
      if (event.target.matches('[data-sheet-jump]')&&event.target.value!=='') {
        const article=root.querySelector('[data-group="'+Number(event.target.value)+'"]');
        if(article)jump(article,'paper');
      }
    });
    root.addEventListener('click',event=>{
      const shortcut=event.target.closest('[data-sheet-to]');
      if(shortcut){jump(visibleArticle(),shortcut.dataset.sheetTo);return;}
      const ref=event.target.closest('[data-sheet-ref]');
      if(ref){
        const article=ref.closest('[data-group]'), side=ref.dataset.sheetRef==='review'?'answer':'paper', index=Number(ref.dataset.region);
        const host=article.querySelector('[data-media="'+side+'"]');
        if(!host)return;
        const field=Array.from(article.querySelectorAll('[data-answer]')).find(el=>el.dataset.answer===ref.dataset.questionKey);
        if(field)recentQuestions.set(article,field.closest('.sheet-q'));
        ctx.regions.set(host,index);moveTo(article,host);
        const handle=ctx.handles.get(host);
        if(handle){handle.go(index).catch(()=>{});}
        else{
          if(host.querySelector('[data-retry-media]'))delete host.dataset.mounted;
          attach(ctx,host);
        }
        return;
      }
      if (!event.target.closest('[data-retry-media]')) return;
      const host=event.target.closest('[data-media]');
      delete host.dataset.mounted;attach(ctx,host);
    });
    root.addEventListener('submit',event=>{
      event.preventDefault();
      const form=event.target, article=form.closest('[data-group]'), section=groupFor(form), entry=entryFor(section);
      const missing=section.questions.find(q=>!String(entry.answers[q.number]??'').trim());
      const note=form.querySelector('[data-form-note]');
      if (missing) {
        note.textContent='请先完成'+titleFor(missing)+'。';
        Array.from(form.querySelectorAll('[data-answer]')).find(x=>x.dataset.answer===String(missing.number))?.focus();
        return;
      }
      entry.graded=true;entry.date=S.today();
      onSubmit();
      const pane=article.querySelector('.sheet-result');
      clearFeedback(pane);pane.innerHTML=result(section,entry);pane.hidden=false;
      watch(ctx,pane.querySelector('[data-media]'));
      root.querySelector('[data-sheet-count]').textContent=summary();
      note.textContent='本大题已交。';jump(article,'review');
    });
    root.querySelectorAll('[data-sheet-listening]').forEach(box=>listening(ctx,box,groupFor(box)));
  }
  addEventListener('hashchange',()=>{if(current && current.hash!==location.hash)close();});
  addEventListener('offline',()=>{
    if (!current?.root.isConnected) return;
    const route=location.hash.slice(2);close();window.PrivatePapers.clear();
    S.view({title:'试卷需要联网阅读',back:'papers',body:'<div class="card stack"><p>你的作答已保存在本机。联网后可以接着练。</p><button type="button" data-sheet-reopen class="secondary">重新打开试卷</button></div>'});
    document.querySelector('[data-sheet-reopen]').onclick=()=>S.go(route);
  });
  addEventListener('pagehide',close);
  addEventListener('fullstop-account-closing',close);
  addEventListener('pageshow',event=>{if(event.persisted&&location.hash.startsWith('#/papers'))S.go(location.hash.slice(2));});
  window.PaperSections={open,close};
})();
