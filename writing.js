(() => {
  'use strict';
  const S = window.Study;
  const prompts = [
  {
    "id": "quiet-hour",
    "title": "图书馆要设安静时段吗",
    "type": "校园议论",
    "en": "Your library is considering a quiet hour each afternoon. Write a short essay giving your view. Explain one benefit, consider a possible difficulty, and suggest a practical arrangement.",
    "zh": "向校园读者表明立场，举例说明一个好处，并为另一类读者考虑解决办法。",
    "outline": [
      "首段表态，并交代读者正在面对什么问题。",
      "用一个自习场景解释好处，再指出需要交谈的读者会受到什么影响。",
      "提出明确的时段或空间安排。"
    ],
    "phrases": [
      "A quiet hour would give students time to …",
      "One practical difficulty is that …"
    ],
    "checks": [
      "我表明了是否支持设置安静时段。",
      "我举了一个例子来支撑理由。",
      "我回应了需要讨论的读者，并给出具体安排。",
      "我检查了 would 和 should 后面的动词原形。"
    ],
    "model": "I would welcome a quiet hour in our library, especially on the floor where students prepare for exams. At three each afternoon, the tables are full, and even a short conversation can break someone's train of thought.\n\nLast Tuesday, I was trying to follow a long English sentence while the group beside me planned a class trip. I read the same line four times. An hour of quiet would give readers like me time to finish a difficult chapter without starting again. However, group work also belongs in a university library. Students may need to explain a problem to one another.\n\nThe library could try a quiet hour on one floor for a month and leave the rooms downstairs open for discussion. A sign by the stairs would help each visitor choose the right place before sitting down.",
    "track": "cet4"
  },
  {
    "id": "repair-cafe",
    "title": "给校园修理角写建议",
    "type": "建议邮件",
    "en": "Write an email to the student union proposing a weekly repair corner. Describe a need on campus, explain how the first session could work, and ask for one specific form of support.",
    "zh": "以学生身份给学生会写邮件，用实际需求说明建议，并提出一个能落实的请求。",
    "outline": [
      "说明自己见过的物品浪费现象。",
      "写清第一次活动的人员和服务范围。",
      "提出一个具体请求，礼貌收尾。"
    ],
    "phrases": [
      "I am writing to suggest …",
      "Could the union provide …?"
    ],
    "checks": [
      "我用了适合写给学生会的称呼和结尾。",
      "收件人能看出活动要解决的具体问题。",
      "我解释了第一次活动怎么开展。",
      "邮件提出了一个学生会确实能答复的请求。"
    ],
    "model": "Dear Student Union,\n\nI am writing to suggest a weekly repair corner on campus. Last month several classmates threw away their bags because a single strap had broken. A small repair often costs less than a new bag, but many students do not know where to begin.\n\nFor the first session, two volunteers from the design club could show students how to sew on a button or repair a loose strap. Visitors would bring one item each, and we would put the tools on a shared table. We could also record which repairs people ask about most often. That information would help us plan the next session.\n\nCould the union lend us the activity room for one hour next Thursday? I would be happy to organize the sign-up list and clean the room afterwards.\n\nBest wishes,\nLin",
    "track": "cet4"
  },
  {
    "id": "swap-table",
    "title": "描述一次教材交换活动",
    "type": "活动报道",
    "en": "Write a report for the campus newsletter about a textbook exchange you attended. Describe one event, report a concrete result, and suggest an improvement for next time. You may invent reasonable details.",
    "zh": "给校刊读者介绍一次教材交换，写明发生了什么、结果怎样和下次如何改进。",
    "outline": [
      "先写时间、地点和活动目的。",
      "写一个现场细节，加一个能核对的结果。",
      "从一个现场问题引出改进。"
    ],
    "phrases": [
      "By the end of the afternoon, …",
      "For the next event, the organizers could …"
    ],
    "checks": [
      "我在开头交代了活动和地点。",
      "我写了具体细节和结果。",
      "改进建议针对报道中提到的问题。",
      "回顾已经发生的活动时，我检查了过去式。"
    ],
    "model": "On Friday afternoon, the reading club held a textbook exchange outside the student center. Students brought books they no longer needed and chose books for the next term. Each book had a note inside showing its course title and the name of its previous owner.\n\nThe most popular table held English readers. A first-year student found a book with useful notes on difficult sentences and stayed to thank the person who had written them. By four o'clock, sixty books had found new owners. The exchange also gave students from different years a reason to speak to one another.\n\nNext time, the club could label the tables by subject before the doors open. Several visitors spent a long time looking for science books. Clear signs would leave more time for choosing and talking.",
    "track": "cet4"
  },
  {
    "id": "phone-list",
    "title": "学习计划要写得多细",
    "type": "比较与选择",
    "en": "Some students plan every hour, while others keep a short list of weekly goals. Write an essay comparing the two approaches. Choose one for a busy college student and support your choice with an example.",
    "zh": "比较两种计划方式，选出更适合一名忙碌学生的一种，说明理由并举例。",
    "outline": [
      "分别说明日程表和周目标的长处。",
      "用一次临时变动检验自己的选择。",
      "给读者一个可以照做的方法。"
    ],
    "phrases": [
      "A detailed timetable works well when …",
      "The main reason I prefer … is that …"
    ],
    "checks": [
      "我比较了两种做法。",
      "我写明了选择，并解释它为何适合这个学生。",
      "例子包含一个需要调整计划的情境。",
      "我检查了比较表达和两种做法的指代。"
    ],
    "model": "A detailed timetable is useful when a student has a regular day. It shows exactly when to start a task and can make a large project feel less frightening. A short list of weekly goals, on the other hand, leaves room for unexpected changes.\n\nI prefer a weekly list during a busy term. Last Wednesday my part-time shift ended an hour late. If my plan had said that I had to finish a reading exercise at six, I would already have felt behind. My list simply asked me to complete three exercises by Sunday. I moved one to Friday morning and still had a clear target.\n\nI would keep the list short enough to remember. Three real goals, checked on Sunday evening, give me both direction and a little freedom.",
    "track": "cet4"
  },
  {
    "id": "recordings",
    "title": "大学课程应公开录像吗",
    "type": "权衡与条件",
    "en": "A university wants to make recordings of large lectures available to all enrolled students. Write an essay evaluating the proposal. Discuss access, one possible unintended effect, and a condition that would make the policy work better.",
    "zh": "从获取课程的机会和潜在副作用两面评估，给出使政策可行的条件。",
    "outline": [
      "界定录像可以解决的一个具体困难。",
      "回应“有录像就不来上课”的质疑，区分场景。",
      "写出一项条件及其作用。"
    ],
    "phrases": [
      "The proposal is most valuable when …",
      "A workable safeguard would be to …"
    ],
    "checks": [
      "我解释了录像能帮助哪一类学生。",
      "我讨论了一项副作用，并说明它何时可能发生。",
      "建议中的条件回应了前面的权衡。",
      "我检查了抽象名词和代词分别指什么。"
    ],
    "model": "Lecture recordings could make a large class easier to follow for students who cannot always attend or who need more time with unfamiliar terms. A student returning from illness, for example, could hear how a lecturer developed an argument instead of borrowing a page of incomplete notes.\n\nThe concern about attendance deserves a serious answer. If the whole course consists of listening to a speaker, some students may decide to watch everything just before the exam. Yet removing the recordings would also punish students who use them to prepare careful questions. The underlying issue is what students gain by being in the room together.\n\nI would support the proposal if lecturers had time to design a short activity that depends on discussion in class. Students might compare two solutions before the lecturer explains a third. The recording could preserve that explanation, while attendance would still offer the chance to test an idea with a partner. Access and participation could then support each other.",
    "track": "cet6"
  },
  {
    "id": "survey-bias",
    "title": "从自愿问卷得出什么结论",
    "type": "证据与推断",
    "en": "A student newspaper reports that 84 of 100 readers who answered its online poll want longer library hours. Write an essay evaluating the claim that most students at the university want this change. Suggest a better way to collect evidence.",
    "zh": "解释统计数字能支持什么结论、不能支持什么结论，再提出改善取样的方法。",
    "outline": [
      "准确复述答题者范围和结果。",
      "解释自愿回答的人和全体学生可能有何差异。",
      "给出取样方案以及结果如何使用。"
    ],
    "phrases": [
      "The figures tell us about …",
      "A stronger design would include …"
    ],
    "checks": [
      "我把一百名答题者与全校学生区分开了。",
      "我准确使用了 84 和 100，没有夸大结果。",
      "我解释了取样偏差可能怎样产生。",
      "我提出了能接触到不同学生的取样办法。"
    ],
    "model": "Eighty-four of the hundred respondents supported longer library hours. That is a useful sign that some readers care about the issue. It does not show how most students at the university would answer the same question.\n\nThe respondents chose to open a poll on a newspaper website. Students who regularly leave the library at closing time may have a particularly good reason to click. Someone who studies at home, meanwhile, may never read the newspaper. Asking another hundred readers through the same link would give a larger number without necessarily giving a broader picture of student opinion.\n\nA better survey could invite randomly selected students from different years and departments. It could also ask which days and times they would actually use, rather than offering only a choice between longer hours and the present system. Staff could compare those answers with visitor counts during a short trial. Together, the survey and the trial would provide a stronger basis for deciding where to spend a limited budget.",
    "track": "cet6"
  },
  {
    "id": "reuse-cups",
    "title": "押金杯制度如何公平",
    "type": "政策建议",
    "en": "A campus café plans to charge a refundable deposit for reusable cups. Write an essay recommending whether and how it should proceed. Consider waste, convenience, and one group that might face an extra burden.",
    "zh": "分析押金杯的环境收益和使用成本，照顾一类可能吃亏的使用者，并设计试点。",
    "outline": [
      "解释押金影响归还行为的机制。",
      "用一个具体人群说明执行中的困难。",
      "提出可衡量的试点，明确观察指标。"
    ],
    "phrases": [
      "The policy assumes that customers can …",
      "Before extending the scheme, the café should …"
    ],
    "checks": [
      "我交代了押金如何退回。",
      "我举出一类使用者，并说明他们的额外负担。",
      "我提出了减少这项负担的做法。",
      "我写了判断试点成效的指标。"
    ],
    "model": "A refundable deposit could reduce the number of cups thrown away after a single drink. The important question is whether returning a cup is as easy as buying the drink. A deposit works as a reminder only when customers have a reasonable chance to claim it back.\n\nConsider a student who buys tea on the way to an evening placement across town. If the only return point is inside a café that closes at five, this student pays more for exactly the same drink. Repeated losses might make the student avoid the café altogether. The amount of the deposit matters, but the location and opening hours of return points matter just as much.\n\nI would begin with a trial at two cafés and allow cups to be returned at either location or at the library entrance. Staff should record how many cups come back and ask customers about missed refunds. Those figures would let the university judge both the reduction in waste and the cost to people with different timetables.",
    "track": "cet6"
  },
  {
    "id": "translation-tools",
    "title": "怎样使用翻译工具完成写作",
    "type": "学习策略论证",
    "en": "Discuss how university students can use translation tools while developing independent writing skills. Explain one useful application, one risk, and a classroom practice that addresses the risk.",
    "zh": "提出可执行的工具使用方式，说明一种风险，并设计有针对性的课堂活动。",
    "outline": [
      "用一个句子层面的困难解释工具的用途。",
      "分析直接采用整段输出会让学习者错过什么。",
      "设计保留原稿、比较并解释修改的活动。"
    ],
    "phrases": [
      "The benefit depends on what the learner does next.",
      "Students could be asked to explain why …"
    ],
    "checks": [
      "我写出了一项具体工具用途。",
      "我解释了风险怎样影响独立写作。",
      "课堂做法直接回应这个风险。",
      "我给出了可观察的学习成果。"
    ],
    "model": "Translation tools can help a student who knows what to say but is unsure how to express a particular relationship in English. Comparing two ways of linking a cause to its effect can reveal a useful structure. The benefit, however, depends on what the learner does with the suggestion.\n\nWhen an entire paragraph is translated before the student has tried to write it, the polished result can hide a basic difficulty. A learner may copy a relative clause without noticing which noun it describes. On the next assignment, the same problem will return even if the earlier paragraph received a favorable comment.\n\nA classroom exercise could make the comparison visible. Students would first write a short paragraph without assistance, then use a tool to explore one sentence they found difficult. They would keep both versions and explain one change to a partner. Finally, each student would write a new sentence using the same structure in a different situation. This last step would give the teacher something concrete to discuss: what the learner can now produce independently.",
    "track": "cet6"
  },
  {
    "id": "shift",
    "title": "给实习导师写调班邮件",
    "type": "请求邮件",
    "en": "Your course exam has been moved to Friday morning, when you normally work at your placement. Write to your supervisor, Ms Chen. Explain the clash, suggest another shift, and ask her to confirm. Sign as Li Ming.",
    "zh": "周五上午考试和实习撞期，请说明原因、提出替代时间并请求确认。",
    "outline": [
      "称呼导师，交代日期冲突。",
      "提出一个明确的新时段，并说明怎样交接。",
      "礼貌请求确认并署名。"
    ],
    "phrases": [
      "Would it be possible for me to …?",
      "Please let me know whether …"
    ],
    "checks": [
      "信中有收件人和署名。",
      "我清楚说明了周五上午的冲突。",
      "我提出了替代时段，并请导师确认。",
      "我检查了请求语气和星期的拼写。"
    ],
    "model": "Dear Ms Chen,\n\nI am writing about my shift this Friday morning. Our English exam has been moved to that morning, so I cannot arrive at the office by nine. Would it be possible for me to work on Saturday afternoon instead? I can come at one and stay until five.\n\nI will finish the visitor list on Thursday and leave a copy on your desk. Please let me know whether the new time works for you. Thank you for considering my request.\n\nBest regards,\nLi Ming",
    "track": "hubei"
  },
  {
    "id": "workshop",
    "title": "写一则图书整理活动通知",
    "type": "活动通知",
    "en": "Write an English notice for a book-sorting event. It will take place in Room 102 on Saturday from 2 to 4 p.m. Explain what volunteers will do and how they should sign up by Thursday.",
    "zh": "给同学写英文通知，包含指定时间地点、任务和报名办法。",
    "outline": [
      "用标题或第一句话点明活动。",
      "交代时间地点，说明志愿者做什么。",
      "明确报名渠道和截止时间。"
    ],
    "phrases": [
      "We are looking for volunteers to …",
      "To sign up, please … by Thursday."
    ],
    "checks": [
      "我准确写了周六下午两点至四点和 102 室。",
      "我说明了志愿者的具体任务。",
      "报名方式可操作，截止日是周四。",
      "我检查了 at、on 和 from … to 的用法。"
    ],
    "model": "Volunteers Needed for Book Sorting\n\nOur reading club is looking for volunteers to sort donated books this Saturday. We will meet in Room 102 at two in the afternoon and finish at four. You will work in pairs to check the titles and put the books on the correct shelves. No previous experience is needed.\n\nTo sign up, please write your name and class on the list outside Room 102 by Thursday. Bring a pen and arrive five minutes early so that we can explain the tasks.\n\nCampus Reading Club",
    "track": "hubei"
  },
  {
    "id": "lost-card",
    "title": "写一封失物查询邮件",
    "type": "询问信",
    "en": "You left a green card holder in the campus café on Tuesday afternoon. Write to the café manager. Describe the item, explain where you sat, and ask how to collect it if it has been found. Sign as Lin.",
    "zh": "写给咖啡店经理，描述绿色卡套，说明遗失地点和时间，并询问认领办法。",
    "outline": [
      "开头说明为什么联系对方。",
      "用外观、内容物或座位帮助定位。",
      "询问如何认领，礼貌致谢。"
    ],
    "phrases": [
      "I think I left … near …",
      "Could you tell me how I can collect it?"
    ],
    "checks": [
      "我写出了周二下午及坐过的位置。",
      "我给了至少一个可辨认的卡套细节。",
      "我礼貌询问了如何认领。",
      "叙述遗失经过时，我检查了过去时。"
    ],
    "model": "Dear Café Manager,\n\nI think I left a green card holder in your café on Tuesday afternoon. I sat at the small table by the window, next to the shelf of magazines. The holder has a white star on the front and a bus card inside.\n\nCould you please check whether someone has handed it in? If it has been found, I would like to collect it after class tomorrow. Please let me know where I should go and what I should bring to show that it belongs to me.\n\nThank you for your help.\n\nBest wishes,\nLin",
    "track": "hubei"
  },
  {
    "id": "mistake",
    "title": "从一次学习失误说起",
    "type": "个人经历短文",
    "en": "Write a short passage about a mistake you made while learning English. Describe what happened, explain what you changed, and give one example of how you now study differently.",
    "zh": "讲清一件英语学习中的小事，再用一个具体例子说明你现在怎样做。",
    "outline": [
      "用过去时讲一件失误。",
      "说明当时发现的问题。",
      "写出改过后的具体习惯。"
    ],
    "phrases": [
      "I used to …",
      "Now, before I …, I …"
    ],
    "checks": [
      "我写了一次具体的失误。",
      "我解释了失误的原因。",
      "我举例说明了现在的学习方式。",
      "我区分了过去的经历和现在的习惯。"
    ],
    "model": "Last term I learned new English words by copying each one ten times. One day I could spell the word “borrow,” but I used it when I wanted to give my friend a ruler. She understood me, and our teacher explained the difference between borrowing and lending.\n\nNow I write one short sentence for each new word and act out the meaning if I can. For example, I pass my notebook to a classmate when I practice “lend.” This habit takes a little longer, but it helps me remember who is doing what.",
    "track": "hubei"
  }
];
  const names = {cet4:'四级', cet6:'六级', hubei:'湖北普通专升本'};
  const ranges = {cet4:[120,180],cet6:[150,200],hubei:[80,120]};
  const sources = [
    { title:'全国大学英语四、六级考试大纲 · 作文评分', url:'https://cet.neea.edu.cn/res/Home/1704/55b02330ac17274664f06d9d3db8249d.pdf', note:'参照第 4.1 节，将切题、思路、衔接和语言准确性改写成每道题的自查问题。' },
    { title:'2026 年湖北省普通专升本《大学英语》考试要求', url:'https://jwc.whc.edu.cn/info/1051/2661.htm', note:'附件 1 强调实际运用语言。湖北部分的应用文、短文和建议词数均为本站自主训练安排，实际考试以报考年度公布要求为准。' },
    { title:'欧洲委员会 · CEFR Companion Volume', url:'https://rm.coe.int/cefr-companion-volume-with-new-descriptors-2020/16809ea0d4', note:'参考书面表达章节对举例、论证、条理和读者意识的描述，用于安排提纲和自查。' }
  ];
  const e = S.esc;
  const byId = new Map(prompts.map(p => [p.id,p]));
  const count = text => (String(text).match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)||[]).length;
  const list = items => '<ul>'+items.map(item=>'<li>'+e(item)+'</li>').join('')+'</ul>';
  let current = null, filter = null;

  function memory(){
    const m = S.state.writing ||= {};
    m.days ||= {}; m.drafts ||= {}; m.latest ||= {}; m.counts ||= {};
    return m;
  }
  function daily(){
    const m=memory(), track=S.state.goal?.track||'cet4', date=S.today();
    const dateKey=track+'/'+date;
    if(!m.days[dateKey] || !byId.has(m.days[dateKey].id)){
      const choices=prompts.filter(p=>p.track===track).sort((a,b)=>(m.counts[a.id]||0)-(m.counts[b.id]||0));
      const id=choices[0].id;
      const unfinished=m.latest[id];
      const key=(unfinished && !m.drafts[unfinished]?.completed) ? unfinished : date+'/'+id;
      m.days[dateKey]={id,key};S.save();
    }
    return m.days[dateKey];
  }
  function record(id, dailyMode, requestedKey){
    const m=memory(), assigned=daily();
    const archived=requestedKey && requestedKey.split('/').pop()===id && Object.hasOwn(m.drafts,requestedKey);
    const key=archived?requestedKey:(dailyMode||assigned.id===id ? assigned.key : (m.latest[id]||'practice/'+id));
    if(!archived)m.latest[id]=key;
    m.drafts[key] ||= {text:'', checks:[], completed:false, submitted:''};
    const d=m.drafts[key];
    d.versions ||= d.submitted?[{date:d.completedOn||'',text:d.submitted}]:[];
    return {draft:m.drafts[key], key};
  }
  function history(){
    current=null;
    const rows=Object.entries(memory().drafts).filter(([,d])=>d.text||d.submitted).sort((a,b)=>(b[1].updated||0)-(a[1].updated||0)).map(([key,d])=>{
      const p=byId.get(key.split('/').pop());if(!p)return '';
      const last=d.updated?new Date(d.updated).toLocaleDateString('zh-CN'):d.completedOn||'';
      return '<a class="entry" href="#/writing/'+p.id+'?draft='+encodeURIComponent(key)+'"><div><strong>'+e(p.title)+'</strong><p class="meta">'+names[p.track]+' · '+e(last)+' · '+count(d.text)+' 词</p></div><span>'+(!d.completed?'草稿':d.submitted===d.text?'完成稿':'正在修订')+'</span></a>';
    }).join('');
    S.view({title:'我的作文',back:'writing',body:rows?'<div class="catalog">'+rows+'</div>':'<p class="card">写下第一句后，可以在这里找回草稿。</p>'});
  }
  function catalogue(){
    current=null; const track = filter||S.state.goal?.track||'cet4',m=memory();
    const todayPrompt=byId.get(daily().id);
    const links=prompts.filter(p=>p.track===track).map(p=>{
      const d=m.drafts[m.latest[p.id]];
      return '<a class="entry" href="#/writing/'+p.id+'"><div><strong>'+e(p.title)+'</strong><p class="meta">'+e(p.type)+' · '+ranges[p.track].join('–')+' 词</p></div><span class="meta">'+(d?.completed?'已完成':d?.text?'有草稿':'去写')+'</span></a>';
    }).join('');
    S.view({title:'作文练习',kicker:'独立写作',back:'today',body:'<div class="stack"><section class="card stack"><p class="eyebrow">今日原创练习 · '+names[todayPrompt.track]+'</p><h2>'+e(todayPrompt.title)+'</h2><div class="actions">'+S.link('writing/today','打开今日题目','primary')+S.link('writing/history','我的作文','secondary')+'</div></section><section class="card stack"><h2>按目标选题</h2><div class="actions">'+Object.entries(names).map(([k,label])=>'<button class="pill '+(track===k?'active':'')+'" data-write-filter="'+k+'" aria-pressed="'+(track===k)+'">'+e(label)+'</button>').join('')+'</div>'+(track==='hubei'?'<p class="meta">应用文与短文供日常练笔，篇幅由本课建议。</p>':'')+'<div class="catalog">'+links+'</div></section>'+S.linkSources(sources)+'</div>'});
  }
  function updateControls(){
    if(!current)return;
    const p=current.prompt,d=current.draft,n=count(d.text);
    const tally=document.querySelector('[data-write-count]'),submit=document.querySelector('[data-write-submit]'),note=document.querySelector('[data-write-note]');
    if(!tally||!submit||!note)return;
    const [min,max]=ranges[p.track], checked=d.checks.filter(Boolean).length, same=d.completed && d.submitted===d.text;
    tally.textContent=n+' 个英文词 · 建议 '+min+'–'+max+' 词';
    submit.disabled=same || n<min || checked!==p.checks.length;
    submit.textContent=same?'本稿已完成':(d.completed?'保存本次修订':'完成本篇练习');
    note.textContent=same?'已保存完成稿，可继续修改。':n<min?'还差 '+(min-n)+' 词达到本题练习下限。草稿已保存在本机。':checked<p.checks.length?'还剩 '+(p.checks.length-checked)+' 项要自查。':n>max?'篇幅超过建议长度，可以精简后完成。':'已写足建议篇幅，并完成全部自查。';
  }
  function versionHistory(d){
    return '<div data-write-versions>'+d.versions.map((v,i)=>'<details class="card"><summary>完成稿 '+(i+1)+' · '+e(v.date)+' · '+count(v.text)+' 词</summary><div class="passage" lang="en">'+e(v.text)+'</div></details>').reverse().join('')+'</div>';
  }
  function editor(p,dailyMode,requestedKey){
    const {draft,key}=record(p.id,dailyMode,requestedKey); current={prompt:p,draft,key};
    const checks=p.checks.map((text,i)=>'<label class="entry" style="display:flex;justify-content:flex-start;gap:.75rem;align-items:center;min-height:46px"><input type="checkbox" data-write-check="'+i+'" '+(draft.checks[i]?'checked':'')+'><span>'+e(text)+'</span></label>').join('');
    const hint='<details class="card"><summary>构思提纲与可用句</summary>'+list(p.outline)+'<h3>可用句</h3>'+list(p.phrases)+'</details>';
    const model='<details class="card"><summary>对照原创范文 · '+count(p.model)+' 词</summary><div class="passage" lang="en">'+e(p.model)+'</div></details>';
    S.view({title:p.title,kicker:(dailyMode?'今日作文':'自主练笔')+' · '+names[p.track],back:'writing',body:'<div class="stack"><section class="card stack"><p class="eyebrow">'+e(p.type)+' · 原创题</p><div lang="en" class="passage">'+e(p.en)+'</div><p>'+e(p.zh)+'</p></section>'+hint+'<section class="card stack"><label class="field" for="writing-draft">我的英文草稿<textarea id="writing-draft" data-write-draft lang="en" rows="10" spellcheck="true" placeholder="先写下你自己的第一句……">'+e(draft.text)+'</textarea></label><p class="meta" data-write-count></p></section>'+model+'<section class="card stack"><h2>逐项自查</h2><div class="catalog">'+checks+'</div><p class="meta" data-write-note role="status"></p><div class="actions"><button type="button" data-write-submit class="primary">完成本篇练习</button>'+S.link('writing','回到题目','secondary')+'</div></section>'+S.linkSources(sources)+'</div>'});
    const checkSection=document.querySelector('[data-write-submit]').closest('section');
    checkSection.insertAdjacentHTML('afterend',versionHistory(draft));
    updateControls();S.save();
  }
  document.addEventListener('input',ev=>{
    if(!ev.target.matches('[data-write-draft]')||!current)return;
    current.draft.text=ev.target.value;current.draft.updated=Date.now();S.save();updateControls();
  });
  document.addEventListener('change',ev=>{
    if(!ev.target.matches('[data-write-check]')||!current)return;
    current.draft.checks[Number(ev.target.dataset.writeCheck)]=ev.target.checked;S.save();updateControls();
  });
  document.addEventListener('click',ev=>{
    const f=ev.target.closest('[data-write-filter]');
    if(f){filter=f.dataset.writeFilter;catalogue();return;}
    const btn=ev.target.closest('[data-write-submit]');
    if(!btn||btn.disabled||!current)return;
    const {prompt:p,draft,key}=current, m=memory();
    if(count(draft.text)<ranges[p.track][0] || p.checks.some((_,i)=>!draft.checks[i]))return;
    if(!draft.completed)m.counts[p.id]=(m.counts[p.id]||0)+1;
    draft.completed=true;draft.submitted=draft.text;draft.completedOn=S.today();draft.updated=Date.now();
    draft.versions.push({date:S.today(),text:draft.text});
    const assignment=daily();
    if(assignment.id===p.id && assignment.key===key)S.complete('writing');
    S.save();updateControls();
    document.querySelector('[data-write-versions]').outerHTML=versionHistory(draft);
  });
  S.register('writing',({id,query})=>{
    if(!id){catalogue();return;}
    if(id==='history'){history();return;}
    const dailyMode=id==='today', prompt=byId.get(dailyMode?daily().id:id);
    if(prompt)editor(prompt,dailyMode,query?.get('draft'));else catalogue();
  });
})();
