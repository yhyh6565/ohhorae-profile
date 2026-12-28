(() => {
  // Leave off until Metrics verifies production ingest and the owner approves activation.
  const ENABLED = false;
  const ORIGIN = 'https://yhyh6565.github.io';
  const ENDPOINT = 'https://hub.yeonheedo1127.workers.dev/v2/e/ohhorae-profile';
  if (location.origin !== ORIGIN || !/^\/ohhorae-profile\/(?:index\.html)?$/.test(location.pathname)) return;

  // Queue, IDs, batching and response handling follow yuwon-desktop/src/analytics/client.ts
  // and analytics-hub/docs/connect.md. This profile has no run events or inbound source tags.
  const linkIds = new Set([
    'lt-648541970', 'lt-648541969', 'lt-648541968', 'lt-648541967',
    'lt-648541966', 'lt-649225579', 'lt-648543109',
    'social-instagram', 'social-tiktok', 'social-youtube', 'social-x',
  ]);
  const prefix = 'ohhorae-profile.analytics.';
  const limits = { events: 50, bytes: 16 * 1024, queue: 200, days: 7 * 86400_000,
    retry: 60_000, deviceMonths: 13, batchDelay: 1200 };
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
  const newId = length => Array.from(crypto.getRandomValues(new Uint8Array(length)), n => alphabet[n & 63]).join('');
  const devicePattern = /^[A-Za-z0-9_-]{24}$/;
  const sessionPattern = /^[A-Za-z0-9_-]{16}$/;
  const query = new URLSearchParams(location.search);
  const me = query.get('me');
  if (query.has('from') || query.has('me')) {
    query.delete('from');
    query.delete('me');
    const search = query.toString();
    history.replaceState(history.state, '', location.pathname + (search ? '?' + search : '') + location.hash);
  }

  let storage;
  let device;
  let session;
  try {
    storage = window.localStorage;
    if (me === '1') {
      storage.setItem(prefix + 'me', '1');
      for (const key of ['device', 'queue', 'retryAt']) storage.removeItem(prefix + key);
      return;
    }
    if (me === '0') storage.removeItem(prefix + 'me');
    if (!ENABLED || storage.getItem(prefix + 'me') === '1') return;
    session = newId(16);
    let stored;
    try { stored = JSON.parse(storage.getItem(prefix + 'device')); } catch { /* Rotate invalid ID. */ }
    const now = Date.now();
    const expiry = new Date(stored?.createdAt ?? 0);
    expiry.setUTCMonth(expiry.getUTCMonth() + limits.deviceMonths);
    device = devicePattern.test(stored?.id) && stored.createdAt <= now && now < expiry.getTime()
      ? stored : { id: newId(24), createdAt: now };
    storage.setItem(prefix + 'device', JSON.stringify(device));
  } catch {
    // No persistent opt-out or reliable queue. Leave the site and local stats usable.
    return;
  }

  let seq = 0;
  let timer;
  let sending = false;
  let disabled = false;
  let drainAfterSend = false;

  function allowed() {
    if (disabled) return false;
    try { return storage.getItem(prefix + 'me') !== '1'; }
    catch { disabled = true; return false; }
  }

  function sanitize(e) {
    if (!e || typeof e.device !== 'string' || typeof e.session !== 'string' ||
        !devicePattern.test(e.device) || !sessionPattern.test(e.session) ||
        !Number.isSafeInteger(e.seq) || e.seq < 0 || !Number.isSafeInteger(e.ts)) return null;
    let payload;
    if (e.kind === 'page_open' && e.seq === 0) payload = { id_scheme: 'persistent-1', from: null };
    if (e.kind === 'link_click' && e.seq > 0 && linkIds.has(e.payload?.link_id)) {
      payload = { id_scheme: 'persistent-1', link_id: e.payload.link_id };
    }
    if (!payload) return null;
    return { kind: e.kind, ts: e.ts, device: e.device, session: e.session, seq: e.seq, v: 2, payload };
  }

  function load() {
    const raw = storage.getItem(prefix + 'queue');
    let list;
    try { list = JSON.parse(raw); } catch { return []; }
    const oldest = Date.now() - limits.days;
    return Array.isArray(list) ? list.map(sanitize).filter(e => e && e.ts >= oldest).slice(-limits.queue) : [];
  }

  function save(list) {
    storage.setItem(prefix + 'queue', JSON.stringify(list.slice(-limits.queue)));
  }

  const bodyOf = events => JSON.stringify({ events });
  const eventKey = e => e.session + '|' + e.seq;

  function schedule(ms = limits.batchDelay) {
    clearTimeout(timer);
    timer = setTimeout(() => void flush(), ms);
  }

  async function post(batch) {
    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST', headers: { 'content-type': 'text/plain' }, body: bodyOf(batch),
        keepalive: true, credentials: 'omit', redirect: 'error',
      });
      return { status: response.status, body: await response.json().catch(() => undefined) };
    } catch { return { status: null }; }
  }

  async function flush() {
    if (!allowed()) return;
    if (sending) { drainAfterSend = true; return; }
    sending = true;
    try {
      const hold = Number(storage.getItem(prefix + 'retryAt')) - Date.now();
      if (hold > 0) { schedule(hold); return; }
      let chunkSize = limits.events;
      while (allowed()) {
        const pending = load();
        if (!pending.length) { save(pending); break; }
        let batch = pending.slice(0, chunkSize);
        while (batch.length > 1 && new TextEncoder().encode(bodyOf(batch)).length > limits.bytes) batch = batch.slice(0, -1);
        const { status, body } = await post(batch);
        if (!allowed()) break;
        if (status === 413 && batch.length > 1) {
          chunkSize = Math.ceil(batch.length / 2);
          continue;
        }
        const rejected = body?.rejected;
        const validReply = status === 200 && Array.isArray(rejected) &&
          rejected.every(r => r && Number.isInteger(r.i) && r.i >= 0 && r.i < batch.length && typeof r.retry === 'boolean');
        const retry = new Set(validReply ? rejected.filter(r => r.retry).map(r => r.i) : []);
        if (validReply || [400, 403, 404, 405, 413].includes(status)) {
          const gone = new Set(batch.filter((_, i) => !retry.has(i)).map(eventKey));
          save(load().filter(e => !gone.has(eventKey(e))));
          if (!retry.size) continue;
        }
        storage.setItem(prefix + 'retryAt', String(Date.now() + limits.retry));
        schedule(limits.retry);
        break;
      }
    } catch { disabled = true; }
    finally {
      sending = false;
      if (drainAfterSend) { drainAfterSend = false; void flush(); }
    }
  }

  function add(kind, linkId) {
    if (!allowed()) return;
    const event = sanitize({ kind, ts: Date.now(), device: device.id, session, seq, payload: { link_id: linkId } });
    if (!event) return;
    try {
      save([...load(), event]);
      seq++;
      schedule();
    } catch { disabled = true; }
  }

  add('page_open');
  window.ProfileHub = { click: id => add('link_click', id) };
  document.addEventListener('visibilitychange', () => { if (document.hidden) void flush(); });
  window.addEventListener('pagehide', () => void flush());
  window.addEventListener('pageshow', event => { if (event.persisted) void flush(); });
})();
