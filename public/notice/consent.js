(() => {
  const key = 'easy-life-analytics';
  const container = 'GTM-PZ2SCVFL';
  const disable = 'ga-disable-G-T3FNR9SL15';
  const footer = document.querySelector('[data-statistics]');
  if (!footer || footer.dataset.ready) return;
  footer.dataset.ready = 'true';
  const page = location.pathname.startsWith('/notice') ? '/notice/' : '/';
  const address = new URL(page, location.origin);
  const query = new URLSearchParams(location.search);
  if (query.get('utm_source') === 'kakao' && query.get('utm_medium') === 'referral' &&
      query.get('utm_campaign') === 'easy_life_mvp') {
    address.search = 'utm_source=kakao&utm_medium=referral&utm_campaign=easy_life_mvp';
    if (query.get('utm_content') === 'family_intro') address.searchParams.set('utm_content','family_intro');
  }
  let memory = null, active = false, loaded = false, seen = false;
  function read() {
    try { return localStorage.getItem(key); } catch { return memory; }
  }
  function layer() { return window.dataLayer ??= []; }
  function tag() { layer().push(arguments); }
  function consent(type, allow) {
    tag('consent', type, {analytics_storage: allow ? 'granted' : 'denied',
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'});
  }
  function send(event, path_type) {
    if (active && read() === 'allow') {
      layer().push({event, mode: 'mock', path_type, page_location: address.href, page_referrer: ''});
    }
  }
  function sync() {
    const choice = read();
    footer.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(choice === b.value)));
    if (choice !== 'allow' || location.hostname !== 'easy-life-mini2.vercel.app') {
      if (active) {
        active = false;
        window[disable] = true;
        consent('update', false);
      }
      return;
    }
    if (active) return;
    // Keep navigation local. No free-form query or hash is included in page_location.
    const hash = page === '/notice/' && ['#home','#read'].includes(location.hash) ? location.hash : '';
    if (location.href !== address.href + hash) history.replaceState(history.state, '', address.href + hash);
    if (!loaded) {
      consent('default', false);
      tag('set', {page_location: address.href, page_referrer: '', send_page_view: false});
      layer().push({'gtm.allowlist':['googtag','gaawc','gaawe','e','v'], page_location:address.href, page_referrer:''});
    }
    window[disable] = false;
    consent('update', true);
    active = true;
    if (!loaded) {
      loaded = true;
      layer().push({'gtm.start':Date.now(),event:'gtm.js'});
      const script = document.createElement('script');
      script.async = true;
      script.referrerPolicy = 'no-referrer';
      script.src = 'https://www.googletagmanager.com/gtm.js?id=' + container;
      script.addEventListener('error', () => { loaded = false; active = false; script.remove(); }, {once:true});
      document.head.append(script);
    }
    send('page_view');
    if (page === '/' && !seen) {
      seen = true;
      try {
        if (sessionStorage.getItem('easy-life-demo-seen')) return;
        sessionStorage.setItem('easy-life-demo-seen', '1');
      } catch { /* Session-only fallback. */ }
      send('demo_view');
    }
  }
  if (page === '/') {
    window.addEventListener('easy-life-step', ({detail}) => {
      if (['explanation_start','explanation_view','explanation_hold','evidence_view','official_help_view'].includes(detail))
        send(detail);
      if (detail === 'ready' || detail === 'hold') send('task_complete', detail);
    });
  }
  footer.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    memory = b.value;
    try { localStorage.setItem(key, memory); } catch { /* In memory only. */ }
    sync();
  }));
  window.addEventListener('storage', e => { if (e.key === key || e.key === null) sync(); });
  window.addEventListener('pageshow', sync);
  sync();
})();
