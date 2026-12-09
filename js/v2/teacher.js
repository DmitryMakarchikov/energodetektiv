/* панель педагога 2.0: код класса, пакеты, ученики и кольцо вердиктов. Только этот компьютер. */
(function () {
  const ED = window.ED || {};
  const $ = (s) => document.querySelector(s);
  const KEY = 'energodetektiv-save-v1';
  const PKEY = 'energodetektiv-profiles-v1';
  const CODE = 'energodetektiv-class-code-v1';
  const CASES = ['apartment', 'college', 'city'];
  const EVENTS = ['water', 'earth', 'car'];

  const esc = (s) => (ED.v2 && ED.v2.esc ? ED.v2.esc(s) : String(s ?? ''));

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
        : `Собрано ${total} ${total === 1 ? 'вердикт' : 'вердиктов'} с профилей этого компьютера. В сеть ничего не уходит.`;
    }
  }

  function renderTable(students, demo) {
    const body = document.querySelector('#t2-table tbody');
    const note = $('#t2-students-note');
    if (!body) return;
    const rows = demo ? DEMO : students.slice().sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name, 'ru'));
    body.innerHTML = rows.map((s) => {
      const acc = s.verdictN ? `${Math.round((s.correct / s.verdictN) * 100)}%` : '—';
      const accCls = !s.verdictN ? '' : (s.correct / s.verdictN >= 0.7 ? 'is-good' : 'is-mid');
      return `<tr class="${s.demo ? 'is-demo' : ''}">
        <td>${esc(s.name)}${s.demo ? '<i class="tag">пример</i>' : ''}</td>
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
      note.textContent = demo
        ? 'На этом компьютере пока нет детективов с именем или прогрессом. Ниже — как таблица будет выглядеть.'
        : `Профили этого компьютера: ${students.length}. Пустой детектив без имени в сводку не попадает.`;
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
      say('Код сохранён на этом компьютере.');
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
        say('Новый код только для этого компьютера. Учеников он не удаляет.');
      });
    }
  }

  function render() {
    if (!$('#t2')) return;
    const students = readStudents();
    const demo = students.length === 0;
    const flag = $('#t2-mode');
    if (flag) flag.textContent = demo ? 'пример класса' : 'данные компьютера';
    renderPacks(students, demo);
    if (demo) donut({ okFalse: 8, okReal: 7, bad: 3 }, true);
    else donut(classBreakdown(students), false);
    renderTable(students, demo);
  }

  bindCode();
  render();
})();
