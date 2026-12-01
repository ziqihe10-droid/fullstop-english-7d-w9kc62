(() => {
  'use strict';
  const S = window.Study;
  const library = window.PrivatePapers;
  let visit = 0;

  function progress() {
    const papers = S.state.papers ||= {};
    papers.records ||= {};
    return papers;
  }

  function assigned(papers) {
    const store = progress(), track = S.state.goal?.track, date = S.today();
    const eligible = papers.filter(paper =>
      paper.track === track && paper.sections.some(section => section.questions.length)
    );
    if (!eligible.length) return null;
    if (store.daily?.date !== date) store.daily = {date,ids:{}};
    const ids = store.daily.ids ||= {};
    const previous = eligible.find(paper => paper.id === ids[track]);
    if (previous) return previous;
    const lastDate = paper => store.records[paper.id]?.dates?.at(-1) || '';
    const next = eligible.sort((a,b) => lastDate(a).localeCompare(lastDate(b)))[0];
    ids[track] = next.id;
    S.save();
    return next;
  }

  async function show({id}) {
    const version = ++visit, hash = location.hash;
    window.PaperSections.close();
    if (!id) return library.renderCatalog();
    S.view({title:'我的已购试卷',back:'papers',body:'<p data-paper-loading class="meta" role="status">正在读取试卷…</p>'});
    const marker = document.querySelector('[data-paper-loading]');
    const active = () => version === visit && hash === location.hash && marker?.isConnected;
    let data;
    try { data = await library.load(); }
    catch (error) {
      if (!active()) return;
      const control = error.code === 'invite'
        ? '<a class="primary" href="'+S.esc(library.inviteUrl())+'">用生日登录</a>'
        : '<button type="button" class="secondary" data-paper-retry>重新加载</button>';
      S.view({title:'我的已购试卷',back:'papers',body:'<div class="card stack"><p role="status">'+
        S.esc(error.message)+'</p><div class="actions">'+control+'</div></div>'});
      document.querySelector('[data-paper-retry]')?.addEventListener('click',() => show({id}),{once:true});
      return;
    }
    if (!active()) return;
    const target = assigned(data.papers);
    const paper = id === 'today' ? target : library.get(id);
    if (!paper) {
      const notice = !data.papers.length ? '' : id === 'today'
        ? '当前备考方向暂时没有可作答的已购试卷。'
        : '这份试卷暂未开放，可以从已购目录中选择其他试卷。';
      return library.renderCatalog({data,notice});
    }
    const records = progress().records;
    const record = records[paper.id] ||= {};
    window.PaperSections.open(paper,{record,onSubmit:() => {
      const date = S.today(), dates = record.dates ||= [];
      if (!dates.includes(date)) dates.push(date);
      if (assigned(data.papers)?.id === paper.id) S.complete('papers');
      S.save();
    }});
  }
  S.register('papers',show);
})();
