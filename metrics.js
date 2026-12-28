(() => {
  const data = window.PROFILE_DATA;
  const metrics = window.ProfileMetrics;
  const locale = window.ProfileLocale;
  const { t } = locale;
  function render() {
    const links = [...data.games.map(game => ({ id:game.id, title:locale.gameTitle(game) })), ...data.profile.socials.map(s => ({ id:s.id, title:s.name }))];
    const events = metrics.read();
    const summary = metrics.summarize(events);
    const container = document.querySelector('#summary'); container.replaceChildren();
    for (const [label,value] of [[t('프로필 조회', 'Profile views'),summary.pageViews],[t('링크 클릭', 'Link clicks'),summary.clicks],[t('저장 이벤트', 'Stored events'),summary.count]]) {
      const p = document.createElement('div'); const strong = document.createElement('strong'); strong.textContent = value; p.append(strong, label); container.append(p);
    }
    const rows = document.querySelector('#rows'); rows.replaceChildren();
    for (const link of links) {
      const r = summary.rows[link.id] || { views:0, clicks:0, ctr:null };
      const row = document.createElement('tr'); row.dataset.linkId = link.id;
      const name = document.createElement('td'); name.textContent = link.title;
      const id = document.createElement('small'); id.textContent = link.id; name.append(id); row.append(name);
      for (const value of [r.views, r.clicks, r.ctr === null ? '—' : `${r.ctr.toFixed(1)}%`]) { const td = document.createElement('td'); td.textContent = value; row.append(td); }
      rows.append(row);
    }
    const date = at => new Date(at).toLocaleString(locale.language);
    const first = events[0], last = events.at(-1);
    document.querySelector('#period').textContent = first
      ? t(`보관 기간: ${date(first.at)}부터 ${date(last.at)}까지`, `Recorded from ${date(first.at)} to ${date(last.at)}`)
      : t('아직 기록이 없습니다. 프로필을 열고 게임을 눌러 보세요.', 'No activity yet. Open the profile and try a game link.');
    const note = document.querySelector('#storage-note'); note.hidden = metrics.storageAvailable(); note.textContent = t('브라우저 저장이 제한되어 이전 화면의 통계를 읽을 수 없습니다.', 'Storage is blocked. Previous stats are unavailable.');
  }
  document.querySelector('#refresh').addEventListener('click', render);
  window.addEventListener('storage', render);
  document.querySelector('#export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ localPrototype:true, exportedAt:new Date().toISOString(), events:metrics.read(), summary:metrics.summarize() },null,2)], { type:'application/json' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'ohhorae-local-metrics.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  locale.init(render);
  render();
})();
