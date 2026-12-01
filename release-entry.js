(() => {
  // Set this to the approved, public HTTPS login page when it goes live.
  // This file is public. Only the empty string or a public login URL belongs here.
  const publicLoginURL = '';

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
  const status = document.getElementById('release-status');
  const summary = document.querySelector('.release-notice summary');
  const target = loginPage(publicLoginURL);
  function describe() {
    const available = Boolean(target && navigator.onLine);
    link.hidden = !available;
    if (available) link.href = target;
    else link.removeAttribute('href');
    if (!navigator.onLine) status.textContent = '当前离线，可继续使用旧版。联网后从这里查看新版。';
    else status.textContent = available ? '新版已开放。' : '新版生日登录尚未开放。';
    summary.textContent = available ? '保留原链接或桌面图标，今后仍从这里进入' : '保留原链接或桌面图标，新版上线后仍从这里进入';
  }
  describe();
  window.addEventListener('online', describe);
  window.addEventListener('offline', describe);

  const desktop = document.getElementById('release-desktop');
  const mobile = navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    || matchMedia('(hover: none) and (pointer: coarse)').matches;
  if (!mobile && /^https?:$/.test(location.protocol)) desktop.before(desktop.content.cloneNode(true));
  desktop.remove();
})();
