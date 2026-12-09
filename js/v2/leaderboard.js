/* Прототип · полевое досье: детективы этого компьютера и ориентиры района */
(function (ED) {
  const { el } = ED.u;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function kicker() {
    if (ED.v2) ED.v2._kicker = 'ЭС-02 · Район · ПРОТОТИП';
  }

  function people() {
    const rows = [];
    try {
      (ED.store.profiles.list() || []).forEach((p) => {
        const d = p.data || {};
        const name = ((d.settings && d.settings.name) || p.name || '').trim() || 'Без имени';
        const xp = (d.v2 && Number(d.v2.xp)) || 0;
        const stars = (ED.caseOrder || []).reduce((a, id) => a + ((((d.cases || {})[id] || {}).stars) || 0), 0);
        rows.push({ name, xp, stars, you: !!p.current, legend: false, note: 'этот компьютер' });
      });
    } catch (e) { /* нет профилей */ }
    const legends = (ED.v2data && ED.v2data.ranks) || [];
    legends.forEach((r) => rows.push({ name: r.name, xp: r.xp, stars: 0, legend: true, you: false, note: r.note || 'учебный ориентир' }));
    return rows.sort((a, b) => b.xp - a.xp || String(a.name).localeCompare(b.name, 'ru'));
  }

  function podium(rows) {
    const top = rows.slice(0, 3);
    while (top.length < 3) top.push({ name: 'Место свободно', xp: 0, note: 'этот компьютер', empty: true });
    const order = [top[1], top[0], top[2]];
    const places = ['2', '1', '3'];
    return `<div class="v2-podium">${order.map((p, i) => `<div class="v2-pod${i === 1 ? ' first' : ''}"><small>${places[i]} место</small><strong>${esc(p.name)}</strong><b>${Math.round(p.xp)} XP</b></div>`).join('')}</div>`;
  }

  function open() {
    kicker();
    const rows = people();
    const list = rows.map((p, i) => `<div class="v2-row ${p.you ? 'is-on' : ''}"><div class="meta"><strong>${i + 1}. ${esc(p.name)}${p.you ? ' · ты' : ''}</strong><span>${esc(p.note)}${p.stars ? ` · ★ ${p.stars}` : ''}</span></div><b>${Math.round(p.xp)} XP</b></div>`).join('');
    const you = rows.find((p) => p.you);
    ED.v2.openShell('Рейтинг района', `
      <p class="v2-kicker">Кибер-роща · полевое досье · доска агентства</p>
      <div class="v2-layout">
        <div class="v2-panel">
          <h3>Пьедестал</h3>
          ${podium(rows)}
          <div class="v2-stat"><span>Твой опыт</span><b>${you ? Math.round(you.xp) : 0} XP</b></div>
          <div class="v2-lock">Межшкольный канал не подключён. Живые места — только детективы этого компьютера. Строки «учебный ориентир» заданы в игре, это не чужие результаты.</div>
          <div class="v2-iskra">${ED.art.iskraFace()}<p>Искра: копи опыт в делах и арсенале на карте — строка с «ты» поднимется сама. Сервера пока нет, всё остаётся на этом устройстве.</p></div>
        </div>
        <div class="v2-panel">
          <h3>Полная доска</h3>
          ${list || '<p class="v2-note">Пока нет сохранений — начни дело, и опыт появится здесь.</p>'}
          <p class="v2-formula">XP копится в профиле детектива на этом устройстве и никуда не отправляется.</p>
        </div>
      </div>`, {
      foot: [el('button', { type: 'button', class: 'btn btn-primary', text: 'К карте', onclick: () => ED.v2.closeShell() })],
    });
  }

  if (ED.v2 && ED.v2.register) ED.v2.register('leaderboard', { id: 'leaderboard', open });
})(window.ED);