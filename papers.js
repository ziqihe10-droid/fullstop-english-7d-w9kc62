/* Original practice instructions and explanations. The external publishers host the papers. */
(() => {
  const zt = 'https://xxgcxy.ztbu.edu.cn/';
  const attachments = zt + 'attachment/sites/item/2024_11/05_17/';
  const culr = 'https://www.culr.edu.cn/pub/wyx/';
  const qmu = 'https://foreignlanguage.qmu.edu.cn/';
  const nju = 'https://eol.nju.edu.cn/cet6/papers/';
  const proof = (number, answer, why) => ({number, answer, why});
  const school = '郑州工商学院信息工程学院';
  function archive(track, year, month, file, minutes, skills, tasks, checks) {
    const level = track === 'cet4' ? '四级' : '六级';
    return {
      id: track + '-' + year + month + '-1', track, type: 'past',
      title: '大学英语' + level + ' · 第一套', session: year + '年' + Number(month) + '月',
      source: school, sourceUrl: zt + '2024_11/05_17/content-' + (year === 2024 ? '58245' : '58244') + '.html',
      url: attachments + file + '.pdf', format: '高校公开试卷 PDF', minutes, skills, tasks, checks,
      note: '以本页所链接的 PDF 题号为准。来源页提供题本，本地核对题配有独立编写的参考讲解。'
    };
  }
  function qmuSet(set, path, main, key, sound, article, tasks, checks) {
    const files = qmu + '_upload/article/files/' + path + '/';
    const numbers = ['第一套', '第二套'];
    return {id:'cet4-202506-'+set, track:'cet4', type:'past',
      title:'大学英语四级 · '+numbers[set-1],session:'2025年6月',source:'齐齐哈尔医学院外语教研部',
      sourceUrl:qmu+'2026/0401/c2384a'+article+'/page.htm',url:files+main+'.pdf',
      answerUrl:files+key+'.pdf',audioUrl:qmu+'_upload/article/audios/'+path+'/'+sound+'.mp3',
      format:'试卷 PDF · 配套解析与 MP3',minutes:12,skills:['短篇新闻','听力细节'],tasks,checks,
      note:'题本、解析和听力取自学校同一套附件。解析 PDF 较大，手机首次打开可能稍慢。'};
  }
  const hubeiPaper = 'https://fltrp-gy.oss-cn-shanghai.aliyuncs.com/bookresource/fltrp/Other/7/3389/607d562c710e0_0/%E4%B8%93%E5%8D%87%E6%9C%AC%E7%B3%BB%E5%88%97.pdf';
  window.PAPER_LIBRARY = [
    qmuSet(1,'1d/68/67bb91df4020af09c65f4325018c','11077675-9052-4812-9178-75fa7930f280','f39b8817-01a2-4a47-bca3-291c61cebc75','4a61eb8e-ddd9-4563-addf-64ad86a6f34a','203924',
      ['打开第一套听力第 1–4 题，先看选项，写下你要听的是地点、人物还是事件。','播放前两则新闻，各听一遍，记下选项和最没把握的一题。','用答题卡核对，重听错题，写下当时漏掉的一个词。'],[
        proof(1,'A','新闻开头说小男孩给玉米加了黄油，题目问的是改变味道的做法。'),
        proof(2,'B','注意邀请这一家人前往当地的目的。报道提到参加授予荣誉的仪式。'),
        proof(3,'A','第二则新闻的调查发现两人不止一次拿走邮件，重点是他们所做的事。'),
        proof(4,'D','报道结尾分别说明两项罪名的最高刑期，5 年与 10 年合计 15 年。')]),
    archive('cet4',2024,'06','4d0b3f6a269e09ef',12,['仔细阅读','语法定位'],
      ['翻到仔细阅读第一篇，读意志力与习惯这篇文章。','先独立做第 46、47、49、50 题，再回到答题卡核对。','选一句包含转折的原文，写出转折前后各在说什么。'],[
        proof(46,'B','第一、二段都把意志力比作可以训练的能力，保持强度需要反复使用。'),
        proof(47,'A','第三段把每天将近一半的行为归入习惯动作，人常常无须临时作决定。'),
        proof(49,'C','自控能帮助人避开妨碍目标的行为，采取有助于达成目标的行动。'),
        proof(50,'B','末段说明自控的好处通常要等一段时间才出现，因此中途容易松懈。')]),
    archive('cet4',2023,'12','82a15aabd4d54a0a',12,['仔细阅读','观点辨认'],
      ['找到仔细阅读第一篇，通读作者和同事怎样看待忙碌。','用 8 分钟做第 46–50 题，在本地答题卡选出答案。','核对后，找一处研究结论和一处作者个人建议，分别写下段号。'],[
        proof(46,'A','作者觉得地位高、得到晋升的人会这样回答，因此自己也照着说。'),
        proof(47,'B','第二段的因果链从相信努力能带来成功，推到把忙碌与较高地位联系起来。'),
        proof(48,'D','研究谈到投入工作的员工也有精疲力竭的风险，对应身心受损。'),
        proof(49,'C','作者觉得这种休假措辞听来像被迫离开工作，没能表达享受假期。'),
        proof(50,'B','最后一段同时谈到管理者和员工，希望大家休假时真正从工作中抽身。')]),
    qmuSet(2,'48/bb/e60d01b9422aa8b5efbb327f8eb2','e1bb6fdb-bb06-4baa-a49b-25ac6219013d','b0524abb-0266-49d3-a1da-2ab0469e5af3','1035348e-b38e-4147-b2f8-53df04c0af10','203927',
      ['打开第二套听力前四题，在选项中标出人物、时间和地点。','连续听前两则新闻。第 1、2 题跟比赛有关，第 3、4 题跟航天员有关。','在答题卡核对，再复听一遍，找出能排除某个错误选项的细节。'],[
        proof(1,'B','开头分别交代一名少年和一名成年选手赢得男子与女子组比赛。'),
        proof(2,'D','听到参赛人数之后继续往下听，报道结尾讲的是这场赛事在美国东南部的人气。'),
        proof(3,'D','辨别任职年份和职业顺序。成为航天员之前，他曾驾驶军用直升机。'),
        proof(4,'A','这里问受访者如何评价自己的工作。留意他评价经历时使用的正面词语。')]),
    {id:'cet4-202106-2',track:'cet4',type:'past',title:'大学英语四级 · 第二套',session:'2021年6月',
      source:'中国劳动关系学院外语教学部',sourceUrl:culr+'yyslj/b116a264d952426396daa0ea0a31cd9c.htm',
      url:culr+'docs//2021-10/7d323e3e713c4fd592e3e1813f7c6fcb.pdf',
      audioUrl:culr+'docs//2021-10/ba15cbbb575341b3a011e3f92fe5bb66.zip',
      format:'试卷 PDF · 听力 ZIP',minutes:10,skills:['仔细阅读','辨别立场'],
      tasks:['找到讨论营养研究经费来源的阅读，先做第 46、49、50 题。','圈出谁提供经费、谁提出建议，分清不同人的立场。','核对答题卡，用一句中文写出作者给读者的建议。'],
      note:'学校的听力附件为 ZIP，解压后可播放。来源页将完整解析留给任课教师，本地提供所列三题的独立讲解。',
      checks:[proof(46,'B','文中早年的研究把大众关注点从糖引向脂肪，题目问的是研究者造成的效果。'),proof(49,'C','这位受访者指出，出资企业往往能得到偏向自身利益的结果。'),proof(50,'D','结尾建议谨慎看待新出现的单项结论，并参考综合评估多项研究的意见。')]},
    archive('cet6',2024,'06','48925a74ccee4639',13,['仔细阅读','比较关系'],
      ['打开第 46–50 题，先分清文中谈到的两种说话方式。','做完五题，给比较双方分别写下目的和对听者的影响。','核对后再看第 47、48 题，检查各题问的是说话者还是听者。'],[
        proof(46,'A','开头以爵士乐类比，说明这两种东西一听便能识别。'),
        proof(47,'B','题目问听者的感受，文中写他们觉得被看轻，哪怕脸上仍在微笑。'),
        proof(48,'B','这一题转向说话者，反复讽刺别人可能加深自己的敌意和不安全感。'),
        proof(49,'C','文章同时写到停止挖苦会改善自己的感受，也会让周围人感觉更好。'),
        proof(50,'D','作者最后区分两者的用意，一种可能意在刺伤人，另一种试图澄清荒谬之处。')]),
    archive('cet6',2023,'12','8c32e6907f18e4a8',15,['论证阅读','因果关系'],
      ['读第 46–50 题所在的文章，标注哪些是作者的意见，哪些是他在转述。','先独立选择，再给每题写一个指向原文的线索。','对答案后用三步串起工资、消费与经济增长。'],[
        proof(46,'B','文中承认减税主张受到批评，但缺少一个显而易见的替代方案。'),
        proof(47,'C','作者主张提高劳动报酬，并把工资增长作为经济政策目标。'),
        proof(48,'A','作者的推理是收入增长能带动消费者支出，从而推动经济。'),
        proof(49,'B','这里问传统观点，它把更高的工资与生产率提升挂钩。'),
        proof(50,'A','文中比较的是两项增长的不同速度，生产率翻倍，工资涨幅落后。')]),
    {id:'cet6-202506-1',track:'cet6',type:'past',title:'大学英语六级 · 第一套',session:'2025年6月',
      source:'南京大学 EOL 站 · 自测整理页',url:nju+'202506-1.html',sourceUrl:'https://eol.nju.edu.cn/cet6/index.html',
      format:'真题整理 · 在线自测',minutes:15,skills:['仔细阅读','区分原因与信号'],
      tasks:['在原站找到讨论学生缺课的仔细阅读第一篇，分开记录官员与研究者的观点。','做第 46、47、48、50 题，用本地答题卡核对。','用一句中文解释“造成问题的原因”和“提示问题存在的信号”有什么不同。'],
      note:'该自测页提供原题、客观题提交与参考译文；评分为资源网站的练习反馈。',answerUrl:nju+'202506-1.html',
      checks:[proof(46,'C','公开信把经常缺课视为成绩不佳的重要原因。题干问官员说了什么。'),proof(47,'A','换到作者自己的研究后，经家长说明的缺席与成绩损失的关系很弱。'),proof(48,'B','作者把无故缺课看作提醒，孩子和家人可能正在面对经济、医疗等课外困难。'),proof(50,'C','结尾的建议是通过缺课信号识别需要帮助的孩子和家庭，把资源送到他们那里。')]},
    {id:'hb-2020-english',track:'hubei',type:'past',title:'湖北普通专升本 · 大学英语',session:'2020年7月',
      source:'外研社《湖北省专升本考试教程（英语）》配套资源',sourceUrl:'https://heep.fltrp.com/book/detail?id=3389',url:hubeiPaper,
      format:'出版社收录的历史试题 PDF',minutes:10,skills:['历史卷','词汇搭配','从句'],
      tasks:['打开 PDF，独立做第一部分第 1–5 题。做完一道，记下你用的搭配或句型。','在本地答题卡勾选自己的答案，核对后挑一道错题重说理由。','遮住选项，直接写出原句的缺词；用这个词另造一个校园场景的句子。'],
      note:'外研社配套页将此资源列为“真题”。试卷属于 2020 年旧题型；2026 年省统考要求已更新。本地答案为独立题解。',
      brief:['本卷开头是词汇与句子结构部分。第 1、2 题练动词搭配，第 3 题练表达资格的形容词，第 4、5 题练从句与省略。','原卷末尾是项目进度信函。练笔时先列收件人、进展、待办与附件，再写完整邮件。','把旧卷用作语法素材时，可遮住选项先填，再回到答题卡核对。'],
      checks:[proof(1,'D','表示“作出贡献”通常用 make a contribution，前面已有 have，所以填过去分词 made。'),proof(2,'B','“对……承担责任”用 take responsibility for，will 后接动词原形。'),proof(3,'A','be qualified for 表示具备某岗位所需的资格，后文的学历和经验给出了理由。'),proof(4,'B','逗号后的部分补充说明前面的产品，some of which 表示“其中一些”。'),proof(5,'C','写小说的人也是主句的主语，while 后把 she was 省略，留下现在分词。')]},
    {id:'hb-2026-guide',track:'hubei',type:'guide',title:'湖北普通专升本 · 考试要求',session:'2026年',
      source:'湖北师范大学 · 招生简章附件',sourceUrl:'https://www.hbnu.edu.cn/2026/0130/c2583a189880/page.htm',
      url:'https://hswzq.hbnu.edu.cn/_upload/article/files/c2/ab/0dd059a04c3b8f12d22ca904da0e/bbcff636-1e3c-4a98-aefd-f1b1acbbf158.pdf',
      format:'官方考试要求 PDF',minutes:5,skills:['考试范围','复习规划'],
      brief:['考试形式为闭卷笔试，时长 120 分钟，总分 100 分。','文件明确排除选择题和判断题，其他题型不限，没有给出唯一的题型组合及分值表。','考查语法、词汇及综合运用英语的能力。年份限定为 2026 年，报考其他年度需核对当年文件。'],
      tasks:['打开文件，定位考试形式、考试时长和题型范围。','在笔记写下“闭卷笔试、120 分钟、100 分；无选择题、无判断题”。','选一条刚错过的语法规则，给自己出一道不带选项的填空题并作答。'],
      note:'适用于 2026 年湖北普通专升本。文件说明题型范围，未提供当年试卷、配套答案或录音；请按自己的报考年度再核对。'}
  ];
})();
