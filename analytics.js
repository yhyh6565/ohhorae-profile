(() => {
  const KEY = 'ohhorae.profile.prototype.events.v1';
  const LIMIT = 5000;
  const session = crypto.randomUUID();
  let memory = [];
  let storageAvailable = true;
  const exposed = new Set();
  const validKinds = new Set(['page_open', 'link_view', 'link_click']);
  function read() {
    if (!storageAvailable) return memory;
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(value) ? value.filter(e => e && validKinds.has(e.kind) && typeof e.session === 'string' && typeof e.at === 'number') : [];
    } catch {
      storageAvailable = false;
      return memory;
    }
  }
  function record(kind, linkId = null) {
    const events = read();
    events.push({ kind, linkId, session, at: Date.now() });
    memory = events.slice(-LIMIT);
    try { if (storageAvailable) localStorage.setItem(KEY, JSON.stringify(memory)); }
    catch { storageAvailable = false; }
    if (!storageAvailable) {
      const note = document.querySelector('#storage-note');
      if (note) { note.hidden = false; note.textContent = window.ProfileLocale.t('브라우저 저장이 제한되어 통계는 이 화면을 닫을 때까지만 유지됩니다.', 'Storage is blocked. Stats last until you close this page.'); }
    }
    return memory;
  }
  function view(id) {
    if (exposed.has(id)) return;
    exposed.add(id);
    record('link_view', id);
  }
  function click(id) {
    // An activation proves exposure even when faster than the visibility timer.
    view(id);
    record('link_click', id);
    window.ProfileHub?.click(id);
  }
  let observer;
  let observedNodes = [];
  const timers = new Map();
  const visible = new Set();
  function schedule(node) {
    if (document.hidden || timers.has(node) || exposed.has(node.dataset.linkId)) return;
    timers.set(node, setTimeout(() => {
      timers.delete(node);
      if (visible.has(node) && !document.hidden && node.isConnected) view(node.dataset.linkId);
    }, 500));
  }
  function observe(nodes) {
    observer?.disconnect();
    timers.forEach(clearTimeout); timers.clear(); visible.clear();
    observedNodes = [...nodes];
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
          visible.add(entry.target); schedule(entry.target);
        } else {
          visible.delete(entry.target);
          clearTimeout(timers.get(entry.target)); timers.delete(entry.target);
        }
      }
    }, { threshold: [0, 0.5] });
    observedNodes.forEach(node => observer.observe(node));
  }
  document.addEventListener('visibilitychange', () => {
    timers.forEach(clearTimeout); timers.clear();
    if (!document.hidden) visible.forEach(schedule);
  });
  function summarize(events = read()) {
    const rows = new Map();
    for (const e of events) {
      if (!e.linkId) continue;
      if (!rows.has(e.linkId)) rows.set(e.linkId, { views: new Set(), clicked: new Set(), clicks: 0 });
      const r = rows.get(e.linkId);
      if (e.kind === 'link_view') r.views.add(e.session);
      if (e.kind === 'link_click') { r.clicked.add(e.session); r.clicks++; }
    }
    return { pageViews: events.filter(e => e.kind === 'page_open').length, clicks: events.filter(e => e.kind === 'link_click').length, count: events.length,
      rows: Object.fromEntries([...rows].map(([id, r]) => [id, { views: r.views.size, clicks: r.clicks, clickedViews: [...r.clicked].filter(s => r.views.has(s)).length, ctr: r.views.size ? 100 * [...r.clicked].filter(s => r.views.has(s)).length / r.views.size : null }])) };
  }
  window.ProfileMetrics = { read, record, click, observe, summarize, session, storageAvailable: () => storageAvailable };
})();
