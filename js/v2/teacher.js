/* панель педагога 2.0: код класса, пакеты, ученики и кольцо вердиктов. Офлайн + класс через API. */
(function () {
  const ED = window.ED || {};
  const $ = (s) => document.querySelector(s);
  const KEY = 'energodetektiv-save-v1';
  const PKEY = 'energodetektiv-profiles-v1';
  const CODE = 'energodetektiv-class-code-v1';
  const CASES = ['apartment', 'college', 'city'];
  const EVENTS = ['water', 'earth', 'car'];

  const esc = (s) => {
    if (ED.v2 && ED.v2.esc) return ED.v2.esc(s);
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  };

  const nameKey = (s) => String((s && s.name) || '').trim().toLowerCase().replace(/\s+/g, ' ');

  function makeCode() {
    const letters = 'АБВГДЕ';
    const n = 5 + Math.floor(Math.random() * 6);
    const L = letters[Math.floor(Math.random() * letters.length)];
    const num = Math.floor(1000 + Math.random() * 9000);
    return `ЭГ-${n}${L}-${num}`;
  }

  function readOne(meta) {
    let d = {};
    try {
      d = JSON.parse(localStorage.getItem(meta.id === 'main' ? KEY : `${KEY}:${meta.id}`) || 'null') || {};
    } catch (e) { d = {}; }
    const name = ((d.settings && d.settings.name) || meta.name || '').trim();
    const cases = d.cases || {};
    const caseDone = CASES.filter((id) => cases[id] && cases[id].done).length;
    const stars = CASES.reduce((a, id) => a + ((cases[id] && cases[id].stars) || 0), 0);
    const events = EVENTS.filter((id) => d.events && d.events[id] && d.events[id].done).length;
    const quiz = d.quiz || {};
    const v2 = d.v2 || {};
    const answers = (v2.verdict && v2.verdict.answers && typeof v2.verdict.answers === 'object') ? v2.verdict.answers : {};
    const verdictN = Object.keys(answers).filter((id) => ED.v2data && ED.v2data.cases.some((c) => c.id === id)).length;
    const links = Array.isArray(v2.links) ? v2.links.length : 0;
    const xp = Number(v2.xp) || 0;
    const real = !!(name || caseDone || stars || events || quiz.pre || quiz.post || verdictN || links || xp);
    let correct = 0;
    if (ED.v2 && ED.v2.breakdown) {
      const b = ED.v2.breakdown(answers);
      correct = b.okFalse + b.okReal;
    }
    return {
      name: name || 'Без имени',
      caseDone,
      stars,
      events,
      answers,
      verdictN,
      correct,
      links,
      xp,
      real,
      demo: false,
    };
  }

  function readStudents() {
    let list = [{ id: 'main', name: '' }];
    try {
      const p = JSON.parse(localStorage.getItem(PKEY) || 'null');
      if (p && Array.isArray(p.list) && p.list.length) list = p.list;
    } catch (e) { /* один профиль */ }
    return list.map(readOne).filter((s) => s.real);
  }

  const DEMO = [
    { name: 'Пример «Север»', caseDone: 2, stars: 5, events: 1, verdictN: 4, correct: 3, links: 2, xp: 128, answers: null, demo: true },
    { name: 'Пример «Юг»', caseDone: 3, stars: 8, events: 2, verdictN: 6, correct: 5, links: 3, xp: 210, answers: null, demo: true },
    { name: 'Пример «Центр»', caseDone: 1, stars: 2, events: 0, verdictN: 2, correct: 1, links: 0, xp: 46, answers: null, demo: true },
    { name: 'Пример «Парк»', caseDone: 3, stars: 7, events: 3, verdictN: 6, correct: 6, links: 3, xp: 248, answers: null, demo: true },
  ];

  function mean(arr, fn) {
    if (!arr.length) return null;
    return arr.reduce((a, s) => a + fn(s), 0) / arr.length;
  }

  function bar(pct) {
    const n = Math.max(0, Math.min(100, Math.round((pct || 0) * 100)));
    return n;
  }

  function renderPacks(students, demo) {
    const root = $('#t2-packs');
    if (!root || !ED.v2data) return;
    const source = demo ? DEMO : students;
    root.innerHTML = ED.v2data.packages.map((pack) => {
      const ratio = mean(source, (s) => {
        if (pack.id === 'cases') return s.caseDone / 3;
        if (pack.id === 'events') return s.events / 3;
        if (pack.id === 'verdict') return s.verdictN / 6;
        return Math.min(1, s.links / 3);
      }) || 0;
      const n = bar(ratio);
      return `<li class="t2-pack${demo ? ' is-demo' : ''}">
        <div class="t2-pack-top"><b>${esc(pack.title)}</b><span>${n}%</span></div>
        <div class="t2-bar" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${n}" aria-label="${esc(pack.title)}"><i style="width:${n}%"></i></div>
        <small>${esc(pack.text)}</small>
      </li>`;
    }).join('');
  }

  function classBreakdown(students) {
    const sum = { okFalse: 0, okReal: 0, bad: 0 };
    if (!ED.v2 || !ED.v2.breakdown) return sum;
    students.forEach((s) => {
      const b = ED.v2.breakdown(s.answers || {});
      sum.okFalse += b.okFalse;
      sum.okReal += b.okReal;
      sum.bad += b.bad;
    });
    return sum;
  }

  function donut(parts, demo) {
    const root = $('#t2-ring');
    const note = $('#t2-ring-note');
    if (!root) return;
    const total = parts.okFalse + parts.okReal + parts.bad;
    if (!total) {
      root.innerHTML = `<div class="t2-donut is-empty"><span><b>—</b><small>нет данных</small></span></div>
        <ul class="t2-legend">
          <li><i class="lg-ok"></i> Ложные тревоги распознаны</li>
          <li><i class="lg-real"></i> Настоящие потери найдены</li>
          <li><i class="lg-bad"></i> Ошибки</li>
        </ul>`;
      if (note) note.textContent = 'Вердиктов на этом компьютере ещё нет. Откройте проверку улик из арсенала на карте — кольцо заполнится само.';
      return;
    }
    const acc = Math.round(((parts.okFalse + parts.okReal) / total) * 100);
    const stops = [
      ['#7CFF9A', parts.okFalse],
      ['#FF9F43', parts.okReal],
      ['#ff6b84', parts.bad],
    ];
    let at = 0;
    const grad = stops.map(([color, n]) => {
      const start = (at / total) * 100;
      at += n;
      const end = (at / total) * 100;
      return `${color} ${start.toFixed(2)}% ${end.toFixed(2)}%`;
    }).join(', ');
    root.innerHTML = `<div class="t2-donut" style="background:conic-gradient(${grad})"><span><b>${acc}%</b><small>точность</small></span></div>
      <ul class="t2-legend">
        <li><i class="lg-ok"></i> Ложные распознаны · ${parts.okFalse}</li>
        <li><i class="lg-real"></i> Потери найдены · ${parts.okReal}</li>
        <li><i class="lg-bad"></i> Ошибки · ${parts.bad}</li>
      </ul>`;
    if (note) {
      note.textContent = demo
        ? 'Кольцо и таблица — учебный пример. Как только на компьютере появится детектив с именем или прогрессом, цифры станут его.'
        : `Собрано ${total} ${total === 1 ? 'вердикт' : 'вердиктов'} с профилей этого компьютера. Кольцо считает только локальные вердикты.`;
    }
  }

  function remoteRow(s) {
    return {
      name: (s.name || 'Без имени').trim(),
      caseDone: Number(s.caseDone) || 0,
      stars: Number(s.stars) || 0,
      events: Number(s.events) || 0,
      verdictN: Number(s.verdictN) || 0,
      correct: 0,
      links: Number(s.links) || 0,
      xp: Number(s.xp) || 0,
      answers: {},
      real: true,
      demo: false,
      remote: true,
    };
  }

  function mergeClass(local, remote) {
    const map = new Map();
    const put = (s, fromRemote) => {
      const k = nameKey(s) || `${fromRemote ? 'R' : 'L'}:${s.clientId || s.name || map.size}`;
      const prev = map.get(k);
      if (!prev) {
        map.set(k, Object.assign({}, s, { local: !fromRemote, remote: !!fromRemote }));
        return;
      }
      map.set(k, {
        name: prev.name || s.name,
        caseDone: Math.max(prev.caseDone || 0, s.caseDone || 0),
        stars: Math.max(prev.stars || 0, s.stars || 0),
        events: Math.max(prev.events || 0, s.events || 0),
        verdictN: Math.max(prev.verdictN || 0, s.verdictN || 0),
        correct: Math.max(prev.correct || 0, s.correct || 0),
        links: Math.max(prev.links || 0, s.links || 0),
        xp: Math.max(prev.xp || 0, s.xp || 0),
        answers: (prev.answers && Object.keys(prev.answers).length) ? prev.answers : (s.answers || {}),
        real: true,
        demo: false,
        local: !!(prev.local || !fromRemote),
        remote: !!(prev.remote || fromRemote),
      });
    };
    (local || []).forEach((s) => put(s, false));
    (remote || []).forEach((s) => put(remoteRow(s), true));
    return [...map.values()];
  }

  function setChannelUi(online, n) {
    const kicker = document.querySelector('#t2 .t2-kicker');
    const lead = document.querySelector('#t2 .t2-lead');
    if (kicker) kicker.textContent = online ? 'Панель педагога · класс онлайн' : 'Панель педагога · офлайн';
    if (lead) {
      lead.textContent = online
        ? `Код класса синхронизирован с сервером. В рейтинге класса: ${n}. Кольцо вердиктов — только с профилей этого компьютера.`
        : 'Код класса, пакеты сценариев и вердикты учеников с этого компьютера. Без сети данные не уходят на сервер.';
    }
  }

  async function fetchClassBoard(code) {
    if (!ED.api) return [];
    const c = String(code || '').trim();
    if (!c) return [];
    try {
      await ED.api.health();
      if (!ED.api.online) return [];
      if (ED.api.setClassCode) ED.api.setClassCode(c);
      await ED.api.ensureClass(c);
      const data = await ED.api.loadClass(c);
      const list = (data && data.students) || [];
      return list.filter((s) => {
        const name = String(s.name || '').trim();
        return (name && name !== 'Без имени')
          || Number(s.xp) || Number(s.stars) || Number(s.caseDone)
          || Number(s.events) || Number(s.verdictN) || Number(s.links);
      });
    } catch (e) {
      return [];
    }
  }

  function renderTable(students, demo, { online = false, remoteN = 0 } = {}) {
    const body = document.querySelector('#t2-table tbody');
    const note = $('#t2-students-note');
    if (!body) return;
    const rows = demo ? DEMO : students.slice().sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name, 'ru'));
    body.innerHTML = rows.map((s) => {
      const acc = s.verdictN && s.correct ? `${Math.round((s.correct / s.verdictN) * 100)}%` : '—';
      const accCls = !s.verdictN || !s.correct ? '' : (s.correct / s.verdictN >= 0.7 ? 'is-good' : 'is-mid');
      return `<tr class="${s.demo ? 'is-demo' : ''}">
        <td>${esc(s.name)}${s.demo ? '<i class="tag">пример</i>' : ''}${s.remote && !s.local ? '<i class="tag">сервер</i>' : ''}</td>
        <td>${s.caseDone}/3</td>
        <td>${s.stars}</td>
        <td>${s.events}/3</td>
        <td>${s.verdictN}/6</td>
        <td class="${accCls}">${acc}</td>
        <td>${s.xp}</td>
        <td>${s.links}</td>
      </tr>`;
    }).join('');
    if (note) {
      if (demo) note.textContent = 'На этом компьютере пока нет детективов с именем или прогрессом. Ниже — как таблица будет выглядеть.';
      else if (online && remoteN) {
        const localN = students.filter((s) => s.local).length;
        note.textContent = `Класс на сервере: ${remoteN} · локально на ПК: ${localN}. Одинаковые имена сведены в одну строку.`;
      } else if (online) note.textContent = 'Класс на сервере пока пуст. Как только детективы зайдут с этим кодом — они появятся здесь.';
      else note.textContent = `Профили этого компьютера: ${students.length}. Пустой детектив без имени в сводку не попадает.`;
    }
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => legacyCopy(text));
    }
    legacyCopy(text);
    return Promise.resolve();
  }

  function legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-999px';
    document.body.append(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* браузер не дал */ }
    ta.remove();
  }

  function bindCode() {
    const input = $('#t2-code');
    const msg = $('#t2-code-msg');
    if (!input) return;
    let code = '';
    try { code = localStorage.getItem(CODE) || ''; } catch (e) { code = ''; }
    if (!code) {
      code = makeCode();
      try { localStorage.setItem(CODE, code); } catch (e) { /* только на экране */ }
    }
    input.value = code;
    const say = (t) => { if (msg) msg.textContent = t; };
    input.addEventListener('change', () => {
      const next = input.value.trim().slice(0, 16) || makeCode();
      input.value = next;
      try { localStorage.setItem(CODE, next); } catch (e) { /* без хранилища */ }
      try { if (ED.api && ED.api.setClassCode) ED.api.setClassCode(next); } catch (e) { /* офлайн */ }
      render().then(() => say(ED.api && ED.api.online ? 'Код привязан к классу на сервере.' : 'Код сохранён на этом компьютере.'));
    });
    const copy = $('#t2-copy');
    const fresh = $('#t2-newcode');
    if (copy) {
      copy.addEventListener('click', () => {
        copyText(input.value).then(() => say('Код скопирован.')).catch(() => say('Скопируйте код вручную.'));
      });
    }
    if (fresh) {
      fresh.addEventListener('click', () => {
        const next = makeCode();
        input.value = next;
        try { localStorage.setItem(CODE, next); } catch (e) { /* экран */ }
        try { if (ED.api && ED.api.setClassCode) ED.api.setClassCode(next); } catch (e) { /* офлайн */ }
        render().then(() => say('Новый код класса. Старые ученики на сервере останутся по старому коду.'));
      });
    }
  }

  async function render() {
    if (!$('#t2')) return;
    const local = readStudents();
    const code = ($('#t2-code') && $('#t2-code').value.trim()) || '';
    const remote = await fetchClassBoard(code);
    const online = !!(ED.api && ED.api.online);
    const students = mergeClass(local, remote);
    const demo = !online && !students.length;
    const flag = $('#t2-mode');
    if (flag) {
      flag.textContent = online
        ? (students.length ? 'класс онлайн' : 'класс онлайн · пока пусто')
        : (demo ? 'пример класса' : 'данные компьютера');
    }
    setChannelUi(online, remote.length);
    renderPacks(students, demo);
    if (demo) donut({ okFalse: 8, okReal: 7, bad: 3 }, true);
    else donut(classBreakdown(local), false);
    renderTable(students, demo, { online, remoteN: remote.length });
  }

  bindCode();
  render();
})();
