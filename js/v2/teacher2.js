/* пульт педагога внутри игры: живые профили этого компьютера и переход на полную панель */
(function (ED) {
  const { el } = ED.u;
  const CODE = 'energodetektiv-class-code-v1';
  const CASES = ['apartment', 'college', 'city'];
  const EVENTS = ['water', 'earth', 'car'];

  function classCode() {
    try { return localStorage.getItem(CODE) || 'на панели'; } catch (e) { return 'на панели'; }
  }

  function rowsOf() {
    const list = (ED.store.profiles && ED.store.profiles.list && ED.store.profiles.list()) || [];
    return list.map((p) => {
      const d = p.data || {};
      const name = ((d.settings && d.settings.name) || p.name || '').trim();
      const cases = d.cases || {};
      const done = CASES.filter((id) => cases[id] && cases[id].done).length;
      const events = EVENTS.filter((id) => d.events && d.events[id] && d.events[id].done).length;
      const v2 = d.v2 || {};
      const answers = (v2.verdict && v2.verdict.answers) || {};
      const known = Object.keys(answers).length;
      const xp = Number(v2.xp) || 0;
      const real = !!(name || done || events || known || xp);
      let acc = null;
      if (known && ED.v2 && ED.v2.breakdown) {
        const b = ED.v2.breakdown(answers);
        const good = b.okFalse + b.okReal;
        const total = good + b.bad;
        acc = total ? Math.round((good / total) * 100) : null;
      }
      return { name: name || 'Без имени', done, events, known, acc, xp, real, you: !!p.current };
    }).filter((r) => r.real);
  }

  function open() {
    const people = rowsOf();
    const demo = !people.length;
    const shown = demo
      ? [
        { name: 'Пример «Север»', done: 2, events: 1, known: 4, acc: 75, xp: 128 },
        { name: 'Пример «Юг»', done: 3, events: 2, known: 6, acc: 83, xp: 210 },
      ]
      : people;
    const withAcc = shown.filter((r) => r.acc != null);
    const avg = withAcc.length ? Math.round(withAcc.reduce((a, r) => a + r.acc, 0) / withAcc.length) : null;
    const lines = shown.map((r) => `<div class="v2-row${r.you ? ' is-on' : ''}">
      <div class="meta"><strong>${ED.v2.esc(r.name)}${demo ? ' · пример' : ''}</strong><span>дела ${r.done}/3 · улики ${r.known}/6</span></div>
      <b>${r.acc == null ? '—' : `${r.acc}%`}</b>
    </div>`).join('');
    const packs = (ED.v2data && ED.v2data.packages) || [];
    const packHtml = packs.map((pack) => {
      const ratio = shown.reduce((a, r) => {
        if (pack.id === 'cases') return a + r.done / 3;
        if (pack.id === 'events') return a + (r.events || 0) / 3;
        if (pack.id === 'verdict') return a + r.known / 6;
        return a + Math.min(1, (r.xp > 0 ? 0.5 : 0));
      }, 0) / (shown.length || 1);
      const n = Math.round(ratio * 100);
      return `<div class="v2-row"><div class="meta"><strong>${ED.v2.esc(pack.title)}</strong><span>${ED.v2.esc(pack.text)}</span></div><b>${n}%</b></div>`;
    }).join('');
    ED.v2.openShell('Панель педагога', `
      <div class="v2-layout">
        <div class="v2-panel">
          <h3>Класс на этом компьютере</h3>
          <div class="v2-stat"><span>Код класса</span><b>${ED.v2.esc(classCode())}</b></div>
          <div class="v2-stat"><span>Детективов</span><b>${demo ? 'пример' : people.length}</b></div>
          <div class="v2-stat"><span>Точность вердиктов</span><b>${avg == null ? '—' : `${avg}%`}</b></div>
          <h3 style="margin-top:14px">Пакеты</h3>
          ${packHtml || '<p class="v2-note">Пакеты появятся вместе с данными лаборатории.</p>'}
        </div>
        <div class="v2-panel">
          <h3>${demo ? 'Как будет выглядеть журнал' : 'Детективы'}</h3>
          ${lines}
          <div class="v2-ring" style="--p:${avg == null ? 0 : avg}"></div>
          <div class="v2-ring-label"><b>${avg == null ? '—' : `${avg}%`}</b><span>ложные тревоги</span></div>
          <div class="v2-iskra">${ED.art.iskraFace()}<p>${demo
            ? 'Искра: на этом компьютере ещё нет детективов с именем. Полная таблица, кольцо и код класса — на панели педагога.'
            : 'Искра: кольцо считает только вердикты «потеря или ложная тревога» с этого компьютера.'}</p></div>
        </div>
      </div>`, {
      foot: [
        el('button', { type: 'button', class: 'btn btn-primary', text: 'Полная панель', onclick: () => { window.location.href = 'teacher.html'; } }),
        el('button', { type: 'button', class: 'btn', text: 'Закрыть', onclick: () => ED.v2.closeShell() }),
      ],
    });
    try { ED.ui.speak('Панель педагога. Следи за прогрессом класса и пакетами дел.'); } catch (e) { /* без голоса */ }
  }

  if (ED.v2 && ED.v2.register) ED.v2.register('teacher2', { open });
})(window.ED);
