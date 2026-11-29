// Each choice has one defensible answer. A transfer item checks the same skill in a fresh context.
(() => {
  function item(prompt, text, options, answer, hint, explain) {
    return { prompt, text, options, answer, hint, explain };
  }
  function task(kind, question, transfer) {
    return transfer ? { kind, ...question, transfer } : { kind, ...question };
  }
  function listening(audioText, question) {
    return { kind: "listen", ...question, audioText };
  }

  window.COURSE = [
    {
      title: "找到句子的主语", scene: "图书馆催还信",
      intro: "读懂借书提醒，找出今天该还的那一本。",
      rule: "先找这句话说的是谁或什么，再决定用 is 还是 are；one of the books 说的是其中一本。",
      pattern: "One of the books is due today.",
      questions: [
        task("word", item("书还想多借一周。你点哪个按钮？", "图书馆 · 我的借阅", ["Return", "Renew", "Search"], 1, "有一个按钮会把归还日期往后延。", "Renew 是续借，Return 是归还。点 Renew，书可以再留几天。"),
          item("你已经看完了，想把书还回去。选哪个？", "图书馆 · 办理业务", ["Search", "Renew", "Return"], 2, "这次想结束借阅。", "把借来的书还给图书馆，用 return。")),
        task("grammar", item("这句提醒说有几本今天到期？", "One of your books is due today.", ["所有的书", "一本", "两本"], 1, "先读开头，再看 of 后面的范围。", "One 是一本，of your books 说明从你借的书里挑。整句是“你有一本书今天到期”。"),
          item("今天要交作业的有几个人？", "One of my classmates has an assignment due today.", ["一个人", "全班", "两个人"], 0, "数一数 of 前面提到的人。", "One of my classmates 指“我的同学中的一个”。")),
        task("grammar", item("请给借书提醒填一个词。", "One of the books ___ due today.", ["am", "are", "is"], 2, "把 of the books 临时遮起来，前面还剩什么？", "句子说的是 one（一本），所以用 is。due today 表示今天到期。"),
          item("补全教室通知。", "One of the windows ___ open.", ["are", "is", "am"], 1, "看 of 前的数量。", "开着的是其中一扇窗，one 配 is。")),
        task("recall", item("馆员发现有两本到期了。动词怎么变？", "Two of the books ___ due today.", ["are", "am", "is"], 0, "这次实际谈论的数量变了吗？", "Two 指两本，是复数，所以用 are。"),
          item("选出适合两张卡片的动词。", "Two of the cards ___ blue.", ["is", "are", "am"], 1, "先圈出数量词。", "两张卡片用复数动词 are。")),
        task("grammar", item("桌上有好几本书。这句话真正说的是什么？", "The bag beside the books is mine.", ["旁边的书", "整个桌子", "那个包"], 2, "beside the books 只是告诉你东西在哪里。", "主干是 The bag is mine（那个包是我的）。beside the books 补充包的位置。"),
          item("哪样东西是新的？", "The clock above the doors is new.", ["钟", "门", "门框"], 0, "暂时跳过 above the doors。", "主干是 The clock is new，门只是给钟定位。")),
        listening("One of your books is due today. Please return the history book. You can keep the art book until Friday.", item("听馆员的留言。今天要还哪本？", "", ["美术书", "历史书", "两本都要"], 1, "留意 return 后面的书名。", "馆员请你归还历史书，美术书可以留到周五。")),
        task("read", item("想确认科学书可以留到周四，应该看哪句？", "Two books are on your card. The music book is due on Monday. You can keep the science book until Thursday.", ["Two books are on your card.", "The music book is due on Monday.", "You can keep the science book until Thursday."], 2, "找科学书及它对应的日期。", "keep ... until Thursday 表示可以留到周四。")),
        task("order", item("点词块拼出「其中一本书今天到期」。", "", ["is due", "today.", "One", "of the books"], [2, 3, 0, 1], "先交代是哪一本，再说到期时间。", "One of the books is due today. 先看 one，再决定用 is。"))
      ]
    },
    {
      title: "一般现在时", scene: "咖啡店开门了吗",
      intro: "读懂每周营业时间，选个不会扑空的时段。",
      rule: "说日常习惯时，he、she 或一个店名作主语，普通动词常加 -s；用了 does 或 doesn’t，后面的动词用原形。",
      pattern: "The shop opens at eight. Does it open on Sundays?",
      questions: [
        task("word", item("你想找周一到周五的营业时间。点哪一栏？", "查看营业时间", ["Weekends", "Holidays", "Weekdays"], 2, "week 和 day 合起来，这里指正常上班上学的日子。", "Weekdays 是周一到周五，weekends 是周末。"),
          item("想约周六去探店。看哪一栏？", "Opening hours", ["Weekdays", "Weekends", "Lunch break"], 1, "周六在一周的周末。", "Weekends 包括周六和周日。")),
        task("recall", item("两张优惠券今天有效。先看数量。", "Two of the coupons ___ valid today.", ["is", "am", "are"], 2, "真正有效的有几张？", "两张是复数，所以用 are。valid 表示有效的。"),
          item("如果只有一张有效呢？", "One of the tickets ___ valid today.", ["are", "is", "am"], 1, "看 one 和 two 的区别。", "One 指一张，用 is。")),
        task("grammar", item("给咖啡店写一条日常营业说明。", "The shop ___ at eight every morning.", ["open", "opens", "opening"], 1, "店只有一家，every morning 说明是惯例。", "The shop 是第三人称单数，日常动作 open 加 -s，成为 opens。"),
          item("补全图书馆的日常安排。", "The library ___ at nine on weekdays.", ["opening", "open", "opens"], 2, "一家图书馆，相当于 it。", "The library 是第三人称单数，使用 opens。")),
        task("grammar", item("补全你想问店员的问题。", "Does the shop ___ lunch?", ["serve", "serves", "serving"], 0, "Does 已经体现第三人称单数。", "Does 后接动词原形 serve。这句是在问店里供不供应午餐。"),
          item("换个问题，选合适的词。", "Does Mia ___ coffee?", ["drinks", "drinking", "drink"], 2, "看句首的助动词。", "句首用了 Does，后面用原形 drink。")),
        task("grammar", item("周日不卖早餐。哪句写对了？", "", ["It doesn’t serves breakfast on Sundays.", "It doesn’t serve breakfast on Sundays.", "It don’t serve breakfast on Sundays."], 1, "一家店用 it。先看否定词，再检查后面的动作。", "It 用 doesn’t，后面的 serve 回到原形。"),
          item("选出正确的习惯描述。", "", ["She doesn’t eats lunch here.", "She don’t eat lunch here.", "She doesn’t eat lunch here."], 2, "She 表示一个人。", "She 用 doesn’t，后面用 eat。")),
        listening("The coffee shop opens at eight on weekdays. It does not open until ten on Sundays.", item("周日上午最早几点能买到咖啡？", "", ["八点", "十点", "十二点"], 1, "辨清 weekdays 和 Sundays 对应的时间。", "does not open until ten 表示直到十点才开门。")),
        task("read", item("你要找周五早餐，哪句告诉你这里能买到？", "We serve breakfast on weekdays. On weekends we open at noon. Our tea is free with lunch.", ["We serve breakfast on weekdays.", "On weekends we open at noon.", "Our tea is free with lunch."], 0, "周五属于哪一类日子？", "周五是 weekday。第一句说工作日供应早餐。")),
        task("order", item("点词块问「这家店周日开门吗？」", "", ["on Sundays?", "open", "Does", "the shop"], [2, 3, 1, 0], "一般疑问句的助动词放在最前面。", "Does the shop open on Sundays? Does 后用 open。"))
      ]
    },
    {
      title: "一般过去时", scene: "失物招领处",
      intro: "还原昨天发生的事，找到落在公交车上的笔记本。",
      rule: "说过去已经发生的事，用动词过去式；疑问或否定里有了 did 或 didn’t，后面的动词恢复原形。",
      pattern: "I lost my notebook. Did you see it?",
      questions: [
        task("word", item("你捡到一把伞，应把它送到哪个窗口？", "校园服务中心", ["Lost and Found", "Ticket Office", "Dining Hall"], 0, "找一个让东西和主人重新见面的地方。", "Lost and Found 是失物招领处，lost 指丢失的，found 指找到的。"),
          item("哪条消息是在发布失物招领？", "", ["Lunch starts at noon.", "Found: a blue scarf.", "Tickets are on sale."], 1, "留意表示“找到”的词。", "Found: a blue scarf. 是“捡到一条蓝围巾”。")),
        task("recall", item("先问清失物招领处平时几点关门。", "Does the office ___ at five every day?", ["closes", "close", "closed"], 1, "昨天的课里，does 后用了哪种形式？", "Does 后用原形 close。every day 说明问的是惯例。"),
          item("周末上班吗？补全提问。", "Does Tom ___ here on Saturdays?", ["worked", "works", "work"], 2, "找句首的助动词。", "Does 后用 work。")),
        task("grammar", item("把「昨天」写进寻物消息。", "I ___ my notebook on the bus yesterday.", ["leave", "left", "leaves"], 1, "时间已经过去。leave 的过去式是不规则变化。", "leave 的过去式是 left。leave something on the bus 表示把某物落在公交车上。"),
          item("说说昨天去过哪里。", "We ___ to the office yesterday.", ["went", "go", "goes"], 0, "go 的过去式也会换样子。", "go 的过去式是 went。")),
        task("grammar", item("问昨天发生的事。", "Did you ___ my notebook yesterday?", ["saw", "seen", "see"], 2, "过去的时间已经由 Did 表示了。", "Did 后用原形 see。不能再把 see 变成 saw。"),
          item("问对方是否找到了钥匙。", "Did you ___ the keys?", ["find", "found", "finding"], 0, "先看句首有没有 did。", "Did 后接 find，found 是过去式。")),
        task("grammar", item("昨天没坐公交，哪句最合适？", "", ["I didn’t took the bus yesterday.", "I didn’t take the bus yesterday.", "I don’t take the bus yesterday."], 1, "昨天没做的事，用 didn’t 加哪种动词？", "didn’t 已经体现过去，后面用原形 take。"),
          item("昨天没找到卡，选正确的句子。", "", ["I didn’t found my card.", "I don’t found my card.", "I didn’t find my card."], 2, "检查否定形式和动词原形。", "didn’t find 表示过去没有找到。")),
        listening("I left my notebook on the bus yesterday. This morning, the driver brought it to the school office.", item("现在应该去哪儿领笔记本？", "", ["公交站", "学校办公室", "图书馆"], 1, "第一句说落在哪儿，第二句说后来送到了哪儿。", "司机今天早上把笔记本送到了学校办公室。")),
        task("read", item("可以凭哪句话判断笔袋现在在哪里？", "I found a pencil case on the bus. I took it to the front desk at noon. It is there now.", ["I found a pencil case on the bus.", "I took it to the front desk at noon. It is there now.", "on the bus"], 1, "区分最初捡到的地点和最后送达的地点。", "took ... to the front desk 表示送到了前台，there 指前台。")),
        task("order", item("点词块问「你昨天看见我的包了吗？」", "", ["my bag", "Did you", "yesterday?", "see"], [1, 3, 0, 2], "句首问过去，后面用 see。", "Did you see my bag yesterday?"))
      ]
    },
    {
      title: "习惯与正在发生", scene: "校园寻人",
      intro: "区分平时和此刻，听出同伴今天正在做什么。",
      rule: "描述习惯常用一般现在时；说眼前正在做的事，用 am、is 或 are 加动词的 -ing 形式。",
      pattern: "Leo usually studies here. Today he is helping a friend.",
      questions: [
        task("word", item("你想找有实验室的楼。点地图上哪个标记？", "Campus map", ["Sports Hall", "Science Building", "Dining Hall"], 1, "实验室和哪门学科关系最近？", "Science Building 是理科楼。building 在这里是“建筑物”。"),
          item("想找吃午饭的地方，应选择哪个标记？", "", ["Science Building", "Sports Hall", "Dining Hall"], 2, "dine 和吃饭有关。", "Dining Hall 是食堂。")),
        task("recall", item("你想知道 Leo 昨天待在哪里。", "Where did Leo ___ yesterday?", ["studied", "studies", "study"], 2, "did 已经出现了。", "did 后接动词原形 study。"),
          item("补全昨天的提问。", "Did you ___ the map?", ["check", "checked", "checks"], 0, "留意第一个词。", "Did 后用原形 check。")),
        task("grammar", item("补全 Leo 平时的行程。", "Leo usually ___ in the library after lunch.", ["studies", "study", "studying"], 0, "usually 表示通常，Leo 是一个人。", "这是日常习惯。单数主语 Leo 搭配 studies。"),
          item("哪种形式可以写每周习惯？", "Mia often ___ home on Fridays.", ["walking", "walks", "walk"], 1, "often 和 on Fridays 指反复发生。", "Mia 是第三人称单数，用 walks。")),
        task("grammar", item("你正在电话里告诉别人 Leo 此刻的位置。", "Right now, Leo ___ outside the lab.", ["waits usually", "wait", "is waiting"], 2, "Right now 把镜头对准了眼前的动作。", "此刻正在等，用 is waiting。"),
          item("看！两名学生正在门口等。", "Look! Two students ___ at the gate.", ["is waiting", "are waiting", "waits"], 1, "有几名学生？be 应与主语数量一致。", "复数主语用 are，加 waiting 表示正在等。")),
        task("grammar", item("同伴发来照片。哪句能描述你此刻看到的动作？", "", ["They are looking at a map.", "They is looking at a map.", "They are look at a map."], 0, "They 配 are；再检查 look 的形式。", "They are looking at a map. 表示他们正在看地图。"),
          item("补全正在发生的动作。", "I ___ for my friend right now.", ["are waiting", "am wait", "am waiting"], 2, "I 要配 am；动作要用 -ing。", "I am waiting 表示我正在等。")),
        listening("Leo usually studies in the library after lunch. Today he is helping a new student find the science building.", item("Leo 今天午饭后正在做什么？", "", ["在图书馆自习", "给新生带路", "在理科楼上课"], 1, "听 Today 后面的动作。", "他通常去图书馆，今天正在帮新生找理科楼。")),
        task("read", item("哪句能帮你此刻找到 Anna？", "Anna often works in Room 204. She is meeting a visitor at the front gate right now. The office closes at six.", ["Anna often works in Room 204.", "The office closes at six.", "She is meeting a visitor at the front gate right now."], 2, "题目问此刻，注意与 often 的区别。", "right now 是此刻。Anna 现在在前门见访客。")),
        task("order", item("点词块说「我们现在正在等公交车」。", "", ["the bus", "We are", "right now.", "waiting for"], [1, 3, 0, 2], "主语和 be 在前，wait for 表示等待。", "We are waiting for the bus right now."))
      ]
    },
    {
      title: "读懂被动语态", scene: "社团海报交付",
      intro: "跟着海报的去向，分清哪些东西已经印好。",
      rule: "主语是动作的承受者时，可以用 be 加过去分词；动作发生的时间和主语的单复数决定 be 的形式。",
      pattern: "The posters were printed yesterday.",
      questions: [
        task("word", item("想印一张用于招新的大海报。点哪个订单？", "校园打印店", ["Ticket", "Poster", "Receipt"], 1, "ticket 是票，receipt 是收据。", "Poster 是海报，print a poster 表示印海报。"),
          item("你需要一张音乐会入场券。选哪个？", "", ["Poster", "Receipt", "Ticket"], 2, "哪样东西能让持有人入场？", "Ticket 是票或入场券。")),
        task("recall", item("店员正忙着印海报。", "The clerk ___ the posters right now.", ["is printing", "is print", "print"], 0, "right now 指明此刻正在做。", "主语是店员，动作正在发生，用 is printing。"),
          item("同学们此刻正在设计海报。", "They ___ a poster now.", ["is designing", "are designing", "are design"], 1, "They 搭配复数形式。", "They are designing 表示他们正在设计。")),
        task("grammar", item("这句话把什么放在最前面说？", "The posters were printed yesterday.", ["印海报的人", "打印机", "被印出来的海报"], 2, "谁承受了 print 这个动作？", "主语是海报。were printed 表示它们被印出来了，句中没说是谁印的。"),
          item("这句话里，谁收到了邀请？", "The teachers were invited to the show.", ["老师们", "观众们", "主办方"], 0, "谁站在 were invited 前面？", "老师们是被邀请的人。")),
        task("grammar", item("选出与数量、时间都匹配的词。", "The tickets ___ printed yesterday.", ["was", "were", "are"], 1, "先看 tickets 是几张，再看 yesterday。", "tickets 是复数，昨天发生的事用 were。"),
          item("这次只印了一张海报。", "The poster ___ printed on Monday, two days ago.", ["were", "is", "was"], 2, "一张海报，时间在过去。", "The poster 是单数，过去时用 was。")),
        task("grammar", item("昨天邮件已经发出。补全通知。", "The email was ___ yesterday.", ["send", "sent", "sending"], 1, "被发出用 be 加过去分词；send 的过去分词是一个不规则形式。", "send 的过去分词是 sent。was sent 表示邮件已被发出。"),
          item("明天会发邮件，正确形式是什么？", "The email will be ___ tomorrow.", ["sending", "send", "sent"], 2, "will be 表示将来，后面的词仍要构成被动。", "will be sent 表示将被发出。")),
        listening("The posters were printed yesterday. They are in the art room. The tickets will be printed tomorrow.", item("现在能去美术教室拿什么？", "", ["海报", "门票", "海报和门票"], 0, "听清 were printed 和 will be printed 的区别。", "海报昨天已经印好，门票要等明天才印。")),
        task("read", item("根据哪句能确定邀请函已经发出？", "The invitations were sent on Monday. Extra tickets will be printed next week. Please check your email.", ["Extra tickets will be printed next week.", "The invitations were sent on Monday.", "Please check your email."], 1, "找完成的动作，留意 sent。", "were sent 表示已经发出。will be printed 说的是将来。")),
        task("order", item("点词块写「海报昨天被送到了办公室」。", "", ["yesterday.", "were delivered", "The posters", "to the office"], [2, 1, 3, 0], "海报是被送达的，复数主语搭配 were。", "The posters were delivered to the office yesterday."))
      ]
    },
    {
      title: "如果……就……", scene: "雨天活动预案",
      intro: "听清活动的备用方案，按天气去对集合地点。",
      rule: "谈将来可能发生的事时，if 后用一般现在时提出条件，另一部分常用 will 加动词原形说明结果。",
      pattern: "If it rains, we will meet in the gym.",
      questions: [
        task("word", item("下雨后活动改到室内。哪个场地最合适？", "选择集合点", ["School Gate", "Football Field", "Gym"], 2, "gate 是大门，field 是场地。", "Gym 在这里是室内体育馆。"),
          item("活动通知要求在校门集合。选哪个地点？", "", ["Science Lab", "School Gate", "Gym"], 1, "找表示出入口的词。", "School gate 是校门。")),
        task("recall", item("昨晚备用方案已经发出。", "The plan ___ sent last night.", ["is", "were", "was"], 2, "一个方案，时间是昨天晚上。", "plan 是单数，过去被发出，用 was sent。"),
          item("两封邮件昨晚发出了。", "Two emails ___ sent last night.", ["were", "was", "is"], 0, "注意主语数量变化了。", "Two emails 是复数，过去被发出用 were sent。")),
        task("grammar", item("下雨是条件，结果是哪部分？", "If it rains, we will meet in the gym.", ["If it rains", "we will meet in the gym", "it rains"], 1, "先找“如果”，再读条件满足以后要做的事。", "If it rains 是条件，we will meet in the gym 是结果。"),
          item("哪部分是去车站的条件？", "If the bus is late, we will walk to the station.", ["we will walk", "to the station", "If the bus is late"], 2, "哪几个词告诉你什么情况下要走路？", "条件是公交车晚点，结果是步行去车站。")),
        task("grammar", item("补全周六的天气预案。", "If it ___ on Saturday, we will stay inside.", ["rains", "will rain", "raining"], 0, "说未来的可能情况，if 后通常用一般现在时。", "it 是单数，if 后用 rains。结果部分才用 will stay。"),
          item("主语变成 we，if 后怎么写？", "If we ___ early, we will get good seats.", ["arrives", "arrive", "will arrive"], 1, "we 在一般现在时搭配哪种形式？", "If we arrive early 表示如果我们早到。")),
        task("grammar", item("条件有了，请写出结果。", "If the gym is closed, we will ___ outside.", ["meeting", "meets", "meet"], 2, "will 后面的动词需要变化吗？", "will 后用动词原形 meet。"),
          item("补全备用安排。", "If the room is full, she will ___ outside.", ["wait", "waits", "waiting"], 0, "即使主语是 she，will 后面的动词也用原形。", "will wait 表示将会等候。")),
        listening("If it rains on Saturday, we will meet in the gym. If it stays sunny, we will meet at the school gate.", item("周六是晴天。你应该去哪儿集合？", "", ["体育馆", "校门口", "操场中央"], 1, "有两套安排，找到 sunny 对应的地点。", "晴天在校门口集合，下雨才去体育馆。")),
        task("read", item("你错过九点的车。哪句话给了你下一步安排？", "The first bus leaves at nine. If you miss it, take the next bus at ten. Meet the group at the museum entrance.", ["The first bus leaves at nine.", "Meet the group at the museum entrance.", "If you miss it, take the next bus at ten."], 2, "miss it 指错过前面提到的车。", "如果错过第一班，就坐十点的下一班。结果部分也可以直接用祈使句给指令。")),
        task("order", item("点词块说「如果下雨，我们就待在室内」。", "", ["stay inside.", "If", "we will", "it rains,"], [1, 3, 2, 0], "先摆条件，再摆结果。", "If it rains, we will stay inside."))
      ]
    },
    {
      title: "拆开定语从句", scene: "摄影展借相机",
      intro: "把描述人物的小句圈出来，找对借走相机的同学。",
      rule: "名词后的一小段话可以说明“是哪一个”；描述人常用 who，描述物可用 that 或 which，暂时遮住这一段就能看见句子主干。",
      pattern: "The student who borrowed my camera is called May.",
      questions: [
        task("word", item("你想把同学的相机借来用一天。选哪句？", "", ["Can I lend you my camera?", "Can I borrow your camera?", "Can I return your camera?"], 1, "想一想相机的方向，是从别人手里到你手里。", "borrow 是借入，lend 是借出。Can I borrow your camera? 是向别人借相机。"),
          item("相机在你手里，你愿意把它借给 Leo。怎么说？", "", ["I can borrow Leo’s camera.", "I can find Leo’s camera.", "I can lend Leo my camera."], 2, "这次是你把自己的相机交给别人。", "lend someone something 表示把某物借给某人。")),
        task("recall", item("下周展览的安排，哪个写法合适？", "If May ___ the photos, we will print them.", ["brings", "will bring", "bringing"], 0, "这是未来的条件，if 后用一般现在时。", "May 是一个人，用 brings。结果部分用 will print。"),
          item("如果收到照片，我们就回复。", "If we ___ the photos, we will reply.", ["will get", "get", "gets"], 1, "if 后面要和 we 搭配。", "一般现在时 we 搭配 get。")),
        task("grammar", item("哪段是在说明「是哪一位同学」？", "The student who borrowed my camera is called May.", ["The student", "who borrowed my camera", "is called May"], 1, "找跟着 student、用来描述这个人的那段话。", "who borrowed my camera 表示“借走我相机的”，说明是哪位同学。"),
          item("哪段描述了老师的身份？", "The teacher who runs the club is here.", ["is here", "The teacher", "who runs the club"], 2, "找名词 teacher 后面的说明。", "who runs the club 意为“负责这个社团的”。")),
        task("grammar", item("暂时遮住 who 引出的部分，主干是什么？", "The student who took the photos is my friend.", ["The student is my friend.", "The photos are my friend.", "My friend took the student."], 0, "用手挡住 who took the photos。", "主干是 The student is my friend. 拍了照片的那名学生是我的朋友。"),
          item("遮住描述物品的一小段，再选主干。", "The camera that I bought yesterday is heavy.", ["Yesterday is heavy.", "The camera is heavy.", "I am heavy."], 1, "先找出 that I bought yesterday。", "主干是 The camera is heavy. 中间的小句说明是哪台相机。")),
        task("grammar", item("描述的是一台相机，该选哪个词？", "The camera ___ is on the desk belongs to May.", ["who", "where", "that"], 2, "被描述的名词是物；后面的 is 还需要主语。", "that 指代 camera，在小句中作主语。整句是“桌上那台相机是 May 的”。"),
          item("这个小句描述的是一位同学。", "The student ___ lent me a pen is called Sam.", ["where", "who", "when"], 1, "被描述的是人，后面需要一个词来指这个人。", "who 指代 student。借给我笔的学生叫 Sam。")),
        listening("The student who borrowed my camera is called May. The student who brought it back is called Sam.", item("谁把相机还回来了？", "", ["May", "May 和 Sam 一起", "Sam"], 2, "分清 borrowed 和 brought it back 两个动作。", "May 借走相机，Sam 把它带了回来。")),
        task("read", item("哪句能证明今年参展的是学生拍的照片？", "The photos that students took are on show this year. The photos that teachers took will be shown next year. The show closes on Sunday.", ["The photos that students took are on show this year.", "The photos that teachers took will be shown next year.", "The show closes on Sunday."], 0, "分清拍摄者，再区分 this year 和 next year。", "that students took 修饰 photos；主干是 The photos are on show this year。")),
        task("order", item("点词块拼出「借走我相机的那个女孩是我的朋友」。", "", ["is my friend.", "who", "The girl", "borrowed my camera"], [2, 1, 3, 0], "先放被描述的人，把 who 引出的描述紧跟其后。", "The girl who borrowed my camera is my friend. 主干是 The girl is my friend."))
      ]
    }
  ];
})();
