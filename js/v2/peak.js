/* Пик сети: сдвинь стирку и зарядку с 17–21, не сваливая всё в один ночной час */
(function (ED) {
  const { el, fmt } = ED.u;

  const BASE = [0.32, 0.30, 0.28, 0.28, 0.30, 0.42, 0.78, 1.05, 0.70, 0.52, 0.48, 0.55, 0.72, 0.50, 0.46, 0.52, 0.68, 0.95, 1.20, 1.15, 1.00, 0.78, 0.55, 0.40];
  const APPS = [
    { id: 'wash', name: 'Стиральная машина', hint: '2,0 кВт · 2 ч', kw: 2.0, dur: 2, flex: true, start: 19, night: 23 },
    { id: 'dish', name: 'Посудомойка', hint: '1,6 кВт · 2 ч', kw: 1.6, dur: 2, flex: true, start: 20, night: 1 },
    { id: 'boiler', name: 'Бойлер', hint: '2,2 кВт · 2 ч', kw: 2.2, dur: 2, flex: true, start: 18, night: 3 },
    { id: 'ev', name: 'Зарядка', hint: 'электровелик или авто · 1,4 кВт · 3 ч', kw: 1.4, dur: 3, flex: true, start: 18, night: 5 },
    { id: 'oven', name: 'Духовка к ужину', hint: '2,0 кВт · 1 ч · люди дома', kw: 2.0, dur: 1, flex: false, start: 19 },
    { id: 'hvac', name: 'Вечерний климат', hint: '1,1 кВт · 4 ч · не переносим', kw: 1.1, dur: 4, flex: false, start: 17 },
  ];
  const MOD = 'peak';
  let greeted = false;

  function n1(n) {
    return Number(n).toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }

  function hh(h) {
    return `${String(h).padStart(2, '0')}:00`;
  }

  function windowLabel(start, dur) {
    return `${hh(start)}–${hh((start + dur) % 24)}`;
  }

  function hitsPeak(start, dur) {
    for (let i = 0; i < dur; i += 1) {
      const h = (start + i) % 24;
      if (h >= 17 && h <= 21) return true;
    }
    return false;
  }

  function bag() {
    const s = ED.v2.state();
    if (!s.peak || typeof s.peak !== 'object' || Array.isArray(s.peak)) s.peak = {};
    APPS.forEach((a) => {
      const v = s.peak[a.id];
      if (typeof v === 'number' && v >= 0 && v <= 23) return;
      s.peak[a.id] = v === false && a.flex ? a.night : a.start;
    });
    return s;
  }

  function persist() {
    if (ED.v2 && ED.v2.save) ED.v2.save();
    else ED.store.save();
  }

  function series(starts) {
    const hours = BASE.slice();
    APPS.forEach((a) => {
      const from = starts[a.id];
      for (let i = 0; i < a.dur; i += 1) hours[(from + i) % 24] += a.kw;
    });
    return hours;
  }

  function tariff(h) {
    if (h >= 23 || h < 7) return 5.4;
    if (h >= 17 && h <= 21) return 9.6;
    return 7.2;
  }

  function costOf(hours) {
    return hours.reduce((sum, kw, h) => sum + kw * tariff(h), 0);
  }

  const DEF_START = {};
  APPS.forEach((a) => { DEF_START[a.id] = a.start; });
  const DEF = series(DEF_START);

  function judge(now) {
    const oldPeak = Math.max(...DEF);
    const nowPeak = Math.max(...now);
    const hour = now.indexOf(nowPeak);
    const win = (arr) => arr.slice(17, 22).reduce((a, b) => a + b, 0);
    const w0 = win(DEF);
    const w1 = win(now);
    const relief = w0 ? 1 - w1 / w0 : 0;
    const drop = oldPeak - nowPeak;
    let why = '';
    if (relief < 0.4) why = `В окне 17–21 ещё ${n1(w1)} кВт·ч. Уведи стирку, мойку, бойлер и зарядку.`;
    else if (nowPeak > 5.2) why = `Пик ${n1(nowPeak)} кВт — приборы встали пачкой. Разнеси их по разным ночным часам.`;
    else if (drop < 1.5) why = 'Общий пик почти не снизился.';
    const starts = bag().peak;
    const sig = APPS.filter((a) => a.flex).map((a) => `${a.id}:${starts[a.id]}`).join(',');
    return {
      oldPeak, nowPeak, hour, w0, w1, relief, drop, why, ok: !why, sig,
      kwh: now.reduce((a, b) => a + b, 0),
      cost: costOf(now),
      cost0: costOf(DEF),
    };
  }

  function planXp(j) {
    if (!j.ok) return 0;
    return Math.round(Math.min(350, j.relief * 260 + j.drop * 16));
  }

  function iskra(j) {
    if (j.relief < 0.4) return 'Вечер с 17 до 21 — дорогое и более грязное окно. Духовку к ужину не перенесёшь, стирку и зарядку — легко.';
    if (!j.ok) return 'Не сваливай всё на 23:00: ночной пик тоже пик. Сдвинь приборы на час-два друг от друга.';
    return 'Киловатт-часы за сутки те же. Упал пик — сети не нужно держать лишнюю мощность ради одного часа.';
  }

  function chart(now) {
    const W = 720;
    const H = 248;
    const L = 40;
    const R = 12;
    const T = 18;
    const B = 32;
    const iW = W - L - R;
    const iH = H - T - B;
    const maxY = Math.max(6, ...DEF, ...now) * 1.12;
    const X = (i) => L + (i + 0.5) * (iW / 24);
    const Y = (v) => T + iH * (1 - v / maxY);
    const x0 = L + 17 * (iW / 24);
    const x1 = L + 22 * (iW / 24);
    const bw = iW / 24 - 3;
    let bars = '';
    for (let h = 0; h < 24; h += 1) {
      const x = L + h * (iW / 24) + 1.5;
      const y = Y(now[h]);
      const bh = Math.max(0, T + iH - y);
      const hot = h >= 17 && h <= 21;
      bars += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${hot ? '#FF9F43' : '#7CFF9A'}" opacity="${hot ? 0.95 : 0.82}"/>`;
    }
    const line = DEF.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
    const labels = [0, 6, 12, 18, 23].map((h) => `<text x="${X(h).toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="#9bb5a6" font-size="11">${h}</text>`).join('');
    const grid = [0, maxY / 2, maxY].map((v) => {
      const y = Y(v);
      return `<line x1="${L}" y1="${y.toFixed(1)}" x2="${W - R}" y2="${y.toFixed(1)}" stroke="rgba(124,255,154,.12)"/>
        <text x="${(L - 4).toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="end" fill="#9bb5a6" font-size="10">${Math.round(v)}</text>`;
    }).join('');
    return `<svg class="v2-svg ecp-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Нагрузка квартиры по часам, оранжевая полоса — пик с 17 до 21">
      <rect width="${W}" height="${H}" fill="#08140f"/>
      ${grid}
      <rect x="${x0.toFixed(1)}" y="${T}" width="${(x1 - x0).toFixed(1)}" height="${iH}" fill="rgba(255,159,67,.13)"/>
      <text x="${((x0 + x1) / 2).toFixed(1)}" y="${T + 14}" text-anchor="middle" fill="#FF9F43" font-size="11">ПИК 17–21</text>
      ${bars}
      <polyline fill="none" stroke="#FF9F43" stroke-width="2.2" stroke-dasharray="5 4" points="${line}"/>
      ${labels}
    </svg>`;
  }

  function rowsHtml() {
    const s = bag();
    return APPS.map((a) => {
      const start = s.peak[a.id];
      const hot = a.flex && hitsPeak(start, a.dur);
      const badge = !a.flex ? 'по делу' : hot ? 'в пике' : 'вне пика';
      const badgeCls = !a.flex ? 'is-lock' : hot ? 'is-bad' : '';
      const steps = a.flex
        ? `<div class="ecp-step">
            <button type="button" data-step="${a.id}" data-dir="-1" aria-label="${a.name}: на час раньше">−</button>
            <b id="peak-when-${a.id}">${windowLabel(start, a.dur)}</b>
            <button type="button" data-step="${a.id}" data-dir="1" aria-label="${a.name}: на час позже">+</button>
          </div>`
        : `<div class="ecp-step"><b id="peak-when-${a.id}">${windowLabel(start, a.dur)}</b></div>`;
      return `<div class="v2-row${hot ? ' is-crit' : ''}${!hot && a.flex ? ' is-on' : ''}" id="peak-row-${a.id}">
        <div class="meta"><strong>${a.name}</strong><span>${a.hint}</span></div>
        ${steps}
        <span class="ecp-badge ${badgeCls}" id="peak-badge-${a.id}">${badge}</span>
      </div>`;
    }).join('');
  }

  function mount() {
    ED.v2.openShell('Пик нагрузки · балансировщик', `
      <div class="v2-layout ecp">
        <div>
          <div id="peak-chart"></div>
          <ul class="ecp-legend">
            <li><i class="on"></i>твой график</li>
            <li><i class="heat"></i>пунктир — если оставить всё на вечер</li>
          </ul>
          <p class="ecp-sr" id="peak-live"></p>
          <div class="v2-iskra">${ED.art.iskraFace()}<p id="peak-say"></p></div>
        </div>
        <div class="v2-panel">
          <h3>Кто ест вечер</h3>
          <div id="peak-list">${rowsHtml()}</div>
          <div class="v2-stat"><span>Пик сейчас</span><b class="heat" id="peak-now">—</b></div>
          <div class="v2-stat"><span>Было на вечернем плане</span><b id="peak-was">—</b></div>
          <div class="v2-stat"><span>Окно 17–21</span><b id="peak-win">—</b></div>
          <div class="v2-stat"><span>Энергия суток</span><b id="peak-kwh">—</b></div>
          <div class="v2-stat"><span>Если ночь дешевле</span><b id="peak-rub">—</b></div>
          <div class="v2-gauge-bar heat" id="peak-bar" style="--w:100%"><i></i></div>
          <p class="v2-note">Сдвиг не экономит киловатт-часы. Он срезает совпадение приборов. Тариф иллюстративный: ночь 5,4 ₽, день 7,2 ₽, пик 9,6 ₽.</p>
        </div>
      </div>`, {
      foot: [
        el('p', { class: 'ecp-note', id: 'peak-note', text: 'Разнеси гибкие приборы.' }),
        el('button', { type: 'button', class: 'btn', text: 'Вернуть на вечер', onclick: () => preset('day') }),
        el('button', { type: 'button', class: 'btn', text: 'Разнести на ночь', onclick: () => preset('night') }),
        el('button', { type: 'button', class: 'btn btn-primary', id: 'peak-apply', text: 'Утвердить график', onclick: apply }),
      ],
    });
    const root = document.getElementById('v2-mod-body');
    if (!root) return;
    root.querySelectorAll('[data-step]').forEach((btn) => {
      btn.addEventListener('click', () => step(btn.getAttribute('data-step'), Number(btn.getAttribute('data-dir'))));
    });
  }

  function step(id, dir) {
    const app = APPS.find((a) => a.id === id);
    if (!app || !app.flex) return;
    const s = bag();
    s.peak[id] = (s.peak[id] + dir + 24) % 24;
    persist();
    try { ED.sound.play('click'); } catch (e) { /* тихо */ }
    paint();
  }

  function preset(kind) {
    const s = bag();
    APPS.forEach((a) => {
      s.peak[a.id] = a.flex && kind === 'night' ? a.night : a.start;
    });
    persist();
    try { ED.sound.play('click'); } catch (e) { /* тихо */ }
    paint();
  }

  function paint() {
    if (!document.getElementById('peak-chart')) return;
    const s = bag();
    const now = series(s.peak);
    const j = judge(now);
    const xp = planXp(j);
    const prev = Number((ED.store.v2 && ED.store.v2.module(MOD).awardedXp) || 0);
    const gain = Math.max(0, xp - prev);
    const host = document.getElementById('peak-chart');
    if (host) host.innerHTML = chart(now);
    APPS.forEach((a) => {
      const start = s.peak[a.id];
      const hot = a.flex && hitsPeak(start, a.dur);
      const when = document.getElementById(`peak-when-${a.id}`);
      if (when) when.textContent = windowLabel(start, a.dur);
      const badge = document.getElementById(`peak-badge-${a.id}`);
      if (badge) {
        badge.textContent = !a.flex ? 'по делу' : hot ? 'в пике' : 'вне пика';
        badge.classList.toggle('is-bad', hot);
        badge.classList.toggle('is-lock', !a.flex);
      }
      const row = document.getElementById(`peak-row-${a.id}`);
      if (row) {
        row.classList.toggle('is-crit', hot);
        row.classList.toggle('is-on', a.flex && !hot);
      }
    });
    const rub = j.cost0 - j.cost;
    const rubTxt = rub >= 1 ? `−${fmt(rub)} ₽/сутки` : rub <= -1 ? `+${fmt(-rub)} ₽/сутки` : 'почти тот же';
    const set = (id, text) => { const n = document.getElementById(id); if (n) n.textContent = text; };
    set('peak-now', `${n1(j.nowPeak)} кВт · ${hh(j.hour)}`);
    set('peak-was', `${n1(j.oldPeak)} кВт`);
    set('peak-win', `${n1(j.w1)} из ${n1(j.w0)} кВт·ч`);
    set('peak-kwh', `${n1(j.kwh)} кВт·ч`);
    set('peak-rub', rubTxt);
    set('peak-say', iskra(j));
    set('peak-live', `Пик ${n1(j.nowPeak)} киловатт в ${hh(j.hour)}. В окне с 17 до 21 осталось ${n1(j.w1)} киловатт-часов из ${n1(j.w0)}.`);
    const bar = document.getElementById('peak-bar');
    if (bar) bar.style.setProperty('--w', `${Math.max(8, Math.min(100, Math.round((j.w1 / j.w0) * 100)))}%`);
    const note = document.getElementById('peak-note');
    if (note) note.textContent = j.why || (gain ? `График на ${fmt(xp)} XP, добавится ${fmt(gain)}.` : 'Этот график уже в журнале.');
    const btn = document.getElementById('peak-apply');
    if (btn) btn.textContent = xp ? (gain ? `Утвердить график (+${fmt(gain)} XP)` : 'Уже в журнале') : 'Рано утверждать';
  }

  function apply() {
    const j = judge(series(bag().peak));
    const xp = planXp(j);
    if (!xp) {
      ED.ui.toast(j.why, { ico: 'bolt' });
      return;
    }
    const prev = Number((ED.store.v2 && ED.store.v2.module(MOD).awardedXp) || 0);
    const gain = Math.max(0, xp - prev);
    const rec = ED.store.v2 ? ED.store.v2.module(MOD) : {};
    if (rec.sig === j.sig && gain < 8) {
      ED.ui.toast('Этот график уже в журнале опыта', { ico: 'check' });
      return;
    }
    if (ED.store.v2) {
      ED.store.v2.patchModule(MOD, {
        awardedXp: Math.max(prev, xp),
        sig: j.sig,
        peak: Number(j.nowPeak.toFixed(2)),
        status: 'done',
      });
    }
    if (gain && ED.v2 && ED.v2.addXp) ED.v2.addXp(gain, 'Пик сети сглажен');
    else ED.ui.toast('Сильнее этот график опыта не даст', { ico: 'star' });
    if (gain) {
      try { ED.ui.speak('Расписание применено. Вечерний пик стал спокойнее.'); } catch (e) { /* без голоса */ }
    }
    paint();
  }

  function open() {
    if (!greeted) {
      greeted = true;
      try { ED.ui.speak('Вечерний пик перегружает сеть. Перенеси тяжёлую нагрузку на ночь.'); } catch (e) { /* без голоса */ }
    }
    mount();
    paint();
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

  publish('peak', { id: 'peak', label: 'Пик нагрузки', open });
})(window.ED);
