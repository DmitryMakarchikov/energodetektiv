/* тест знаний до и после игры */
(function (ED) {
  const { $, el, icon } = ED.u;
  const store = () => ED.store.data;
  const Q = {};
  let st = null;

  const KEY = { A: 'pre', B: 'post' };
  const NAME = { A: 'до игры', B: 'после игры' };

  /* какой вариант проходить сейчас */
  Q.next = () => {
    const r = store().quiz || {};
    if (!r.pre) return 'A';
    if (!r.post) return 'B';
    return null;
  };

  Q.open = (variant) => {
    const v = variant || Q.next();
    if (!v) { showSummary(); ED.ui.open('dlg-quiz'); return; }
    st = { v, i: 0, answers: [] };
    renderIntro();
    ED.ui.open('dlg-quiz');
  };

  /* перед тестом — имя, чтобы учитель понял, чей это файл */
  function renderIntro() {
    const count = ED.quizData[st.v].length;
    $('#qz-kicker').textContent = `Тест ${NAME[st.v]} · ${count} ${ED.u.plural(count, ['вопрос', 'вопроса', 'вопросов'])}`;
    $('#qz-title').textContent = st.v === 'A' ? 'Сначала — разминка для ума' : 'Проверим, что ты узнал';
    $('#qz-bar').style.width = '0%';
    $('#qz-body').innerHTML = `
      <p class="qz-note">${st.v === 'A'
        ? 'Отвечай так, как думаешь сейчас. Ошибаться не страшно: на игру тест не влияет, а после игры сравним результаты.'
        : 'Темы те же, вопросы другие. Посмотрим, насколько ты вырос после расследований.'}</p>
      <label class="rep-name qz-name"><span>Имя:</span><input type="text" id="qz-name" maxlength="40" placeholder="Для таблицы учителя" autocomplete="name"></label>`;
    const input = $('#qz-name');
    input.value = store().settings.name || '';
    const start = () => {
      store().settings.name = input.value.trim();
      ED.store.save();
      renderQuestion();
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); start(); } });
    const go = el('button', { type: 'button', class: 'btn btn-primary', id: 'qz-start', text: 'Начать' });
    go.addEventListener('click', start);
    $('#qz-actions').innerHTML = '';
    $('#qz-actions').append(go);
  }

  function renderQuestion() {
    const list = ED.quizData[st.v];
    const item = list[st.i];
    $('#qz-kicker').textContent = `Тест ${NAME[st.v]} · вопрос ${st.i + 1} из ${list.length}`;
    $('#qz-title').textContent = item.q;
    $('#qz-bar').style.width = `${(st.i / list.length) * 100}%`;
    const body = $('#qz-body');
    body.innerHTML = '';
    const opts = el('div', { class: 'inv-options' });
    item.options.forEach((text, idx) => {
      const b = el('button', { type: 'button', class: 'opt', text });
      b.addEventListener('click', () => answer(idx, b));
      opts.append(b);
    });
    body.append(opts);
    $('#qz-actions').innerHTML = '';
  }

  function answer(idx, btn) {
    const item = ED.quizData[st.v][st.i];
    const right = idx === item.ok;
    st.answers.push(right ? 1 : 0);
    $('#qz-body').querySelectorAll('.opt').forEach((b, i) => {
      b.disabled = true;
      if (i === item.ok) b.classList.add('right');
    });
    if (!right) btn.classList.add('wrong');
    ED.sound.play(right ? 'found' : 'bad');
    const fb = el('p', { class: `inv-feedback ${right ? 'good' : 'bad'}`, html: `<span class="fb-face">${ED.art.iskra(right ? 'happy' : 'worried')}</span><span></span>` });
    fb.lastChild.textContent = `${right ? 'Верно! ' : 'Не совсем. '}${item.why}`;
    $('#qz-body').append(fb);
    const last = st.i === ED.quizData[st.v].length - 1;
    const next = el('button', { type: 'button', class: 'btn btn-primary', text: last ? 'Результат' : 'Дальше' });
    next.addEventListener('click', () => {
      ED.ui.hush();
      if (last) finish();
      else { st.i++; renderQuestion(); }
    });
    $('#qz-actions').innerHTML = '';
    $('#qz-actions').append(next);
    next.focus();
  }

  function finish() {
    const score = st.answers.reduce((a, b) => a + b, 0);
    store().quiz = store().quiz || {};
    store().quiz[KEY[st.v]] = { score, max: st.answers.length, answers: st.answers, date: new Date().toISOString() };
    ED.store.save();
    const r = store().quiz;
    if (r.pre && r.post && r.post.score > r.pre.score) ED.game.award('growth');
    ED.sound.play('good');
    showSummary(st.v);
  }

  /* итог и сравнение до/после */
  function showSummary(justDone) {
    const r = store().quiz || {};
    $('#qz-kicker').textContent = 'Тест знаний · результат';
    $('#qz-bar').style.width = '100%';
    const row = (label, res, cls) => (res
      ? `<div class="qz-row ${cls}"><span>${label}</span><span class="qz-track"><i style="width:${(res.score / res.max) * 100}%"></i></span><b>${res.score}/${res.max}</b></div>`
      : `<div class="qz-row ${cls} empty"><span>${label}</span><span class="qz-track"></span><b>—</b></div>`);
    let title = 'Твои результаты';
    let note = '';
    if (justDone === 'A') { title = `До игры: ${r.pre.score} из ${r.pre.max}`; note = 'Теперь раскрой дела Энергограда, а потом пройди тест после игры — увидишь, насколько вырос.'; }
    if (justDone === 'B' || (!justDone && r.pre && r.post)) {
      const delta = r.pre ? r.post.score - r.pre.score : 0;
      title = `После игры: ${r.post.score} из ${r.post.max}`;
      note = r.pre
        ? (delta > 0 ? `Прирост: +${delta} ${ED.u.plural(delta, ['балл', 'балла', 'баллов'])}. Отличная работа, детектив!` : delta === 0 ? 'Результат не изменился. Загляни в архив открытий — там все ответы.' : 'Стало хуже — перечитай карточки в архиве и попробуй ещё раз.')
        : '';
    }
    $('#qz-title').textContent = title;
    $('#qz-body').innerHTML = `
      <div class="qz-summary">
        ${row('До игры', r.pre, 'pre')}
        ${row('После игры', r.post, 'post')}
      </div>
      <p class="qz-note"></p>`;
    $('#qz-body .qz-note').textContent = note;
    const actions = $('#qz-actions');
    actions.innerHTML = '';
    if (r.pre || r.post) {
      const csv = el('button', { type: 'button', class: 'btn', html: `${icon('doc')}Скачать результаты (CSV)` });
      csv.addEventListener('click', Q.download);
      actions.append(csv);
    }
    if (r.pre && r.post) {
      const again = el('button', { type: 'button', class: 'btn btn-ghost', text: 'Пройти заново' });
      again.addEventListener('click', () => { store().quiz = {}; ED.store.save(); Q.open('A'); });
      actions.append(again);
    }
    const ok = el('button', { type: 'button', class: 'btn btn-primary', text: 'Готово' });
    ok.addEventListener('click', () => ED.ui.close('dlg-quiz'));
    actions.append(ok);
    ED.ui.updateQuizButtons();
  }

  /* таблица результатов для учителя (разделитель ; — так её сразу понимает Excel) */
  Q.csv = () => {
    const r = store().quiz || {};
    const name = (store().settings.name || '').replace(/;/g, ',');
    const count = Math.max(ED.quizData.A.length, ED.quizData.B.length);
    const head = ['Имя', 'Тест', 'Дата', 'Баллы', 'Из', ...Array.from({ length: count }, (_, i) => `В${i + 1}`)];
    const line = (label, res) => [name, label, new Date(res.date).toLocaleString('ru-RU'), res.score, res.max, ...res.answers].join(';');
    const rows = [head.join(';')];
    if (r.pre) rows.push(line('до игры', r.pre));
    if (r.post) rows.push(line('после игры', r.post));
    return rows.join('\r\n');
  };

  /* скачать файл — работает и без интернета */
  Q.download = () => {
    const blob = new Blob([`﻿${Q.csv()}`], { type: 'text/csv;charset=utf-8' });
    const who = (store().settings.name || '').replace(/[\\/:*?"<>|.;]+/g, '').trim().replace(/\s+/g, '_').slice(0, 40);
    const a = el('a', { href: URL.createObjectURL(blob), download: `energodetektiv-test${who ? `-${who}` : ''}.csv` });
    document.body.append(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };

  ED.quiz = Q;
})(window.ED);
