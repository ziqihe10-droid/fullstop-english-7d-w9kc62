(() => {
  'use strict';
  const S = window.Study;
  const levels = {cet4:'四级', cet6:'六级'};
  const courseRoute = () => /^#\/courses(?:[/?]|$)/.test(location.hash);
  const time = value => {
    const n = Math.max(0, Math.floor(Number(value) || 0));
    const mm = Math.floor(n / 60);
    return (mm >= 60 ? Math.floor(mm / 60) + ':' + String(mm % 60).padStart(2,'0') : String(mm)) + ':' + String(n % 60).padStart(2,'0');
  };
  let request, stamp = 0, openPlayer;
  function urlFor(track, teacher, course, lesson) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries({track, teacher, course, lesson})) if (value) query.set(key, value);
    return 'courses' + (query.size ? '?' + query.toString() : '');
  }
  function progressStore() {
    const courses = S.state.courses ||= {};
    return courses.progress ||= {};
  }
  function stableKey(course, lesson) {
    return JSON.stringify([course.track,course.id,lesson.id]);
  }
  function seconds(value) {
    return Number.isFinite(value) && value > 0 ? value : 0;
  }
  function joinRanges(ranges, duration) {
    const maximum = duration || Infinity;
    const clean = ranges.filter(r => Array.isArray(r) && r.length === 2 && r.every(Number.isFinite))
      .map(([a,b]) => [Math.min(maximum, Math.max(0, Math.round(a*100)/100)), Math.min(maximum, Math.max(0, Math.round(b*100)/100))])
      .filter(([a,b]) => b>a).sort((a,b) => a[0]-b[0]);
    const union = [];
    for (const pair of clean) {
      const last = union[union.length-1];
      if (last && pair[0] <= last[1] + .04) last[1] = Math.max(last[1],pair[1]);
      else union.push(pair);
    }
    return union;
  }
  function summary(record, declaredDuration) {
    const duration = seconds(record?.duration) || seconds(declaredDuration);
    const ranges = Array.isArray(record?.ranges) ? record.ranges : [];
    const length = joinRanges(ranges,duration).reduce((n,[a,b]) => n+b-a,0);
    const percent = !duration ? 0 : length > 0 && duration-length <= Math.min(.35,duration*.005) ? 100 : Math.min(99,Math.floor(length*100/duration));
    return {duration, percent, last: Math.min(seconds(record?.last),duration || Infinity)};
  }
  function closePlayer() {
    openPlayer?.close();
    openPlayer = null;
  }
  function lessonRows(course) {
    const progress = progressStore();
    return course.lessons.map(l => {
      const s = summary(progress[stableKey(course,l)],l.duration);
      const detail = [l.sourceKind==='folder' ? '网盘目录' : '', s.duration ? time(s.duration) : '', s.percent ? '已看 '+s.percent+'%' : '', s.last ? '上次 '+time(s.last) : ''].filter(Boolean).join(' · ');
      return row(urlFor(course.track,course.teacher,course.id,l.id), l.title, detail);
    }).join('');
  }
  function row(route, label, note, target='') {
    const link=target?'href="'+S.esc(target)+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"':'href="#/'+S.esc(route)+'"';
    return '<a class="entry course-row" '+link+'><span><strong>'+S.esc(label)+'</strong>'+
      (note?'<small>'+S.esc(note)+'</small>':'')+'</span><span aria-hidden="true">›</span></a>';
  }
  function seriesLink(course) {
    const [first]=course.lessons;
    return course.lessons.length===1 && first.sourceKind==='folder' ? shareURL(first.baiduUrl) : '';
  }
  function courseRow(course) {
    const route=urlFor(course.track,course.teacher,course.id);
    const link=seriesLink(course);
    if(link)return row(route,course.title,'整套课程 · 打开百度网盘',link);
    return row(route,course.title,course.lessons.length+(course.lessons.some(l=>l.sourceKind==='folder')?' 个学习单元':' 个课时'));
  }
  function screen(title,back,body,kicker) {
    S.view({title,back:back||'today',kicker:kicker||'课程',body:'<div class="stack course-area">'+body+'</div>'});
  }
  function hint(message) {
    return '<p class="card course-message">'+S.esc(message)+'</p>';
  }
  function unavailable(kind) {
    const auth=kind==='access';
    const message=auth?'生日登录已过期，请重新验证。':kind==='offline'?'课程需要联网观看。连接网络后可从上次的位置继续。':'暂时无法读取课程清单，请稍后重试。';
    screen('我的网课','today','<div class="card stack"><p role="status">'+S.esc(message)+'</p><div class="actions">'+
      (auth?'<button class="primary" type="button" data-course-login>重新验证</button>':'<button class="secondary" type="button" data-course-reload>重新加载</button>')+'</div></div>');
  }
  function mediaURL(value) {
    if (typeof value !== 'string' || !value) return '';
    try {
      const origin=window.MemberAppAPI.mode==='device'?location.origin:window.MemberAppAPI.origin;
      const url = new URL(value,origin);
      return url.origin===origin && /^\/api\/media\/assets\/[0-9a-f]{64}\.(mp4|m4v|webm|mp3|m4a|wav|ogg|opus)$/.test(url.pathname) && !url.username && !url.password && !url.search && !url.hash ? url.href : '';
    } catch { return ''; }
  }
  function shareURL(value) {
    if(!value)return '';
    try {
      const url=new URL(value);
      if(url.protocol!=='https:' || !['pan.baidu.com','yun.baidu.com'].includes(url.hostname) ||
          url.username || url.password || url.port || url.hash)return '';
      return /^\/s\/[\w-]+$/.test(url.pathname) || (url.pathname==='/share/init' && url.searchParams.has('surl')) ? url.href : '';
    } catch {return '';}
  }
  function watch(course,lesson,back) {
    const key=stableKey(course,lesson), store=progressStore();
    const previous=summary(store[key],lesson.duration), src=mediaURL(lesson.url);
    if (!src) {
      const link=shareURL(lesson.baiduUrl),duration=seconds(lesson.duration);
      const folder=lesson.sourceKind==='folder';
      const source=link
        ? '<a class="primary" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" href="'+S.esc(link)+'">'+(folder?'打开网盘目录':'在百度网盘观看')+'</a><p class="meta">'+(folder?'进入目录后，点选要看的课时。':'播放位置请在网盘播放器中查看。')+'</p>'
        : '<p role="status" data-course-source-state="pending">这节课的播放链接待添加。</p>';
      screen(lesson.title,back,'<section class="card stack">'+(duration?'<p class="meta">课时时长 '+time(duration)+'</p>':'')+source+'</section>',course.teacher+' · '+course.title);
      return;
    }
    const startHint=previous.last?'上次停在 '+time(previous.last)+'，播放后从这里继续。':'';
    screen(lesson.title,back,'<section class="card stack course-lesson"><video class="course-video" data-course-video controls playsinline webkit-playsinline crossorigin="anonymous" preload="none" aria-label="'+S.esc(lesson.title)+'"></video>'+
      '<div class="course-stats"><span data-course-percent></span><span data-course-place></span></div>'+
      '<progress data-course-progress max="100" value="'+previous.percent+'" aria-label="实际已看比例"></progress>'+
      '<p class="meta course-player-status" role="status" data-course-status>'+S.esc(startHint)+'</p>'+
      '<div class="actions"><button type="button" class="secondary" data-course-restart'+(previous.last?'':' hidden')+'>从头播放</button>'+
      '<button type="button" class="secondary" data-course-reload hidden>重新加载课时</button></div></section>',course.teacher+' · '+course.title);
    const video=document.querySelector('[data-course-video]'), area=video.closest('section');
    const playedLabel=area.querySelector('[data-course-percent]'),position=area.querySelector('[data-course-place]'),bar=area.querySelector('progress');
    const restart=area.querySelector('[data-course-restart]'),message=area.querySelector('[data-course-status]');
    let closed=false,ready=false,hasPlayed=false,initial=previous.last,lastSave=0,dirty=false,positionTouched=false;
    const grant = new AbortController();
    const lastPosition=() => Math.round(seconds(video.currentTime)*100)/100;
    function display(s) {
      playedLabel.textContent='已看 '+s.percent+'%';
      position.textContent='上次位置 '+time(s.last)+(s.duration?' / '+time(s.duration):'');
      bar.value=s.percent;
      restart.hidden=!s.last;
    }
    function record(force=false) {
      if(closed||!ready)return;
      const byLesson=progressStore(), old=byLesson[key];
      const duration=seconds(video.duration)||seconds(lesson.duration)||previous.duration;
      const native=video.played, ranges=Array.isArray(old?.ranges)?old.ranges.slice():[];
      // The media engine measures played ranges, preserving gaps from scrubbing and buffering.
      for(let n=0;n<native.length;n++)ranges.push([native.start(n),native.end(n)]);
      const here=video.error && !lastPosition() ? seconds(old?.last)||previous.last : hasPlayed||positionTouched ? lastPosition() : previous.last;
      const updated={last:here,duration,ranges:joinRanges(ranges,duration)};
      const changed=old?.last!==updated.last || old.duration!==duration || JSON.stringify(old.ranges)!==JSON.stringify(updated.ranges);
      if(changed){byLesson[key]={...updated,updatedAt:Date.now()};dirty=true;display(summary(updated,lesson.duration));}
      if(dirty && (force || Date.now()-lastSave>=5000)){S.save();lastSave=Date.now();dirty=false;}
    }
    function saveNow(){record(true);}
    video.addEventListener('loadedmetadata',()=>{
      if(closed)return;
      ready=true;
      if(initial>0) {
        try {video.currentTime=Math.min(initial,seconds(video.duration)||initial);} catch {}
      }
      initial=0;
      display(summary(progressStore()[key],seconds(video.duration)||lesson.duration));
    });
    video.addEventListener('playing',()=>{hasPlayed=true;message.textContent='';});
    video.addEventListener('seeked',()=>{positionTouched=true;saveNow();});
    video.addEventListener('timeupdate',()=>record());
    for(const event of ['pause','ended'])video.addEventListener(event,saveNow);
    video.addEventListener('error',()=>{
      if(closed)return;
      saveNow();
      message.textContent='这节课暂时无法播放，请检查网络和邀请权限后重试。';
      area.querySelector('[data-course-reload]').hidden=false;
    });
    restart.addEventListener('click',()=>{
      initial=0;positionTouched=true;
      if(ready)video.currentTime=0;
      video.play().catch(()=>{if(!closed)message.textContent='请点视频中的播放键。';});
    });
    display(previous);
    openPlayer={save:saveNow,close(){
      if(closed)return;
      grant.abort();video.pause();saveNow();closed=true;
      video.removeAttribute('src');video.load();
    }};
    async function getStream() {
      const timer=setTimeout(()=>grant.abort(),15000);
      message.textContent='正在取得本课时的播放权限…';
      try {
        const sourcePath=new URL(src).pathname;
        const response=await window.MemberAppAPI.request('/api/play',{method:'POST',
          headers:{'Content-Type':'application/json'},body:JSON.stringify({url:sourcePath}),signal:grant.signal});
        if(closed)return;
        if(response.status===401||response.status===403){closePlayer();unavailable('access');return;}
        if(!response.ok)throw Error();
        const stream=window.MemberAppAPI.signedURL((await response.json())?.url,sourcePath);
        if(closed)return;
        video.src=stream;
        message.textContent=startHint;
      }catch{
        if(closed)return;
        message.textContent='未能取得本课时的播放地址。检查网络后可以重新加载。';
        area.querySelector('[data-course-reload]').hidden=false;
      }finally{clearTimeout(timer);}
    }
    getStream();
  }
  function renderCourses(courses,query) {
    const track=query.get('track'),teacher=query.get('teacher'),id=query.get('course'),lessonId=query.get('lesson');
    const available=courses.filter(c=>c && Object.hasOwn(levels,c.track) && typeof c.teacher==='string' && c.teacher && typeof c.title==='string' && c.title && typeof c.id==='string' && c.id && Array.isArray(c.lessons))
      .map(c=>({...c,lessons:c.lessons.filter(l=>l && typeof l.id==='string' && l.id && typeof l.title==='string' && l.title)}));
    function menuFor(level){
      const all=available.filter(c=>c.track===level);
      const playable=all.filter(c=>c.lessons.some(l=>shareURL(l.baiduUrl)||mediaURL(l.url)));
      return playable.length?playable:all;
    }
    if(!Object.hasOwn(levels,track)){
      const list=Object.entries(levels).map(([k,label])=>{const n=menuFor(k).length;return row(urlFor(k),label+'课程',n?n+' 门课程':'待录入');}).join('');
      screen('我的网课','today',(available.length?'':hint('课程库待录入。已购买的课程整理好后会出现在这里。'))+'<div class="catalog">'+list+'</div>');return;
    }
    const pool=menuFor(track), teachers=[...new Set(pool.map(c=>c.teacher))];
    if(!teacher){
      screen(levels[track]+'课程',urlFor(),teachers.length?'<h2>选择老师</h2><div class="catalog">'+teachers.map(t=>row(urlFor(track,t),t,pool.filter(c=>c.teacher===t).length+' 门课程')).join('')+'</div>':hint('这个考试方向的课程待录入。'));return;
    }
    const mine=pool.filter(c=>c.teacher===teacher), teacherRoute=urlFor(track,teacher);
    if(!id){
      screen(teacher,urlFor(track),mine.length?'<h2>选择课程</h2><div class="catalog">'+mine.map(courseRow).join('')+'</div>':hint('当前课程库里没有这位老师的课程。'),levels[track]+'课程');return;
    }
    const course=available.find(c=>c.track===track && c.teacher===teacher && c.id===id);
    if(!course){screen('课程未找到',teacherRoute,hint('本课程当前未收录，返回可查看这个老师的其他课程。'));return;}
    if(!lessonId && seriesLink(course)){watch(course,course.lessons[0],teacherRoute);return;}
    const back=urlFor(track,teacher,course.id);
    if(!lessonId){screen(course.title,teacherRoute,course.lessons.length?'<h2>'+(course.lessons.some(l=>l.sourceKind==='folder')?'选择学习单元':'选择课时')+'</h2><div class="catalog">'+lessonRows(course)+'</div>':hint('本课程的课时待录入。'),levels[track]+' · '+teacher);return;}
    const lesson=course.lessons.find(l=>l.id===lessonId);
    if(lesson)watch(course,lesson,back);
    else screen('课时未找到',back,hint('本课时当前未收录，返回可查看其他课时。'));
  }
  async function route({query=new URLSearchParams()}) {
    closePlayer();request?.abort();const own=++stamp;
    if((window.MemberAppAPI.mode!=='device'&&navigator.onLine===false)||!/^https?:$/.test(location.protocol)){unavailable('offline');return;}
    const controller=request=new AbortController();
    const deadline=setTimeout(()=>controller.abort(),15000);
    screen('我的网课','today','<p class="meta" role="status">正在读取课程…</p>');
    try{
      const response=await window.MemberAppAPI.request('/api/library',{signal:controller.signal});
      if(own!==stamp||!courseRoute())return;
      if(response.status===401||response.status===403){unavailable('access');return;}
      if(!response.ok)throw Error();
      const library=await response.json();
      if(!Array.isArray(library?.courses))throw Error();
      if(own===stamp&&courseRoute())renderCourses(library.courses,query);
    }catch{if(own===stamp&&courseRoute())unavailable(navigator.onLine===false?'offline':'load');}
    finally{clearTimeout(deadline);}
  }
  function refresh(){if(courseRoute())S.go(location.hash);}
  window.addEventListener('fullstop-account-closing',()=>{stamp++;request?.abort();closePlayer();});
  document.addEventListener('click',event=>{if(event.target.closest('[data-course-login]'))window.MemberAppGate?.expired();else if(event.target.closest('[data-course-reload]'))refresh();});
  window.addEventListener('hashchange',()=>{if(!courseRoute()){stamp++;request?.abort();closePlayer();}});
  window.addEventListener('pagehide',()=>{stamp++;request?.abort();closePlayer();});
  window.addEventListener('pageshow',event=>{if(event.persisted)refresh();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)openPlayer?.save();});
  window.addEventListener('offline',refresh);window.addEventListener('online',refresh);
  S.register('courses',route);
})();
