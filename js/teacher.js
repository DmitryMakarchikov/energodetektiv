/* журнал класса для педагога: профили этого компьютера + CSV-файлы учеников, всё без интернета */
(function () {
  const $ = (s) => document.querySelector(s);
  const KEY = 'energodetektiv-save-v1';
  const PKEY = 'energodetektiv-profiles-v1';
  const CASES = ['apartment', 'college', 'city'];
  const EVENTS = ['water', 'earth', 'car'];
  const TOPICS = ['Режим ожидания', 'Лампы и люмены', 'Чайник', 'Тепло и батареи', 'Проветривание', 'Безопасность и расписание', 'Уличное освещение'];
  const people = new Map();   /* ключ — имя в нижнем регистре */

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt1 = (n) => (Number.isFinite(n) ? n.toFixed(1).replace('.', ',') : '—');
  const keyOf = (name) => (name || '').trim().toLowerCase().replace(/\s+/g, ' ') || `без имени ${people.size + 1}`;

  function person(name) {
    const k = keyOf(name);
    if (!people.has(k)) people.set(k, { name: (name || '').trim() || 'Без имени', pre: null, post: null, cases: null, stars: null, events: null, src: new Set() });
    return people.get(k);
  }

  /* 1. детективы этого компьютера */
  function readLocal() {
    let list = [];
    try {
      const p = JSON.parse(localStorage.getItem(PKEY) || 'null');
      list = p && Array.isArray(p.list) ? p.list : [{ id: 'main', name: '' }];
    } catch (e) { list = [{ id: 'main', name: '' }]; }
    let found = 0;
    list.forEach((p) => {
      let d = null;
      try { d = JSON.parse(localStorage.getItem(p.id === 'main' ? KEY : `${KEY}:${p.id}`) || 'null'); } catch (e) { d = null; }
      if (!d) return;
      const name = (d.settings && d.settings.name) || p.name;
      const cases = d.cases || {};
      const quiz = d.quiz || {};
      const used = Object.keys(cases).length || quiz.pre || quiz.post;
      if (!used) return;
      found++;
      const me = person(name);
      me.src.add('этот компьютер');
      me.cases = CASES.filter((id) => cases[id] && cases[id].done).length;
      me.stars = CASES.reduce((a, id) => a + ((cases[id] && cases[id].stars) || 0), 0);
      me.events = EVENTS.filter((id) => d.events && d.events[id] && d.events[id].done).length;
      if (quiz.pre) me.pre = { score: quiz.pre.score, max: quiz.pre.max, answers: quiz.pre.answers || [] };
      if (quiz.post) me.post = { score: quiz.post.score, max: quiz.post.max, answers: quiz.post.answers || [] };
    });
    return found;
  }

  /* 2. файлы CSV, которые ученики скачали из игры */
  function readCsv(text, fileName) {
    const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
    if (!lines.length || !/^Имя;Тест/.test(lines[0])) return 0;
    let n = 0;
    lines.slice(1).forEach((line) => {
      const c = line.split(';');
      if (c.length < 5) return;
      const name = c[0].trim() || `Без имени (${fileName})`;
      const res = { score: Number(c[3]), max: Number(c[4]), answers: c.slice(5).map(Number) };
      if (!Number.isFinite(res.score)) return;
      const me = person(name);
      me.src.add('файл');
      if (/до/.test(c[1])) me.pre = res;
      else if (/после/.test(c[1])) me.post = res;
      n++;
    });
    return n;
  }

  /* сводка */
  function render() {
    const all = [...people.values()].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    $('#j-empty').hidden = all.length > 0;
    $('#j-result').hidden = all.length === 0;
    if (!all.length) return;
    const both = all.filter((p) => p.pre && p.post);
    const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : NaN);
    const preAvg = avg(all.filter((p) => p.pre).map((p) => p.pre.score));
    const postAvg = avg(all.filter((p) => p.post).map((p) => p.post.score));
    const growth = avg(both.map((p) => p.post.score - p.pre.score));
    const grew = both.filter((p) => p.post.score > p.pre.score).length;
    const anyRes = all.map((p) => p.pre || p.post).find(Boolean);
    const max = anyRes && anyRes.max ? anyRes.max : 7;
    $('#j-stats').innerHTML = [
      ['Участников', all.length],
      ['Средний балл до игры', `${fmt1(preAvg)} из ${max}`],
      ['Средний балл после', `${fmt1(postAvg)} из ${max}`],
      ['Средний прирост', both.length ? `${growth >= 0 ? '+' : ''}${fmt1(growth)}` : '—'],
      ['Результат вырос', both.length ? `у ${grew} из ${both.length}` : '—'],
    ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');

    /* какие темы усвоены: доля верных ответов до и после */
    const share = (kind, i) => {
      const arr = all.filter((p) => p[kind] && p[kind].answers.length > i).map((p) => p[kind].answers[i]);
      return arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length) * 100 : null;
    };
    $('#j-topics').innerHTML = TOPICS.map((t, i) => {
      const a = share('pre', i);
      const b = share('post', i);
      return `<li><span>${i + 1}. ${t}</span>
          <div class="j-bars">
            <i class="pre" style="width:${a == null ? 0 : a.toFixed(0)}%"></i><b>${a == null ? '—' : `${a.toFixed(0)} %`}</b>
            <i class="post" style="width:${b == null ? 0 : b.toFixed(0)}%"></i><b>${b == null ? '—' : `${b.toFixed(0)} %`}</b>
          </div></li>`;
    }).join('');

    $('#j-table tbody').innerHTML = all.map((p, i) => {
      const d = p.pre && p.post ? p.post.score - p.pre.score : null;
      return `<tr><td>${i + 1}</td><td>${esc(p.name)}</td><td>${p.pre ? p.pre.score : '—'}</td><td>${p.post ? p.post.score : '—'}</td>
        <td class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d == null ? '—' : `${d > 0 ? '+' : ''}${d}`}</td>
        <td>${p.cases == null ? '—' : `${p.cases}/3`}</td><td>${p.stars == null ? '—' : `${p.stars}/9`}</td><td>${p.events == null ? '—' : `${p.events}/3`}</td>
        <td>${[...p.src].join(', ')}</td></tr>`;
    }).join('');
  }

  /* выгрузка сводки */
  function download() {
    const rows = [['Имя', 'Тест до', 'Тест после', 'Прирост', 'Дела', 'Звёзды', 'Акции', 'Источник'].join(';')];
    [...people.values()].forEach((p) => {
      const d = p.pre && p.post ? p.post.score - p.pre.score : '';
      rows.push([p.name.replace(/;/g, ','), p.pre ? p.pre.score : '', p.post ? p.post.score : '', d, p.cases ?? '', p.stars ?? '', p.events ?? '', [...p.src].join(', ')].join(';'));
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([`﻿${rows.join('\r\n')}`], { type: 'text/csv;charset=utf-8' }));
    a.download = 'energodetektiv-zhurnal-klassa.csv';
    document.body.append(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function addFiles(files) {
    const list = [...files].filter((f) => /\.csv$/i.test(f.name));
    if (!list.length) { $('#j-msg').textContent = 'Нужны файлы .csv, скачанные из игры (кнопка «Скачать результаты» в тесте).'; return; }
    Promise.all(list.map((f) => f.text().then((t) => readCsv(t, f.name)))).then((counts) => {
      const n = counts.reduce((a, b) => a + b, 0);
      $('#j-msg').textContent = `Добавлено файлов: ${list.length}, строк с результатами: ${n}.`;
      render();
    });
  }

  function init() {
    const local = readLocal();
    $('#j-local').textContent = local
      ? `На этом компьютере найдено детективов с результатами: ${local}.`
      : 'На этом компьютере пока никто не играл — добавьте CSV-файлы учеников.';
    render();
    $('#j-files').addEventListener('change', (e) => addFiles(e.target.files));
    const drop = $('#j-drop');
    ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
    ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, () => drop.classList.remove('is-over')));
    drop.addEventListener('drop', (e) => { e.preventDefault(); addFiles(e.dataTransfer.files); });
    $('#j-csv').addEventListener('click', download);
    $('#j-print').addEventListener('click', () => { document.body.classList.add('print-journal'); window.print(); document.body.classList.remove('print-journal'); });
  }

  /* для проверки и тестов */
  window.EDJournal = { readCsv, render, people };
  init();
})();
