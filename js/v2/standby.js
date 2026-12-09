/* Охота на режим ожидания: фантомы, три умные розетки, годовой счёт, XP */
(function (ED) {
  const { el, fmt } = ED.u;
  const SOCKETS = 3;
  const HOURS = 20;
  const TARIFF = 6.5;
  const CO2 = 0.42;

  const DEVICES = [
    { id: 'tv', name: 'Телевизор', room: 'Гостиная', w: 6, phantom: true, glyph: 'ТВ', x: 140, y: 130, hint: 'Пульт гасит картинку, а дежурный огонёк остаётся. Это режим ожидания.' },
    { id: 'box', name: 'ТВ-приставка', room: 'Гостиная', w: 11, phantom: true, glyph: 'ПР', x: 280, y: 190, hint: 'Приставка ждёт сигнал пульта круглые сутки — часто больше, чем сам телевизор.' },
    { id: 'sound', name: 'Саундбар', room: 'Гостиная', w: 4, phantom: true, glyph: 'ЗВ', x: 180, y: 260, hint: 'Колонка «спит», но блок питания тёплый.' },
    { id: 'console', name: 'Консоль', room: 'Комната', w: 14, phantom: true, glyph: 'КО', x: 620, y: 110, hint: 'Режим покоя всё равно ест ватты. Ночью ей нечего ждать.' },
    { id: 'pc', name: 'ПК и монитор', room: 'Комната', w: 28, phantom: true, crit: true, glyph: 'ПК', x: 820, y: 150, hint: 'Это не сон: система так и не ушла в ожидание. Самый жирный фантом ночи.' },
    { id: 'charger', name: 'Зарядки', room: 'Прихожая', w: 2, phantom: true, glyph: 'ЗУ', x: 130, y: 470, hint: 'Блоки в розетке без телефонов всё равно тянут крохи — и так весь год.' },
    { id: 'micro', name: 'Микроволновка', room: 'Кухня', w: 3, phantom: true, glyph: 'МВ', x: 560, y: 360, hint: 'Часы на дверце — скрытый standby. Греть еду они не помогают.' },
    { id: 'coffee', name: 'Кофемашина', room: 'Кухня', w: 4, phantom: true, glyph: 'КФ', x: 660, y: 450, hint: 'Держит бойлер «на всякий случай», хотя кухня спит.' },
    { id: 'printer', name: 'Принтер', room: 'Кабинет', w: 6, phantom: true, glyph: 'ПЧ', x: 860, y: 430, hint: 'Готов печатать, хотя никто не печатает.' },
    { id: 'router', name: 'Роутер', room: 'Коридор', w: 8, phantom: false, keep: true, glyph: 'Wi', x: 370, y: 480, hint: 'Сеть нужна и сканеру, и домашним. Это расход по делу, не фантом.' },
    { id: 'fridge', name: 'Холодильник', room: 'Кухня', w: 0, phantom: false, keep: true, glyph: 'ХЛ', x: 560, y: 530, hint: 'Компрессор включается циклами. Обесточивать нельзя — испортится еда.' },
  ];

  let focusId = 'pc';

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function root() {
    if (ED.v2 && typeof ED.v2.state === 'function') return ED.v2.state();
    const d = ED.store.data;
    if (!d.v2 || typeof d.v2 !== 'object') d.v2 = { xp: 0, modules: {}, upgrades: {}, devices: {} };
    return d.v2;
  }

  function persist() {
    if (ED.v2 && ED.v2.save) ED.v2.save();
    else ED.store.save();
  }

  function bag() {
    const s = root();
    if (!s.devices || typeof s.devices !== 'object' || Array.isArray(s.devices)) s.devices = {};
    DEVICES.forEach((d) => {
      const rec = s.devices[d.id];
      if (!rec || typeof rec !== 'object' || Array.isArray(rec)) s.devices[d.id] = { act: 'idle' };
      else if (!rec.act) rec.act = rec.on === false ? 'strip' : 'idle';
    });
    return s;
  }

  function actOf(id) {
    return bag().devices[id].act || 'idle';
  }

  function tally() {
    const s = bag();
    let phantomW = 0;
    let savedW = 0;
    let wasteLeft = 0;
    let sockets = 0;
    let goodSockets = 0;
    let mistakes = 0;
    let fixed = 0;
    let phantomN = 0;
    DEVICES.forEach((d) => {
      const act = s.devices[d.id].act || 'idle';
      if (act === 'socket') {
        sockets += 1;
        if (d.phantom) goodSockets += 1;
      }
      if (d.phantom) {
        phantomN += 1;
        phantomW += d.w;
        if (act === 'strip' || act === 'socket') {
          savedW += d.w;
          fixed += 1;
        } else wasteLeft += d.w;
      } else if (act === 'strip' || act === 'socket') mistakes += 1;
    });
    const kwh = savedW * HOURS * 365 / 1000;
    return {
      phantomW, savedW, wasteLeft, sockets, mistakes, fixed, phantomN,
      kwh, co2: kwh * CO2, rub: kwh * TARIFF,
      goodSockets,
      pct: phantomW ? Math.round((savedW / phantomW) * 100) : 0,
      clean: phantomN > 0 && fixed === phantomN && mistakes === 0,
    };
  }

  function planXp(t) {
    let xp = t.fixed * 16 + Math.round(t.savedW) + (t.goodSockets || 0) * 10;
    if (t.clean) xp += 70;
    return xp;
  }

  function tone(d, act) {
    if (d.phantom) {
      if (act === 'socket') return { cls: 'is-fixed', label: 'розетка' };
      if (act === 'strip') return { cls: 'is-fixed', label: 'фильтр' };
      return { cls: d.crit ? 'is-phantom is-crit' : 'is-phantom', label: `${d.w} Вт` };
    }
    if (act === 'strip' || act === 'socket') return { cls: 'is-bad', label: 'ошибка' };
    return { cls: 'is-keep', label: 'нужен' };
  }

  function say(d, act) {
    if (!d) return 'Ночь. ЭС-01 видит огоньки там, где приборы уже «выключены».';
    if (d.keep && (act === 'strip' || act === 'socket')) {
      return d.id === 'fridge'
        ? 'Холодильник обесточивать нельзя: компрессор сам включает цикл. Это не фантом.'
        : 'Роутер нужен сети. Ровные ватты здесь — работа, а не режим ожидания.';
    }
    if (d.keep) return d.hint;
    if (act === 'socket') return `Умная розетка снимет ${d.w} Вт, пока ${d.name.toLowerCase()} не работает. Розетка сама отличит ожидание от дела.`;
    if (act === 'strip') return 'Сетевой фильтр обесточил прибор. Днём включишь его кнопкой на фильтре.';
    return d.hint;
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

  function floor() {
    return `<svg class="v2-svg sb-plan" viewBox="0 0 1000 620" role="img" aria-label="Квартира ночью, вид сверху">
      <defs>
        <linearGradient id="sb-floor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#163528"/><stop offset="1" stop-color="#0C1A14"/>
        </linearGradient>
      </defs>
      <rect width="1000" height="620" fill="#08140f"/>
      <g fill="url(#sb-floor)" stroke="rgba(124,255,154,.42)" stroke-width="3">
        <rect x="28" y="24" width="440" height="320" rx="18"/>
        <rect x="484" y="24" width="488" height="230" rx="18"/>
        <rect x="28" y="360" width="250" height="236" rx="18"/>
        <rect x="294" y="360" width="174" height="236" rx="18"/>
        <rect x="484" y="270" width="250" height="326" rx="18"/>
        <rect x="750" y="270" width="222" height="326" rx="18"/>
      </g>
      <g fill="rgba(124,255,154,.14)" stroke="rgba(124,255,154,.35)">
        <rect x="48" y="40" width="70" height="10" rx="2"/>
        <rect x="520" y="40" width="90" height="10" rx="2"/>
        <rect x="900" y="300" width="10" height="70" rx="2"/>
      </g>
      <g fill="none" stroke="rgba(255,159,67,.35)" stroke-width="2">
        <path d="M90 200 h80 v28 h-80z"/>
        <path d="M700 80 h70 v40 h-70z"/>
        <path d="M520 480 h46 v70 h-46z"/>
      </g>
      <g fill="#9bb5a6" font-size="15" font-family="Segoe UI, sans-serif">
        <text x="48" y="58">Гостиная</text>
        <text x="504" y="58">Комната</text>
        <text x="48" y="394">Прихожая</text>
        <text x="314" y="394">Коридор</text>
        <text x="504" y="304">Кухня</text>
        <text x="770" y="304">Кабинет</text>
      </g>
      <text x="500" y="24" text-anchor="middle" fill="#7CFF9A" font-size="12" font-family="Consolas, monospace">ЭС-01 · НОЧЬ · STANDBY</text>
    </svg>`;
  }

  function paint() {
    const s = bag();
    const t = tally();
    const focus = DEVICES.find((d) => d.id === focusId) || DEVICES[0];
    const fact = actOf(focus.id);
    const mod = (ED.store.v2 && ED.store.v2.module('standby')) || {};
    const preview = planXp(t);
    const gained = Math.max(0, preview - (Number(mod.awardedXp) || 0));
    const nodes = DEVICES.map((d) => {
      const act = s.devices[d.id].act;
      const toneNow = tone(d, act);
      return `<button type="button" class="sb-node ${toneNow.cls}${d.id === focus.id ? ' is-sel' : ''}" style="left:${(d.x / 10).toFixed(2)}%;top:${(d.y / 6.2).toFixed(2)}%" data-dev="${d.id}" aria-pressed="${d.id === focus.id}" aria-label="${esc(d.name)}, ${esc(toneNow.label)}"><b>${esc(d.glyph)}</b><small>${d.phantom ? d.w : '·'}</small></button>`;
    }).join('');
    const pips = Array.from({ length: SOCKETS }, (_, i) => `<i class="${i < t.sockets ? 'on' : ''}"></i>`).join('');
    const used = DEVICES.filter((d) => s.devices[d.id].act === 'socket').map((d) => d.name);
    const socketFull = t.sockets >= SOCKETS && fact !== 'socket';
    const acts = ['leave', 'strip', 'socket'].map((key) => {
      const label = key === 'leave' ? 'Оставить' : key === 'strip' ? 'Фильтр' : 'Розетка';
      const on = (key === 'leave' && (fact === 'leave' || (fact === 'idle' && focus.keep))) || fact === key;
      const dis = key === 'socket' && socketFull ? ' disabled' : '';
      return `<button type="button" class="${on ? 'is-on' : ''}${key === 'socket' ? ' is-hot' : ''}" data-act="${key}"${dis}>${label}</button>`;
    }).join('');

    shell('Охота на режим ожидания', `
      <div class="v2-layout sb-hunt">
        <div>
          <div class="sb-map" id="sb-map">
            ${floor()}
            <i class="v-scanline"></i>
            <i class="v-br tl"></i><i class="v-br tr"></i><i class="v-br bl"></i><i class="v-br br"></i>
            ${nodes}
          </div>
          <div class="v2-iskra">${ED.art.iskraFace()}<p>${esc(say(focus, fact))}</p></div>
        </div>
        <div class="v2-panel">
          <h3>Умные розетки · ${t.sockets}/${SOCKETS}</h3>
          <div class="sb-pips" aria-hidden="true">${pips}</div>
          <p class="v2-note">${used.length ? esc(used.join(' · ')) : 'Три розетки с ночным отсечением. Ставь на самые жирные фантомы.'}</p>
          <h3 style="margin-top:14px">${esc(focus.name)}</h3>
          <p class="v2-lead">${esc(focus.room)} · ${focus.phantom ? `${focus.w} Вт ожидания` : focus.id === 'fridge' ? 'цикл компрессора, не standby' : `${focus.w} Вт по делу`}</p>
          <div class="sb-acts" role="group" aria-label="Решение по прибору">${acts}</div>
          <h3 style="margin-top:14px">Счётчик ночи</h3>
          <div class="v2-stat" aria-live="polite"><span>Фантомы в сети</span><b class="heat">${fmt(t.wasteLeft)} Вт</b></div>
          <div class="v2-stat"><span>Снято правильно</span><b>${fmt(t.savedW)} Вт</b></div>
          <div class="v2-stat"><span>Ошибки</span><b class="${t.mistakes ? 'heat' : ''}">${t.mistakes ? t.mistakes : 'нет'}</b></div>
          <div class="v2-stat"><span>Оценка за год</span><b>${fmt(t.kwh)} кВт·ч</b></div>
          <div class="v2-stat"><span>CO₂, учебный коэффициент</span><b>−${fmt(t.co2)} кг</b></div>
          <div class="v2-gauge-bar heat" style="--w:${t.pct}%"><i></i></div>
          <p class="v2-note">${HOURS} ч ожидания в сутки, как в карточке архива. В журнале уже ${fmt(mod.awardedXp || 0)} XP, этот план добавит ${fmt(gained)}.</p>
        </div>
      </div>`, [
      el('button', { type: 'button', class: 'btn btn-ghost', text: 'Сбросить план', onclick: resetPlan }),
      el('button', { type: 'button', class: 'btn btn-primary', text: t.clean ? 'Закрыть охоту' : 'Записать в журнал', onclick: apply }),
    ]);

    document.querySelectorAll('#sb-map [data-dev]').forEach((b) => {
      b.addEventListener('click', () => {
        focusId = b.getAttribute('data-dev');
        try { ED.sound.play('click'); } catch (e) { /* тихо */ }
        paint();
      });
    });
    document.querySelectorAll('.sb-acts [data-act]').forEach((b) => {
      b.addEventListener('click', () => setAct(focus.id, b.getAttribute('data-act')));
    });
  }

  function setAct(id, act) {
    const d = DEVICES.find((x) => x.id === id);
    if (!d) return;
    const s = bag();
    if (act === 'socket' && s.devices[id].act !== 'socket') {
      const used = DEVICES.filter((x) => s.devices[x.id].act === 'socket').length;
      if (used >= SOCKETS) {
        ED.ui.toast('Свободных умных розеток нет — их три', { ico: 'lock' });
        return;
      }
    }
    s.devices[id].act = act;
    persist();
    const bad = d.keep && (act === 'strip' || act === 'socket');
    const good = d.phantom && (act === 'strip' || act === 'socket');
    try { ED.sound.play(bad ? 'bad' : good ? 'found' : 'click'); } catch (e) { /* тихо */ }
    paint();
  }

  function resetPlan() {
    const s = bag();
    DEVICES.forEach((d) => { s.devices[d.id].act = 'idle'; });
    persist();
    try { ED.sound.play('click'); } catch (e) { /* тихо */ }
    paint();
  }

  function apply() {
    const t = tally();
    if (!t.fixed) {
      ED.ui.toast('Сними хотя бы один фантом: фильтром или умной розеткой', { ico: 'hint' });
      return;
    }
    if (t.mistakes) ED.ui.toast('Роутер и холодильник лучше оставить в сети', { ico: 'temp' });
    const xp = planXp(t);
    const prev = Number((ED.store.v2 && ED.store.v2.module('standby').awardedXp) || 0);
    const gain = Math.max(0, xp - prev);
    if (ED.store.v2) {
      ED.store.v2.patchModule('standby', {
        awardedXp: Math.max(prev, xp),
        pct: t.pct,
        sockets: t.sockets,
        clean: t.clean,
        status: t.clean ? 'done' : 'started',
      });
    }
    if (gain && ED.v2 && ED.v2.addXp) ED.v2.addXp(gain, t.clean ? 'Квартира без фантомов' : 'Охота на ожидание');
    else if (!gain) ED.ui.toast('Этот план уже в журнале опыта', { ico: 'check' });
    if (gain) {
      try { ED.sound.play(t.clean ? 'good' : 'found'); } catch (e) { /* тихо */ }
      try {
        ED.ui.speak(t.clean
          ? 'Отлично! Фантомное потребление упало. Умные розетки и таймеры — твои лучшие напарники.'
          : 'Фантомные ватты — тоже реальная потеря энергии.');
      } catch (e) { /* без голоса */ }
    }
    paint();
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

  function open() {
    paint();
    try { ED.ui.speak('Фантомный жор прячется в розетках. Выключи лишний standby умными розетками.'); } catch (e) { /* без голоса */ }
  }

  publish('standby', { id: 'standby', label: 'Охота на ожидание', open });
})(window.ED);
