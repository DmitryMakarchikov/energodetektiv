/* Интерактивный тест 2.0: выбор, набор фантомов, порог ЭС-01 */
(function (ED) {
  const { el, fmt } = ED.u;
  let st = null;

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function data() {
    return Array.isArray(ED.quiz2Data) ? ED.quiz2Data : [];
  }

  function shell(title, html, foot) {
    const host = document.getElementById('v2-mod-body');
    if (ED.v2 && typeof ED.v2.openShell === 'function' && host) {
      ED.v2.openShell(title, html, { foot: foot || [] });
      return host;
    }
    let dlg = document.getElementById('dlg-v2-self');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'dlg-v2-self';
      dlg.className = 'dlg dlg-v2 v2-root';
      dlg.innerHTML = '<header class="v2-mod-head"><p class="v2-kicker">ЭС-01 · САМ</p><h2></h2><button class="icon-btn" type="button" data-self-x aria-label="Закрыть"><svg class="ico"><use href="#i-close"/></svg></button></header><div class="v2-mod-body"></div><footer class="v2-mod-foot"></footer>';
      document.body.append(dlg);
      dlg.querySelector('[data-self-x]').addEventListener('click', () => dlg.close());
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    }
    dlg.querySelector('.v2-mod-head h2').textContent = title;
    const body = dlg.querySelector('.v2-mod-body');
    body.innerHTML = html;
    const f = dlg.querySelector('.v2-mod-foot');
    f.replaceChildren();
    (foot || []).forEach((n) => f.append(n));
    if (!dlg.open && dlg.showModal) dlg.showModal();
    return body;
  }

  function dots() {
    const list = data();
    return `<div class="q2-dots" aria-hidden="true">${list.map((_, i) => {
      let cls = '';
      if (i < st.i) cls = st.marks[i] ? 'ok' : 'bad';
      else if (i === st.i) cls = 'now';
      return `<i class="${cls}"></i>`;
    }).join('')}</div>`;
  }

  function side(item) {
    const list = data();
    const answered = st.marks.slice(0, st.i);
    const acc = answered.length ? Math.round((answered.filter(Boolean).length / answered.length) * 100) : 0;
    return `<div class="v2-panel">
      <h3>${esc(item.tag || 'Кейс')}</h3>
      ${dots()}
      <div class="v2-stat"><span>Вопрос</span><b>${st.i + 1}/${list.length}</b></div>
      <div class="v2-stat"><span>Точность сессии</span><b>${acc}%</b></div>
      <div class="v2-gauge-bar" style="--w:${(st.i / list.length) * 100}%"><i></i></div>
      <p class="v2-note">Верные ответы копятся в лучший результат. Повтор дописывает только новую разницу XP.</p>
    </div>`;
  }

  function open() {
    st = { i: 0, score: 0, marks: [], pick: {}, slider: null, locked: false };
    try { ED.ui.speak('Квалификационный тест. Отвечай внимательно — Искра разберёт каждый выбор.'); } catch (e) { /* без голоса */ }
    draw();
  }

  function draw() {
    const list = data();
    if (!list.length) {
      shell('Квалификация', '<p class="v2-lead">Вопросы ещё не подключились.</p>', []);
      return;
    }
    if (st.i >= list.length) {
      showResult();
      return;
    }
    const item = list[st.i];
    const kind = item.type || 'choice';
    if (kind === 'slider') drawSlider(item);
    else if (kind === 'multi') drawMulti(item);
    else drawChoice(item);
  }

  function frame(item, inner, foot) {
    shell(`Квалификация · ${item.tag || 'вопрос'} ${st.i + 1}/${data().length}`, `
      <div class="v2-layout q2-layout">
        <div class="v2-panel">
          <p class="v2-kicker">${esc(item.tag || 'Кейс')} · ${esc(item.type || 'choice')}</p>
          <p class="q2-q">${esc(item.q)}</p>
          ${inner}
          <div id="q2-fb" hidden class="v2-iskra">${ED.art.iskraFace()}<p></p></div>
        </div>
        ${side(item)}
      </div>`, foot);
  }

  function drawChoice(item) {
    const opts = item.options.map((o, idx) =>
      `<button type="button" class="v2-opt" data-i="${idx}"><strong>${String.fromCharCode(65 + idx)}. ${esc(o.t)}</strong>${o.meta ? `<small>${esc(o.meta)}</small>` : ''}</button>`
    ).join('');
    frame(item, `<div class="v2-opts" id="q2-opts">${opts}</div>`, []);
    document.querySelectorAll('#q2-opts .v2-opt').forEach((b) => {
      b.addEventListener('click', () => answerChoice(item, Number(b.dataset.i), b));
    });
  }

  function answerChoice(item, idx, btn) {
    if (st.locked) return;
    st.locked = true;
    const ok = !!item.options[idx].ok;
    document.querySelectorAll('#q2-opts .v2-opt').forEach((b, i) => {
      b.disabled = true;
      if (item.options[i].ok) b.classList.add('is-pick');
    });
    if (!ok) btn.classList.add('is-bad');
    finishBeat(ok, item.iskra);
  }

  function drawMulti(item) {
    st.pick = {};
    const opts = item.options.map((o) =>
      `<button type="button" class="v2-opt" data-id="${esc(o.id)}" aria-pressed="false"><strong>${esc(o.t)}</strong></button>`
    ).join('');
    frame(item, `<p class="v2-note">Можно отметить несколько. Потом нажми «Проверить».</p><div class="v2-opts" id="q2-opts">${opts}</div>`, [
      el('button', { type: 'button', class: 'btn btn-primary', id: 'q2-check', text: 'Проверить', onclick: () => checkMulti(item) }),
    ]);
    document.querySelectorAll('#q2-opts .v2-opt').forEach((b) => {
      b.addEventListener('click', () => {
        if (st.locked) return;
        const id = b.getAttribute('data-id');
        st.pick[id] = !st.pick[id];
        b.classList.toggle('is-pick', !!st.pick[id]);
        b.setAttribute('aria-pressed', st.pick[id] ? 'true' : 'false');
        try { ED.sound.play('click'); } catch (e) { /* тихо */ }
      });
    });
  }

  function checkMulti(item) {
    if (st.locked) return;
    st.locked = true;
    const ok = item.options.every((o) => !!st.pick[o.id] === !!o.ok);
    document.querySelectorAll('#q2-opts .v2-opt').forEach((b) => {
      const o = item.options.find((x) => x.id === b.getAttribute('data-id'));
      b.disabled = true;
      b.classList.toggle('is-pick', !!(o && o.ok));
      if (o && !o.ok && st.pick[o.id]) b.classList.add('is-bad');
    });
    const check = document.getElementById('q2-check');
    if (check) check.disabled = true;
    finishBeat(ok, item.iskra);
  }

  function drawSlider(item) {
    st.slider = item.value;
    frame(item, `
      <p class="q2-slider-val ${inBand(item, st.slider) ? 'is-ok' : ''}" id="q2-val">${Number(st.slider).toFixed(1)} ${esc(item.unit || '')}</p>
      <label class="cal-slider">Порог ЭС-01
        <input id="q2-range" type="range" min="${item.min}" max="${item.max}" step="${item.step}" value="${item.value}">
      </label>
      <p class="v2-note">Зелёное число — порог уже между шумом и фантомом.</p>`, [
      el('button', { type: 'button', class: 'btn btn-primary', id: 'q2-check', text: 'Проверить', onclick: () => checkSlider(item) }),
    ]);
    const range = document.getElementById('q2-range');
    if (!range) return;
    range.addEventListener('input', () => {
      if (st.locked) return;
      st.slider = Number(range.value);
      const val = document.getElementById('q2-val');
      if (!val) return;
      val.textContent = `${st.slider.toFixed(1)} ${item.unit || ''}`;
      val.classList.toggle('is-ok', inBand(item, st.slider));
    });
  }

  function inBand(item, value) {
    return value >= item.lo - 0.001 && value <= item.hi + 0.001;
  }

  function checkSlider(item) {
    if (st.locked) return;
    st.locked = true;
    const ok = inBand(item, st.slider);
    const range = document.getElementById('q2-range');
    if (range) range.disabled = true;
    const val = document.getElementById('q2-val');
    if (val) val.classList.toggle('is-bad', !ok);
    const check = document.getElementById('q2-check');
    if (check) check.disabled = true;
    finishBeat(ok, item.iskra);
  }

  function finishBeat(ok, text) {
    if (ok) st.score += 1;
    st.marks[st.i] = ok;
    try { ED.sound.play(ok ? 'good' : 'bad'); } catch (e) { /* тихо */ }
    const fb = document.getElementById('q2-fb');
    if (fb) {
      fb.hidden = false;
      fb.classList.toggle('is-bad', !ok);
      fb.querySelector('p').textContent = `${ok ? 'Верно. ' : 'Не совсем. '}${text || ''}`;
    }
    const foot = document.getElementById('v2-mod-foot-extra') || document.querySelector('#dlg-v2-self .v2-mod-foot');
    if (foot) {
      const next = el('button', {
        type: 'button',
        class: 'btn btn-primary',
        text: st.i === data().length - 1 ? 'Результат' : 'Дальше',
        onclick: () => {
          try { ED.ui.hush(); } catch (e) { /* тихо */ }
          st.i += 1;
          st.locked = false;
          st.pick = {};
          draw();
        },
      });
      const old = foot.querySelector('#q2-check');
      if (old) old.remove();
      foot.append(next);
      next.focus();
    }
    try { ED.ui.speak(text); } catch (e) { /* без голоса */ }
  }

  function xpFor(score) {
    return 40 + score * 30;
  }

  function showResult() {
    const list = data();
    const max = list.length || 1;
    const pct = Math.round((st.score / max) * 100);
    const mod = (ED.store.v2 && ED.store.v2.module('quiz2')) || {};
    const prev = Number(mod.xpGiven) || 0;
    const gain = Math.max(0, xpFor(st.score) - prev);
    shell('Квалификация · результат', `
      <div class="v2-layout">
        <div class="v2-panel q2-result">
          <div class="v2-ring" style="--p:${pct}"></div>
          <div class="v2-ring-label"><b>${st.score}/${max}</b><span>верно</span></div>
          ${dots()}
          <div class="v2-iskra">${ED.art.iskraFace()}<p>${st.score === max
            ? 'Полный допуск. Можно брать полевые каналы: охоту, вердикты и симбиоз.'
            : 'Разбор уже в каждом вопросе. Слабые темы стоит прогнать среди инструментов ещё раз.'}</p></div>
        </div>
        <div class="v2-panel">
          <h3>Журнал</h3>
          <div class="v2-stat"><span>Этот заход</span><b>${xpFor(st.score)} XP</b></div>
          <div class="v2-stat"><span>Уже записано</span><b>${fmt(prev)}</b></div>
          <div class="v2-stat"><span>Прибавится</span><b>${fmt(gain)}</b></div>
          <p class="v2-note">В зачёт идёт лучшая сумма, а не каждый повтор.</p>
        </div>
      </div>`, [
      el('button', { type: 'button', class: 'btn btn-ghost', text: 'Пройти заново', onclick: open }),
      el('button', {
        type: 'button',
        class: 'btn btn-primary',
        text: gain ? `Записать +${gain} XP` : 'Уже в журнале',
        onclick: () => commit(gain),
      }),
    ]);
  }

  function commit(gain) {
    const score = st.score;
    const max = data().length;
    const xp = xpFor(score);
    if (ED.store.v2) {
      const prev = Number(ED.store.v2.module('quiz2').xpGiven) || 0;
      ED.store.v2.patchModule('quiz2', {
        best: Math.max(Number(ED.store.v2.module('quiz2').best) || 0, score),
        xpGiven: Math.max(prev, xp),
        last: { score, max, date: new Date().toISOString() },
        status: score === max ? 'done' : 'started',
      });
    }
    if (gain && ED.v2 && ED.v2.addXp) ED.v2.addXp(gain, 'Квалификация');
    else ED.ui.toast('Этот результат уже в журнале', { ico: 'check' });
    if (ED.v2 && ED.v2.closeShell) ED.v2.closeShell();
    else document.getElementById('dlg-v2-self')?.close();
    try {
      ED.ui.speak(score === max
        ? 'Квалификационный тест завершён. Отличная работа, детектив!'
        : 'Не верь всему, что показывает сканер. Иногда энергия расходуется вполне оправданно. Сначала найди причину!');
    } catch (e) { /* без голоса */ }
  }

  function publish(id, api) {
    if (ED.v2 && typeof ED.v2.register === 'function') {
      ED.v2.register(id, api);
      return;
    }
    ED.v2 = ED.v2 || {};
    ED.v2._pending = ED.v2._pending || [];
    ED.v2._pending.push([id, api]);
    const arm = () => {
      if (ED.v2 && typeof ED.v2.register === 'function') {
        ED.v2.register(id, api);
        return;
      }
      if (document.getElementById('map-tools') || document.getElementById('btn-lab') || document.getElementById(`self-open-${id}`)) return;
      const nav = document.querySelector('.menu-actions');
      if (!nav) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn';
      b.id = `self-open-${id}`;
      b.textContent = api.label;
      b.addEventListener('click', () => api.open());
      nav.append(b);
    };
    if (document.readyState === 'complete') arm();
    else window.addEventListener('load', arm, { once: true });
  }

  publish('quiz2', { id: 'quiz2', label: 'Квалификация', open });
})(window.ED);
