(() => {
  const key = 'ohhorae.profile.language';
  const preferred = navigator.languages?.[0] ?? navigator.language ?? '';
  const detect = /^ko(?:-|$)/i.test(preferred) ? 'ko' : 'en';
  let language = detect;
  try {
    const saved = localStorage.getItem(key);
    if (saved === 'ko' || saved === 'en') language = saved;
  } catch {
    // The selector remains usable for this page when storage is unavailable.
  }

  const originals = new WeakMap();
  const t = (ko, en) => language === 'ko' ? ko : en;
  const names = {
    'lt-648541970': ['Daydream Corp Intranet', 'This site is based on the web novel by Baek Deok-su on KakaoPage.'],
    'lt-648541969': ['Bureau of Supernatural Disaster', 'An internal system for bureau agents. Based on the web novel by Baek Deok-su on KakaoPage.'],
    'lt-648541968': ['Hannat Station', 'May peace find them · A non-profit fan game'],
    'lt-648541967': [null, 'Welcome to the ■■ Toy Shop :D Tell us about the child who’ll receive the gift! An unofficial fan creation.'],
    'lt-648541966': ['Fox Garden', 'Grow plants in the fox’s garden just outside the counseling room window.'],
    'lt-649225579': [null, 'You’ve entered Director Ho’s office. Find the clues and get out before he returns.'],
    'lt-648543109': ['Jeongdo Law Firm', 'A fan-made 3D scrolling website that starts in the lobby of Jeongdo Law Firm.'],
  };

  function apply() {
    document.documentElement.lang = language;
    const attributes = {
      'data-en': 'textContent',
      'data-en-label': 'aria-label',
      'data-en-alt': 'alt',
      'data-en-content': 'content',
    };
    for (const [marker, target] of Object.entries(attributes)) {
      for (const el of document.querySelectorAll(`[${marker}]`)) {
        const values = originals.get(el) || {};
        const text = target === 'textContent';
        if (!(target in values)) values[target] = text ? el.textContent : el.getAttribute(target);
        originals.set(el, values);
        const value = t(values[target], el.getAttribute(marker));
        if (text) el.textContent = value;
        else el.setAttribute(target, value);
      }
    }
    const select = document.querySelector('#language');
    if (select) select.value = language;
  }

  window.ProfileLocale = {
    get language() { return language; },
    t,
    gameTitle: game => t(game.title, names[game.id]?.[0] || game.title),
    gameDescription: game => t(game.description, names[game.id]?.[1] || game.description),
    init(onChange) {
      apply();
      document.querySelector('#language')?.addEventListener('change', event => {
        language = event.currentTarget.value;
        try { localStorage.setItem(key, language); } catch { /* Current page still switches. */ }
        apply();
        onChange();
      });
    },
  };
})();
