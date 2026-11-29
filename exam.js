(() => {
  // Original practice sets. The published local exam syllabus can be added as a separate set later.
  function mc(kind,prompt,text,options,answer,hint,explain) {
    return {kind,prompt,text,options,answer,hint,explain};
  }
  window.FULLSTOP_EXAMS = [
    {scene:'四级基础衔接',title:'四级基础',intro:'从一句通知读到一段短文，再试一次汉译英。',questions:[
      mc('grammar','先找动作。学生做了什么？','The students who joined the reading group shared their notes after class.',['成立了一个学习小组','课后分享了笔记','借走了所有笔记'],1,'遮住 who 到 group，再读剩下的部分。','主干是 The students shared their notes。who joined the reading group 说明是哪些学生。'),
      mc('read','为什么要把讨论改到周三？','The reading group usually meets on Fridays. This week, the library will close early on Friday for repairs. The group will meet on Wednesday instead. Students can still send their notes by Friday evening.',['图书馆周五提前关闭','周三是交笔记的最后期限','周五成员要去修理图书馆'],0,'找出变更前的安排和紧接着出现的原因。','第二句说图书馆要维修，周五提前关闭。笔记仍可在周五晚前提交。'),
      mc('grammar','谁在做动作？选出合适的填写方式。','The reading list ___ by our teacher last Friday.',['prepares','has prepared','was prepared'],2,'书单接受动作，时间是过去。','The reading list 是被准备的东西。last Friday 提示一般过去时，使用 was prepared。'),
      mc('order','把「如果有时间，我们就去图书馆」排成英语。','',['we will go','If we have time,','to the library.'],[1,0,2],'If 引出条件，后面再说会做什么。','If we have time, we will go to the library. 条件部分用 have，结果部分用 will go。')
    ]},
    {scene:'六级长句入门',title:'六级起步',intro:'在含从句和转折的句子里，找到作者真正想说的话。',questions:[
      mc('grammar','略过插入的细节，这句话报告了什么变化？','The students who kept a study diary, even during the busiest weeks of the term, became better at predicting how long their assignments would take.',['写作业的用时变短了','学期中最忙的几周变少了','学生更能准确预判作业用时'],2,'看 The students 后面哪个词真正引出变化。','主干是 The students became better at predicting ...，说的是估计时间的能力提高。'),
      mc('read','哪一句最符合这段文字对结果的解释？','A campus library kept one floor open late for a month. Evening visits increased, but the staff had no record of whether visitors stayed longer or simply came later. They decided to collect arrival and departure times before extending the trial.',['夜间来馆人次增加，但学习时间是否变长仍未知','学生在馆内停留的时间已经明显变长','工作人员决定永久延长开放时间'],0,'but 把观察到的现象和无法确定的部分分开。','已知的是晚间到访增加。馆方缺少进出时间，无法推断每个人在馆内待了多久。'),
      mc('grammar','修饰 volunteers 的从句到哪里结束？','The volunteers who checked every page of the notebooks returned them to the researchers before noon.',['到 every page','到 of the notebooks','到 the researchers'],1,'找到主干 The volunteers returned them，看看中间插入了什么。','从句是 who checked every page of the notebooks。returned 是主句的动词，them 指那些笔记本。'),
      mc('order','表达「收集到的意见改变了原计划」。','',['that the team collected','changed','The feedback','the original plan.'],[2,0,1,3],'先放主语，再放用来说明哪些意见的从句。','The feedback that the team collected changed the original plan. 主干为 The feedback changed the original plan。')
    ]},
    {scene:'专升本基础练习',title:'专升本基础',intro:'通用语法与阅读练习，覆盖时态、主谓一致和句子翻译。',questions:[
      mc('grammar','补全报名通知。','One of the evening classes ___ at six every Tuesday.',['start','starts','are starting'],1,'every Tuesday 表示固定安排。先数一数有几个班开始上课。','One of the evening classes 指其中一个班，日常安排用 starts。'),
      mc('grammar','选出合适的动词形式。','When I got to the training center yesterday, the receptionist ___ me a form.',['give','gives','gave'],2,'找到表示昨天的词，再看接待员完成了什么动作。','昨天发生的动作要用过去式。give 的过去式是 gave。'),
      mc('read','小林周二报名周六的班，最晚什么时候交表？','To join the Saturday class, pick up a form at the front desk. Return it by Thursday afternoon. The class starts at nine on Saturday. Bring a pen on your first day.',['周四下午','周六上午九点','周二上午'],0,'区分交表期限和上课时间。','Return it by Thursday afternoon 直接给出截止时间。周六九点是开课时间。'),
      mc('order','把「上周修好的那扇窗现在开着」排成英语。','',['last week','The window','is open now.','that was repaired'],[1,3,0,2],'先认出主干“那扇窗现在开着”，再插入修窗的说明。','The window that was repaired last week is open now. that was repaired last week 说明指哪一扇窗。')
    ]}
  ];
})();
