(() => {
  'use strict';
  const S = window.Study;
  const values = object => Object.values(object || {});
  const row = (route, name, detail) =>
    '<a class="overview-row" href="#/' + S.esc(route) + '"><span><strong>' + S.esc(name) +
    '</strong><small>' + S.esc(detail) + '</small></span><span aria-hidden="true">›</span></a>';

  function show() {
    const state = S.state, goal = state.goal, track = goal?.track || 'cet4';
    const words = window.FullStopVocabulary?.overview() || {};
    const grammar = state.patterns?.drills?.[track];
    const attempts = values(grammar?.topics).flatMap(topic => values(topic?.items)).filter(item => item?.first);
    const patterns = Object.keys(state.patterns?.profiles?.[track]?.history || {}).length;
    const papers = values(state.papers?.records);
    const answered = papers.map(paper => values(paper?.sectionStudy?.groups).filter(
      group => group?.graded || values(group?.answers).some(answer => String(answer ?? '').trim())
    ));
    const started = answered.filter(groups => groups.length).length;
    const handedIn = answered.flat().filter(group => group.graded).length;
    const essays = values(state.writing?.drafts).filter(draft => draft?.text?.trim() || draft?.submitted?.trim());
    const lessons = values(state.courses?.progress).filter(lesson => lesson?.last > 0 || lesson?.ranges?.length);
    const planned = goal ? S.tasksFor(goal) : [];
    const day = goal ? state.days?.[track + '/' + S.today()] || {} : {};
    const planLabel = goal ? S.tracks[track].label + ' · ' + goal.exam.replaceAll('-', '.') : '选择考试，安排每天的学习量';
    const recent = words.newToday || 0, quota = words.quota || 6, due = words.due || 0;
    const primary = goal ? S.link('today', '继续今日任务', 'primary') : S.link('setup', '设置考试目标', 'primary');
    const legacy = window.FullStopLegacy?.available()
      ? '<section class="overview-import"><p>这台设备有生日登录启用前的学习记录。</p><button type="button" class="secondary" data-claim-device>认领我的旧记录</button><p role="status" data-claim-status></p></section>' : '';
    S.view({wide:true,body:
      '<section class="overview-heading"><div><p class="meta">' + S.esc(planLabel) +
      '</p><h1>我的学习进度</h1>' +
      (goal ? '<p>今日已完成 ' + planned.filter(task => day[task]).length + ' / ' + planned.length + ' 项任务</p>' : '') +
      '</div>' + primary + '</section>' +
      '<div class="overview-grid"><section class="overview-words"><div class="section-head"><h2>今日单词</h2>' +
      S.link('words/settings','调整词量','text-link') +
      '</div><div class="overview-count"><strong>' + recent + '</strong><span> / ' + quota + ' 个新词</span></div>' +
      '<progress class="overview-meter" max="' + Math.max(1, quota) + '" value="' + Math.min(recent,quota) + '" aria-label="今日新词进度"></progress>' +
      '<p class="meta">已学 ' + (words.learned || 0) + ' 个，其中已掌握 ' + (words.mastered || 0) + ' 个</p>' +
      '<div class="actions">' + S.link('words/today','学习单词','primary') + S.link('words/review','待复习 '+ due +' 个') + '</div></section>' +
      '<section class="overview-modules"><h2>学习记录</h2>' +
      row('patterns','句型与语法',patterns+' 个句型已练 · '+attempts.length+' 道专项已做') +
      row('papers','真题',started+' 套已作答 · '+handedIn+' 道大题已提交') +
      row('writing','作文',essays.filter(essay => essay.completed).length+' 篇已完成 · '+essays.filter(essay => !essay.completed).length+' 篇草稿') +
      row('courses','课程',lessons.length ? lessons.length+' 节已有观看记录' : '暂无观看记录') +
      '</section></div>' + legacy +
      '<div class="extra-links">'+ S.link('basics','听力与阅读练习','text-link') + S.link('settings','个人设置','text-link') + '</div>'
    });
    const claim = document.querySelector('[data-claim-device]');
    if (claim) claim.onclick = async () => {
      claim.disabled = true;
      try {
        const result = await window.FullStopLegacy.claim();
        const status = document.querySelector('[data-claim-status]');
        if (status) status.textContent = result.message;
      } finally { claim.disabled = !window.FullStopLegacy.available(); }
    };
  }
  S.register('overview', show);
})();
