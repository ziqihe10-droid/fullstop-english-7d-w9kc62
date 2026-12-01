(() => {
  'use strict';

  const rootSelector = '[data-paper-text]';
  const token = /[A-Za-zÀ-ÖØ-öø-ÿĀ-ſ]+(?:['’‘ʼ‐‑-][A-Za-zÀ-ÖØ-öø-ÿĀ-ſ]+)*/;
  const tokenPattern = new RegExp(token.source, 'g');
  const wholeToken = new RegExp('^(?:' + token.source + ')$');
  const normalize = value => value.trim().normalize('NFC').toLowerCase().replace(/[’‘ʼ]/g, "'").replace(/[‐‑]/g, '-');
  const own = (object, key) => object && Object.hasOwn(object, key) ? object[key] : undefined;
  const newElement = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  let index, loading, builtIn, active, hold, lastHold = 0;

  function getIndex() {
    if (!loading) {
      const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 15000);
      loading = fetch(new URL('./paper-word-index.json', document.baseURI), {credentials:'omit', referrerPolicy:'no-referrer', signal:controller.signal})
        .then(response => {
          if (!response.ok) throw Error();
          return response.json();
        })
        .then(value => {
          if (value.version !== 1 || !value.words || !value.roots || !value.papers) throw Error();
          index = value;
          return value;
        }).catch(error => { loading = null; throw error; }).finally(() => clearTimeout(timer));
    }
    return loading;
  }

  function localWord(word) {
    if (!builtIn) {
      builtIn = new Map();
      for (const w of window.WORD_LIBRARY || []) {
        builtIn.set(w.id, w);
      }
    }
    return builtIn.get(word);
  }

  function definition(word) {
    const record = own(index?.words, word);
    const extra = own(index?.roots, word);
    const head = record?.[4] || '';
    const local = localWord(word);
    const headRecord = head && (own(index?.roots, head) || own(index?.words, head)?.slice(2));
    const primary = local ? [local.pos, local.meaning].filter(Boolean).join('　') : '';
    const dictionary = record?.[3] || extra?.[1] || '';
    const gloss = dictionary || primary;
    const partMeanings = !gloss && !head && word.includes('-') ? word.split('-').map(part => {
      const partWord = localWord(part);
      const meaning = partWord?.meaning || own(index?.roots, part)?.[1] || own(index?.words, part)?.[3];
      return meaning ? part + '　' + meaning.split('\n')[0] : '';
    }).filter(Boolean) : [];
    const headWord = head && localWord(head);
    return {
      head, gloss, partMeanings,
      headMeaning: headWord?.meaning || headRecord?.[1]?.split('\n')[0] || '',
      phonetic: local?.phonetic || record?.[2] || extra?.[0] || '',
      headPhonetic: headWord?.phonetic || headRecord?.[0] || '',
      phrase: local?.phrase || ''
    };
  }

  // Caret APIs return the nearest character, even for taps in the margin.
  // Confirm the hit against the actual word rectangle before opening the popup.
  function hitWord(root, x, y) {
    const caret = document.caretPositionFromPoint?.(x, y);
    const range = !caret && document.caretRangeFromPoint?.(x, y);
    const node = caret?.offsetNode || range?.startContainer;
    const offset = caret?.offset ?? range?.startOffset;
    if (node?.nodeType !== Node.TEXT_NODE || !root.contains(node)) return null;
    for (const match of node.data.matchAll(tokenPattern)) {
      const start = match.index, end = start + match[0].length;
      if (offset < start || offset > end || match[0].length > 64) continue;
      const at = document.createRange();
      at.setStart(node, start); at.setEnd(node, end);
      for (const rect of at.getClientRects()) {
        if (x >= rect.left - 1 && x <= rect.right + 1 && y >= rect.top - 2 && y <= rect.bottom + 2) {
          return {word:match[0], rect, range:at};
        }
      }
    }
    return null;
  }

  function place(view) {
    const vv = window.visualViewport;
    const left = vv?.offsetLeft || 0, top = vv?.offsetTop || 0;
    const width = vv?.width || document.documentElement.clientWidth;
    const height = vv?.height || document.documentElement.clientHeight, gap = 10;
    view.panel.style.maxWidth = Math.max(0, width - gap * 2) + 'px';
    view.panel.style.maxHeight = Math.max(0, height - gap * 2) + 'px';
    const box = view.panel.getBoundingClientRect(), at = view.range?.getBoundingClientRect() || view.trigger?.getBoundingClientRect();
    const x = at ? at.left : left + (width - box.width) / 2;
    const y = at ? (at.bottom + gap + box.height <= top + height - gap ? at.bottom + gap : at.top - box.height - gap) : top + (height - box.height) / 2;
    view.panel.style.left = Math.max(left + gap, Math.min(x, left + width - box.width - gap)) + 'px';
    view.panel.style.top = Math.max(top + gap, Math.min(y, top + height - box.height - gap)) + 'px';
  }

  function endHold() {
    if (hold) clearTimeout(hold.timer);
    hold = null;
  }
  function stopVoice(view) {
    if (view.voiceTimer) clearTimeout(view.voiceTimer);
    if (view.spoken) { window.speechSynthesis?.cancel(); view.spoken = null; }
    if (view.audio) {
      view.audio.onended = view.audio.onerror = view.audio.onplaying = null;
      view.audio.pause(); view.audio.removeAttribute('src'); view.audio.load(); view.audio = null;
    }
  }
  function close(restore) {
    endHold();
    const view = active;
    active = null;
    if (!view) return;
    stopVoice(view);
    view.panel.remove();
    window.CSS?.highlights?.delete('paper-lookup-hit');
    if (restore && view.trigger?.isConnected) view.trigger.focus({preventScroll:true});
  }

  function termRecording(word) {
    const slug = own(index?.audio, word);
    return typeof slug === 'string' && /^[a-f0-9]{24}$/.test(slug)
      ? new URL('./paper-voice/' + slug.slice(0, 2) + '/' + slug + '.mp3', document.baseURI).href : '';
  }

  function systemVoice(view, word, note) {
    const speech = window.speechSynthesis;
    const voice = speech?.getVoices().find(v => /^en(?:-|_)/i.test(v.lang) && v.localService);
    if (!voice || !window.SpeechSynthesisUtterance) return false;
    const phrase = view.spoken = new SpeechSynthesisUtterance(word);
    phrase.voice = voice; phrase.lang = voice.lang; phrase.rate = .86;
    const finish = message => {
      if (view.spoken!==phrase) return;
      clearTimeout(view.voiceTimer); view.spoken=null; note.textContent=message;
    };
    phrase.onstart = () => { if (view.spoken===phrase) note.textContent='正在播放'; };
    phrase.onend = () => finish('');
    phrase.onerror = () => finish('声音未能播放，可以再试一次。');
    note.textContent='正在打开设备发音…';
    view.voiceTimer=setTimeout(()=>{finish('设备未能播放这个词。');speech.cancel();},10000);
    speech.speak(phrase);
    return true;
  }

  function provideVoice(view, button, word, note, head) {
    const recorded = w => termRecording(w) || own(window.WORD_AUDIO, w) || localWord(w);
    const audioWord = recorded(word) ? word : head && recorded(head) ? head : word;
    button.textContent = audioWord !== word ? '听原形 ' + audioWord : '听发音';
    const direct = termRecording(audioWord) || own(window.WORD_AUDIO, audioWord);
    let prepared = direct;
    if (!direct && localWord(audioWord) && window.FullStopPronunciation) {
      window.FullStopPronunciation.get(audioWord).then(src => { prepared = src; }).catch(() => {});
    }
    button.onclick = () => {
      stopVoice(view);
      if (!prepared) {
        if (!systemVoice(view, audioWord, note)) note.textContent = '暂时未能取得发音，请再试一次。';
        return;
      }
      // Set a real HTTP source and start playback in the same tap on Safari.
      const player = view.audio = new Audio(prepared);
      const fallback = () => {
        if (view.audio !== player) return;
        stopVoice(view);
        if (!systemVoice(view, audioWord, note)) note.textContent = '发音未能播放，请再试一次。';
      };
      player.onerror = fallback;
      player.onplaying = () => {
        if (view.audio !== player) return;
        clearTimeout(view.voiceTimer);
        note.textContent = '正在播放';
      };
      player.onended = () => {
        if (view.audio === player) note.textContent = '';
      };
      note.textContent = '正在载入发音…';
      view.voiceTimer = setTimeout(fallback, 8500);
      player.play().catch(fallback);
    };
  }

  function renderWord(view, failed=false) {
    const word = view.word, data = definition(word);
    stopVoice(view);
    const section = view.results;
    section.replaceChildren();
    const top = newElement('div', '', 'paper-lookup-pronounce');
    if (data.phonetic) {
      const ipa = newElement('span','/'+data.phonetic+'/','paper-lookup-ipa');
      ipa.lang = 'en'; top.append(ipa);
    }
    const play = newElement('button','听发音','paper-lookup-play');
    play.type = 'button'; top.append(play);
    const note = newElement('span','','paper-lookup-status');
    note.setAttribute('role','status'); top.append(note);
    section.append(top);
    if (data.gloss) section.append(newElement('p', data.gloss, 'paper-lookup-gloss'));
    if (data.head) {
      const head = '原形　' + data.head + (!data.phonetic && data.headPhonetic ? '　/'+data.headPhonetic+'/' : '');
      section.append(newElement('p', head + (data.headMeaning ? '\n'+data.headMeaning : ''), 'paper-lookup-root'));
    }
    if (data.partMeanings.length) section.append(newElement('p', '构词　'+data.partMeanings.join('\n'), 'paper-lookup-root'));
    if (!data.gloss && !data.headMeaning && !data.partMeanings.length) {
      section.append(newElement('p', index ? '词典暂未收录这个拼写的释义。' : failed ? '未能载入扩展词典。' : '正在查找释义…','paper-lookup-root'));
    }
    if (data.phrase) section.append(newElement('p', '搭配　'+data.phrase,'paper-lookup-root'));
    if (index) {
      const counts = own(index.words, word) || [0,0];
      const text = ['cet4','cet6'].map((track,i) => (i?'六级 ':'四级 ') + counts[i] + '/' + index.papers[track] + ' 套').join('　');
      section.append(newElement('p', '本库已转写题面 · 按当前拼写统计\n'+text, 'paper-lookup-count'));
    } else {
      section.append(newElement('p', failed ? '本库出现次数暂时无法载入。' : '正在读取本库出现次数…', 'paper-lookup-count'));
    }
    if (!index && !failed) {
      play.disabled = true;
      play.textContent = '正在读取发音…';
    } else provideVoice(view, play, word, note, data.head);
    place(view);
  }

  function lookup(view, spelling) {
    const word = normalize(spelling);
    if (!word || word.length > 64 || !wholeToken.test(word)) return false;
    view.word = word;
    view.title.textContent = spelling.trim();
    view.title.lang = 'en';
    renderWord(view);
    if (!index) getIndex().then(() => { if (active === view && view.word === word) renderWord(view); })
      .catch(() => { if (active === view && view.word === word) renderWord(view,true); });
    return true;
  }

  function open(root, hit, trigger) {
    close(false);
    const panel = newElement('section', '', 'paper-lookup-dialog');
    panel.setAttribute('role','dialog'); panel.setAttribute('aria-label','真题查词');
    const header = newElement('div','','paper-lookup-head');
    const title = newElement('h3', hit ? hit.word : '查词');
    const dismiss = newElement('button','×','paper-lookup-close');
    dismiss.type = 'button'; dismiss.setAttribute('aria-label','关闭查词');
    header.append(title,dismiss); panel.append(header);
    const results = newElement('div','','paper-lookup-results');
    const view = active = {root,panel,title,results,trigger,range:hit?.range,word:''};
    dismiss.onclick = () => close(true);
    if (trigger) {
      const form = newElement('form','','paper-lookup-form');
      const input = newElement('input');
      input.type='search'; input.lang='en'; input.maxLength=64;
      input.autocomplete='off'; input.spellcheck=false; input.setAttribute('aria-label','英文单词'); input.placeholder='输入英文单词';
      const submit = newElement('button','查询'); submit.type='submit';
      form.append(input,submit); panel.append(form);
      form.onsubmit = event => {
        event.preventDefault();
        if (lookup(view,input.value)) input.blur();
        else { view.word=''; stopVoice(view); results.textContent='请输入一个英文单词。'; place(view); }
      };
      view.input = input;
    }
    panel.append(results); document.body.append(panel);
    if (hit) {
      if (window.CSS?.highlights && window.Highlight) window.CSS.highlights.set('paper-lookup-hit',new Highlight(hit.range));
      lookup(view,hit.word);
    } else {
      place(view); view.input?.focus({preventScroll:true});
    }
  }

  function paperAt(target) {
    if (!(target instanceof Element) || target.closest('button,a,input,select,textarea,[contenteditable="true"]')) return null;
    return target.closest(rootSelector);
  }
  document.addEventListener('pointerdown', event => {
    const target = event.target;
    if (active && !active.panel.contains(target)) close(false);
    const root = paperAt(target);
    if (!root || event.pointerType === 'mouse' || !event.isPrimary || event.button !== 0) return;
    endHold();
    const hit = hitWord(root,event.clientX,event.clientY);
    if (!hit) return;
    if (!index) getIndex().catch(()=>{});
    const gesture = hold = {id:event.pointerId,x:event.clientX,y:event.clientY,timer:0};
    gesture.timer = setTimeout(() => { lastHold = Date.now(); open(root,hit); }, 460);
  },true);
  document.addEventListener('pointermove', event => {
    if (hold && event.pointerId===hold.id && Math.hypot(event.clientX-hold.x,event.clientY-hold.y)>9) endHold();
  },true);
  for (const type of ['pointerup','pointercancel']) document.addEventListener(type,endHold,true);
  document.addEventListener('contextmenu',event => {
    const root=paperAt(event.target);
    if (!root) return;
    const hit=hitWord(root,event.clientX,event.clientY);
    if (!hit) return;
    event.preventDefault(); lastHold=Date.now(); open(root,hit);
  });
  document.addEventListener('click', event => {
    const trigger=event.target.closest?.('[data-paper-lookup]');
    if (trigger) {
      const root=trigger.closest(rootSelector);
      if (root) open(root,null,trigger);
      return;
    }
    const root=paperAt(event.target);
    if (!root || Date.now()-lastHold<750 || (event.pointerType && event.pointerType!=='mouse') || event.detail!==1) return;
    if (!event.pointerType && window.matchMedia('(pointer: coarse)').matches) return;
    if (!getSelection()?.isCollapsed) return;
    const hit=hitWord(root,event.clientX,event.clientY);
    if (hit) open(root,hit);
  });
  window.addEventListener('keydown',event=>{if (active && event.key==='Escape') {event.preventDefault();close(true);}});
  for(const type of ['hashchange','pagehide','fullstop-account-closing']) window.addEventListener(type,()=>close(false));
  window.addEventListener('resize',()=>{if(active)place(active);});
  window.visualViewport?.addEventListener('resize',()=>{if(active)place(active);});
  document.addEventListener('scroll', event => {
    if(active && !active.panel.contains(event.target)) {
      if (active.input && active.panel.contains(document.activeElement)) place(active); else close(false);
    }
    endHold();
  },true);
})();
