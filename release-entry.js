(() => {
  // The old installed worker reads this script from the network even while it
  // serves its old HTML. Use a new pathname the old worker never cached.
  if(document.getElementById('member-gate') || !/^https?:$/.test(location.protocol))return;
  const file=location.pathname.split('/').pop();
  const entry={'study.html':'study','exam.html':'exam','index.html':'index','':'home'}[file];
  if(!entry)return;
  const destination=new URL('./member-upgrade.html',location.href);
  destination.searchParams.set('entry',entry);
  const hash=location.hash;
  destination.hash=hash.startsWith('#enroll=') || hash.startsWith('#/') ? hash : '#/overview';
  // Prevent interaction with an old sign-in box or a previous local profile.
  document.documentElement.style.visibility='hidden';
  location.replace(destination.href);
})();
