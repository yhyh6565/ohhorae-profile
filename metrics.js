(() => {
  const data = window.PROFILE_DATA;
  const metrics = window.ProfileMetrics;
  const links = [...data.games.map(g => ({ id:g.id, title:g.title })), ...data.profile.socials.map(s => ({ id:s.id, title:s.name }))];
  function render() {
    const events = metrics.read();
    const summary = metrics.summarize(events);
    const container = document.querySelector('#summary'); container.replaceChildren();
    for (const [label,value] of [['프로필 조회',summary.pageViews],['링크 클릭',summary.clicks],['저장 이벤트',summary.count]]) {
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
    document.querySelector('#period').textContent = events.length ? `보관 기간: ${new Date(events[0].at).toLocaleString('ko-KR')}부터 ${new Date(events.at(-1).at).toLocaleString('ko-KR')}까지` : '아직 기록이 없습니다. 프로필을 열고 게임을 눌러 보세요.';
    const note = document.querySelector('#storage-note'); note.hidden = metrics.storageAvailable(); note.textContent = '브라우저 저장이 제한되어 이전 화면의 통계를 읽을 수 없습니다.';
  }
  document.querySelector('#refresh').addEventListener('click', render);
  window.addEventListener('storage', render);
  document.querySelector('#export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ localPrototype:true, exportedAt:new Date().toISOString(), events:metrics.read(), summary:metrics.summarize() },null,2)], { type:'application/json' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'ohhorae-local-metrics.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  render();
})();
