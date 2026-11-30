(() => {
  const existing = window.PAPER_LIBRARY;
  for (const row of window.CET_RESOURCES) {
    const legacy = existing.find(p => p.id === row.id);
    const numeral = ['一','二','三'][row.variant-1];
    const level = row.track==='cet4'?'四':'六';
    const paper = legacy || {
      id:row.id, track:row.track, type:'past', session:row.year+'年'+row.month+'月',
      title:'大学英语'+level+'级 · 第'+numeral+'套', source:'南京大学 EOL 公开资料页',
      sourceUrl:row.online || row.archive, url:row.paper, answerUrl:row.solution, audioUrl:row.audio,
      minutes:18, skills:['阅读理解','整卷练习'],
      format:row.online?'试卷 PDF · 在线自测 · 解析':'试卷 PDF · 配套解析',
      note:'题本和解析由来源网站提供。可以分段练习，同一场考试的不同卷次可能共用听力材料。',
      tasks:['先完成仔细阅读的一篇文章，在草稿中记下题号和选项。','对照同套解析，找到支持答案的原文，并标出自己最犹豫的一处。','在复盘里写下一条下次作答时能用上的线索。']
    };
    paper.fullSource=row.online || '';
    paper.fullKey=row.answerKey;
    paper.matchLetters=row.matchLetters;
    paper.bankLetters=row.bankLetters;
    paper.companionPdf=row.paper;
    paper.companionKey=row.solution;
    if(!legacy)existing.push(paper);
  }
  if(Array.isArray(window.HUBEI_EXTRA_PAPERS))existing.push(...window.HUBEI_EXTRA_PAPERS);
})();
