(() => {
  'use strict';
  const S=window.Study;
  const esc=S.esc;
  const choose=(prompt, options, answer, explain)=>({kind:'choice',prompt,options,answer,explain});
  const fill=(prompt, text, answer, explain)=>({kind:'fill',prompt,text,answer,explain});
  const write=(prompt, text, model, explain)=>({kind:'write',prompt,text,model,explain});
  const sets={
    cet4:{
      title:'借来的笔记本电脑', track:'四级', guide:'阅读一篇校园报道，找出证据，再动手填词和翻译。',
      passage:`At Westbridge College, students can reserve a laptop for an afternoon. In one week in March, the library received 48 reservations. Twelve students did not collect their laptops. Eight of those twelve computers were later lent to students who came without reservations. The other four stayed on the shelf all afternoon.

The library asked students why they had missed their bookings. Several said their class had moved online and they no longer needed a campus laptop. They wanted to cancel, but the only way to do so was to call the front desk during office hours.

The library has now added a cancel button to its booking page. It sends a message to the first person on the waiting list when a student cancels. The library plans to keep the phone service for students who prefer to speak to someone. Staff will check the number of unused laptops again next month before deciding whether to change anything else.`,
      questions:[
        choose('What problem is the library mainly trying to solve?',['Some available laptops go unused.','The laptops cannot run online classes.','Too few students know about the library.','Students often forget to return their laptops.'],0,'第一段写了预约者未取、四台空置，后两段针对这些空出来的电脑改进取消流程。文中没有提到逾期归还。'),
        choose('How many reserved laptops stayed on the shelf all afternoon that week?',['Eight.','Twelve.','Four.','Forty-eight.'],2,'第一段中，十二台无人按预约领取，其中八台后来被临时到馆的学生借走，剩下四台。'),
        choose('In the first paragraph, what does “collect” mean?',['Repair.','Pick up.','Pay for.','Count.'],1,'collect their laptops 指来领预约的电脑。后面说这些电脑被其他人借走，说明原预约者没有来取。'),
        choose('Why was cancelling inconvenient before the change?',['The library charged a fee.','Students had to visit the library in person.','Online classes lasted all day.','Students had to phone during office hours.'],3,'第二段最后一句限定了渠道与时间，只能在办公时间给前台打电话。'),
        choose('Who gets a message after a cancellation?',['Everyone with a reservation.','The first person on the waiting list.','The teacher of the online class.','The last person to return a laptop.'],1,'第三段明确写了 the first person on the waiting list。'),
        fill('用括号中动词的正确形式填空。','Last month, four laptops ___ on the shelf all afternoon. (stay)','stayed','Last month 交代过去的时间，stay 的过去式是 stayed。'),
        write('把下面的校园通知译成英文。','如果你不再需要这台电脑，请在网上取消预约。','If you no longer need the laptop, please cancel your reservation online.','核对三个信息：如果不再需要、取消预约、在网上。booking 和 reservation 在这里都可以使用。'),
        write('用一句英文回答。','Why will the library keep its phone service?','It will keep the phone service because some students prefer to speak to someone.','理由来自第三段：有些学生更愿意与工作人员通话。只要明确说出这层含义即可。')
      ]
    },
    cet6:{
      title:'延长开放时间，证据够吗', track:'六级', guide:'阅读一份试点评估，区分观察结果、解释和还需收集的证据。',
      passage:`To decide whether to extend weekend opening hours, a college tested a late study room for four Saturdays in April. During the pilot, students could stay until midnight instead of ten. An average of 34 students used the room after ten each Saturday. In a survey completed inside the room, 27 of 30 respondents said the extra hours helped them study.

These figures give the college useful information about the students it reached, but they say little about those who stayed away. In particular, the last campus bus still left at ten. Students living far from the college could therefore have had a strong interest in late study without being able to join the pilot. The trial also coincided with exam preparation, when demand for quiet space might have been unusually high.

The report recommends a second trial outside the exam period. It proposes testing a later bus on some Saturdays, collecting attendance figures on all trial evenings, and asking students who did not attend about their reasons. The extra information would help the college distinguish the appeal of the room itself from the effects of transport and timing. It would also allow staff to compare the cost of each arrangement before committing to a permanent change.`,
      questions:[
        choose('Which conclusion follows directly from the April pilot?',['Most college students want a midnight bus.','Demand will stay high outside the exam period.','Late opening attracted at least some users.','The college saved money by opening late.'],2,'第一段记录了十点后实际有人使用。一次试点无法推出全校意愿、常态需求或成本变化。'),
        choose('Why might the in-room survey give an incomplete picture?',['The survey counted each answer twice.','It excluded students who could not attend.','Every respondent lived far from campus.','The room closed before the survey began.'],1,'问卷在房间内填写；无法参加的学生没有进入这批受访者。'),
        choose('What does “coincided with” mean in this passage?',['Was caused by.','Was postponed until.','Was planned to prevent.','Happened at the same time as.'],3,'试点恰逢备考期。这里说明两个时间重合，没有说明考试导致试点。'),
        choose('Why repeat the trial outside the exam period?',['To see whether demand depends on an unusual time of year.','To ensure all students attend.','To remove the need for a late bus.','To prove that the first survey was false.'],0,'第二段指出考试时对安静空间的需求可能偏高。换一个时段能检验需求是否仍然存在。'),
        choose('Which extra observation would best test the proposed transport explanation?',['The number of books on each desk.','The summer opening hours of a different college.','Attendance by distant residents on comparable nights with and without a late bus.','The cost of replacing the lights in April.'],2,'要检验交通是否限制参与，可以在其他情况相近的夜晚比较有无晚班车，以及受交通影响较大人群的到场情况。'),
        fill('根据括号中的词，填入合适的名词。','The report compares evening ___ across the two bus schedules. (attend)','attendance','compare 在这里比较的是到场情况。attend 的名词 attendance 表示出席或到场人数。'),
        write('译成英文，保留谨慎语气。','考试期间的高需求未必能代表平时的情况。','High demand during the exam period may not reflect demand at other times.','要点是考试期间、需求、未必有代表性。may not reflect、does not necessarily represent 等表达均可。'),
        write('用一至两句英文概括报告的建议。','Mention one change to the design and the decision it would inform.','The college should repeat the trial outside the exam period. This would show whether there is enough demand to justify keeping the room open later.','说明一个具体改变，并说明它如何帮助是否长期延时开放的决策。也可写晚班车或向未参加者调查，理由须与改变对应。')
      ]
    },
    hubei:{
      title:'给周末志愿者的留言', track:'湖北普通专升本', guide:'按 2026 年考试要求中的语言运用方向，练习独立填词、写译和简短回复。本套题型与词数由本站编排。',
      passage:`Welcome to the City Museum volunteer team. On Saturday, please meet at the east entrance at 8:40 a.m. The main gate will not open to the public until nine. A staff member will give you a map and show you where to put your bag.

In the morning, you will help visitors find the new photo exhibition. After lunch, you will collect the maps that visitors return. If you cannot attend, please email Ms Liu by Friday evening so that she can find another volunteer. Please bring a bottle of water. The museum will provide lunch.`,
      questions:[
        fill('根据通知填写一个方位词。','Volunteers should meet at the ___ entrance.','east','第一句集合说明里是 east entrance（东入口），不是 main gate（正门）。'),
        fill('填入括号中动词的正确形式。','If a visitor ___ for directions, show them the map. (ask)','asks','if 引出可能发生的情况，用一般现在时。a visitor 是第三人称单数，所以填 asks。'),
        fill('填入括号中动词的正确形式。','Yesterday the team ___ the maps near the east entrance. (collect)','collected','Yesterday 表示昨天，collect 的规则过去式是 collected。'),
        fill('填入括号中词的适当形式。','Two ___ will help at the desk after lunch. (volunteer)','volunteers','Two 后接可数名词复数，volunteer 加 s。'),
        fill('从通知中找一个词完成句子。','If you cannot attend, email Ms Liu by Friday ___.','evening','第二段明确写了 by Friday evening，意思是最迟在周五晚上。'),
        write('把这句通知译成中文。','The museum will provide lunch, but please bring a bottle of water.','博物馆会提供午餐，但请自带一瓶水。','核对主体“博物馆”、即将提供的“午餐”，以及需要自己带的“一瓶水”。可自由调整中文语序。'),
        write('把这句话译成英文。','如果你找不到东入口，请给刘女士打电话。','If you cannot find the east entrance, please call Ms Liu.','核对条件“找不到东入口”和请求“给刘女士打电话”。can’t 或 cannot 都成立。'),
        write('用两至三句英文给刘女士留言。','你周六上午有考试，不能到博物馆。请说明原因，问她你能否周日下午来帮忙。','Dear Ms Liu, I cannot come to the museum on Saturday morning because I have an exam. Could I help on Sunday afternoon instead?','检查三点：说清周六上午不能来、给出考试这一原因、礼貌询问周日下午能否来帮忙。拼写或表达可不同。')
      ]
    }
  };
  let active=null;
  function memory(){
    const m=S.state.offlinePractice ||= {};
    m.sessions ||= {};m.finished ||= {};return m;
  }
  function initial(){return {index:0,entries:[],done:false,started:S.today()};}
  function session(track){
    const m=memory();
    return m.sessions[track] || (m.sessions[track]=initial());
  }
  function catalog(){
    active=null;
    const track=S.state.goal?.track||'cet4',all=[track,...Object.keys(sets).filter(k=>k!==track)];
    const rows=all.map(k=>{
      const unit=sets[k], record=memory().sessions[k], state=record?.done?'查看小结':record?'继续第 '+(record.index+1)+' 题':'开始练习';
      return '<a class="entry" href="#/offline/'+k+'"><span><strong>'+esc(unit.title)+'</strong><span class="meta" style="display:block">'+esc(unit.track)+' · '+unit.questions.length+' 题'+(k===track?' · 当前目标':'')+'</span></span><b>'+state+'</b></a>';
    }).join('');
    S.view({title:'离线应试练习',kicker:'原创训练',back:'papers',body:'<div class="stack"><p class="meta">三套材料及答案已内置。完成当前目标的一套，可计为当天原卷任务的替代练习；原卷练习记录单独保留。</p><div class="catalog">'+rows+'</div></div>'});
  }
  function answerText(q){return q.kind==='choice'?q.options[q.answer]:q.kind==='write'?q.model:q.answer;}
  function formatPassage(t){return '<div class="passage" lang="en">'+esc(t)+'</div>';}
  function button(act,label,cls='secondary',val='',attrs=''){
    return '<button type="button" class="'+cls+'" data-off-act="'+act+'" data-value="'+esc(val)+'" '+attrs+'>'+esc(label)+'</button>';
  }
  function summary(track){
    const unit=sets[track],s=session(track), objective=[],self=[],history=memory().finished[track]||[];
    unit.questions.forEach((q,i)=>(q.kind==='write'?self:objective).push(s.entries[i]));
    const issues=unit.questions.map((q,i)=>{
      const a=s.entries[i];if(a?.correct!==false)return '';
      const mine=q.kind==='choice'?q.options[a.value]:a.value;
      return '<details class="card"><summary>第 '+(i+1)+' 题 · '+esc(q.prompt)+'</summary>'+
        (q.text?'<p>'+esc(q.text)+'</p>':'')+'<p>我的回答　'+esc(mine)+'</p><p>参考　'+esc(answerText(q))+'</p><p class="meta">'+esc(q.explain)+'</p></details>';
    }).join('');
    S.view({title:'本套练完了',kicker:unit.track+' · 原创训练',back:'offline',body:'<div class="stack"><section class="card stack"><h2>'+esc(unit.title)+'</h2><p>客观题答对 '+objective.filter(a=>a?.correct).length+' / '+objective.length+' 道。写译自评达成 '+self.filter(a=>a?.correct).length+' / '+self.length+' 道。</p><p class="meta">'+(s.credited?'已记入 '+esc(s.finished)+' 的离线替代练习。':'本套用于自主练习。')+' 本机保留 '+history.length+' 次本套完成记录。</p><div class="actions">'+S.link('today','回到今日','primary')+button('retry','重新练本套')+'</div></section>'+ (issues?'<h2>重看需要订正的题</h2>'+issues:'')+'</div>'});
  }
  function render(track, keepPosition=false){
    active=track;const unit=sets[track],s=session(track);
    if(s.done){summary(track);return;}
    const q=unit.questions[s.index], a=s.entries[s.index] ||= {value:'',stage:'draft',correct:null};
    const finished=a.stage==='judged',comparing=a.stage==='compare';
    const type=q.kind==='choice'?'阅读选择':q.kind==='fill'?'独立填词':'写译与自评';
    let response='';
    if(q.kind==='choice'){
      response='<div class="stack">'+q.options.map((option,i)=>button('choose',String.fromCharCode(65+i)+'. '+option,finished&&i===q.answer?'pill active':'secondary',i,finished?'disabled':'')).join('')+'</div>';
    }else{
      const instruction=q.kind==='fill'?'我的填词':'我的回答';
      response='<label class="field">'+instruction+'<textarea data-off-input rows="'+(q.kind==='fill'?2:4)+'" spellcheck="false" autocapitalize="none" autocomplete="off" '+(finished||comparing?'readonly':'')+'>'+esc(a.value)+'</textarea></label>';
      if(!finished&&!comparing)response+='<div class="actions">'+button('check',q.kind==='fill'?'核对答案':'对照参考答案','primary','','data-off-check '+(String(a.value).trim()?'':'disabled'))+'</div>';
    }
    if(comparing||finished){
      response+='<div class="feedback '+(finished?(a.correct?'correct':'wrong'):'')+'" role="status"><strong>'+ (comparing?'对照要点，再自己判断':q.kind==='write'?(a.correct?'已记录：要点齐全':'已记录：需要订正'):(a.correct?'答对了':'看一眼正确答案'))+'</strong><p>参考　'+esc(answerText(q))+'</p><p>'+esc(q.explain)+'</p></div>';
      if(comparing)response+='<div class="actions">'+button('rate','我的要点齐全','primary',1)+button('rate','还需订正','secondary',0)+'</div>';
      if(finished)response+='<div class="actions">'+button('next',s.index+1===unit.questions.length?'完成本套练习':'下一题','primary')+'</div>';
    }
    S.view({title:unit.title,kicker:unit.track+' · 原创离线练习',back:'offline',body:'<div class="stack"><div class="split"><h2>第 '+(s.index+1)+' / '+unit.questions.length+' 题</h2><span class="meta">'+type+'</span></div><details class="card" '+(s.index===0&&a.stage==='draft'?'open':'')+'><summary>阅读材料</summary>'+formatPassage(unit.passage)+'</details><section class="card stack" id="offline-question"><h2>'+esc(q.prompt)+'</h2>'+(q.text?'<div class="passage">'+esc(q.text)+'</div>':'')+response+'</section><div>'+S.link('offline','暂停，回练习目录','secondary')+'</div></div>'});
    if(keepPosition)document.getElementById('offline-question').scrollIntoView({block:'start'});
    S.save();
  }
  document.addEventListener('input',ev=>{
    if(!ev.target.matches('[data-off-input]')||!active)return;
    const s=session(active),a=s.entries[s.index];
    if(a.stage!=='draft')return;
    a.value=ev.target.value;
    const check=document.querySelector('[data-off-check]');if(check)check.disabled=!a.value.trim();S.save();
  });
  document.addEventListener('click',ev=>{
    const b=ev.target.closest('[data-off-act]');if(!b||b.disabled||!active)return;
    const act=b.dataset.offAct,track=active,unit=sets[track],m=memory(),s=session(track);
    if(act==='retry'&&s.done){m.sessions[track]=initial();S.save();render(track);return;}
    if(s.done)return;
    const q=unit.questions[s.index],a=s.entries[s.index];
    if(act==='choose'&&q.kind==='choice'&&a.stage==='draft'){a.value=Number(b.dataset.value);a.correct=a.value===q.answer;a.stage='judged';}
    else if(act==='check'&&a.stage==='draft'&&String(a.value).trim()){
      if(q.kind==='write')a.stage='compare';
      else if(q.kind==='fill'){a.correct=String(a.value).trim().toLowerCase()===q.answer.toLowerCase();a.stage='judged';}
    }
    else if(act==='rate'&&q.kind==='write'&&a.stage==='compare'){a.correct=b.dataset.value==='1';a.stage='judged';}
    else if(act==='next'&&a.stage==='judged'){
      if(s.index+1===unit.questions.length){
        s.done=true;s.finished=S.today();s.credited=S.state.goal?.track===track;
        (m.finished[track] ||= []).push({date:s.finished,entries:s.entries.map(a=>({...a}))});
        if(s.credited)S.complete('papers','offline');
      }else s.index++;
    }
    S.save();render(track,!s.done);
  });
  S.register('offline',({id})=>{if(Object.hasOwn(sets,id))render(id);else catalog();});
})();
