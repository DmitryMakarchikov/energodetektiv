/* Рейтинг: профили этого ПК + доска класса с API (если онлайн). */
(function (ED) {
  const { el } = ED.u;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function kicker() {
    if (ED.v2) ED.v2._kicker = 'ЭС-02 · Район';
  }

  function localPeople() {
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
    return rows;
  }

  function mergeBoard(local, remote) {
    const by = new Map();
    local.forEach((r) => by.set(`L:${r.name}`, r));
    (remote || []).forEach((s) => {
      const name = (s.name || 'Без имени').trim();
      const key = `R:${s.clientId || name}`;
      by.set(key, {
        name,
        xp: Number(s.xp) || 0,
        stars: Number(s.stars) || 0,
        you: false,
        note: 'класс',
      });
    });
    const you = local.find((r) => r.you);
    if (you) {
      for (const r of by.values()) {
        if (r.note === 'класс' && r.name === you.name) r.you = true;
      }
    }
    return [...by.values()].sort((a, b) => b.xp - a.xp || String(a.name).localeCompare(b.name, 'ru'));
  }

  function podium(rows) {
    const top = rows.slice(0, 3);
    while (top.length < 3) top.push({ name: 'Место свободно', xp: 0, note: '—', empty: true });
    const order = [top[1], top[0], top[2]];
    const places = ['2', '1', '3'];
    return `<div class="v2-podium">${order.map((p, i) => `<div class="v2-pod${i === 1 ? ' first' : ''}"><small>${places[i]} место</small><strong>${esc(p.name)}</strong><b>${Math.round(p.xp)} XP</b></div>`).join('')}</div>`;
  }

  function paint(rows, online, code) {
    const list = rows.map((p, i) => `<div class="v2-row ${p.you ? 'is-on' : ''}"><div class="meta"><strong>${i + 1}. ${esc(p.name)}${p.you ? ' · ты' : ''}</strong><span>${esc(p.note)}${p.stars ? ` · ★ ${p.stars}` : ''}</span></div><b>${Math.round(p.xp)} XP</b></div>`).join('');
    const you = rows.find((p) => p.you);
    const status = online
      ? `Класс ${esc(code || '—')} · синхронизация с сервером`
      : 'Офлайн · только этот компьютер (localStorage)';
    ED.v2.openShell('Рейтинг района', `
      <p class="v2-kicker">Кибер-роща · доска агентства</p>
      <div class="v2-layout">
        <div class="v2-panel">
          <h3>Пьедестал</h3>
          ${podium(rows)}
          <div class="v2-stat"><span>Твой опыт</span><b>${you ? Math.round(you.xp) : 0} XP</b></div>
          <div class="v2-stat"><span>Канал</span><b>${online ? 'онлайн' : 'локально'}</b></div>
          <div class="v2-iskra">${ED.art.iskraFace()}<p>Искра: ${online ? 'опыт уходит в классный рейтинг. Код класса — у педагога.' : 'без сети опыт остаётся на этом устройстве. Как появится сервер — подтянется сам.'}</p></div>
        </div>
        <div class="v2-panel">
          <h3>Полная доска</h3>
          <p class="v2-lead">${status}</p>
          ${list || '<p class="v2-note">Пока нет сохранений — начни дело, и опыт появится здесь.</p>'}
        </div>
      </div>`, {
      foot: [el('button', { type: 'button', class: 'btn btn-primary', text: 'К карте', onclick: () => ED.v2.closeShell() })],
    });
  }

  async function open() {
    kicker();
    const local = localPeople();
    let online = false;
    let code = '';
    let remote = [];
    try {
      if (ED.api) {
        await ED.api.health();
        if (ED.api.online) {
          if (!ED.api.classCode()) await ED.api.ensureClass();
          await ED.api.pushProgress();
          remote = await ED.api.leaderboard();
          code = ED.api.classCode();
          online = true;
        }
      }
    } catch (e) { online = false; }
    const legends = (!online && ED.v2data && ED.v2data.ranks) || [];
    const withLegends = local.slice();
    legends.forEach((r) => withLegends.push({ name: r.name, xp: r.xp, stars: 0, legend: true, you: false, note: r.note || 'учебный ориентир' }));
    const rows = online ? mergeBoard(local, remote) : withLegends.sort((a, b) => b.xp - a.xp || String(a.name).localeCompare(b.name, 'ru'));
    paint(rows, online, code);
  }

  if (ED.v2 && ED.v2.register) ED.v2.register('leaderboard', { id: 'leaderboard', open });
})(window.ED);
