(() => {
  'use strict';
  const trackNames = {cet4:'大学英语四级',cet6:'大学英语六级',hubei:'湖北普通专升本'};
  let library = null, pending = null, revision = 0, catalogueFilter = null;
  const text = value => typeof value === 'string' ? value.trim() : '';
  const array = value => Array.isArray(value) ? value : [];
  function problem(code,message,status=0) {
    return Object.assign(new Error(message),{code,status});
  }
  function httpOrigin() {
    if (location.protocol !== 'http:' && location.protocol !== 'https:') {
      throw problem('online','请用学习链接登录后打开已购资料。');
    }
    return window.EntryPaperAPI.origin;
  }
  function mediaUrl(value) {
    if (!value) return '';
    const origin = httpOrigin();
    let url;
    try { url = new URL(value,origin); } catch {}
    if (!url || typeof value !== 'string' || url.origin !== origin || url.username || url.password ||
        !/^\/api\/media\/assets\/[a-f0-9]{64}\.(?:pdf|mp3|m4a|ogg|opus|wav)$/.test(url.pathname) || url.hash) {
      throw problem('format','资料的文件地址有误，请联系分享者检查。');
    }
    return url.href;
  }
  function id(value) {
    const key = text(value);
    if (!key || key === '.' || key === '..' || key === 'prototype' || Object.hasOwn(Object.prototype,key) || /[\\/#?]/.test(key)) {
      throw problem('format','资料编号有误，请联系分享者检查。');
    }
    return key;
  }
  function pageList(values) {
    return array(values).map(value => {
      const page = typeof value === 'number' ? value : value?.page;
      if (!Number.isSafeInteger(page) || page < 1) throw problem('format','资料中的页码有误。');
      const crop = typeof value === 'object' ? value.crop : undefined;
      if (crop == null) return {page};
      if (!Array.isArray(crop) || crop.length !== 4 || crop.some(v => !Number.isFinite(v) || v < 0 || v > 1) ||
          crop[0] >= crop[2] || crop[1] >= crop[3]) throw problem('format','题目区域标记有误，请联系分享者检查。');
      return {page,crop:crop.slice()};
    });
  }
  function uniquely(items,key) {
    if (new Set(items.map(key)).size !== items.length) throw problem('format','资料中有重复编号，请联系分享者检查。');
    return items;
  }
  function questions(items,pages,answerPages) {
    return uniquely(array(items).map((item,i) => {
      const number = item.number ?? i+1;
      if (typeof number !== 'string' && !(Number.isSafeInteger(number)&&number>0)) throw problem('format','题目编号有误。');
      id(String(number));
      const kind = item.kind ?? 'draft';
      if (!['draft','choice','text'].includes(kind)) throw problem('format','这份资料里的答题格式暂时无法显示。');
      const q = {number,kind};
      if(Number.isInteger(item.paperRegion) && item.paperRegion>=0 && item.paperRegion<pages.length) q.paperRegion=item.paperRegion;
      if(Number.isInteger(item.answerRegion) && item.answerRegion>=0 && item.answerRegion<answerPages.length) q.answerRegion=item.answerRegion;
      for (const field of ['label','why']) if (text(item[field])) q[field] = text(item[field]);
      if (item.answer != null) {
        const a = Array.isArray(item.answer) ? item.answer.map(text).filter(Boolean) : text(String(item.answer));
        if (a.length) q.answer = a;
      }
      if (kind === 'choice') {
        q.options = Array.isArray(item.options) ? item.options.map(x=>String(x)) : Array.from(text(item.options) || 'ABCD');
        if (!q.options.length || q.options.some(x=>!x.trim()) || new Set(q.options).size!==q.options.length) throw problem('format','选择题的选项有误。');
        if(typeof q.answer==='string'&&!q.options.includes(q.answer)&&/^[A-Z]$/.test(q.answer)){
          const value=q.options[q.answer.charCodeAt(0)-65];
          if(value!==undefined)q.answer=value;
        }
      }
      if (Array.isArray(item.accepted)) q.accepted = item.accepted.map(text).filter(Boolean);
      if (item.selfCheck) q.selfCheck = true;
      return q;
    }),q=>String(q.number));
  }
  function paper(entry) {
    const paperId=id(entry.id), title=text(entry.title);
    if(paperId==='today')throw problem('format','试卷编号与每日练习入口冲突，请联系分享者检查。');
    if (!title) throw problem('format','资料中缺少卷名。');
    const url=mediaUrl(entry.url), answerUrl=mediaUrl(entry.answerUrl), audioUrl=mediaUrl(entry.audioUrl);
    const sections=uniquely(array(entry.sections).map((s,index)=>{
      const sectionUrl=mediaUrl(s.url)||url, pages=pageList(s.pages), answerPages=pageList(s.answerPages);
      const section={id:id(s.id),title:text(s.title)||'第 '+(index+1)+' 大题',isPrivate:true,sourceType:'pdf',cors:true,
        url:sectionUrl,pages,answerPages,answerUrl:mediaUrl(s.answerUrl)||answerUrl||(answerPages.length?sectionUrl:''),
        answerCors:true,questions:questions(s.questions,pages,answerPages)};
      for (const field of ['note','rubric']) if (text(s[field])) section[field]=text(s[field]);
      const sound=mediaUrl(s.audioUrl)||audioUrl;
      if(sound) section.audioUrl=sound;
      for(const field of ['audioStart','audioEnd']) if(Number.isFinite(s[field])&&s[field]>=0) section[field]=s[field];
      return section;
    }),s=>s.id);
    return {id:paperId,title,track:text(entry.track),session:text(entry.session),type:'private',source:'已购资料',isPrivate:true,
      url,answerUrl,audioUrl,sections};
  }
  async function request(url,accept,signal,body) {
    const started=revision;
    let response;
    try {
      const options={method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',redirect:'manual',headers:{Accept:accept},signal};
      if(body){options.headers['Content-Type']='application/json';options.body=JSON.stringify(body);}
      response=await window.EntryPaperAPI.request(url,options);
    } catch (e) {
      if (signal?.aborted || e?.name==='AbortError') throw e;
      throw problem('network','当前连不上已购资料，请联网后重试。');
    }
    if (response.type==='opaqueredirect' || response.status===401 || response.status===403) {
      if(started===revision) clear();
      throw problem('invite',response.status===403?'当前账号暂时没有这份资料的访问权限。':'请用登记过的生日登录后继续。',response.status);
    }
    if (!response.ok) {
      throw problem(response.status===404?'missing':'server',response.status===404?'这个网址暂未提供这份资料。':'资料服务暂时不可用，请稍后重试。',response.status);
    }
    return response;
  }
  function clear() { revision++;library=null;pending=null;catalogueFilter=null; }
  function load() {
    if(pending) return pending;
    const version=revision;
    const task=(async()=>{
      const origin=httpOrigin();
      const response=await request(origin+'/api/library','application/json');
      let data;
      try { data=await response.json(); } catch { throw problem('format','这个网址没有返回已购资料目录，请使用分享者给的在线链接。'); }
      if (!data || !Array.isArray(data.papers) || (data.courses!=null&&!Array.isArray(data.courses))) throw problem('format','资料目录格式有误。');
      const value={papers:uniquely(data.papers.map(paper),p=>p.id),courses:[],paperTextKey:data.paperTextKey};
      if(version!==revision) throw problem('expired','资料会话已更换，请重试。');
      library=value;
      return value;
    })().catch(error=>{
      if(version===revision) library=null;
      throw error;
    }).finally(()=>{if(pending===task)pending=null;});
    pending=task;
    return task;
  }
  function get(key) {return library?.papers.find(p=>p.id===key)||null;}
  function inviteUrl() {
    return '#/login';
  }
  document.addEventListener('click',event=>{
    if(!event.target.closest?.('a[href="#/login"]'))return;
    event.preventDefault();window.MemberAppGate?.expired();
  });
  async function readPDF(address,{signal}={}) {
    const url=mediaUrl(address);
    if(!url)throw problem('missing','此大题尚未添加题页。');
    const response=await request(url,'application/pdf',signal);
    const blob=await response.blob();
    const header=new TextDecoder('latin1').decode(await blob.slice(0,1024).arrayBuffer());
    if(!header.includes('%PDF-'))throw problem('format','服务器没有返回 PDF，请重新登录或联系分享者。');
    return blob;
  }
  async function audioStream(address,{signal}={}) {
    const source=mediaUrl(address);
    if(!source)throw problem('missing','这道大题尚未添加听力。');
    const path=new URL(source).pathname;
    const response=await request(httpOrigin()+'/api/play','application/json',signal,{url:path});
    let item;
    try {item=await response.json();} catch {throw problem('format','暂时无法获取听力，请重试。');}
    try{
      const url=window.MemberAppAPI.signedURL(item?.url,path);
      return {url,expires:window.MemberAppAPI.mode==='device'?window.MemberAppAPI.expiresAt:Number(new URL(url).searchParams.get('exp'))};
    }catch{throw problem('format','本题的播放地址无效，请重新加载。');}
  }
  function catalogue(box,papers,courses) {
    const S=window.Study,E=S.esc;
    const courseLink=courses.length?S.link('courses','查看已购视频课','secondary'):'';
    const footer=courseLink?'<div class="actions">'+courseLink+'</div>':'';
    if(!papers.length) {
      box.innerHTML='<div class="card stack"><h2>等待已购试卷</h2><p>'+(window.MemberAppAPI?.mode==='device'?'当前学习链接还没有可打开的试卷。单词、语法和作文可以继续学。':'分享者添加试卷后，会出现在这里。')+'</p>'+footer+'</div>';
      return;
    }
    const goal=S.state?.goal?.track||'';
    const filter=catalogueFilter?.goal===goal?catalogueFilter:{goal,track:goal,session:''};
    catalogueFilter=filter;
    const tracks=[...new Set([goal,...papers.map(p=>p.track)].filter(Boolean))];
    if(!tracks.includes(filter.track)) filter.track='';
    const option=(value,label)=>'<option value="'+E(value)+'">'+E(label)+'</option>';
    box.innerHTML='<div class="paper-filters"><label>考试<select data-exam-track>'+option('','全部考试')+
      tracks.map(t=>option(t,Object.hasOwn(trackNames,t)?trackNames[t]:t)).join('')+'</select></label>'+
      '<label>考试年月<select data-exam-session></select></label></div><p class="meta" role="status" data-exam-count></p>'+
      '<div class="catalog" data-exam-list></div>'+footer;
    const track=box.querySelector('[data-exam-track]'),session=box.querySelector('[data-exam-session]');
    track.value=filter.track;
    function render() {
      const matching=papers.filter(p=>!filter.track||p.track===filter.track);
      const sessions=[...new Set(matching.map(p=>p.session).filter(Boolean))];
      if(!sessions.includes(filter.session))filter.session='';
      session.innerHTML=option('','全部年月')+sessions.map(s=>option(s,s)).join('');
      session.value=filter.session;
      session.disabled=!sessions.length;
      const visible=matching.filter(p=>!filter.session||p.session===filter.session);
      box.querySelector('[data-exam-count]').textContent=visible.length?'共 '+visible.length+' 套':'这个考试方向还没有收录试卷，可以切换考试查看。';
      box.querySelector('[data-exam-list]').innerHTML=visible.map(p=>{
        const groups=p.sections.filter(g=>g.questions.length);
        const answers=S.state?.papers?.records?.[p.id]?.sectionStudy?.groups||{};
        const submitted=groups.filter(g=>answers[g.id]?.graded).length;
        const answered=groups.some(g=>Object.values(answers[g.id]?.answers||{}).some(v=>String(v??'').trim()));
        const progress=submitted?'已交 '+submitted+' / '+groups.length+' 道大题':answered?'已保存草稿':'';
        const exam=Object.hasOwn(trackNames,p.track)?trackNames[p.track]:p.track;
        const label=[exam,p.title.includes(p.session)?'':p.session,groups.length+' 道可作答大题',progress].filter(Boolean).join(' · ');
        return '<a class="entry" href="#/papers/'+E(encodeURIComponent(p.id))+'"><div><strong>'+E(p.title)+'</strong><p class="meta">'+E(label)+'</p></div><span aria-hidden="true">›</span></a>';
      }).join('');
    }
    track.addEventListener('change',()=>{filter.track=track.value;filter.session='';render();});
    session.addEventListener('change',()=>{filter.session=session.value;render();});
    render();
  }
  async function renderCatalog({back='today',data,notice=''}={}) {
    const S=window.Study;
    S.view({title:'我的已购试卷',back,body:'<section class="stack" data-private-papers aria-busy="true"><p class="meta" role="status">正在读取已购资料…</p></section>'});
    const box=document.querySelector('[data-private-papers]');
    try {
      const value=data??await load();
      if(box?.isConnected) {
        catalogue(box,value.papers,value.courses);
        if(notice)box.insertAdjacentHTML('afterbegin','<p class="hint" role="status">'+S.esc(notice)+'</p>');
      }
    } catch(e) {
      if(!box?.isConnected)return;
      const controls=e.code==='invite'?'<a class="primary" href="'+S.esc(inviteUrl())+'">用生日登录</a>':
        '<button type="button" class="secondary" data-private-retry>重新加载</button>';
      box.innerHTML='<div class="card stack"><p role="status">'+S.esc(e.message)+'</p><div class="actions">'+controls+'</div></div>';
      box.querySelector('[data-private-retry]')?.addEventListener('click',()=>renderCatalog({back}),{once:true});
    } finally { if(box?.isConnected) box.setAttribute('aria-busy','false'); }
  }
  window.PrivatePapers={load,get,sections:key=>get(key)?.sections??[],textKey:key=>get(key)?library.paperTextKey:null,
    clear,readPDF,audioStream,renderCatalog,inviteUrl};
})();
