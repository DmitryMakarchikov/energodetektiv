/* Верстак ЭС-01: апгрейды сканера и трёхшаговый тест калибровки */
(function (ED) {
  const { el } = ED.u;

  const UPS = [
    { id: 'thermal', name: 'Термооптика', cost: 70, blurb: 'Уже окно нуля и эталона.' },
    { id: 'filter', name: 'Фильтр ложных тревог', cost: 90, blurb: 'Шепчет, где штатная работа.' },
    { id: 'battery', name: 'Батарея', cost: 50, blurb: 'Дольше полевой смены.' },
    { id: 'co2', name: 'Спектральный CO₂', cost: 110, blurb: 'Чище видит воздух лаборатории.' },
  ];

  const SAMPLES = [
    { id: 'comp', title: 'Холодильник', read: '+48 °C у компрессора', truth: 'normal', why: 'Штатный цикл: мотор греется и отдыхает.' },
    { id: 'frame', title: 'Рама окна', read: 'холодная полоса по уплотнителю', truth: 'loss', why: 'Щель выпускает тепло — это настоящая потеря.' },
    { id: 'router', title: 'Роутер', read: 'ровные 8 Вт всю ночь', truth: 'normal', why: 'Сеть нужна. Ровная линия — не фантом.' },
    { id: 'klass', title: 'Пустой класс', read: 'ПК 60 Вт после уроков', truth: 'loss', why: 'Компьютер не уснул. Это лишние ватты.' },
  ];

  let bench = null;

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function lv(id) {
    const raw = ED.store.v2 ? Number(ED.store.v2.upgrade(id)) : Number((ED.v2.state().upgrades || {})[id]);
    if (!Number.isFinite(raw)) return 0;
    return Math.max(0, Math.min(4, Math.round(raw)));
  }

  function passed() {
    return !!(ED.store.v2 && ED.store.v2.module('calibrate').passed);
  }

  function accuracy() {
    let a = 64 + lv('thermal') * 4 + lv('filter') * 5 + lv('battery') * 3 + lv('co2') * 3;
    if (passed()) a += 6;
    return Math.min(99, a);
  }

  function price(u) {
    return u.cost * (lv(u.id) + 1);
  }

  function tolZero() {
    return +(0.16 + lv('thermal') * 0.05).toFixed(2);
  }

  function tolSpan() {
    return Math.max(1.5, +(5 - lv('thermal') * 0.8).toFixed(1));
  }

  function xpNow() {
    if (ED.store.v2) return ED.store.v2.xp();
    return Number(ED.v2.state().xp) || 0;
  }

  function fresh() {
    return { step: 0, zero: 1.25, span: 132, verdict: {}, note: 'Сведи ноль в зелёное окно. Эталонная лампа ещё впереди.', revealed: false, done: false };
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

  function hint(sample) {
    const n = lv('filter');
    if (n >= 4) return sample.truth === 'normal' ? 'фильтр: похоже на норму' : 'фильтр: похоже на потерю';
    if (n >= 2 && sample.truth === 'normal') return 'фильтр: прибор может быть нужен';
    return '';
  }

  function zeroOk() { return Math.abs(bench.zero) <= tolZero() + 0.001; }
  function spanOk() { return Math.abs(bench.span - 100) <= tolSpan() + 0.001; }
  function verdictOk() { return SAMPLES.every((s) => bench.verdict[s.id] === s.truth); }

  function scannerArt() {
    const acc = accuracy();
    const ppm = 480 - lv('co2') * 18;
    const bat = 55 + lv('battery') * 9;
    return `<div class="cal-scanner" aria-hidden="true">
      <svg viewBox="0 0 360 200">
        <rect x="110" y="28" width="140" height="120" rx="28" fill="#10261c" stroke="#7CFF9A" stroke-width="3"/>
        <circle cx="180" cy="88" r="36" fill="#0C1A14" stroke="#7CFF9A" stroke-width="3"/>
        <circle cx="180" cy="88" r="8" fill="#FF9F43"/>
        <path d="M180 18 v16 M180 148 v18 M70 88 h24 M266 88 h24" stroke="#7CFF9A" stroke-width="2"/>
        <text x="180" y="186" text-anchor="middle" fill="#7CFF9A" font-size="13" font-family="Consolas, monospace">ЭС-01 · ${acc}%</text>
      </svg>
      <div class="cal-meta"><span>CO₂ <b>${ppm}</b> ppm</span><span>заряд <b>${bat}%</b></span></div>
    </div>`;
  }

  function steps() {
    return [0, 1, 2].map((i) => `<i class="${i === bench.step ? 'now' : i < bench.step ? 'ok' : ''}"></i>`).join('');
  }

  function upgrades() {
    return UPS.map((u) => {
      const level = lv(u.id);
      const next = price(u);
      const maxed = level >= 4;
      return `<div class="v2-row ${level ? 'is-on' : ''}">
        <div class="meta"><strong>${esc(u.name)}</strong><span>уровень ${level + 1}/5 · ${esc(u.blurb)}</span></div>
        <button type="button" class="btn btn-sm" data-up="${u.id}" ${maxed ? 'disabled' : ''}>${maxed ? 'Макс.' : `${next} XP`}</button>
      </div>`;
    }).join('') + `<p class="v2-note">На счету ${xpNow()} XP. Охота и сданный тест приносят опыт, верстак его тратит.</p>`;
  }

  function stageZero() {
    const tol = tolZero();
    const zone = (tol * 2 / 4) * 100;
    const ok = zeroOk();
    return `<p class="v2-kicker">Шаг 1 · ноль</p>
      <p class="cal-read ${ok ? 'is-ok' : 'is-hot'}" id="cal-zero-out">${bench.zero.toFixed(2)} <small>Вт</small></p>
      <p class="v2-lead">Зонд в воздухе ничего не должен видеть. Смести ноль в зелёное окно ±${tol.toFixed(2)} Вт.</p>
      <div class="cal-track" aria-hidden="true"><i class="cal-zone" style="left:${50 - zone / 2}%;width:${zone}%"></i><i class="cal-needle" id="cal-needle" style="left:${((bench.zero + 2) / 4) * 100}%"></i></div>
      <label class="cal-slider">Смещение<input id="cal-zero" type="range" min="-2" max="2" step="0.01" value="${bench.zero}"></label>`;
  }

  function stageSpan() {
    const tol = tolSpan();
    const zone = (tol * 2 / 120) * 100;
    const ok = spanOk();
    return `<p class="v2-kicker">Шаг 2 · масштаб</p>
      <p class="cal-read ${ok ? 'is-ok' : 'is-hot'}" id="cal-span-out">${Math.round(bench.span)} <small>Вт</small></p>
      <p class="v2-lead">Эталонная лампа — 100 Вт. Подкрути усиление, пока показание не встанет в допуск ±${tol} Вт.</p>
      <div class="cal-track" aria-hidden="true"><i class="cal-zone" style="left:${50 - zone / 2}%;width:${zone}%"></i><i class="cal-needle" id="cal-span-needle" style="left:${((bench.span - 40) / 120) * 100}%"></i></div>
      <label class="cal-slider">Усиление<input id="cal-span" type="range" min="40" max="160" step="1" value="${Math.round(bench.span)}"></label>`;
  }

  function stageVerdict() {
    const rows = SAMPLES.map((s) => {
      const pick = bench.verdict[s.id];
      const tip = hint(s);
      const bad = bench.revealed && pick && pick !== s.truth;
      const good = bench.revealed && pick === s.truth;
      return `<article class="cal-sample ${good ? 'is-ok' : ''} ${bad ? 'is-bad' : ''}">
        <header><b>${esc(s.title)}</b><span>${esc(s.read)}</span></header>
        ${tip ? `<small>${esc(tip)}</small>` : ''}
        <div class="cal-pair">
          <button type="button" data-sample="${s.id}" data-mark="loss" class="${pick === 'loss' ? 'is-on' : ''}">Потеря</button>
          <button type="button" data-sample="${s.id}" data-mark="normal" class="${pick === 'normal' ? 'is-on' : ''}">Норма</button>
        </div>
      </article>`;
    }).join('');
    return `<p class="v2-kicker">Шаг 3 · вердикт</p>
      <p class="v2-lead">Четыре пробы. Отметь реальную потерю и штатную работу. Фильтр ложных тревог подсказывает, если он прокачан.</p>
      <div class="cal-samples">${rows}</div>`;
  }

  function stageDone() {
    const acc = accuracy();
    const again = passed();
    return `<p class="v2-kicker">Калибровка сдана</p>
      <div class="v2-ring" style="--p:${acc}"></div>
      <div class="v2-ring-label"><b>${acc}%</b><span>точность</span></div>
      <div class="v2-iskra">${ED.art.iskraFace()}<p>${again ? 'Повтор подтвердил допуск. Опыт за эту сдачу уже в журнале.' : 'Ноль, масштаб и вердикты сошлись. ЭС-01 можно брать в поле.'}</p></div>`;
  }

  function paint() {
    if (!bench) bench = fresh();
    const body = bench.done ? stageDone() : [stageZero, stageSpan, stageVerdict][bench.step]();
    const foot = [];
    if (!bench.done && bench.step > 0) foot.push(el('button', { type: 'button', class: 'btn btn-ghost', text: 'Назад', onclick: () => { bench.step -= 1; paint(); } }));
    if (!bench.done && bench.step < 2) foot.push(el('button', { type: 'button', class: 'btn btn-primary', text: 'Дальше', onclick: nextStep }));
    if (!bench.done && bench.step === 2) foot.push(el('button', { type: 'button', class: 'btn btn-primary', text: 'Сдать калибровку', onclick: submit }));
    if (bench.done) {
      foot.push(el('button', { type: 'button', class: 'btn btn-ghost', text: 'Ещё раз', onclick: () => { bench = fresh(); paint(); } }));
      foot.push(el('button', { type: 'button', class: 'btn btn-primary', text: 'К арсеналу', onclick: () => { if (ED.v2 && ED.v2.closeShell) ED.v2.closeShell(); } }));
    }
    shell('Верстак · калибровка ЭС-01', `
      <div class="v2-layout cal-bench">
        <div class="v2-panel">
          <div class="cal-steps" aria-hidden="true">${steps()}</div>
          ${scannerArt()}
          ${body}
          <p class="v2-note" id="cal-note">${esc(bench.note || '')}</p>
        </div>
        <div class="v2-panel">
          <h3>Точность ${accuracy()}%</h3>
          <div class="v2-gauge-bar" style="--w:${accuracy()}%"><i></i></div>
          <h3>Апгрейды</h3>
          <div id="cal-ups">${upgrades()}</div>
        </div>
      </div>`, foot);

    const zero = document.getElementById('cal-zero');
    if (zero) {
      zero.addEventListener('input', () => {
        bench.zero = Number(zero.value);
        const out = document.getElementById('cal-zero-out');
        const ok = zeroOk();
        if (out) {
          out.innerHTML = `${bench.zero.toFixed(2)} <small>Вт</small>`;
          out.classList.toggle('is-ok', ok);
          out.classList.toggle('is-hot', !ok);
        }
        const needle = document.getElementById('cal-needle');
        if (needle) needle.style.left = `${((bench.zero + 2) / 4) * 100}%`;
      });
    }
    const span = document.getElementById('cal-span');
    if (span) {
      span.addEventListener('input', () => {
        bench.span = Number(span.value);
        const out = document.getElementById('cal-span-out');
        const ok = spanOk();
        if (out) {
          out.innerHTML = `${Math.round(bench.span)} <small>Вт</small>`;
          out.classList.toggle('is-ok', ok);
          out.classList.toggle('is-hot', !ok);
        }
        const needle = document.getElementById('cal-span-needle');
        if (needle) needle.style.left = `${((bench.span - 40) / 120) * 100}%`;
      });
    }
    document.querySelectorAll('#cal-ups [data-up]').forEach((b) => {
      b.addEventListener('click', () => buy(b.getAttribute('data-up')));
    });
    document.querySelectorAll('.cal-sample [data-mark]').forEach((b) => {
      b.addEventListener('click', () => {
        bench.verdict[b.getAttribute('data-sample')] = b.getAttribute('data-mark');
        bench.revealed = false;
        try { ED.sound.play('click'); } catch (e) { /* тихо */ }
        paint();
      });
    });
  }

  function buy(id) {
    const u = UPS.find((x) => x.id === id);
    if (!u || lv(id) >= 4) return;
    const cost = price(u);
    if (xpNow() < cost) {
      ED.ui.toast('Не хватает XP — загляни в охоту или тест', { ico: 'lock' });
      try { ED.sound.play('bad'); } catch (e) { /* тихо */ }
      return;
    }
    const nextLv = lv(id) + 1;
    if (ED.store.v2) ED.store.v2.setUpgrade(id, nextLv);
    else ED.v2.state().upgrades[id] = nextLv;
    if (ED.v2 && ED.v2.addXp) ED.v2.addXp(-cost, `${u.name} · уровень ${nextLv + 1}`);
    try { ED.sound.play('good'); } catch (e) { /* тихо */ }
    bench.note = `${u.name} теперь на уровне ${nextLv + 1} из 5.`;
    paint();
  }

  function nextStep() {
    if (bench.step === 0 && !zeroOk()) {
      bench.note = `Ноль ещё уехал. Нужно окно ±${tolZero().toFixed(2)} Вт.`;
      try { ED.sound.play('bad'); } catch (e) { /* тихо */ }
      paint();
      return;
    }
    if (bench.step === 1 && !spanOk()) {
      bench.note = `Эталон 100 Вт, допуск ±${tolSpan()} Вт. Крути усиление.`;
      try { ED.sound.play('bad'); } catch (e) { /* тихо */ }
      paint();
      return;
    }
    bench.step += 1;
    bench.note = bench.step === 1 ? 'Лампа-эталон ждёт 100 Вт.' : 'Теперь вердикты: потеря или штатная работа.';
    try { ED.sound.play('click'); } catch (e) { /* тихо */ }
    paint();
  }

  function submit() {
    if (!zeroOk() || !spanOk() || !verdictOk()) {
      bench.revealed = true;
      if (!zeroOk()) bench.step = 0;
      else if (!spanOk()) bench.step = 1;
      else bench.step = 2;
      bench.note = !zeroOk()
        ? 'Ноль не в допуске — вернись к смещению.'
        : !spanOk()
          ? 'Масштаб не попал в эталон 100 Вт.'
          : 'Не все вердикты сошлись. Красные пробы стоит перечитать.';
      try { ED.sound.play('bad'); } catch (e) { /* тихо */ }
      paint();
      return;
    }
    const already = passed();
    bench.done = true;
    bench.note = '';
    if (ED.store.v2) {
      ED.store.v2.patchModule('calibrate', { passed: true, status: 'done' });
      ED.store.v2.patchModule('calibrate', { acc: accuracy() });
    }
    if (!already && ED.v2 && ED.v2.addXp) ED.v2.addXp(150, 'Калибровка ЭС-01 сдана');
    else if (already) ED.ui.toast('Допуск подтверждён, XP за сдачу уже начислен', { ico: 'check' });
    try { ED.sound.play('good'); } catch (e) { /* тихо */ }
    try { ED.ui.speak('Калибровка пройдена. Точность сканера выросла.'); } catch (e) { /* без голоса */ }
    paint();
  }

  function open() {
    if (!bench || bench.done) bench = fresh();
    paint();
    try { ED.ui.speak('Калибруй сканер ЭС-01. Чем точнее настройки, тем меньше ложных тревог.'); } catch (e) { /* без голоса */ }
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
      if (document.getElementById('btn-lab') || document.getElementById(`self-open-${id}`)) return;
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

  publish('calibrate', { id: 'calibrate', label: 'Калибровка ЭС-01', open });
})(window.ED);
