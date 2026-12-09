/* Климат комнат: день / ночь / никого нет, индекс комфорта и тепло за месяц */
(function (ED) {
  const { el, fmt } = ED.u;

  const ROOMS = [
    { id: 'live', name: 'Гостиная', area: 22, x: 28, y: 28, w: 300, h: 188, band: { day: [20, 22], night: [18, 20], away: [16, 18] } },
    { id: 'kitchen', name: 'Кухня', area: 10, x: 340, y: 28, w: 272, h: 132, band: { day: [19, 21], night: [17, 19], away: [16, 17] } },
    { id: 'bed', name: 'Спальня', area: 14, x: 28, y: 228, w: 196, h: 150, band: { day: [20, 22], night: [17, 19], away: [16, 18] } },
    { id: 'kids', name: 'Детская', area: 12, x: 236, y: 228, w: 176, h: 150, band: { day: [20, 22], night: [18, 20], away: [16, 18] } },
    { id: 'hall', name: 'Коридор', area: 8, x: 424, y: 172, w: 188, h: 206, band: { day: [18, 20], night: [16, 18], away: [15, 17] } },
  ];
  const MODES = [
    { id: 'day', name: 'День', hint: '9 ч' },
    { id: 'night', name: 'Ночь', hint: '8 ч' },
    { id: 'away', name: 'Никого нет', hint: '7 ч' },
  ];
  const HOURS = { day: 9, night: 8, away: 7 };
  const OUT = -7;
  const MONTH = 1100;
  const MOD = 'climate';
  let greeted = false;

  function n1(n) {
    return Number(n).toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }

  function clampT(v, fallback) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(15, Math.min(26, n));
  }

  function bag() {
    const s = ED.v2.state();
    if (!s.climate || typeof s.climate !== 'object' || Array.isArray(s.climate)) s.climate = { mode: 'day', rooms: {} };
    if (!s.climate.rooms || typeof s.climate.rooms !== 'object') s.climate.rooms = {};
    if (!MODES.some((m) => m.id === s.climate.mode)) s.climate.mode = 'day';
    ROOMS.forEach((r) => {
      let cur = s.climate.rooms[r.id];
      if ((!cur || typeof cur !== 'object') && s.rooms && typeof s.rooms[r.id] === 'number') {
        const n = s.rooms[r.id];
        cur = { day: n, night: n, away: n };
      }
      cur = cur && typeof cur === 'object' ? cur : {};
      s.climate.rooms[r.id] = {
        day: clampT(cur.day, 24),
        night: clampT(cur.night, 24),
        away: clampT(cur.away, 24),
      };
    });
    return s;
  }

  function persist() {
    if (ED.v2 && ED.v2.save) ED.v2.save();
    else ED.store.save();
  }

  function mix(a, b, t) {
    const p = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const A = p(a);
    const B = p(b);
    const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  }

  function tempColor(t) {
    const k = Math.max(0, Math.min(1, (t - 15) / 11));
    if (k < 0.45) return mix('#3d7eb8', '#7CFF9A', k / 0.45);
    return mix('#7CFF9A', '#FF9F43', (k - 0.45) / 0.55);
  }

  function metrics(s) {
    const area = ROOMS.reduce((a, r) => a + r.area, 0);
    let comfort = 0;
    let loss = 0;
    let base = 0;
    const byMode = { day: 0, night: 0, away: 0 };
    ROOMS.forEach((r) => {
      MODES.forEach((mode) => {
        const m = mode.id;
        const w = (r.area / area) * (HOURS[m] / 24);
        const t = s.climate.rooms[r.id][m];
        const [lo, hi] = r.band[m];
        const d = t < lo ? lo - t : t > hi ? t - hi : 0;
        const sc = Math.max(0, 100 - d * 22);
        comfort += w * sc;
        byMode[m] += (r.area / area) * sc;
        loss += w * (t - OUT);
        base += w * (24 - OUT);
      });
    });
    const kwh = MONTH * (loss / base);
    const save = MONTH - kwh;
    const sig = ROOMS.map((r) => {
      const t = s.climate.rooms[r.id];
      return `${r.id}:${t.day}/${t.night}/${t.away}`;
    }).join('|');
    return { comfort, byMode, kwh, save, co2: Math.max(0, save) * 0.42, sig };
  }

  function planXp(m) {
    if (m.comfort < 82 || m.save < 90) return 0;
    return Math.round(Math.min(280, m.comfort * 1.5 + Math.min(m.save, 300) * 0.45));
  }

  function whyNot(m) {
    if (m.comfort < 60) return 'Комфорт просел: кому-то жарко или холодно. Попади в цель, а не в минимум.';
    if (m.save < 90) return 'Квартира всё ещё щедро греет. Опусти ночь и пустые комнаты — день оставь людям.';
    if (m.comfort < 82) return 'Экономия есть, но индекс за сутки ниже 82. Подровняй комнаты под цель режима.';
    return '';
  }

  function iskra(m) {
    if (m.comfort < 60) return 'Либо душно, либо зябко. Полоса на слайдере — это комфорт, а не «чем холоднее, тем лучше».';
    if (m.save < 90) return 'Лишний градус зимой — лишние проценты тепла. Ночью и когда никого нет можно ниже, днём около 21°.';
    if (m.comfort < 82) return 'Почти. Коридор и кухня тоже считаются: пустой жар не делает дом уютнее.';
    return 'Так и живут: днём тепло, ночью чуть прохладнее, пустые комнаты не кипят.';
  }

  function modeName(id) {
    return (MODES.find((m) => m.id === id) || MODES[0]).name;
  }

  function floorSvg(s) {
    const mode = s.climate.mode;
    const rooms = ROOMS.map((r) => {
      const t = s.climate.rooms[r.id][mode];
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      return `<g data-floor="${r.id}">
        <rect id="cl-f-${r.id}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="12" fill="${tempColor(t)}" stroke="rgba(12,26,20,.45)" stroke-width="3"/>
        <text id="cl-n-${r.id}" x="${cx}" y="${cy - 6}" text-anchor="middle" fill="#0C1A14" font-size="15" font-weight="700">${r.name}</text>
        <text id="cl-t-${r.id}" x="${cx}" y="${cy + 16}" text-anchor="middle" fill="#0C1A14" font-size="18" font-family="Consolas, monospace">${n1(t)}°</text>
      </g>`;
    }).join('');
    return `<svg class="v2-svg ecp-floor" viewBox="0 0 640 400" role="img" aria-label="План квартиры, цвет комнат — температура выбранного режима">
      <rect width="640" height="400" rx="16" fill="#08140f"/>
      <rect x="14" y="14" width="612" height="372" rx="18" fill="none" stroke="rgba(124,255,154,.35)" stroke-width="2"/>
      ${rooms}
    </svg>`;
  }

  function rowsHtml(s) {
    const mode = s.climate.mode;
    return ROOMS.map((r) => {
      const t = s.climate.rooms[r.id][mode];
      const [lo, hi] = r.band[mode];
      return `<div class="v2-row">
        <div class="meta"><strong>${r.name}</strong><span id="cl-goal-${r.id}">${modeName(mode)} · цель ${lo}–${hi}°</span></div>
        <input class="ecp-range" id="cl-slider-${r.id}" type="range" min="15" max="26" step="0.5" value="${t}" data-room="${r.id}" aria-label="${r.name}, ${modeName(mode)}">
        <b class="ecp-read" id="cl-read-${r.id}">${n1(t)}°</b>
      </div>`;
    }).join('');
  }

  function mount() {
    const s = bag();
    const seg = MODES.map((m) => `<button type="button" data-mode="${m.id}" aria-pressed="${m.id === s.climate.mode}">${m.name}<small>${m.hint}</small></button>`).join('');
    ED.v2.openShell('Климат комнат · комфорт и тепло', `
      <div class="v2-layout ecp">
        <div>
          <p class="v2-kicker" id="cl-cap">План · ${modeName(s.climate.mode)}</p>
          ${floorSvg(s)}
          <ul class="ecp-legend">
            <li><i class="cold"></i>прохладно</li>
            <li><i class="on"></i>около 21°</li>
            <li><i class="heat"></i>перегрев</li>
          </ul>
          <div class="v2-iskra">${ED.art.iskraFace()}<p id="cl-say"></p></div>
        </div>
        <div class="v2-panel">
          <h3>Режим суток</h3>
          <div class="ecp-seg" role="group" aria-label="Режим климата">${seg}</div>
          <div id="cl-rooms">${rowsHtml(s)}</div>
          <h3 style="margin-top:8px">Индекс за сутки</h3>
          <div class="v2-ring" id="cl-ring" style="--p:0"></div>
          <div class="v2-ring-label"><b id="cl-score">0</b><span>/100</span></div>
          <div class="ecp-pips" id="cl-pips"></div>
          <div class="v2-stat"><span>Тепло за холодный месяц</span><b id="cl-kwh">—</b></div>
          <div class="v2-stat"><span>Против «все 24°»</span><b id="cl-save">—</b></div>
          <div class="v2-stat"><span>CO₂</span><b id="cl-co2">—</b></div>
          <p class="v2-note">Каждый лишний градус при морозе −7 °C добавляет долю тепла. База — квартира, которую держат на 24° круглые сутки: ${fmt(MONTH)} кВт·ч за холодный месяц, оценка.</p>
        </div>
      </div>`, {
      foot: [
        el('p', { class: 'ecp-note', id: 'cl-note', text: 'Настрой сутки.' }),
        el('button', { type: 'button', class: 'btn', text: 'Снова 24°', onclick: () => preset(24) }),
        el('button', { type: 'button', class: 'btn', text: 'Оптимум суток', onclick: () => preset('opt') }),
        el('button', { type: 'button', class: 'btn btn-primary', id: 'cl-apply', text: 'Применить', onclick: apply }),
      ],
    });
    const root = document.getElementById('v2-mod-body');
    if (!root) return;
    root.querySelectorAll('[data-room]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const st = bag();
        st.climate.rooms[inp.dataset.room][st.climate.mode] = clampT(inp.value, 24);
        persist();
        paint({ sliders: false });
      });
    });
    root.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        bag().climate.mode = btn.getAttribute('data-mode');
        persist();
        try { ED.sound.play('click'); } catch (e) { /* тихо */ }
        paint({ sliders: true });
      });
    });
    root.querySelectorAll('[data-floor]').forEach((node) => {
      node.addEventListener('click', () => {
        const id = node.getAttribute('data-floor');
        document.getElementById(`cl-slider-${id}`)?.focus();
      });
    });
  }

  function preset(kind) {
    const s = bag();
    ROOMS.forEach((r) => {
      MODES.forEach((m) => {
        const mid = (r.band[m.id][0] + r.band[m.id][1]) / 2;
        s.climate.rooms[r.id][m.id] = kind === 'opt' ? mid : 24;
      });
    });
    persist();
    try { ED.sound.play('click'); } catch (e) { /* тихо */ }
    paint({ sliders: true });
  }

  function paint(opts) {
    if (!document.getElementById('cl-score')) return;
    const force = !opts || opts.sliders !== false;
    const s = bag();
    const mode = s.climate.mode;
    const m = metrics(s);
    const xp = planXp(m);
    const prev = Number((ED.store.v2 && ED.store.v2.module(MOD).awardedXp) || 0);
    const gain = Math.max(0, xp - prev);
    document.querySelectorAll('#v2-mod-body [data-mode]').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-mode') === mode ? 'true' : 'false');
    });
    const cap = document.getElementById('cl-cap');
    if (cap) cap.textContent = `План · ${modeName(mode)}`;
    ROOMS.forEach((r) => {
      const t = s.climate.rooms[r.id][mode];
      const [lo, hi] = r.band[mode];
      const goal = document.getElementById(`cl-goal-${r.id}`);
      if (goal) goal.textContent = `${modeName(mode)} · цель ${lo}–${hi}°`;
      const inp = document.getElementById(`cl-slider-${r.id}`);
      if (inp && (force || document.activeElement !== inp)) inp.value = String(t);
      if (inp) inp.setAttribute('aria-valuetext', `${n1(t)} градусов, цель от ${lo} до ${hi}`);
      const read = document.getElementById(`cl-read-${r.id}`);
      if (read) {
        read.textContent = `${n1(t)}°`;
        read.classList.toggle('is-hot', t > hi);
        read.classList.toggle('is-cold', t < lo);
      }
      const fill = document.getElementById(`cl-f-${r.id}`);
      if (fill) fill.setAttribute('fill', tempColor(t));
      const ink = t >= 18 ? '#0C1A14' : '#e8f5ee';
      ['cl-n-', 'cl-t-'].forEach((prefix) => {
        const node = document.getElementById(prefix + r.id);
        if (!node) return;
        node.setAttribute('fill', ink);
        if (prefix === 'cl-t-') node.textContent = `${n1(t)}°`;
      });
    });
    const ring = document.getElementById('cl-ring');
    const shown = Math.round(m.comfort);
    if (ring) {
      ring.style.setProperty('--p', String(shown));
      ring.classList.toggle('is-heat', shown < 60);
      ring.classList.toggle('is-mid', shown >= 60 && shown < 82);
    }
    const score = document.getElementById('cl-score');
    if (score) score.textContent = String(shown);
    const pips = document.getElementById('cl-pips');
    if (pips) {
      pips.innerHTML = MODES.map((modeRow) => `<span>${modeRow.name} <b>${Math.round(m.byMode[modeRow.id])}</b></span>`).join('');
    }
    const saveTxt = m.save >= 0 ? `−${fmt(m.save)} кВт·ч` : `+${fmt(-m.save)} кВт·ч`;
    const set = (id, text) => { const n = document.getElementById(id); if (n) n.textContent = text; };
    set('cl-kwh', `${fmt(m.kwh)} кВт·ч`);
    set('cl-save', saveTxt);
    set('cl-co2', m.save > 0 ? `−${fmt(m.co2)} кг` : '0 кг');
    set('cl-say', iskra(m));
    const why = whyNot(m);
    const note = document.getElementById('cl-note');
    if (note) note.textContent = why || (gain ? `Сутки на ${fmt(xp)} XP, добавится ${fmt(gain)}.` : 'Эти сутки уже в журнале.');
    const btn = document.getElementById('cl-apply');
    if (btn) btn.textContent = xp ? (gain ? `Применить (+${fmt(gain)} XP)` : 'Уже в журнале') : 'Рано применять';
  }

  function apply() {
    const m = metrics(bag());
    const xp = planXp(m);
    if (!xp) {
      ED.ui.toast(whyNot(m), { ico: 'temp' });
      return;
    }
    const prev = Number((ED.store.v2 && ED.store.v2.module(MOD).awardedXp) || 0);
    const gain = Math.max(0, xp - prev);
    const rec = ED.store.v2 ? ED.store.v2.module(MOD) : {};
    if (rec.sig === m.sig && gain < 8) {
      ED.ui.toast('Эти сутки уже в журнале опыта', { ico: 'check' });
      return;
    }
    if (ED.store.v2) {
      ED.store.v2.patchModule(MOD, {
        awardedXp: Math.max(prev, xp),
        sig: m.sig,
        comfort: Math.round(m.comfort),
        status: 'done',
      });
    }
    if (gain && ED.v2 && ED.v2.addXp) ED.v2.addXp(gain, 'Климат комнат настроен');
    else ED.ui.toast('Сильнее эти сутки опыта не дадут', { ico: 'star' });
    if (gain) {
      try { ED.ui.speak('Климатические сценарии применены. Комфорт сохранён, тепло не греет пустые комнаты.'); } catch (e) { /* без голоса */ }
    }
    paint({ sliders: true });
  }

  function open() {
    if (!greeted) {
      greeted = true;
      try { ED.ui.speak('Климат по комнатам. Не греем пустые зоны.'); } catch (e) { /* без голоса */ }
    }
    mount();
    paint({ sliders: true });
  }

  function publish(id, api) {
    const reg = () => {
      if (ED.v2 && typeof ED.v2.register === 'function') {
        ED.v2.register(id, api);
        return true;
      }
      return false;
    };
    if (!reg()) {
      const t = setInterval(() => { if (reg()) clearInterval(t); }, 50);
      setTimeout(() => clearInterval(t), 4000);
    }
  }

  publish('climate', { id: 'climate', label: 'Климат комнат', open });
})(window.ED);
