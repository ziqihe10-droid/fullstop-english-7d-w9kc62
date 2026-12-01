(() => {
  // Set this to the approved, public HTTPS login page when it goes live.
  // This file is public. Only the empty string or a public login URL belongs here.
  const publicLoginURL = 'https://fullstop-exams-w9kc62.olo1017.chatgpt.site/invite';

  function loginPage(value) {
    if (!value) return null;
    try {
      const url = new URL(value);
      const publicName = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(url.hostname);
      const localName = /(?:^|\.)(?:localhost|localdomain|local|internal|lan|private|test|invalid|example|home\.arpa|ts\.net|onion)$/i.test(url.hostname);
      if (!publicName || localName || url.protocol !== 'https:' || url.port || url.username || url.password || url.search || url.hash) return null;
      // The entry can point only to the service's ordinary home or birthday login.
      return ['/', '/invite', '/invite/', '/login', '/login/'].includes(url.pathname) ? url.href : null;
    } catch {
      return null;
    }
  }

  const link = document.getElementById('release-login');
  const fullNote = document.getElementById('release-full-note');
  const status = document.getElementById('release-status');
  const summary = document.querySelector('.release-notice summary');
  const target = loginPage(publicLoginURL);
  window.FullStopPaperService = Object.freeze({origin:target ? new URL(target).origin : ''});
  let paperSurface, paperFrame;
  const desktop = document.getElementById('release-desktop');
  const mobile = navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    || matchMedia('(hover: none) and (pointer: coarse)').matches;
  const local = !mobile && /^https?:$/.test(location.protocol) ? desktop.content.querySelector('a').href : null;
  if (local) desktop.before(desktop.content.cloneNode(true));
  desktop.remove();

  function paperLogin(value) {
    if (!value) return null;
    const url = new URL(value);
    if (url.pathname === '/') url.pathname = '/invite';
    url.searchParams.set('next', '/#/papers');
    return url.href;
  }
  function showLink(element, href) {
    element.hidden = !href;
    if (href) element.href = href;
    else element.removeAttribute('href');
  }
  function embeddedPapers(open) {
    document.body.classList.toggle('public-papers-open',open);
    if (!paperSurface && open) {
      paperSurface=document.createElement('section');
      paperSurface.className='shell public-paper-surface';
      const bar=document.createElement('div');
      bar.className='public-paper-toolbar';
      const legacy=document.createElement('a');
      legacy.className='text-link';legacy.href='#/papers/legacy';legacy.textContent='查看旧版练习';
      bar.append(legacy);
      paperFrame=document.createElement('iframe');
      paperFrame.title='生日登录与已购真题';paperFrame.src='./member-papers/entry.html?v=connect2#/papers';
      paperFrame.referrerPolicy='no-referrer';paperFrame.allow='autoplay';
      paperFrame.addEventListener('load',()=>{if(paperSurface.hidden)paperFrame.contentWindow.EntryPaperShell?.suspend();});
      paperSurface.append(bar,paperFrame);
      document.querySelector('#academy').after(paperSurface);
      return;
    }
    if (!paperSurface || paperSurface.hidden===!open) return;
    paperSurface.hidden=!open;
    if(open)paperFrame.contentWindow.EntryPaperShell?.resume();
    else paperFrame.contentWindow.EntryPaperShell?.suspend();
  }
  function describe() {
    const available = Boolean(target && navigator.onLine);
    link.textContent = '已购真题 · 生日登录';
    showLink(link, available && './exam.html#/papers');
    // An installed worker can load this fresh script before it updates the HTML.
    if (fullNote) {
      fullNote.hidden = !available;
      showLink(document.getElementById('release-full-app'), available && target);
    }
    if (!navigator.onLine) status.textContent = '当前离线，可继续使用旧版。联网后从这里查看新版。';
    else status.textContent = available ? '新版已开放。' : '新版生日登录尚未开放。';
    summary.textContent = target ? '保留原链接或桌面图标，今后仍从这里进入' : '保留原链接或桌面图标，新版上线后仍从这里进入';
    const entry = document.querySelector('[data-owned-paper-entry]');
    // Keep an already open birthday form (and any draft) alive if connectivity
    // drops. A fresh visit that starts offline can still show the old exercises.
    const keepOpen = target && paperSurface && !paperSurface.hidden;
    embeddedPapers(Boolean(entry && (available || keepOpen)));
    document.querySelector('.release-notice').hidden = Boolean(entry);
    if (entry) {
      const localEntry = !available && local;
      showLink(entry.querySelector('[data-open-owned]'), null);
      showLink(entry.querySelector('[data-open-local-owned]'), localEntry && paperLogin(localEntry));
      entry.querySelector('[data-paper-local-help]').hidden = !localEntry;
      const access = entry.querySelector('[data-paper-access]');
      if (!navigator.onLine) access.textContent = '当前离线。联网后从本页查看新版入口，也可以继续做旧版练习。';
      else access.textContent = available ? '新版已开放。用登记过的生日登录后，会直接打开真题目录。' :
        '外网入口尚未开放，已购真题目前仅在存放资料的电脑上可用。保留这个网址，上线后仍从这里进入。';
    }
  }
  describe();
  window.addEventListener('online', describe);
  window.addEventListener('offline', describe);
  document.addEventListener('fullstop-route-rendered', describe);
})();
