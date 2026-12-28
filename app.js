(() => {
  const data = window.PROFILE_DATA;
  const locale = window.ProfileLocale;
  const { t, gameTitle, gameDescription } = locale;
  const analytics = window.ProfileMetrics;
  const $ = selector => document.querySelector(selector);
  const mobile = matchMedia('(max-width:760px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const state = { topic: '전체', selected: data.games[0].id, motionOff: reduced.matches };
  const node = (tag, cls, text) => { const el = document.createElement(tag); if (cls) el.className = cls; if (text !== undefined) el.textContent = text; return el; };
  function outbound(el, item) {
    el.href = item.url;
    el.target = '_blank';
    el.rel = 'noopener noreferrer';
    el.dataset.linkId = item.id;
    el.addEventListener('click', () => analytics.click(item.id));
    el.addEventListener('auxclick', event => { if (event.button === 1) analytics.click(item.id); });
    return el;
  }
  function image(item, cls) {
    const img = node('img', cls);
    img.src = item.image;
    img.alt = cls === 'game-image' ? '' : t(item.og?.['og:image:alt'] || item.title, gameTitle(item));
    img.width = 1200; img.height = 630;
    return img;
  }
  $('#avatar').src = data.profile.avatar;
  const actionLabel = game => ({
    'lt-648541970': t('인트라넷 열기', 'Open intranet'),
    'lt-648541969': t('내부망 열기', 'Open internal portal'),
    'lt-648543109': t('사이트 열기', 'Open website'),
  }[game.id] || t('게임 열기', 'Play game'));
  const details = $('#game-details');
  const topics = ['전체', ...data.topics];
  const topicLabel = topic => t(topic, ({
    '전체': 'All',
    '괴담출근': 'GSGW',
    '변호됨': 'You Have Been Defended',
  })[topic] || topic);
  const newTab = () => t('새 탭', 'new tab');
  function originalCopy(game) {
    const original = node('details', 'original-copy');
    original.append(node('summary', '', t('원본 제목과 설명', 'Original title and description')));
    const text = node('div');
    text.lang = 'ko';
    text.append(node('strong', '', game.title), node('p', 'description', game.description));
    original.append(text);
    return original;
  }
  const unofficialWorks = new Set(['lt-648541970', 'lt-648541969', 'lt-648543109']);
  const unofficialLabel = () => t('비공식 팬 창작', 'Unofficial fan creation');
  function renderRights() {
    const visibleTopics = state.topic === '전체' ? data.topics : [state.topic];
    const notices = visibleTopics.map(locale.rightsNotice).filter(Boolean);
    $('#rights-notice').replaceChildren(...notices.map(text => node('p', '', text)));
  }
  function showDetails(game) {
    $('#detail-title').textContent = gameTitle(game);
    $('#detail-title').lang = gameTitle(game) === game.title ? 'ko' : locale.language;
    $('#detail-description').textContent = gameDescription(game);
    $('#detail-disclaimer').hidden = !unofficialWorks.has(game.id);
    $('#detail-disclaimer').textContent = unofficialLabel();
    $('#detail-original').replaceChildren(originalCopy(game));
    details.showModal();
  }
  function renderProfile() {
    $('#bio').textContent = t(
      '가상의 세계를 직접 경험할 수 있는 게임을 만듭니다.',
      'I make games that let you step into fictional worlds.',
    );
    $('#socials').replaceChildren();
    for (const social of data.profile.socials) {
      const name = social.name === 'Tiktok' ? 'TikTok' : social.name;
      const a = outbound(node('a', '', name), social);
      a.setAttribute('aria-label', `${name} (${newTab()})`);
      a.append(node('span', '', '↗'));
      $('#socials').append(a);
    }
  }
  const filtered = () => data.games.filter(game => state.topic === '전체' || game.topic === state.topic);
  function trackVisible() { analytics.observe(document.querySelectorAll('[data-link-id]')); }
  function renderPreview() {
    const game = data.games.find(g => g.id === state.selected);
    const preview = $('#preview');
    preview.replaceChildren();
    delete preview.dataset.linkId;
    if (!game || mobile.matches) return;
    preview.dataset.linkId = game.id;
    const meta = node('div', 'preview-meta');
    meta.textContent = topicLabel(game.topic);
    const title = node('h3', '', gameTitle(game));
    title.lang = gameTitle(game) === game.title ? 'ko' : locale.language;
    const desc = node('p', 'description', gameDescription(game));
    const play = outbound(node('a', 'play'), game);
    play.setAttribute('aria-label', `${actionLabel(game)}: ${gameTitle(game)} (${newTab()})`);
    play.append(node('span', '', actionLabel(game)), node('span', 'pixel', '↗'));
    preview.append(image(game, 'preview-image'), meta, title, desc);
    if (unofficialWorks.has(game.id)) preview.append(node('p', 'unofficial', unofficialLabel()));
    preview.append(originalCopy(game));
    preview.append(play);
  }
  function renderGames() {
    const games = filtered();
    if (!games.some(g => g.id === state.selected)) state.selected = games[0]?.id;
    $('#result-count').textContent = t(`${state.topic} 작품 ${games.length}개`, `${games.length} ${games.length === 1 ? 'result' : 'results'}`);
    $('#games').replaceChildren();
    for (const game of games) {
      const card = node(mobile.matches ? 'a' : 'button', 'game');
      card.dataset.linkId = game.id;
      if (mobile.matches) {
        outbound(card, game);
      } else {
        card.type = 'button';
        card.setAttribute('aria-pressed', String(state.selected === game.id));
        card.setAttribute('aria-label', t(`${gameTitle(game)} 미리보기`, `Preview ${gameTitle(game)}`));
        card.addEventListener('click', () => select(game.id));
      }
      const copy = node('span', 'game-copy');
      const title = node('span', 'game-title', gameTitle(game));
      title.lang = gameTitle(game) === game.title ? 'ko' : locale.language;
      const text = node('span', 'game-card-text');
      text.append(title);
      if (unofficialWorks.has(game.id)) text.append(node('span', 'unofficial', unofficialLabel()));
      copy.append(text);
      card.append(image(game, 'game-image'), copy);
      if (mobile.matches) {
        card.setAttribute('aria-label', `${gameTitle(game)}, ${actionLabel(game)} (${newTab()})`);
        const arrow = node('span', 'mobile-arrow', '↗');
        arrow.setAttribute('aria-hidden', 'true');
        copy.append(arrow);
        const item = node('div', 'mobile-item');
        const detail = node('button', 'detail-button', t('작품 설명', 'Details'));
        detail.type = 'button';
        detail.setAttribute('aria-label', t(`${gameTitle(game)} 작품 설명`, `Details for ${gameTitle(game)}`));
        detail.setAttribute('aria-haspopup', 'dialog');
        detail.addEventListener('click', () => {
          // WebKit does not focus buttons on touch before opening a dialog.
          detail.focus({ preventScroll: true });
          showDetails(game);
        });
        item.append(card, detail);
        $('#games').append(item);
      } else {
        $('#games').append(card);
      }
    }
    renderPreview();
    renderRights();
    trackVisible();
  }
  function select(id) {
    state.selected = id;
    document.querySelectorAll('button.game').forEach(card => card.setAttribute('aria-pressed', String(card.dataset.linkId === id)));
    renderPreview(); trackVisible();
  }
  for (const topic of topics) {
    const button = node('button', 'filter'); button.type = 'button';
    button.setAttribute('aria-pressed', String(topic === state.topic));
    button.textContent = topicLabel(topic);
    button.addEventListener('click', () => {
      state.topic = topic;
      $('#filters').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      renderGames();
    });
    $('#filters').append(button);
  }
  $('#games').addEventListener('keydown', event => {
    if (mobile.matches || !event.target.matches('button.game')) return;
    const games = filtered();
    const index = games.findIndex(g => g.id === event.target.dataset.linkId);
    const columns = getComputedStyle($('#games')).gridTemplateColumns.split(' ').length;
    const offsets = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns, Home: -index, End: games.length - 1 - index };
    if (event.key in offsets) {
      event.preventDefault();
      const next = games[(index + offsets[event.key] + games.length) % games.length];
      select(next.id);
      $(`button.game[data-link-id="${next.id}"]`).focus();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      select(games[index].id);
      $('.preview .play').click();
    }
  });
  mobile.addEventListener('change', () => {
    if (details.open) details.close();
    renderGames();
  });


  // A low-resolution landscape moves independently of the content and input flow.
  const canvas = $('#world');
  const ctx = canvas.getContext('2d');
  const palette = getComputedStyle(document.documentElement);
  const color = name => palette.getPropertyValue('--' + name).trim();
  const colors = Object.fromEntries(['bg','sky','distant','hill','star'].map(k => [k, color(k)]));
  const point = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let frame = 0;
  function draw() {
    const w = canvas.width, h = canvas.height;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = colors.bg; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = colors.star;
    for (let i = 0; i < 72; i++) {
      const x = (i * 71 + i * i * 9) % w;
      const y = (i * 43 + 31) % Math.max(1, h - 28);
      const dx = Math.round(point.x * (i % 3 + 1));
      const dy = Math.round(point.y * (i % 3 + 1));
      ctx.globalAlpha = i % 3 ? .4 : .7;
      ctx.fillRect(x + dx, y + dy, i % 7 === 0 ? 2 : 1, 1);
      if (i % 7 === 0) ctx.fillRect(x + dx, y - 1 + dy, 1, 3);
    }
    ctx.globalAlpha = 1;
    for (let layer = 0; layer < 3; layer++) {
      ctx.fillStyle = [colors.sky, colors.distant, colors.hill][layer];
      const step = 8;
      for (let x = -16; x < w + 16; x += step) {
        const hill = Math.sin(x * .029 + layer * 2) * 12 + Math.sin(x * .072 + layer) * 5;
        const y = Math.round(h - 30 + layer * 12 + hill + point.y * (layer + 1));
        ctx.fillRect(x + Math.round(point.x * (layer + 2)), y, step, h - y);
      }
    }
  }
  function resize() {
    canvas.width = Math.ceil(innerWidth / 4); canvas.height = Math.ceil(innerHeight / 4);
    draw();
  }
  function step() {
    frame = 0;
    if (state.motionOff || document.hidden) return;
    point.x += (point.targetX - point.x) * .12;
    point.y += (point.targetY - point.y) * .12;
    draw();
    if (Math.abs(point.targetX - point.x) + Math.abs(point.targetY - point.y) > .01) frame = requestAnimationFrame(step);
  }
  function move(event) {
    if (state.motionOff) return;
    point.targetX = (event.clientX / innerWidth - .5) * 2;
    point.targetY = (event.clientY / innerHeight - .5) * 2;
    if (!frame) frame = requestAnimationFrame(step);
  }
  function motionUI() {
    $('#motion').textContent = state.motionOff ? t('배경 움직임 켜기', 'Enable motion') : t('배경 움직임 끄기', 'Disable motion');
    $('#motion').setAttribute('aria-pressed', String(state.motionOff));
    $('#motion').disabled = reduced.matches;
    if (reduced.matches) $('#motion').textContent = t('동작 줄이기 적용 중', 'Reduced motion');
    if (state.motionOff) { cancelAnimationFrame(frame); frame = 0; point.x = point.y = point.targetX = point.targetY = 0; draw(); }
  }
  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('pointerdown', move, { passive: true });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } });
  $('#motion').addEventListener('click', () => { state.motionOff = !state.motionOff; motionUI(); });
  reduced.addEventListener('change', () => { state.motionOff = reduced.matches; motionUI(); });
  function renderLanguage() {
    renderProfile();
    for (const [index, button] of [...$('#filters').children].entries()) {
      const topic = topics[index];
      button.textContent = topicLabel(topic);
      button.lang = locale.language;
      if (topic === '괴담출근') {
        button.title = t('괴담에 떨어져도 출근을 해야 하는구나', 'Got dropped into a ghost story, still gotta work');
        button.setAttribute('aria-label', button.title);
      }
    }
    if (details.open) details.close();
    renderGames();
    motionUI();
    const note = $('#storage-note');
    if (!note.hidden) note.textContent = t('브라우저 저장이 제한되어 통계는 이 화면을 닫을 때까지만 유지됩니다.', 'Storage is blocked. Stats last until you close this page.');
  }
  $('#analytics-info').addEventListener('click', () => {
    $('#analytics-info').focus({ preventScroll: true });
    $('#analytics-privacy').showModal();
  });
  locale.init(renderLanguage);
  analytics.record('page_open');
  renderLanguage();
  resize();
})();
