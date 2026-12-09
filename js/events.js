/* городские акции: окно с заданиями, значки и общий финал «Город объединился» */
(function (ED) {
  const { $, $$, el, icon, shuffle } = ED.u;
  const store = () => ED.store.data;
  const art = () => ED.art.events;
  const E = {};
  let st = null;

  /* акции открываются после первого раскрытого дела (в демо-режиме — сразу) */
  E.unlocked = () => !!store().settings.demo || ED.caseOrder.some((id) => (store().cases[id] || {}).done);
  E.done = (id) => !!(store().events && store().events[id] && store().events[id].done);
  E.allDone = () => ED.eventOrder.every(E.done);

  /* карточки акций на карте города */
  E.renderList = () => {
    const box = $('#events-list');
    if (!box) return;
    const open = E.unlocked();
    $('#events-sub').textContent = open
      ? 'Реальные даты календаря — особые задания в Энергограде. За каждую акцию — значок и карточка знаний.'
      : 'Откроются после первого раскрытого дела.';
    box.innerHTML = ED.eventOrder.map((id) => {
      const ev = ED.events[id];
      const done = E.done(id);
      return `<li><button type="button" class="ev-tile${done ? ' is-done' : ''}" data-event="${id}" style="--ev:${ev.color}" ${open ? '' : 'aria-disabled="true"'}>
          <span class="ev-date"><b>${ev.day}</b><small>${ev.month}</small></span>
          <span class="ev-info"><b>${ev.title}</b><small>${ev.tasks.length} ${ED.u.plural(ev.tasks.length, ['задание', 'задания', 'заданий'])} · значок «${ev.badge}»</small></span>
          <span class="ev-state">${done ? `${icon('check')}<span>Значок получен</span>` : open ? `${icon('play')}<span>Начать</span>` : `${icon('lock')}<span>Закрыто</span>`}</span>
        </button></li>`;
    }).join('');
  };

  E.open = (id) => {
    if (!E.unlocked()) { ED.ui.toast('Городские акции откроются после первого раскрытого дела.', { ico: 'lock' }); return; }
    const ev = ED.events[id];
    st = { ev, i: -1, mistakes: 0, pledge: null };
    $('#dlg-event').style.setProperty('--ev', ev.color);
    $('#ev-kicker').textContent = `Городская акция · ${ev.day} ${ev.month}`;
    $('#ev-title').textContent = ev.title;
    renderIntro();
    ED.ui.open('dlg-event');
    $('#dlg-event').scrollTop = 0;
  };

  /* ---------- общее ---------- */
  function steps() {
    $('#ev-steps').innerHTML = st.ev.tasks.map((t, k) => `<li class="${k < st.i ? 'is-done' : k === st.i ? 'is-now' : ''}"><span>${k < st.i ? icon('check') : k + 1}</span><b>${t.title}</b></li>`).join('');
  }

  function say(msg, type = 'info') {
    const box = $('#ev-feedback');
    if (!msg) { box.hidden = true; return; }
    box.className = `pz-feedback ${type}`;
    box.innerHTML = `<span class="fb-face">${ED.art.iskra(type === 'bad' ? 'worried' : 'happy')}</span><span></span>`;
    box.lastChild.textContent = msg;
    box.hidden = false;
    ED.ui.speak(msg);
  }

  function actions(...buttons) {
    const bar = $('#ev-actions');
    bar.innerHTML = '';
    buttons.forEach((b) => bar.append(b));
  }

  function button(text, cls, onClick) {
    const b = el('button', { type: 'button', class: `btn ${cls}`, text });
    b.addEventListener('click', onClick);
    return b;
  }

  /* задание решено — можно дальше */
  function solved() {
    const last = st.i === st.ev.tasks.length - 1;
    ED.sound.play('good');
    const next = button(last ? 'Завершить акцию' : 'Дальше', 'btn-primary', () => go());
    actions(next);
    next.focus({ preventScroll: true });
  }

  function mistake() {
    st.mistakes++;
    ED.sound.play('bad');
  }

  function renderIntro() {
    $('#ev-steps').innerHTML = '';
    say(null);
    const ev = st.ev;
    $('#ev-body').innerHTML = `
      <div class="ev-intro">
        <div class="ev-cal" aria-hidden="true"><small>${ev.month}</small><b>${ev.day}</b></div>
        <div>
          <p class="ev-lead">${ev.lead}</p>
          <ul class="ev-plan">${ev.tasks.map((t, k) => `<li><span>${k + 1}</span>${t.title}</li>`).join('')}</ul>
        </div>
      </div>
      <div class="ev-iskra"><span class="fb-face">${ED.art.iskra('happy')}</span><div>${ev.intro.map((l) => `<p>${l}</p>`).join('')}</div></div>`;
    ED.ui.speak(ev.intro.join(' '));
    actions(button('Начать', 'btn-primary', () => go()));
  }

  function go() {
    ED.ui.hush();
    st.i++;
    if (st.i >= st.ev.tasks.length) { finish(); return; }
    const t = st.ev.tasks[st.i];
    steps();
    say(null);
    const body = $('#ev-body');
    body.innerHTML = `<p class="ev-task-kicker">Задание ${st.i + 1} из ${st.ev.tasks.length}</p><h3 class="ev-task-title">${t.title}</h3><p class="ev-task-text">${t.text}</p>`;
    const box = el('div', { class: `ev-task ev-${t.type}` });
    body.append(box);
    actions();
    TYPES[t.type](t, box);
    $('#dlg-event').scrollTop = 0;
  }

  /* ---------- типы заданий ---------- */
  const TYPES = {};

  /* разложить карточки по группам */
  TYPES.sort = (t, box) => {
    const pool = el('div', { class: 'ev-pool dnd-zone', 'data-bin': '', tabindex: '0', 'aria-label': 'Карточки' });
    shuffle(t.cards.slice()).forEach((c) => pool.append(el('button', { type: 'button', class: 'ev-card dnd-item', 'data-card': c.id, text: c.text })));
    const bins = el('div', { class: 'ev-bins' });
    bins.style.setProperty('--n', t.bins.length);
    t.bins.forEach((b) => {
      const z = el('section', { class: 'ev-bin dnd-zone', 'data-bin': b.id, tabindex: '0', 'aria-label': b.title });
      z.innerHTML = `<h4>${b.title}</h4><div class="ev-bin-list"></div>`;
      bins.append(z);
    });
    box.append(el('p', { class: 'ev-howto', text: 'Перетащи карточку или нажми на неё, а потом на нужную группу.' }), pool, bins);
    const check = button('Проверить', 'btn-primary', () => {
      const placed = $$('.ev-bin .ev-card', box);
      const wrong = placed.filter((n) => n.closest('.ev-bin').dataset.bin !== t.cards.find((c) => c.id === n.dataset.card).bin);
      if (wrong.length) {
        mistake();
        wrong.forEach((n) => n.classList.add('wrong'));
        const first = t.cards.find((c) => c.id === wrong[0].dataset.card);
        say(`${first.text}: ${first.why}${wrong.length > 1 ? ` И ещё ${wrong.length - 1} ${ED.u.plural(wrong.length - 1, ['карточка', 'карточки', 'карточек'])} не на месте.` : ''}`, 'bad');
        setTimeout(() => { wrong.forEach((n) => { n.classList.remove('wrong'); pool.append(n); }); update(); }, 1300);
        return;
      }
      placed.forEach((n) => { n.classList.add('right', 'is-locked'); n.title = t.cards.find((c) => c.id === n.dataset.card).why; });
      say('Всё на своих местах! Наведи на карточку, чтобы прочитать, почему так.', 'good');
      solved();
    });
    const update = () => { check.disabled = pool.querySelectorAll('.ev-card').length > 0; };
    ED.dnd(box, {
      item: '.ev-card',
      zone: '.dnd-zone',
      onDrop: (it, z) => {
        if (it.classList.contains('is-locked')) return;
        (z.querySelector('.ev-bin-list') || z).append(it);
        ED.sound.play('click');
        update();
      },
    });
    actions(check);
    update();
  };

  /* выбор одного ответа (с картинкой или без) */
  TYPES.choice = (t, box, { options = t.options, onOk } = {}) => {
    if (t.art && !onOk) box.insertAdjacentHTML('beforeend', art()[t.art]());
    const list = el('div', { class: 'inv-options' });
    options.forEach((o) => {
      const b = el('button', { type: 'button', class: 'opt', text: o.text });
      b.addEventListener('click', () => {
        if (o.ok) {
          b.classList.add('right');
          $$('.opt', list).forEach((x) => { x.disabled = true; });
          box.querySelector('.ev-art') && box.querySelector('.ev-art').classList.add('is-fixed');
          say(o.why, 'good');
          if (onOk) onOk(); else solved();
        } else {
          b.classList.add('wrong');
          b.disabled = true;
          mistake();
          say(o.why, 'bad');
        }
      });
      list.append(b);
    });
    box.append(list);
  };

  /* найти место на картинке, потом решить, что делать */
  TYPES.find = (t, box) => {
    const labels = Object.fromEntries(t.spots.map((s) => [s.id, s.label]));
    box.insertAdjacentHTML('beforeend', art()[t.art](labels));
    const svg = box.querySelector('.ev-art');
    let found = false;
    const pick = (g) => {
      if (found) return;
      const s = t.spots.find((x) => x.id === g.dataset.spot);
      if (!s.ok) { say(s.reply, 'info'); ED.sound.play('click'); return; }
      found = true;
      svg.classList.add('is-open');
      ED.sound.play('found');
      say(s.reply, 'good');
      box.append(el('p', { class: 'ev-task-text ev-q', text: t.question }));
      TYPES.choice(t, box, { onOk: () => solved() });
    };
    $$('.ev-spot', svg).forEach((g) => {
      g.addEventListener('click', () => pick(g));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(g); } });
    });
  };

  /* переключить привычки на правильные */
  TYPES.toggles = (t, box) => {
    const left = new Set(t.items.map((i) => i.id));
    t.items.forEach((it) => {
      const row = el('div', { class: 'ev-toggle' });
      row.innerHTML = `<span class="ev-tap" aria-hidden="true">${icon('drop')}</span>
        <div><b>${it.title}</b><small></small></div>`;
      row.querySelector('small').textContent = it.bad;
      const sw = el('button', { type: 'button', class: 'ev-switch', role: 'switch', 'aria-checked': 'false', 'aria-label': `${it.title}: правильная привычка` });
      sw.addEventListener('click', () => {
        if (!left.has(it.id)) return;
        left.delete(it.id);
        sw.setAttribute('aria-checked', 'true');
        row.classList.add('is-good');
        row.querySelector('small').textContent = it.good;
        ED.sound.play('click');
        if (!left.size) { say('Отлично! Вода больше не течёт зря, а чистота и комфорт остались.', 'good'); solved(); }
      });
      row.append(sw);
      box.append(row);
    });
  };

  /* кому какой транспорт: несколько правильных вариантов */
  TYPES.assign = (t, box) => {
    const pick = {};
    t.rows.forEach((r, k) => {
      const row = el('div', { class: 'ev-arow', 'data-row': k });
      row.innerHTML = `<div class="ev-who"><b>${r.who}</b><small>${r.text}</small></div><div class="ev-chips" role="group" aria-label="${r.who}: способ поездки"></div><p class="ev-why" hidden></p>`;
      t.choices.forEach((c) => {
        const b = el('button', { type: 'button', class: 'ev-chip', 'aria-pressed': 'false', 'data-choice': c.id, text: c.label });
        b.addEventListener('click', () => {
          if (row.classList.contains('right')) return;
          pick[k] = c.id;
          $$('.ev-chip', row).forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
          row.classList.remove('wrong');
          ED.sound.play('click');
          check.disabled = Object.keys(pick).length < t.rows.length;
        });
        row.querySelector('.ev-chips').append(b);
      });
      box.append(row);
    });
    const check = button('Проверить', 'btn-primary', () => {
      const bad = [];
      t.rows.forEach((r, k) => {
        const row = box.querySelector(`[data-row="${k}"]`);
        const ok = r.ok.includes(pick[k]);
        row.classList.toggle('right', ok);
        row.classList.toggle('wrong', !ok);
        const why = row.querySelector('.ev-why');
        why.textContent = r.why;
        why.hidden = !ok;
        if (!ok) { bad.push(r); delete pick[k]; $$('.ev-chip', row).forEach((x) => x.setAttribute('aria-pressed', 'false')); }
      });
      if (bad.length) {
        mistake();
        check.disabled = true;
        say(`${bad[0].who}: подумай ещё. ${bad.length > 1 ? `Не подходит выбор ещё у ${bad.length - 1}.` : ''}`, 'bad');
        return;
      }
      say('Каждый доберётся удобно и безопасно. Видишь: правильных ответов бывает несколько!', 'good');
      solved();
    });
    check.disabled = true;
    actions(check);
  };

  /* выбор маршрута на схеме */
  TYPES.route = (t, box) => {
    box.insertAdjacentHTML('beforeend', art().carRoute());
    const svg = box.querySelector('.ev-art');
    const path = (id) => svg.querySelector(`[data-r="${id}"]`);
    const hi = (id) => $$('[data-r]', svg).forEach((p) => p.classList.toggle('is-on', p.dataset.r === id));
    const list = el('div', { class: 'inv-options' });
    t.options.forEach((o) => {
      const b = el('button', { type: 'button', class: 'opt', text: o.text });
      b.addEventListener('mouseenter', () => hi(o.id));
      b.addEventListener('focus', () => hi(o.id));
      b.addEventListener('click', () => {
        hi(o.id);
        if (o.ok) {
          path(o.id).classList.add('is-ok');
          b.classList.add('right');
          $$('.opt', list).forEach((x) => { x.disabled = true; });
          /* человечек идёт по маршруту */
          svg.querySelector('.ev-walker').innerHTML = `<circle r="9" fill="#fff" stroke="#7CFF9A" stroke-width="4"><animateMotion dur="2.6s" fill="freeze" path="${art().routes[o.id]}"/></circle>`;
          say(o.why, 'good');
          solved();
        } else {
          path(o.id).classList.add('is-bad');
          b.classList.add('wrong');
          b.disabled = true;
          mistake();
          say(o.why, 'bad');
        }
      });
      list.append(b);
    });
    box.append(list);
  };

  /* «до» и «во время» акции */
  TYPES.show = (t, box) => {
    box.insertAdjacentHTML('beforeend', art()[t.art]());
    const svg = box.querySelector('.ev-art');
    const seg = el('div', { class: 'ev-seg', role: 'group', 'aria-label': 'Сравнить', hidden: '' });
    const before = el('button', { type: 'button', class: 'ev-seg-btn', 'aria-pressed': 'false', text: 'До акции' });
    const during = el('button', { type: 'button', class: 'ev-seg-btn', 'aria-pressed': 'true', text: 'Во время акции' });
    const set = (on) => { svg.classList.toggle('is-action', on); before.setAttribute('aria-pressed', String(!on)); during.setAttribute('aria-pressed', String(on)); };
    before.addEventListener('click', () => set(false));
    during.addEventListener('click', () => set(true));
    seg.append(before, during);
    box.append(seg);
    const startBtn = button('Начать акцию', 'btn-primary btn-lg', () => {
      set(true);
      seg.hidden = false;
      ED.sound.play('whoosh');
      say('20:30. Декоративный свет погас, а светофор, переход и подъезды освещены. И смотри — над городом стали видны звёзды!', 'good');
      solved();
    });
    actions(startBtn);
  };

  /* привычка-обещание: любой выбор хороший */
  TYPES.pledge = (t, box) => {
    const list = el('div', { class: 'ev-pledges' });
    t.options.forEach((text) => {
      const b = el('button', { type: 'button', class: 'ev-pledge', 'aria-pressed': 'false' });
      b.innerHTML = `${icon('check')}<span></span>`;
      b.lastChild.textContent = text;
      b.addEventListener('click', () => {
        $$('.ev-pledge', list).forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
        const first = !st.pledge;
        st.pledge = text;
        if (first) { say('Отличный выбор! Эта привычка будет на твоём значке.', 'good'); solved(); }
      });
      list.append(b);
    });
    box.append(list);
  };

  /* ---------- финал акции ---------- */
  function finish() {
    const ev = st.ev;
    const prev = (store().events || {})[ev.id] || {};
    store().events = store().events || {};
    store().events[ev.id] = { done: true, mistakes: st.mistakes, pledge: st.pledge || prev.pledge || null, date: new Date().toISOString() };
    const newCard = !store().cards.includes(ev.fact);
    if (newCard) store().cards.push(ev.fact);
    ED.store.save();
    steps();
    $$('#ev-steps li').forEach((li) => { li.className = 'is-done'; });
    say(null);
    const all = E.allDone();
    const pledge = store().events[ev.id].pledge;
    $('#ev-body').innerHTML = `
      <div class="ev-final">
        ${art().eventBadge(ev)}
        <p class="ev-task-kicker">Значок получен</p>
        <h3 class="ev-task-title">«${ev.badge}»</h3>
        <p class="ev-task-text">${ev.done}</p>
        ${pledge ? `<p class="ev-pledge-line">${icon('check')}Моя привычка: <b></b></p>` : ''}
        <p class="ev-mistakes">${st.mistakes ? `Ошибок: ${st.mistakes}. Можно пройти ещё раз и сделать без ошибок.` : 'Без единой ошибки — отлично!'}</p>
        ${all ? `<div class="ev-united">
            <div class="ev-united-row">${ED.eventOrder.map((id) => art().eventBadge(ED.events[id])).join('')}</div>
            <h4>Город объединился!</h4>
            <p>Искра: «Один город не изменится от одного выключателя. Но когда каждый замечает, где ресурсы тратятся зря, результат становится общим».</p>
          </div>` : ''}
      </div>`;
    if (pledge) $('#ev-body .ev-pledge-line b').textContent = pledge;
    ED.sound.play('card');
    ED.ui.speak(`Значок ${ev.badge}. ${ev.done}`);
    if (all) ED.game.award('united');
    E.renderList();
    actions(
      button('Карточка знаний', '', () => ED.ui.showCard(ev.fact, { isNew: newCard })),
      button('К карте', 'btn-primary', () => ED.ui.close('dlg-event')),
    );
  }

  /* клики по карточкам акций */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-event]');
    if (b) E.open(b.dataset.event);
  });

  ED.cityEvents = E;
})(window.ED);
