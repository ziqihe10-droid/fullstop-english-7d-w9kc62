(() => {
  'use strict';
  const S=window.Study,root=document.documentElement;
  const scheme=matchMedia('(prefers-color-scheme: dark)');
  const presets={'青柠':'#c5fa78','海蓝':'#66aaff','薄荷':'#50c6ae','紫藤':'#aa90ed','珊瑚':'#f08a78'};
  const sizes={'紧凑':95,'标准':100,'大字':115,'特大':135};
  const modes={dark:'深夜',light:'白天',system:'跟随系统',timed:'按时间切换'};
  const validTime=s=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s);
  function values(){
    const p=S.state.appearance||{};
    return {mode:Object.hasOwn(modes,p.mode)?p.mode:'dark',size:Object.values(sizes).includes(p.size)?p.size:100,
      color:/^#[\da-f]{6}$/i.test(p.color)?p.color:presets['青柠'],day:validTime(p.day)?p.day:'07:00',night:validTime(p.night)?p.night:'21:00'};
  }
  function isDark(p){
    if(p.mode==='system')return scheme.matches;
    if(p.mode!=='timed')return p.mode==='dark';
    const now=new Date(),time=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
    const light=p.day<p.night?(time>=p.day&&time<p.night):(time>=p.day||time<p.night);
    return !light;
  }
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  const blend=(a,b,n)=>a.map((c,i)=>Math.round(c+(b[i]-c)*n));
  const hex=a=>'#'+a.map(x=>x.toString(16).padStart(2,'0')).join('');
  const lum=rgb=>rgb.reduce((sum,c,i)=>{const n=c/255;return sum+[.2126,.7152,.0722][i]*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4);},0);
  const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
  let last='';
  function apply(){
    const p=values(),dark=isDark(p),stamp=[p.color,dark,p.size].join();
    if(stamp===last)return;last=stamp;
    const raw=rgb(p.color),base=dark?[15,17,16]:[250,250,247],paper=dark?[26,28,26]:[255,255,254];
    const bg=blend(base,raw,dark?.012:.018),surface=blend(paper,raw,dark?.018:.012);
    const end=dark?[255,255,255]:[0,0,0];
    let ink=raw;for(let i=1;i<=20 && Math.min(ratio(ink,bg),ratio(ink,surface),ratio(ink,blend(surface,raw,dark?.075:.09)))<4.6;i++)ink=blend(raw,end,i/20);
    const palette={
      bg:hex(bg),surface:hex(surface),inset:dark?'#131613':'#f4f5f1',
      glass:hex(blend(surface,raw,dark?.035:.035)),soft:hex(blend(surface,raw,dark?.075:.09)),
      rule:dark?'#454b43':'#c5cac2',thin:dark?'#383d36':'#d8dcd6',line:dark?'#778272':'#747e72',
      text:dark?'#f2f3ed':'#20251f',muted:dark?'#b6bdb2':'#505a50',
      accent:hex(ink),on:ratio(ink,[12,17,12])>ratio(ink,[255,255,255])?'#0c110c':'#ffffff',
      error:dark?'#ffb3a4':'#953a30',wrong:dark?'#342420':'#fbece9',correct:dark?'#25311c':'#edf4e8'
    };
    for(const [k,v] of Object.entries(palette))root.style.setProperty('--ui-'+k,v);
    root.style.fontSize=p.size+'%';root.style.colorScheme=dark?'dark':'light';
    root.dataset.appearance=dark?'dark':'light';
    document.querySelector('meta[name=theme-color]')?.setAttribute('content',palette.bg);
    document.querySelector('meta[name=color-scheme]')?.setAttribute('content',dark?'dark':'light');
  }
  function set(k,v){S.state.appearance={...values(),[k]:v};S.save();apply();}
  function options(data,sel,name){
    return Object.entries(data).map(([value,label])=>'<label class="setting-pill"><input type="radio" name="'+name+'" value="'+S.esc(value)+'"'+(sel===value?' checked':'')+'><span>'+S.esc(label)+'</span></label>').join('');
  }
  function show(){
    const p=values(),d=S.state.feedbackDraft||{},receipt=S.state.lastFeedback;
    S.view({title:'设置',back:'today',body:'<div class="stack appearance"><section class="card stack"><h2>阅读外观</h2><fieldset><legend>主题色</legend><div class="swatches">'+Object.entries(presets).map(([name,c])=>'<button type="button" class="swatch" data-color="'+c+'" aria-label="'+name+'" aria-pressed="'+(c===p.color)+'" style="--swatch:'+c+'"><i></i>'+name+'</button>').join('')+'<label class="swatch custom-swatch"><input type="color" id="custom-color" value="'+p.color+'" aria-label="自选主题色">自选</label></div></fieldset><fieldset><legend>字号</legend><div class="setting-row">'+options(Object.fromEntries(Object.entries(sizes).map(([k,v])=>[v,k])),String(p.size),'fontSize')+'</div></fieldset><fieldset><legend>显示模式</legend><div class="setting-row">'+options(modes,p.mode,'displayMode')+'</div></fieldset><div class="setting-times"'+(p.mode==='timed'?'':' hidden')+'><label>白天从<input type="time" name="day" value="'+p.day+'"></label><label>深夜从<input type="time" name="night" value="'+p.night+'"></label><small role="status" data-time-note></small></div></section>'+
      '<section class="card stack"><h2>单词学习</h2><div class="actions">'+S.link('words/settings','每日新词与学习模式','secondary')+'</div></section><form class="card stack feedback-form"><h2>意见反馈</h2><label for="feedback-message">哪里不好用，或希望加什么？</label><textarea id="feedback-message" rows="4" maxlength="1200" placeholder="例如：哪套卷、哪道题、点了什么……">'+S.esc(d.message||'')+'</textarea><small>点发送后，意见会交给句点的维护者。无需署名。</small><div class="actions"><button type="submit" class="primary">发送意见</button></div><p data-feedback-status role="status">'+(receipt?'上次已送达 · 回执 '+S.esc(String(receipt).slice(-8)):'')+'</p></form><section class="card stack"><h2>学习账号</h2><p data-sync-state role="status"></p><form data-sign-out><button class="secondary" type="submit">退出并换人</button></form></section></div>'});
    const box=document.querySelector('.appearance'),form=box.querySelector('form'),area=form.querySelector('textarea'),status=form.querySelector('[role=status]');
    const sync=window.ProgressSync;
    const device=window.MemberAppAPI?.mode==='device';
    const noteKey=device?sync.key('fullstop-device-feedback-v1'):'';
    if(device){
      const archives=document.createElement('section');archives.className='card stack';
      archives.innerHTML='<h2>个人学习备份</h2><p>学习记录保存在这台设备的当前浏览器。换手机或清除浏览器数据前，先导出一份；在新设备用同一生日登录后导入。</p><div class="actions"><button type="button" class="secondary" data-ac="backup">导出我的进度</button><label class="secondary file-pick">从备份恢复<input id="restore-progress" type="file" accept=".json,application/json"></label></div><p id="backup-status" role="status"></p>';
      box.insertBefore(archives,form);
      form.querySelector('h2').textContent='意见草稿';
      form.querySelector('small').textContent='草稿只存在本机。点复制后，可以自己发给分享学习链接的朋友。';
      form.querySelector('button').textContent='复制意见';
      try{area.value=localStorage.getItem(noteKey)||'';}catch{area.value='';}
      status.textContent='';
    }
    if(window.FullStopLegacy?.available()){
      const section=document.createElement('section');
      section.className='card stack';section.innerHTML='<h2>这台设备的旧进度</h2><p>生日登录之前，你可能在这里学过。确认归属后，可以补回已有的学习成果。</p><div class="actions"><button type="button" class="secondary">认领我的旧进度</button></div><p class="meta" role="status"></p>';
      box.append(section);
      const button=section.querySelector('button'),message=section.querySelector('[role=status]');
      button.onclick=async()=>{
        button.disabled=true;
        const claim=await window.FullStopLegacy.claim();
        message.textContent=claim.message;button.disabled=!window.FullStopLegacy.available();
      };
    }
    if(!window.MemberAppAPI && window.FULLSTOP_PRIVATE && /^(127\.0\.0\.1|localhost)$/.test(location.hostname)){
      const phone=document.createElement('section');phone.className='card stack';phone.innerHTML='<h2>手机打开</h2><div data-connections></div>';box.append(phone);
      fetch('/api/connections',{credentials:'same-origin',cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>{
        if(!v?.links?.length){phone.remove();return;}
        for(const item of v.links){
          const tag=document.createElement('p');tag.textContent=item.label+' · 保持这台电脑开机';phone.append(tag);
          const input=document.createElement('input');input.readOnly=true;input.className='field';input.value=item.url;input.setAttribute('aria-label',item.label+'学习网址');input.onclick=()=>input.select();phone.append(input);
          const copy=document.createElement('button');copy.type='button';copy.className='secondary';copy.textContent='复制网址';
          copy.onclick=async()=>{try{await navigator.clipboard.writeText(item.url);copy.textContent='已复制';}catch{input.focus();input.select();copy.textContent='已选中，可复制';}};phone.append(copy);
        }
      }).catch(()=>phone.remove());
    }
    const stateLine=box.querySelector('[data-sync-state]');
    const labels={loading:'正在读取个人进度',synced:'个人学习进度已同步',saving:'正在同步个人进度',device:'本机已保存 · 明天用相同生日登录，可继续学习。','storage-error':'这个浏览器暂时无法保存记录。请导出个人进度备份。',offline:'未联网，学习进度先保存在本机',auth:'登录已到期，请重新登录',error:'暂时无法同步，进度已留在本机'};
    function refreshStatus(){if(!stateLine?.isConnected){removeEventListener('fullstop-sync-status',refreshStatus);return;}stateLine.textContent=labels[sync?.status]||'个人学习记录保存在当前账号';}
    refreshStatus();addEventListener('fullstop-sync-status',refreshStatus);
    box.querySelector('[data-sign-out]')?.addEventListener('submit',e=>{e.preventDefault();window.MemberAppGate?.logout();});

    function color(c){set('color',c);box.querySelector('#custom-color').value=c;box.querySelectorAll('[data-color]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.color===c));}
    box.addEventListener('click',e=>{const b=e.target.closest('[data-color]');if(b)color(b.dataset.color);});
    box.addEventListener('change',e=>{
      const el=e.target;
      if(el.id==='custom-color'){color(el.value);return;}
      if(el.name==='fontSize')set('size',Number(el.value));
      if(el.name==='displayMode'){set('mode',el.value);box.querySelector('.setting-times').hidden=el.value!=='timed';}
      if(['day','night'].includes(el.name)){
        const other=el.name==='day'?'night':'day',note=box.querySelector('[data-time-note]');
        if(!validTime(el.value)||el.value===values()[other]){el.value=values()[el.name];note.textContent='请选择两个不同的开始时间。';}
        else{set(el.name,el.value);note.textContent='已按本机时间保存。';}
      }
    });
    area.addEventListener('input',()=>{
      if(device){
        if(window.MemberAppAPI.memberId!==sync.member)return;
        try{localStorage.setItem(noteKey,area.value);status.textContent='草稿已保存在本机。';}
        catch{status.textContent='浏览器无法保存草稿，可以点复制。';}
      }else{S.state.feedbackDraft={message:area.value};S.save();status.textContent='';}
    });
    form.addEventListener('submit',async e=>{
      e.preventDefault();const message=area.value.trim();if(!message){status.textContent='先写下你的意见。';area.focus();return;}
      if(device){
        try{await navigator.clipboard.writeText(message);status.textContent='意见已复制。';}
        catch{area.focus();area.select();status.textContent='已选中意见，可以手动复制。';}
        return;
      }
      const button=form.querySelector('button');if(button.disabled)return;
      const old=S.state.feedbackDraft;
      const id=old?.id&&old.message.trim()===message?old.id:Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
      S.state.feedbackDraft={message,id};S.save();button.disabled=true;area.readOnly=true;status.textContent='正在发送…';
      const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);
      try {
        const response=await window.MemberAppAPI.request('/api/feedback',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,message}),signal:ctrl.signal});
        if(response.status===401){status.textContent='生日登录已到期，草稿已保留。';window.MemberAppGate?.expired();return;}
        const data=await response.json();
        if(!response.ok||data.received!==true||data.reference!==id)throw Error();
        if(S.state.feedbackDraft?.id===id){delete S.state.feedbackDraft;area.value='';}
        S.state.lastFeedback=id;S.save();status.textContent='已送达 · 回执 '+id.slice(-8);
      } catch {status.textContent='暂未收到回执，意见已留在这里。联网后再点发送即可。';}
      finally{clearTimeout(timer);button.disabled=false;area.readOnly=false;}
    });
  }
  S.register('settings',show);apply();
  scheme.addEventListener?.('change',apply);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)apply();});
  addEventListener('pageshow',apply);addEventListener('storage',()=>setTimeout(apply,0));
  setInterval(apply,15000);
})();
