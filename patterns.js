// Course levels indicate the teaching sequence. All examples and exercises are original.
(() => {
  'use strict';
  const part = (en, role) => ({ en, role });
  const q = (prompt, text, options, answer, hint, explain) => ({ prompt, text, options, answer, hint, explain });
  const lesson = data => ({ ...data, example: data.parts.map(item => item.en).join(' ') });

  window.PATTERN_SOURCES = [
    { title: '教育部教育考试院 · 全国大学英语四、六级考试大纲', url: 'https://cet.neea.edu.cn/xhtml1/folder/16113/1588-1.htm', note: '教材以英语四、六级考试大纲目录和笔试说明为备考范围参考。基础、四级、六级标签表示本课程建议的学习顺序。' },
    { title: '教育部教育考试院 · CET 笔试考核内容', url: 'https://cet.neea.edu.cn/html1/folder/16113/1586-1.htm', note: '四、六级笔试涵盖写作、听力、阅读和翻译。这里的拆句、改错和迁移题为原创专项练习。' },
    { title: '湖北师范大学发布 · 2026 年湖北省普通专升本《大学英语》考试要求', url: 'https://hswzq.hbnu.edu.cn/_upload/article/files/c2/ab/0dd059a04c3b8f12d22ca904da0e/bbcff636-1e3c-4a98-aefd-f1b1acbbf158.pdf', note: '该年度要求明确考查语法、词汇和语言运用，试卷无选择题、无判断题。这里的选项用于学习和核对，备考时建议先独立写出自己的答案。' },
    { title: 'British Council · A1–A2 Grammar', url: 'https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2', note: '可继续查阅基础时态、名词、冠词和目的不定式。' },
    { title: 'British Council · B1–B2 Grammar', url: 'https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2', note: '可继续查阅条件句、被动语态、比较和让步连接。' },
    { title: 'British Council · Inversion after negative adverbials', url: 'https://learnenglish.britishcouncil.org/free-resources/grammar/c1/inversion-after-negative-adverbials', note: '可继续查阅 only、rarely 等放在句首时的倒装。' }
  ];

  window.PATTERN_LIBRARY = [
    lesson({
      id: 'be-description', level: 'base', group: '搭句子', title: '用 be 说“是什么、怎么样”',
      rule: '先找你要描述的人或东西，再用 am、is 或 are 接上身份或特点。I 配 am，单数 he、she、it 配 is，you、we、they 配 are。',
      formula: '人或事物 + am / is / are + 身份或特点',
      parts: [part('The new study room', '主语 · 描述的地方'), part('is', '系动词 · 连接两边'), part('quiet.', '表语 · 说明特点')],
      translation: '新自习室很安静。', trap: '中文说“房间很安静”就完整了，英文 The room quiet. 少了动词。',
      questions: [
        q('识别主干', 'The library is busy today. 哪个词把“图书馆”和“繁忙”连起来？', ['library', 'is', 'today'], 1, '把“今天”移走，句子仍然成立。', 'is 连接主语 The library 和特点 busy。'),
        q('改错', 'My classmates is ready. 哪个改法保留原意？', ['把 classmates 改为 class', '把 ready 改为 read', '把 is 改为 are'], 2, 'classmates 指不止一名同学。', 'My classmates are ready. 意思是“我的同学们准备好了”。'),
        q('迁移表达', '想说“我对这个社团很好奇”，选哪句？', ['I am curious about this club.', 'I curious about this club.', 'I have curious about this club.'], 0, 'curious 是描述人的形容词。', 'I 配 am，curious about 表示“对……感到好奇”。')
      ]
    }),
    lesson({
      id: 'svo-core', level: 'base', group: '搭句子', title: '找出“谁对什么做了什么”',
      rule: '先问“谁做”，再找动作，再问“对谁或什么做”。时间和地点可以很长，先把它们放在一边。',
      formula: '主语 + 及物动词 + 宾语',
      parts: [part('Several volunteers', '主语 · 谁做'), part('repair', '谓语 · 做什么动作'), part('old bikes', '宾语 · 修什么'), part('on campus.', '地点 · 在哪里')],
      translation: '几名志愿者在校园里修旧自行车。', trap: '不要把紧挨动词的时间或地点误当成动作对象。读到动词后，问一句“做了什么东西”。',
      questions: [
        q('识别主干', 'After lunch, Mei checked the map near the station. 她检查了什么？', ['午餐', '车站', '地图'], 2, '从 checked 往后问“检查什么”。', 'the map 是 checked 的宾语，near the station 只交代地点。'),
        q('改错', '要说“学生们收集旧衣服”，哪种词序正确？', ['The students collect old clothes.', 'Collect the students old clothes.', 'The students old clothes collect.'], 0, '先放做事的人，再放动作。', 'The students 做主语，collect 是动作，old clothes 是动作对象。'),
        q('迁移表达', '把“我们每周五检查邮箱”写成一句话。', ['Our inbox checks us every Friday.', 'We check our inbox every Friday.', 'Every Friday checks our inbox.'], 1, '实际执行检查的是谁？', 'We 是检查的人，our inbox 是被检查的对象。')
      ]
    }),
    lesson({
      id: 'present-agreement', level: 'base', group: '动词与时间', title: '一般现在时：动词跟真正的主语走',
      rule: '说习惯或常态时，先找主语的中心。第三人称单数作主语时，大多数实义动词要加 -s 或 -es。',
      formula: '第三人称单数 + 动词 -s/-es；复数主语 + 动词原形',
      parts: [part('One', '主语中心 · 一个人'), part('of my friends', '范围 · 哪群人中的一个'), part('volunteers', '谓语 · 单数'), part('at the library on Saturdays.', '地点和时间')],
      translation: '我的一位朋友每周六都在图书馆做志愿者。', trap: 'friends 离动词最近，真正决定动词形式的却是 One。',
      questions: [
        q('识别主干', 'The box of old photos belongs to Lin. 哪个词决定 belongs 用单数？', ['box', 'photos', 'Lin'], 0, '先把 of old photos 括起来。', 'The box 是主语的核心。照片是盒子里的东西。'),
        q('改错', 'Two members of our club walks to campus. 应怎样改？', ['把 members 改为 member', '把 walks 改为 walk', '把 club 改为 clubs'], 1, '是谁走路？数一数有几个人。', '主语中心是复数 members。Two members of our club walk to campus.'),
        q('迁移填空', '每趟列车都在这站停。Each of the trains ___ here.', ['stopping', 'stop', 'stops'], 2, 'each 的意思是“每一个”。', 'Each of the trains 指一趟一趟分别来看，谓语用 stops。')
      ]
    }),
    lesson({
      id: 'do-question', level: 'base', group: '搭句子', title: '用 do 和 does 提问或否定',
      rule: '一般现在时里，普通动作动词要借 do 或 does 提一般疑问句、构成否定。单数标记交给 does 后，后面的动词回到原形。',
      formula: 'Do / Does + 主语 + 原形？ ｜ 主语 + do(es) not + 原形',
      parts: [part('Does', '助动词 · 帮忙提问'), part('the shop', '主语 · 单数'), part('sell', '动作 · 用原形'), part('notebooks?', '宾语')],
      translation: '这家店卖笔记本吗？', trap: 'Does the shop sells ...? 把单数标记用了两次。',
      questions: [
        q('识别形式', 'Mina does not drive to school. 谁承担了单数标记？', ['drive', 'does', 'school'], 1, '去掉否定，原句是 Mina drives to school.','does 已经和 Mina 一致，所以 drive 用原形。'),
        q('改错', 'Do your brother live nearby? 保留“你弟弟”这个单数主语，怎么改？', ['Do 改为 Does', 'live 改为 lives', 'nearby 改为 near'], 0, '看动作前面的助动词。', 'Does your brother live nearby? 主语换成复数 brothers 才用 Do。'),
        q('迁移表达', '问同组的两位同学“你们需要更多时间吗？”', ['Are you need more time?', 'Does you need more time?', 'Do you need more time?'], 2, '这里 need 表示“需要”，是动作动词。', '主语 you 配 do，need 保留原形。')
      ]
    }),
    lesson({
      id: 'past-simple', level: 'base', group: '动词与时间', title: '一般过去时：交代已经发生的事件',
      rule: '当事情发生在说得清的过去时间，用动词过去式。改成否定或疑问时，用 did 表示过去，后面的动词还原。',
      formula: '主语 + 过去式 ｜ 主语 + did not + 原形',
      parts: [part('I', '主语'), part('left', 'leave 的过去式'), part('my umbrella on the bus', '物品和地点'), part('yesterday.', '过去时间')],
      translation: '我昨天把伞落在公交车上了。', trap: 'did 与 went 放在一起会重复标记过去。Did she go ...? 才正确。',
      questions: [
        q('识别时间', 'Which sentence says the meeting already ended?', ['The meeting ends at four every day.', 'The meeting will end at four.', 'The meeting ended at four yesterday.'], 2, '找已经结束的明确时间。', 'ended 与 yesterday 都把事件放在过去。'),
        q('改错', 'We did not saw the notice. 应把哪一处换掉？', ['saw → see', 'did → do', 'notice → notices'], 0, 'did 已经表示过去。', 'We did not see the notice. 否定结构里的 see 用原形。'),
        q('迁移填空', '写昨天的行程：After lunch yesterday, we ___ the train home.', ['take', 'took', 'have taken'], 1, '给出了已经结束的具体时间。', 'take 的过去式是 took。用过去式叙述昨天的一件事。')
      ]
    }),
    lesson({
      id: 'progressive', level: 'base', group: '动词与时间', title: '进行时：给动作拍一张快照',
      rule: '描述某个时刻正在做的事，用 be 加动词 -ing。现在用 am、is、are，过去用 was、were。',
      formula: '主语 + am / is / are / was / were + 动词 -ing',
      parts: [part('We', '主语'), part('were waiting', '过去某时正在做的事'), part('outside', '地点'), part('when the doors opened.', '定位时刻 · 门开的时候')],
      translation: '门打开时，我们正在外面等。', trap: 'I waiting 只有动作的 -ing 形式，句中还缺能表示时间的 be。',
      questions: [
        q('识别背景动作', 'I was packing my bag when my phone rang. 手机响时，我正在做什么？', ['收拾包', '找手机', '打电话'], 0, 'was + -ing 表示当时进行中的动作。', 'was packing 是背景，rang 是在这个过程中发生的事。'),
        q('改错', 'Look! The children playing in the snow. 在 children 后补什么？', ['is', 'are', 'do'], 1, 'children 是复数。', 'The children are playing 是完整的现在进行时。'),
        q('迁移辨义', '平常走路上课，今天说话这一刻正在等车。选准确的表达。', ['I usually walked to class, but I wait right now.', 'I am usually walking to class, but I waited yesterday.', 'I usually walk to class, but I am waiting for a bus right now.'], 2, '习惯和眼前动作各有一个时间线索。', 'usually walk 表示习惯，am waiting 表示此刻正在等。')
      ]
    }),
    lesson({
      id: 'there-be', level: 'base', group: '搭句子', title: '用 there is / are 介绍“哪里有什么”',
      rule: '介绍某处存在的事物，用 there is 或 there are。后面只有一个名词中心时，看这个名词是单数、不可数还是复数。',
      formula: 'There is + 单数或不可数名词 ｜ There are + 复数名词',
      parts: [part('There are', '引出存在的事物'), part('three spare chairs', '复数 · 三把椅子'), part('by the door.', '地点')],
      translation: '门口有三把备用椅子。', trap: 'There have three chairs. 混合了“某处存在”和“某人拥有”两种表达。',
      questions: [
        q('识别数量', 'There ___ enough space for two desks. 应选哪项？', ['are', 'is', 'have'], 1, '说的是空间够不够，space 在这里不可数。', '中心词是 space。two desks 在 for 后面。'),
        q('改错', 'There is two messages on my phone. 保留 two messages，怎么改？', ['There 改为 They', 'messages 改为 message', 'is 改为 are'], 2, '数一数消息。', '两条消息是复数。There are two messages on my phone.'),
        q('迁移表达', '向来访者介绍“楼上有一间安静的会议室”。', ['There is a quiet meeting room upstairs.', 'There are a quiet meeting room upstairs.', 'Upstairs has a quietly meeting room.'], 0, '先引入一间房，再说明位置。', 'a quiet meeting room 是单数，搭配 There is。')
      ]
    }),
    lesson({
      id: 'modal-rules', level: 'base', group: '动词与时间', title: '用情态动词读懂规则和建议',
      rule: 'can 表示能力或许可，should 给建议，must 表示必须。它们后面接动词原形。must not 通常表示禁止，do not have to 表示没有必要。',
      formula: '主语 + can / should / must + 动词原形',
      parts: [part('Visitors', '规则适用的人'), part('must', '要求 · 必须'), part('show', '动词原形'), part('a pass at the gate.', '证件与地点')],
      translation: '访客必须在门口出示通行证。', trap: '“不必报名”意味着报也可以。must not register 会变成“禁止报名”。',
      questions: [
        q('读懂通知', 'You do not have to bring lunch. 这句话允许什么？', ['禁止自带午饭', '必须自带午饭', '可以带，也可以不带'], 2, '有没有义务和有没有许可是两件事。', 'do not have to 只表示没有这个义务。'),
        q('改错', 'Kai can speaks French. 应怎样改？', ['speaks 改为 speak', 'can 改为 cans', 'French 改为 France'], 0, '单数主语也不会改变 can 后的动词形式。', 'Kai can speak French. can 后直接接原形。'),
        q('迁移写通知', '场馆明确禁止在展厅吸烟。哪一句表达了禁令？', ['You do not have to smoke in the hall.', 'You must not smoke in the hall.', 'You may smoke in the hall.'], 1, '区分禁止、没有必要和许可。', 'must not smoke 表达禁止吸烟。')
      ]
    }),
    lesson({
      id: 'present-perfect', level: 'cet4', group: '动词与时间', title: '现在完成时：从过去看到现在',
      rule: '说明截至现在的经历、结果，或从过去延续到现在的状态，用 have / has 加过去分词。since 后常接起点，for 后常接时长。',
      formula: '主语 + have / has + 过去分词',
      parts: [part('My cousin', '主语 · 单数'), part('has lived', '从过去持续到现在'), part('in Wuhan', '地点'), part('since 2022.', '起始年份')],
      translation: '我表姐从 2022 年起一直住在武汉。', trap: '明确说 yesterday 或 last Friday 发生的一件事，通常用一般过去时。',
      questions: [
        q('识别时间线', 'We have known each other for six years. 两人什么时候就认识了？', ['六年以后', '六年前，而且现在仍认识', '只在已结束的那六年里'], 1, 'for six years 给出从过去到现在的长度。', 'have known 表示认识的状态持续到现在。'),
        q('改错', 'I have sent the email yesterday. 保留 yesterday，怎样改动词？', ['had send', 'have sending', 'sent'], 2, '昨天是已结束的明确时间。', 'I sent the email yesterday. 这里直接交代过去的一次动作。'),
        q('迁移填空', '报名仍在继续。So far, thirty students ___ for the trip.', ['have signed up', 'has signed up', 'have sign up'], 0, '截至现在，看看主语人数和过去分词。', 'thirty students 是复数，搭配 have；sign 的过去分词是 signed。')
      ]
    }),
    lesson({
      id: 'passive-focus', level: 'cet4', group: '动词与时间', title: '被动语态：把承受动作的事物放到句首',
      rule: '关注被处理的东西时，让它作主语，用 be 加过去分词。把时间和单复数放在 be 上，知道谁做、也需要说明时才加 by。',
      formula: '动作承受者 + 相应形式的 be + 过去分词',
      parts: [part('All returned books', '动作承受者 · 书'), part('are checked', '一般现在时被动'), part('before they go back on the shelves.', '时间 · 先检查再上架')],
      translation: '所有归还的书在重新上架前都要经过检查。', trap: 'The road repaired yesterday. 想说“路被修好了”还缺 was。',
      questions: [
        q('识别动作关系', 'The posters were designed by students. 谁设计了海报？', ['海报', '未说明', '学生'], 2, 'by 引出动作的执行者。', '海报是承受者，students 才是执行设计的人。'),
        q('改错', 'A new bridge was build last year. 把 build 改为什么？', ['built', 'building', 'builds'], 0, 'was 已经表示过去，被动还需要过去分词。', 'build 的过去分词是 built，组合成 was built。'),
        q('迁移写通知', '规则规定“全部申请必须在周五之前提交”。', ['All applications must submit before Friday.', 'All applications must be submitted before Friday.', 'All applications are submitting before Friday.'], 1, '申请材料自己不能做“提交”这个动作。', 'must be submitted 保留了“必须”和“被提交”两层意思。')
      ]
    }),
    lesson({
      id: 'infinitive-purpose', level: 'cet4', group: '非谓语', title: '用 to do 交代目的',
      rule: '主句说明做了什么，to 加动词原形补充做这件事的目的。读到 to do，可以试问“为了什么”。',
      formula: '主语 + 动作 + to + 动词原形',
      parts: [part('I moved', '主句 · 实际做的事'), part('closer to the board', '移动到哪里'), part('to read the small print.', '目的 · 为了看清小字')],
      translation: '我往黑板前挪了挪，好看清上面的小字。', trap: '表示某人做事的目的时，避免照搬中文写成 for read。',
      questions: [
        q('识别目的', 'Nina called the office to check the date. 她打电话是为了什么？', ['核实日期', '更换办公室', '取消电话'], 0, '找到跟在主要动作之后的 to 短语。', 'to check the date 说明打电话的目的。'),
        q('改错', 'We met early to discussing the plan. 应怎样改？', ['met 改为 meeted', 'discussing 改为 discuss', '去掉 early'], 1, '目的不定式中的 to 后面接原形。', 'We met early to discuss the plan. 表示“为了讨论计划，我们提早见了面”。'),
        q('迁移翻译', '“为了避免排队，我在网上买了票。”哪个句子保留原意？', ['I queued to buy tickets online.', 'I bought tickets online because I had already queued.', 'I bought tickets online to avoid the queue.'], 2, '先定“做了什么”，再定目的。', '主要动作是网上买票，to avoid the queue 补充买票方式背后的目的。')
      ]
    }),
    lesson({
      id: 'verb-patterns', level: 'cet4', group: '非谓语', title: '第二个动作：enjoy doing 与 decide to do',
      rule: '连续提到两个动作时，后一个动词的形式往往由前一个决定。常一起记 enjoy / avoid / finish doing，decide / plan / hope to do。',
      formula: 'enjoy / finish + 动词 -ing ｜ decide / hope + to + 原形',
      parts: [part('The volunteers', '主语'), part('finished', '已完成的动作'), part('sorting the books', 'finish 的宾语 · 做完的事'), part('before lunch.', '时间')],
      translation: '志愿者们在午饭前把书整理完了。', trap: '不要把 hope to do 的形式机械搬到 enjoy 后面。记句块比只背第二个动词更稳。',
      questions: [
        q('识别搭配', 'He avoided ___ about the surprise party.', ['to talk', 'talking', 'talk'], 1, '想想 avoid 后面接什么形式。', 'avoid talking about ... 表示“避开谈论……”。'),
        q('改错', 'Ming decided joining the running club. 哪个改法正确？', ['joining → join', 'decided → decision', 'joining → to join'], 2, '“决定做”是 decide 后接不定式。', 'Ming decided to join the running club.'),
        q('迁移翻译', '“我喜欢骑车，也希望学会修车。”', ['I enjoy cycling and hope to learn how to fix bikes.', 'I enjoy to cycle and hope learning how to fix bikes.', 'I enjoy cycle and hope learn how to fix bikes.'], 0, '两个并列的动词各自选择后面动作的形式。', 'enjoy cycling 和 hope to learn 分别符合各自的搭配。')
      ]
    }),
    lesson({
      id: 'defining-relative', level: 'cet4', group: '读懂从句', title: '定语从句：从名词往后读',
      rule: '英语常先说人或东西，再跟一个小句限定“哪一个”。who 常指人，which 常指物，that 可用于两者的限定性定语从句。',
      formula: '名词 + who / which / that + 补充限定的信息',
      parts: [part('Students', '主句主语 · 学生'), part('who need a quiet space', '限定 · 哪些学生'), part('can book', '主句谓语'), part('this room.', '宾语')],
      translation: '需要安静空间的学生可以预约这间房。', trap: 'who 在从句里作主语时，直接跟动词。Students who they need ... 重复放了主语。',
      questions: [
        q('找信息范围', 'Bikes that have blue stickers may park here. 哪些自行车可以停？', ['所有自行车', '贴蓝标以外的自行车', '贴蓝标的自行车'], 2, 'that 引出对 bikes 的限制。', 'that have blue stickers 限定对象，may park 是主句谓语。'),
        q('改错', 'The photo that I took it is on the wall. 哪个词重复了？', ['it', 'I', 'wall'], 0, 'that 代替 photo，在 took 后本来应放照片的位置起作用。', '删去 it，得到 The photo that I took is on the wall.'),
        q('迁移合句', 'A student found my keys. The student sits behind me. 要说“坐在我后面的那名学生找到了我的钥匙”。', ['My keys sit behind the student who found me.', 'The student who sits behind me found my keys.', 'I found the student who sits behind my keys.'], 1, '从要修饰的 The student 开始。', 'who sits behind me 限定学生，found my keys 是要传达的主干。')
      ]
    }),
    lesson({
      id: 'embedded-question', level: 'cet4', group: '读懂从句', title: '间接问句：疑问词后恢复陈述语序',
      rule: '把一个问题塞进 tell me、do you know、I wonder 等表达里时，保留疑问词，内部用“主语在前、谓语在后”的顺序。问“是否”可用 whether。',
      formula: '引导表达 + where / when / whether + 主语 + 谓语',
      parts: [part('Could you tell me', '主句 · 礼貌提问'), part('where', '问地点'), part('the workshop', '从句主语'), part('takes place?', '从句谓语')],
      translation: '你能告诉我这场工作坊在哪里举行吗？', trap: 'Where is the hall? 能独立提问；放进 Do you know ... 后，改成 where the hall is。',
      questions: [
        q('识别语序', '请选出完整且自然的句子。', ['I wonder when the bus leaves.', 'I wonder when does the bus leave.', 'I wonder when leaves the bus.'], 0, 'when 后先放 the bus。', '间接问句为 when the bus leaves；原疑问句里的 does 不再保留。'),
        q('改错', 'Do you know where is the exit? 最后一段如何调整？', ['where does the exit be', 'where the exit is', 'the exit where is'], 1, '整句的问句结构已由 Do you know 建立。', 'Do you know where the exit is? 内部语序与 the exit is ... 一致。'),
        q('迁移写邮件', '想礼貌询问“周日办公室是否开放”。', ['Could you tell me what the office is?', 'Could you tell me whether is the office open on Sunday?', 'Could you tell me whether the office is open on Sunday?'], 2, '“是否”用 whether，后面先放办公室。', 'whether the office is open on Sunday 完整表达了要确认的信息。')
      ]
    }),
    lesson({
      id: 'reason-result', level: 'cet4', group: '逻辑关系', title: '用 because 和 so 分清原因、结果',
      rule: 'because 引出原因，so 引出结果。because of 是介词短语，后面接名词等成分。先确定哪件事导致了另一件事。',
      formula: '结果 + because + 原因句 ｜ 原因句 + so + 结果句',
      parts: [part('We moved the picnic indoors', '结果 · 改为室内'), part('because', '引出原因'), part('the wind was too strong.', '原因 · 风很大')],
      translation: '因为风太大，我们把野餐改到了室内。', trap: '中文可以说“因为……所以……”，单个英语主从复句通常只需一个连接词。',
      questions: [
        q('识别因果', 'The road was icy, so the driver slowed down. 原因是哪一项？', ['司机减速', '路面结冰', '司机迟到'], 1, 'so 后面是前一件事导致的结果。', '结冰使司机减速。句中没有提到迟到。'),
        q('改错', 'The class ended early because of the teacher felt ill. 保留完整原因句，应如何改？', ['because of 改为 despite', 'felt 改为 feeling', 'because of 改为 because'], 2, 'the teacher felt ill 已经有主语和谓语。', '完整从句直接跟在 because 后；because of 后可接 the teacher’s illness。'),
        q('迁移翻译', '“末班车已经开走，所以我们步行回家了。”选出因果方向正确的一句。', ['The last bus had left, so we walked home.', 'We walked home, so the last bus left.', 'The last bus left because we chose to walk home.'], 0, '先问为什么选择步行。', '末班车开走是原因，步行回家是结果。')
      ]
    }),
    lesson({
      id: 'concession', level: 'cet4', group: '逻辑关系', title: '用 although / despite 表达“虽然……仍然……”',
      rule: '有些事实会让人预期某个结果，但事情偏偏没有那样发展。although 后接完整句，despite 后可接名词短语或动词 -ing。',
      formula: 'Although + 完整句, 主句 ｜ Despite + 名词短语, 主句',
      parts: [part('Although the route was longer,', '让步 · 路程更长'), part('we chose it', '主要决定'), part('for its quieter streets.', '选择理由')],
      translation: '虽然这条路线更长，我们还是选了它，因为沿途的街道更安静。', trap: 'despite 已经能直接接名词。不要写 despite of；另一种正确形式是 in spite of。',
      questions: [
        q('读懂转折', 'Despite the delay, everyone arrived before noon. 哪条信息确定成立？', ['没人迟到过', '大家下午到的', '大家在中午前到了'], 2, '先读逗号后的主句。', '延误是背景，主句明确说明每个人都在中午之前到达。'),
        q('改错', 'Although the exam was hard, but Lan finished it. 保留 although，删去哪个词？', ['but', 'was', 'it'], 0, 'although 已引出让步从句。', 'Although the exam was hard, Lan finished it. 主句可以直接接在逗号后。'),
        q('迁移改写', '把 Although the weather was cold 改成 despite 开头，意思不变。', ['Despite the weather was cold', 'Despite the cold weather', 'Despite of the cold weather'], 1, '把天气很冷压缩成一个名词短语。', 'the cold weather 是名词短语，可放在 despite 后面。')
      ]
    }),
    lesson({
      id: 'real-condition', level: 'cet4', group: '逻辑关系', title: '真实条件：满足什么条件，就会怎样',
      rule: '表达将来有可能发生的条件时，if 从句通常用一般现在时，主句可以用 will，也可以给建议或下指令。',
      formula: 'If + 主语 + 一般现在时, 主语 + will / can + 原形',
      parts: [part('If the weather improves,', '条件 · 天气好转'), part('the group', '主句主语'), part('will visit the wetland tomorrow.', '条件满足后的计划')],
      translation: '如果天气好转，小组明天就去湿地。', trap: 'if 条件从句虽然说将来，表达一般预测时通常直接用现在时。',
      questions: [
        q('识别条件', 'If you show your student card, you can enter for free. 免费入场要做什么？', ['出示学生证', '购买入场券', '把学生证留下'], 0, 'if 后面给出条件。', 'show 是出示，句中没有要求交出或留下证件。'),
        q('改错', 'If the shop will open tomorrow, I will collect the book. 按普通将来条件句，前半句怎么写？', ['If the shop opening tomorrow', 'If the shop opens tomorrow', 'If the shop open tomorrow'], 1, 'shop 作单数主语。', 'if 从句用 opens，主句 I will collect 保留将来形式。'),
        q('迁移理解', 'Unless you book in advance, you will need to wait. 这句话表示什么？', ['提前订了也一定要等', '只有排队后才能预订', '如果不提前预订，就要等'], 2, 'unless 在这里相当于 if ... not。', '不预订是需要等待的条件。')
      ]
    }),
    lesson({
      id: 'comparisons', level: 'cet4', group: '逻辑关系', title: '比较：先弄清楚谁跟谁比',
      rule: '更……常用比较级加 than，同样……用 as 加形容词原级再加 as。比较的两边应是可以相比的同类事物。',
      formula: 'A + be + 比较级 + than B ｜ A + be + as + 原级 + as B',
      parts: [part('The new timetable', '比较对象 A'), part('is easier', '比较级 · 更容易'), part('to read', '容易做什么'), part('than the old one.', '比较对象 B · 旧时刻表')],
      translation: '新时刻表比旧时刻表更好读。', trap: '价格应和价格比。避免把“甲店的价格”和“乙店本身”直接相比较。',
      questions: [
        q('识别比较结论', 'The west gate is not as busy as the east gate. 哪个门更繁忙？', ['一样忙', '西门', '东门'], 2, 'not as busy as 表示忙碌程度不及对方。', '西门不如东门忙，所以东门更繁忙。'),
        q('改错', 'This route is more shorter than ours. 哪个改法正确？', ['删去 more', '删去 than', 'ours 改为 we'], 0, 'shorter 自身已经是比较级。', 'This route is shorter than ours. 两条路线作比较。'),
        q('迁移翻译', '“今年的费用跟去年的一样高。”', ['This year’s fee is as higher as last year’s.', 'This year’s fee is as high as last year’s.', 'This year’s fee is so high than last year’s.'], 1, 'as ... as 中间需要原级。', 'as high as 表示程度相同，last year’s 指去年的费用。')
      ]
    }),
    lesson({
      id: 'it-subject', level: 'cet4', group: '翻译与写作', title: '用 It is ... to do 说明做某事怎么样',
      rule: '要评价一个较长的动作，可以用 It 开头，把“要评价什么事”放在句尾。要说明由谁做，在 to do 前加 for 加人。',
      formula: 'It is + 形容词 + (for 人) + to do ...',
      parts: [part('It', '形式主语 · 先占位置'), part('is useful', '评价'), part('for new students', '做事的人'), part('to visit the library in person.', '真正受到评价的事情')],
      translation: '对新生来说，亲自去图书馆看看很有用。', trap: 'for 后代词用宾格。“对我们来说”应写 for us。',
      questions: [
        q('找被评价的事情', 'It is difficult for me to read small print. 难的是哪件事？', ['印刷书本', '阅读小号字', '说出评价'], 1, '在句尾找 to do。', 'to read small print 才是 difficult 所评价的事。'),
        q('改错', 'It is important for she to arrive early. 改哪一处？', ['is → are', 'arrive → arrives', 'she → her'], 2, 'for 是介词。', '介词后用 her，组成 for her to arrive early。'),
        q('迁移翻译', '“独自完成这项工作是不可能的。”', ['It is impossible to finish this job alone.', 'It impossible finish this job alone.', 'It is impossible finishing alone this job to.'], 0, '先评价，再放要完成的动作。', 'It is impossible 是开头，to finish this job alone 说明什么不可能。')
      ]
    }),
    lesson({
      id: 'past-counterfactual', level: 'cet6', group: '逻辑关系', title: '回看过去：如果当时……本来就会……',
      rule: '想象一个与过去事实不同的条件，用 if 加 had 和过去分词；想象的过去结果用 would have 加过去分词。',
      formula: 'If + 主语 + had + 过去分词, 主语 + would have + 过去分词',
      parts: [part('If we had checked the address,', '假设 · 当时没核对'), part('we would have found', '想象的过去结果'), part('the building sooner.', '本可更早找到的地点')],
      translation: '如果当时核对了地址，我们原本可以更早找到那栋楼。', trap: '把 would have 塞进普通 if 条件部分，会混淆条件与结果各自的形式。',
      questions: [
        q('还原真实情况', 'If I had taken my ID, I would have entered the lab. 说话人暗示什么？', ['带了证件且进了实验室', '还没有出门', '当时没带证件，所以没能进去'], 2, '这句是在想象另一种过去。', 'had taken 和 would have entered 一起呈现没有实现的条件与结果。'),
        q('改错', 'If she had asked, we would have gave her a lift. 应把 gave 改为什么？', ['given', 'give', 'giving'], 0, 'would have 后需要过去分词。', 'give 的三种形式是 give、gave、given。'),
        q('迁移写反思', '昨天错过截止时间。想写“如果我早点开始，我就能按时完成”。', ['If I start earlier, I will finish on time.', 'If I had started earlier, I would have finished on time.', 'If I started tomorrow, I would finish on time.'], 1, '现在回看已经结束的昨天。', 'had started 与 would have finished 构成对过去的假设。')
      ]
    }),
    lesson({
      id: 'participle-noun', level: 'cet6', group: '非谓语', title: '名词后的 doing / done：先判断谁做动作',
      rule: '名词后的分词短语常可还原为定语从句。名词自己执行动作时常用 -ing，名词承受动作时常用过去分词。',
      formula: '名词 + doing ...（主动） ｜ 名词 + done ...（被动）',
      parts: [part('The interviews', '主语中心'), part('recorded last spring', '后置修饰 · 访谈被录制'), part('reveal', '主句谓语'), part('a change in local habits.', '研究发现')],
      translation: '去年春天录制的访谈揭示了当地习惯的一项变化。', trap: '长句中的 recorded 看起来像过去式。先找全句谓语，再检查前面的分词是否只修饰名词。',
      questions: [
        q('识别主句谓语', 'The paths connecting the two villages need repairs. 全句主要动作或状态是？', ['need', 'connecting', 'repairs'], 0, '先把 connecting the two villages 挪开。', 'The paths need repairs 是主干；connecting 说明这些路通向哪里。'),
        q('改错', 'The forms filling in by applicants are kept in a folder. 要表示“由申请人填写的表格”，怎样改？', ['filling in → fill in', 'filling in → filled in', 'kept → keeping'], 1, '申请人做动作，表格承受动作。', 'forms filled in by applicants 相当于 forms that are filled in by applicants。'),
        q('迁移合句', '把“住在岛上的家庭使用雨水”写成一个带分词短语的句子。', ['Families lived by the island use rainwater.', 'Rainwater living on the island uses families.', 'Families living on the island use rainwater.'], 2, '是家庭自己居住；use 才是全句谓语。', 'living on the island 限定 families，相当于 who live on the island。')
      ]
    }),
    lesson({
      id: 'participle-opening', level: 'cet6', group: '非谓语', title: '句首分词：动作必须能接回主句主语',
      rule: '用分词短语在句首交代背景时，检查它的动作能否由逗号后的主语执行或承受。having done 可明确一个动作先完成。',
      formula: 'Having + 过去分词, 同一执行者 + 主句谓语',
      parts: [part('Having counted the responses,', '先完成的动作'), part('the researchers', '两个动作共同的执行者'), part('divided them into three groups.', '后发生的动作')],
      translation: '研究人员清点完回复后，把它们分成了三组。', trap: 'Walking into the room, the chairs looked old. 会让 chairs 像是走进了房间。改由人作主语。',
      questions: [
        q('识别执行者', 'Looking through the files, Ada found a missing receipt. 谁在翻阅文件？', ['收据', 'Ada', '文件'], 1, '把逗号后的主语接到 looking 前面。', 'Ada 既翻阅文件，又找到了收据。'),
        q('改错', 'Reading the manual, the switch became easy to find. 哪种改法说明是“我”阅读？', ['Reading the manual, the switch found me.', 'The manual reading, I was a switch.', 'After reading the manual, I found the switch easily.'], 2, '“读”和“找到”的执行者都应该是人。', '改用 I 作主语，两个动作都能接回 I。'),
        q('迁移合句', '团队先完成安全检查，然后开门。选出明确交代先后且主语一致的一句。', ['Having completed the safety checks, the team opened the doors.', 'Having completed the doors, the checks opened the team.', 'Opening the team, the safety checks completed the doors.'], 0, '先完成的动作放在 having 后面。', 'the team 执行检查和开门两件事。')
      ]
    }),
    lesson({
      id: 'noun-clause', level: 'cet6', group: '读懂从句', title: '同一个 that：是解释内容，还是修饰名词？',
      rule: 'the claim that ... 可以接完整句，交代“主张的内容”。that 也可以引导定语从句，代替前面的名词在从句里充当主语或宾语。',
      formula: '名词 + that + 完整内容 ｜ 名词 + that + 缺主语或宾语的修饰信息',
      parts: [part('The claim', '主语中心 · 主张'), part('that the new bags would last longer', '主张的具体内容'), part('required', '主句谓语'), part('further testing.', '仍需要做的事')],
      translation: '“新袋子会更耐用”这一主张还需要进一步检验。', trap: '不能见到名词后的 that 就一律译成“……的”。先问从句已经完整了吗。',
      questions: [
        q('识别内容', 'The news that our team won spread quickly. news 的内容是什么？', ['消息传得很快', '我们有一支队伍', '我们队赢了'], 2, 'our team won 已构成完整句子。', 'that our team won 说明消息的内容；spread quickly 描述消息本身。'),
        q('改错', 'The report that we discussed it yesterday was clear. 要说“我们讨论过的那份报告”，删去什么？', ['it', 'we', 'yesterday'], 0, 'discussed 的宾语已由关系词代表。', 'that we discussed yesterday 限定 report，再放 it 会重复宾语。'),
        q('迁移翻译', '哪句表达“我们不能忽视有些人无法上网这个事实”？', ['We cannot ignore the people who use the internet.', 'We cannot ignore the fact that some people lack internet access.', 'Some people ignore the fact that we use the internet.'], 1, '用 the fact 接上事实的具体内容。', 'that some people lack internet access 是不得忽视的事实。')
      ]
    }),
    lesson({
      id: 'which-comment', level: 'cet6', group: '读懂从句', title: '逗号后的 which 可以接住前面整件事',
      rule: '逗号后的 which 有时补充说明紧邻的名词，有时评论前面整个情况。把 which 换成“这件事”试读，再依据上下文判断。',
      formula: '完整陈述, which + 对前述事情的补充或结果',
      parts: [part('The hall closed a day early,', '先发生的完整情况'), part('which', '回指提前关闭这件事'), part('upset several visitors.', '补充后果')],
      translation: '大厅提前一天关闭了，这让几名访客很不高兴。', trap: '逗号本身并不能说明一定指整句话。仍要判断到底是哪件东西或哪件事能造成后果。',
      questions: [
        q('理解指代', 'The train arrived two hours late, which ruined our plans. 什么打乱了计划？', ['列车晚到两小时这件事', '我们坐车时读的书', '站台的位置'], 0, '把 which 还原成一个具体情况。', '造成后果的是列车晚点，前半句可以完整复述这一情况。'),
        q('改错', 'The lights went out, that stopped the interview. 要保留逗号并用关系从句补充结果，应怎样改？', ['went → gone', 'that → which', 'stopped → stopping'], 1, 'that 不引导这种非限定性关系从句。', 'The lights went out, which stopped the interview.'),
        q('迁移翻译', '“学校延长了开放时间，这让夜班工作人员也能来访。”', ['The school extended the hours which worked night shifts.', 'Night workers extended the school, which visited the hours.', 'The school extended its opening hours, which allowed night-shift workers to visit.'], 2, '先写决定，再补充这一决定带来的结果。', 'which 指延长开放时间这件事，allow somebody to do 表示使某人能够做某事。')
      ]
    }),
    lesson({
      id: 'only-inversion', level: 'cet6', group: '翻译与写作', title: 'Only then：限制性状语在句首时倒装',
      rule: 'Only then、Only after ... 等限制性状语提前时，把主句的助动词提到主语前。普通一般过去时可借 did，并把实义动词还原。',
      formula: 'Only after / when + 时间信息 + 助动词 + 主语 + 谓语其余部分',
      parts: [part('Only after the second interview', '强调时间界限'), part('did', '提前的助动词'), part('we', '主语'), part('notice the pattern.', '动词还原')],
      translation: '直到第二次访谈之后，我们才注意到这个规律。', trap: 'Only Anna noticed the sign. 中 only 修饰主语 Anna，因此保持正常语序。',
      questions: [
        q('还原意义', 'Only then did I understand the warning. 表示什么？', ['我一直都懂这个警告', '直到那时我才明白这个警告', '只有我发出了警告'], 1, 'only 强调 then，不强调 I。', '普通语序是 I understood the warning only then.'),
        q('改错', 'Only later did we realized our mistake. 改哪个词？', ['later → latest', 'did → was', 'realized → realize'], 2, 'did 已经表示过去。', 'did we realize 是部分倒装，实义动词用原形。'),
        q('迁移表达', '想强调“只有翻译员听懂了问题”，也就是强调主语。', ['Only the interpreter understood the question.', 'Only did the interpreter understand the question.', 'Only the question understood the interpreter.'], 0, 'only 修饰的是谁，还是时间或条件？', 'Only the interpreter 是主语，谓语 understood 保持原位。')
      ]
    }),
    lesson({
      id: 'evidence-hedging', level: 'cet6', group: '翻译与写作', title: '报告发现：把结论强度写准确',
      rule: '介绍材料能支持但尚未确定的解释时，用 suggest that ...、may 或 might 保留不确定性。写结果时留意样本、范围和相关与因果的区别。',
      formula: 'The findings suggest that + 主语 + may + 动词原形',
      parts: [part('The responses', '依据 · 收到的回答'), part('suggest', '表明一种可能解释'), part('that flexible hours', '从句主语'), part('may help some volunteers stay longer.', '可能的作用与适用范围')],
      translation: '这些回答表明，灵活的时间安排可能有助于部分志愿者更长久地参与。', trap: '材料只观察到两个现象一起出现时，翻译成“证明前者一定导致后者”会夸大证据。',
      questions: [
        q('识别语气', 'The small survey suggests that some commuters may prefer later buses. 作者多有把握？', ['已证明所有人都喜欢晚班车', '确定没人喜欢早班车', '小样本提示部分人可能偏爱晚班车'], 2, '注意 small、some 和 may。', '这些词分别限制证据、适用人群和判断力度。'),
        q('改错', 'The results may explains the difference. 应怎样改？', ['explains → explain', 'results → result is', 'may → has'], 0, 'may 后面接动词原形。', 'The results may explain the difference. 表达一种可能解释。'),
        q('迁移写结论', '受访者中，经常骑车的人报告了更高的满意度。选一个保留研究范围的表述。', ['Cycling makes everyone happier.', 'In this survey, frequent cyclists reported higher satisfaction.', 'People who never cycle cannot be satisfied.'], 1, '材料是受访者的报告，不能确定因果。', 'In this survey 说明范围，reported 清楚说明信息的性质。')
      ]
    }),
    lesson({
      id: 'layered-research', level: 'cet6', group: '长难句精读', title: '三层研究句：范围、结论和受益人',
      rule: '先分出逗号前的让步背景，再找主句的“谁表明什么”。把 that 后的结论单独读一遍，最后处理 who 限定的是哪一群人。',
      formula: 'Although + 带限定的背景, 研究结果 + suggest that + 可能结论 + 受益人限定',
      parts: [part('Although the survey included only students', '让步背景 · 样本范围'), part('who lived on campus,', '限定 students · 哪些学生'), part('its findings suggest', '主句主干 · 结果表明'), part('that longer library hours could benefit those', '结论 · 可能帮助某些人'), part('who work late.', '限定 those · 哪些人')],
      translation: '虽然这项调查只涵盖住校生，但调查结果表明，延长图书馆开放时间可能有益于工作到很晚的人。', trap: '不要把住校生和工作到很晚的人直接画等号。前者是调查对象，后者是可能的受益者。',
      questions: [
        q('找主句', 'Although the researchers surveyed only people who cycle, their report suggests that other commuters may value safer crossings too. 主句的主语和谓语是哪一组？', ['the researchers surveyed', 'their report suggests', 'other commuters may value'], 1, '先拿掉 although 从句，再暂时盖住 that 后面的内容。', 'their report suggests 搭起主句。researchers 在让步从句内，other commuters 在内容从句内。'),
        q('纠正误译', 'Although the study covered only small towns, the authors believe that larger cities could also benefit. 哪个译法保留了范围和语气？', ['研究证明所有城市都已受益。', '作者只相信小城镇可以受益。', '虽然研究只涉及小城镇，但作者认为大城市也可能受益。'], 2, 'covered 是研究涉及的范围，could 表示一种可能。', '让步背景限定研究覆盖面，作者的看法保留“可能”，两部分各有自己的范围。'),
        q('迁移合句', '样本只含第一年学生。回答提示住得远的人可能需要晚班车。选出没有扩大结论的表达。', ['Although only first-year students were surveyed, their responses suggest that those who live far away may need a late bus.', 'Because everyone was surveyed, first-year students must take a late bus.', 'Although the bus was late, the survey proved that all students live far away.'], 0, '需要同时保留样本、提示语气和人群限定。', 'Although 限定样本，suggest 和 may 体现不确定性，who 修饰 those。')
      ]
    }),
    lesson({
      id: 'layered-comparison', level: 'cet6', group: '长难句精读', title: '嵌套定语与比较：谁报告了什么差异',
      rule: '把紧跟 students 的 who 从句先整体括起来，其中可能还藏着修饰另一名词的 that 从句。找到主句谓语后，再用 than 找到另一组比较对象。',
      formula: '第一组人 + who ... that ... + 主句谓语 + 比较级 + than + 第二组人',
      parts: [part('The students', '主语中心 · 第一组人'), part('who used the quiet rooms', '外层限定 · 使用安静自习室'), part('that the university opened last autumn', '内层限定 · 修饰 rooms'), part('reported fewer interruptions', '主句谓语与比较内容'), part('than those who studied in the main hall.', '比较对象 · 在大厅学习的人')],
      translation: '在学校去年秋天开放的安静自习室学习的学生，报告受到的干扰比在大厅学习的学生少。', trap: 'that 修饰 rooms，不能把 opened 当成主句谓语。reported 表明这是学生自己报告的情况。',
      questions: [
        q('理解指代', 'People who rented the bikes that the town introduced in May spent less on travel than those who drove. those 指谁？', ['五月投入使用的自行车', '开车出行的人', '小镇里的所有人'], 1, 'than 后面引入另一组，who drove 限定这组人。', '比较的是两类人的出行花费，those 代替 people。'),
        q('纠正断句', 'The volunteers who read the guide that our tutor wrote finished sooner. 哪个简化保留了主句？', ['The tutor wrote sooner.', 'The guide finished sooner.', 'The volunteers finished sooner.'], 2, '先圈起从 who 到 wrote 的修饰信息。', 'volunteers 是主语中心，finished 是主句谓语。'),
        q('迁移翻译', '“用新版地图的人比用旧版的人更快地找到了入口。”哪一句把比较对象写完整？', ['People who used the new map found the entrance faster than those who used the old one.', 'The new map found people faster than the entrance.', 'People found the new map faster than the old entrance.'], 0, '比较的是两组人找到同一个入口所花的时间。', '两个 who 从句分别限定两组人，found the entrance faster 给出比较内容。')
      ]
    })
  ];
  const writingTasks = {
    'be-description': ['用英语告诉朋友：“这些照片很清楚。”', 'These photos are clear.', ['说的是多张照片', '用 are 把这些照片和它们的特点连起来']],
    'svo-core': ['翻译：“我们社团每年收集旧书。”', 'Our club collects used books every year.', ['谁做、做什么、对什么做都明确', 'every year 表达每年，单数主语 club 搭配 collects']],
    'present-agreement': ['翻译：“我有位老师住在车站附近。”用 One of ... 开头。', 'One of my teachers lives near the station.', ['one of 后用 teachers 复数', '中心词 one 搭配 lives，位置表达“车站附近”']],
    'do-question': ['把 The machine accepts coins. 改成询问“这台机器收硬币吗”的一般疑问句。', 'Does the machine accept coins?', ['用 Does 开头，保留主语 the machine', 'accept 改回原形，整句表示提问']],
    'past-simple': ['用英语写一件昨天的事：“我没找到那把钥匙。”', 'I did not find the key yesterday.', ['did not 或 didn’t 表示过去否定', 'find 用原形，并交代昨天']],
    'progressive': ['翻译：“电话响的时候，我正在给自行车打气。”可用 pump up the tyres。', 'I was pumping up the tyres on my bike when the phone rang.', ['打气是进行中的背景，用 was pumping', '电话响用 rang，两个动作的先后关系清晰']],
    'there-be': ['用 there be 介绍房间：“窗边有两张书桌。”', 'There are two desks by the window.', ['复数事物用 There are', '写明两张书桌和窗边的位置']],
    'modal-rules': ['把规则译成英语：“访客可以在这里读书，但不得带走杂志。”', 'Visitors may read here, but they must not take the magazines away.', ['第一部分表达许可，can 或 may 都可以', '第二部分表达禁止，而不是没有必要']],
    'present-perfect': ['暑期项目还在进行。翻译：“到目前为止，我们已经参观了三所学校。”', 'So far, we have visited three schools.', ['交代截至现在，可用 so far', '复数主语 we 配 have visited，表达三所学校']],
    'passive-focus': ['用被动语态发布规定：“所有照片都必须在周一之前上传。”', 'All photos must be uploaded before Monday.', ['照片是被上传的对象', 'must be 后用过去分词，保留截止时间']],
    'infinitive-purpose': ['用不定式翻译：“我写下地址，以免忘记它。”', 'I wrote down the address to avoid forgetting it.', ['说明写下地址的动作', '用 to do 表达避免忘记的目的；也可写 to make sure I would remember it']],
    'verb-patterns': ['用 enjoy 和 decide 翻译：“她喜欢画画，昨天决定参加美术社。”', 'She enjoys drawing and decided to join the art club yesterday.', ['enjoys 后使用 drawing 或 painting', '昨天的决定用 decided to join，保留两个动作的时间区别']],
    'defining-relative': ['把两句合成一句，重点是“应该从东门进”。Visitors have online tickets. These visitors should use the east gate.', 'Visitors who have online tickets should use the east gate.', ['从句限定“持有电子票的访客”', 'should use 是主句谓语，东门信息完整']],
    'embedded-question': ['给招生办写一句：“请问我在哪里可以下载表格？”用 Could you tell me 开头。', 'Could you tell me where I can download the form?', ['where 引出所问地点', '从句语序 I can download，整句仍是问句']],
    'reason-result': ['合成一句：“桥在维修。我们走了另一条路。”用 because 或 so 表示因果。', 'The bridge was under repair, so we took another route.', ['修桥是原因，改道是结果', 'because 引原因或 so 引结果，只需用其中一个']],
    'concession': ['用 despite 翻译：“尽管下着大雨，比赛还是按时开始了。”', 'Despite the heavy rain, the match started on time.', ['despite 后接名词或合适的 -ing 结构', '主句表达比赛已按时开始']],
    'real-condition': ['把提示译成英语：“如果你忘了密码，可以给服务台发邮件。”', 'If you forget your password, you can email the help desk.', ['if 部分用一般现在时', '主句给出可以采取的办法，保留邮件和服务台信息']],
    'comparisons': ['用 as ... as 翻译：“这款便宜的灯与那款贵的一样亮。”', 'The cheap lamp is as bright as the expensive one.', ['比较的是两款灯的亮度', 'as 和 as 中间用 bright 原级']],
    'it-subject': ['用 It is ... for ... to ... 翻译：“对新员工来说，记下联系人姓名很有用。”', 'It is useful for new employees to write down their contacts’ names.', ['It is useful 给出评价', 'for 后说明人，to do 部分说明记下联系人的姓名']],
    'past-counterfactual': ['昨晚没赶上公交。写下反思：“要是我当时早点出发，就能赶上那班车了。”', 'If I had left earlier, I would have caught the bus.', ['条件是与过去不同的假设，用 had left 或 had set off', '想象的过去结果用 would have 或 could have 加过去分词']],
    'participle-noun': ['用过去分词短语修饰名词，翻译：“上周收集的数据仍然有用。”', 'The data collected last week are still useful.', ['collected last week 放在 data 后，表示数据被收集', '保留“仍有用”；data 视为复数或集合名词时分别可用 are 或 is']],
    'participle-opening': ['用 Having ... 开头合句。The editor checked every name. Then she sent the article to the printer.', 'Having checked every name, the editor sent the article to the printer.', ['having 后用过去分词，先检查姓名', '主句主语是执行两个动作的编辑，保留送去印刷的信息']],
    'noun-clause': ['用 the fact that 翻译：“我们讨论了许多居民没有汽车这一事实。”', 'We discussed the fact that many residents do not own a car.', ['that 后交代事实的具体内容', '从句包含居民和不拥有汽车这两部分']],
    'which-comment': ['用逗号和 which 合句：“公园免费开放了。这吸引了更多家庭。”', 'The park introduced free admission, which attracted more families.', ['先说明免费入园这项变化', 'which 回指这一变化，补充吸引更多家庭的结果']],
    'only-inversion': ['用 Only later 改写原句，意思不变。We discovered the mistake only later.', 'Only later did we discover the mistake.', ['Only later 放句首', 'did 提到 we 前，discover 还原']],
    'evidence-hedging': ['一项小规模调查表明，部分学生可能偏爱短视频课程。用英语写一句结论。', 'A small survey suggests that some students may prefer short video lessons.', ['保留调查规模及“部分”群体', '使用 suggest、may 或相当的谨慎表达，避免写成已经证明所有人都喜欢']],
    'layered-research': ['用 although 与 suggest that 合成一句：“我们只调查了一个班，但回答表明，部分同学可能需要更长的午休。”', 'Although we surveyed only one class, the responses suggest that some students may need a longer lunch break.', ['让步从句限定调查范围为一个班', '主句和内容从句保留“回答提示”“部分”“可能”三层信息']],
    'layered-comparison': ['合成一句比较：“看过老师推荐的那段视频的学生，比只看笔记的学生问了更多问题。”用 who、than。', 'Students who watched the video that the teacher recommended asked more questions than those who only read the notes.', ['限定第一组学生，并交代视频是老师推荐的', '用 asked more questions than ... 连接第二组，只看笔记的信息准确']]
  };
  window.PATTERN_LIBRARY.forEach(item => {
    const [prompt, reference, criteria] = writingTasks[item.id];
    item.writing = { prompt, reference, criteria };
  });
})();
