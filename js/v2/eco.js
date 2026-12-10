/* Экорадар: зелёные буферы северного квартала, купол на карте, план в журнал XP */
(function (ED) {
  const { el, fmt, plural } = ED.u;

  const BUFFERS = [
    { id: 'park', name: 'Парк-буфер «Северный»', hint: 'тень и пыль у школы', x: 138, y: 56, r: 76, kwh: 1600, cool: 0.7 },
    { id: 'roofs', name: 'Зелёные крыши квартала №4', hint: 'меньше летнего перегрева', x: 555, y: 115, r: 140, kwh: 2100, cool: 0.8 },
    { id: 'yard', name: 'Деревья во дворах', hint: 'тень на фасады домов', x: 330, y: 155, r: 100, kwh: 900, cool: 0.4 },
    { id: 'alley', name: 'Аллея вдоль проспекта', hint: 'ветрозащита зимой', x: 390, y: 255, r: 150, kwh: 700, cool: 0.35 },
    { id: 'hedge', name: 'Живая изгородь у дороги', hint: 'пыль и шум с проезжей части', x: 392, y: 170, r: 84, kwh: 280, cool: 0.15 },
    { id: 'bike', name: 'Велохаб у колледжа', hint: 'короткие поездки без машины', x: 210, y: 325, r: 86, kwh: 1100, cool: 0.05 },
    { id: 'ev', name: 'Зарядки у парка', hint: 'ночная зарядка вместо бензина', x: 585, y: 320, r: 92, kwh: 1300, cool: 0.05 },
    { id: 'rain', name: 'Дождевой сад у реки', hint: 'ливнёвка без лишних насосов', x: 140, y: 365, r: 96, kwh: 360, cool: 0.2 },
  ];

  const MOD = 'eco-radar';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function n1(n) {
    return Number(n).toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }

  function bag() {
    const s = ED.v2.state();
    if (!s.eco || typeof s.eco !== 'object' || Array.isArray(s.eco)) s.eco = {};
    const fresh = !BUFFERS.some((b) => typeof s.eco[b.id] === 'boolean');
    BUFFERS.forEach((b) => {
      if (typeof s.eco[b.id] !== 'boolean') s.eco[b.id] = fresh && b.id === 'park';
    });
    return s;
  }

  function persist() {
    if (ED.v2 && ED.v2.save) ED.v2.save();
    else ED.store.save();
  }

  function coverage(on) {
    const cols = 16;
    const rows = 10;
    const x0 = 36;
    const y0 = 28;
    const x1 = 724;
    const y1 = 432;
    let hit = 0;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = x0 + (c + 0.5) * (x1 - x0) / cols;
        const y = y0 + (r + 0.5) * (y1 - y0) / rows;
        if (BUFFERS.some((b) => on[b.id] && (x - b.x) ** 2 + (y - b.y) ** 2 <= b.r * b.r)) hit += 1;
      }
    }
    return Math.round((100 * hit) / (cols * rows));
  }

  function metrics() {
    const on = bag().eco;
    const active = BUFFERS.filter((b) => on[b.id]);
    const raw = active.reduce((a, b) => a + b.cool, 0);
    const cool = 2.4 * (1 - Math.exp(-raw / 2.2));
    const kwh = active.reduce((a, b) => a + b.kwh, 0);
    return {
      cover: coverage(on),
      count: active.length,
      cool,
      kwh,
      co2: Math.round(kwh * 0.42),
      sig: active.map((b) => b.id).sort().join(','),
    };
  }

  function planXp(m) {
    if (m.cover < 55 || m.count < 4) return 0;
    return Math.round(Math.min(420, m.cover * 2.6 + m.cool * 55 + Math.min(m.kwh, 8000) / 80));
  }

  function reason(m) {
    if (m.count < 4) {
      const left = 4 - m.count;
      return `Включи ещё ${left} ${plural(left, ['буфер', 'буфера', 'буферов'])}. Купол любит связку, не одну клумбу.`;
    }
    if (m.cover < 55) return `Покрытие ${m.cover}%. До 55% закрой разрывы: дворы и аллея вдоль проспекта.`;
    return '';
  }

  function iskra(m) {
    if (m.cover < 30) return 'Радар почти слепой. Парк у школы и зелёные крыши квартала №4 — первые два купола.';
    if (m.cover < 55) return 'Купол ещё рваный. Деревья во дворах и аллея закрывают дыры между домами и дорогой.';
    if (m.count < 6) return 'Уже можно утверждать. Велохаб, зарядки и дождевой сад добавят поездки и ливнёвку.';
    return 'Квартал под куполом: летом меньше остров тепла, зимой аллея режет ветер.';
  }

  function sweep() {
    const reduce = document.documentElement.classList.contains('reduce-motion');
    const spin = reduce ? '' : '<animateTransform attributeName="transform" type="rotate" from="0 392 255" to="360 392 255" dur="7s" repeatCount="indefinite"/>';
    return `<g class="ecp-sweep" pointer-events="none">${spin}
      <path d="M392 255 L392 58 L512 132 Z" fill="rgba(124,255,154,.1)"/>
      <line x1="392" y1="255" x2="392" y2="58" stroke="#7CFF9A" stroke-width="1.2" opacity=".55"/>
    </g>`;
  }

  function mapSvg() {
    const s = bag();
    /* заливки буферов — под зданиями; кольца клика — поверх */
    const fills = BUFFERS.slice().sort((a, b) => b.r - a.r).map((b) => {
      const on = !!s.eco[b.id];
      return `<g class="ecp-zone${on ? ' is-on' : ''}" id="eco-zone-${b.id}">
        <circle class="ecp-fill" cx="${b.x}" cy="${b.y}" r="${b.r}" fill="url(#ecoBuf)"/>
      </g>`;
    }).join('');
    const rings = BUFFERS.map((b) => {
      const on = !!s.eco[b.id];
      return `<circle class="ecp-ring${on ? ' is-on' : ''}" cx="${b.x}" cy="${b.y}" r="${b.r}" fill="none" stroke="#7CFF9A" stroke-width="1.8" data-eco="${b.id}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${esc(b.name)}"/>`;
    }).join('');
    return `<svg class="v2-svg ecp-map" viewBox="0 0 760 460" role="group" aria-label="Карта северного квартала. Нажимай буферы.">
      <defs>
        <pattern id="ecoGrid" width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M28 0 H0 V28" fill="none" stroke="rgba(124,255,154,.07)"/>
        </pattern>
        <radialGradient id="ecoBuf" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#7CFF9A" stop-opacity=".2"/>
          <stop offset="48%" stop-color="#7CFF9A" stop-opacity=".1"/>
          <stop offset="82%" stop-color="#3dd968" stop-opacity=".04"/>
          <stop offset="100%" stop-color="#7CFF9A" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="760" height="460" fill="#08140f"/>
      <rect width="760" height="460" fill="url(#ecoGrid)"/>
      ${fills}
      <path id="eco-park" class="${s.eco.park ? 'is-on' : ''}" d="M52 22 C 128 4, 218 14, 240 76 C 214 110, 126 116, 52 98 C 34 76, 34 40, 52 22 Z"/>
      <g id="eco-trees" class="${s.eco.park ? 'is-on' : ''}" fill="#1f7a45">
        <circle cx="78" cy="62" r="10"/><circle cx="102" cy="54" r="13"/><circle cx="128" cy="66" r="9"/>
        <circle cx="92" cy="84" r="8"/><circle cx="150" cy="78" r="11"/><circle cx="70" cy="96" r="7"/>
      </g>
      <path d="M16 404 C 140 372, 250 430, 390 398 S 620 360, 748 408" fill="none" stroke="#14362e" stroke-width="22" stroke-linecap="round"/>
      <path d="M16 404 C 140 372, 250 430, 390 398 S 620 360, 748 408" fill="none" stroke="rgba(124,255,154,.35)" stroke-width="2"/>
      <rect x="24" y="246" width="712" height="18" rx="4" fill="#0c1a14" stroke="rgba(255,159,67,.28)"/>
      <line x1="40" y1="255" x2="720" y2="255" stroke="rgba(255,159,67,.35)" stroke-dasharray="10 8"/>
      <rect x="384" y="28" width="16" height="400" rx="4" fill="#0c1a14" stroke="rgba(255,159,67,.22)"/>
      <g class="ecp-b ecp-school">
        <rect x="86" y="124" width="92" height="62" rx="4"/>
        <rect class="ecp-win" x="98" y="136" width="10" height="12"/>
        <rect class="ecp-win" x="116" y="136" width="10" height="12"/>
        <rect class="ecp-win" x="134" y="136" width="10" height="12"/>
        <rect class="ecp-win" x="152" y="136" width="10" height="12"/>
      </g>
      <g class="ecp-b">
        <rect x="262" y="96" width="46" height="58" rx="3"/>
        <rect x="316" y="108" width="40" height="70" rx="3"/>
        <rect x="268" y="164" width="70" height="40" rx="3"/>
        <rect class="ecp-win" x="272" y="108" width="8" height="8"/>
        <rect class="ecp-win" x="326" y="120" width="8" height="8"/>
      </g>
      <g id="eco-q4" class="${s.eco.roofs ? 'is-on' : ''}">
        <rect class="b" x="508" y="70" width="48" height="118" rx="4"/>
        <rect class="b" x="566" y="88" width="44" height="100" rx="4"/>
        <rect class="w" x="518" y="84" width="8" height="10"/>
        <rect class="w" x="534" y="84" width="8" height="10"/>
        <rect class="w" x="518" y="104" width="8" height="10"/>
        <rect class="w" x="534" y="104" width="8" height="10"/>
        <rect class="w" x="576" y="102" width="8" height="10"/>
        <rect class="w" x="590" y="102" width="8" height="10"/>
      </g>
      <g class="ecp-b">
        <rect x="72" y="300" width="120" height="46" rx="4"/>
        <rect class="ecp-win" x="86" y="312" width="14" height="10"/>
        <rect class="ecp-win" x="108" y="312" width="14" height="10"/>
        <rect class="ecp-win" x="130" y="312" width="14" height="10"/>
      </g>
      <circle class="ecp-guide" cx="392" cy="255" r="78" fill="none" stroke="rgba(124,255,154,.1)"/>
      <circle class="ecp-guide" cx="392" cy="255" r="140" fill="none" stroke="rgba(124,255,154,.07)"/>
      <g class="ecp-rings">${rings}</g>
      ${sweep()}
      <g fill="#e8f5ee" font-size="12">
        <rect x="76" y="166" width="68" height="18" rx="4" fill="rgba(8,20,15,.95)" stroke="rgba(232,245,238,.28)" stroke-width="1"/>
        <text x="110" y="179" text-anchor="middle">Школа</text>
        <rect x="292" y="186" width="52" height="16" rx="4" fill="rgba(8,20,15,.85)"/>
        <text x="318" y="198" text-anchor="middle">Дворы</text>
        <rect x="520" y="196" width="78" height="16" rx="4" fill="rgba(8,20,15,.85)"/>
        <text x="559" y="208" text-anchor="middle">Квартал №4</text>
        <rect x="78" y="332" width="72" height="16" rx="4" fill="rgba(8,20,15,.85)"/>
        <text x="114" y="344" text-anchor="middle">Колледж</text>
        <text x="620" y="250" fill="#FF9F43" font-size="11">проспект</text>
        <text x="150" y="424" fill="#9bb5a6" font-size="11">река</text>
      </g>
      <g class="ecp-mast" fill="none" stroke="#7CFF9A" stroke-width="2">
        <circle cx="392" cy="255" r="15" fill="#0C1A14"/>
        <circle cx="392" cy="255" r="4" fill="#7CFF9A" stroke="none"/>
      </g>
      <text x="392" y="278" text-anchor="middle" fill="#7CFF9A" font-size="9" font-family="Consolas, monospace">ЭС-01</text>
      <path d="M36 36 h18 M36 36 v18 M724 36 h-18 M724 36 v18 M36 424 h18 M36 424 v-18 M724 424 h-18 M724 424 v-18" fill="none" stroke="#7CFF9A" stroke-width="1.5"/>
      <text x="48" y="56" fill="#7CFF9A" font-size="11" font-family="Consolas, monospace">ЭС-01 · ECO RADAR</text>
    </svg>`;
  }

  function listHtml() {
    const s = bag();
    return BUFFERS.map((b) => `<div class="v2-row${s.eco[b.id] ? ' is-on' : ''}">
      <div class="meta"><strong>${esc(b.name)}</strong><span>${esc(b.hint)} · −${n1(b.cool)} °C · ${fmt(b.kwh)} кВт·ч/год</span></div>
      <button type="button" class="v2-toggle" aria-pressed="${s.eco[b.id] ? 'true' : 'false'}" data-eco="${b.id}" aria-label="${esc(b.name)}"></button>
    </div>`).join('');
  }

  function mount() {
    const reduce = document.documentElement.classList.contains('reduce-motion');
    ED.v2.openShell('Экорадар · зелёные буферы', `
      <div class="v2-layout ecp">
        <div>
          ${mapSvg()}
          <ul class="ecp-legend">
            <li><i class="on"></i>буфер включён</li>
            <li><i class="off"></i>выключен — клик по кольцу</li>
            <li><i class="heat"></i>остров тепла на крышах</li>
          </ul>
          <div class="v2-iskra">${ED.art && ED.art.iskraFace ? ED.art.iskraFace() : ''}<p id="eco-say"></p></div>
        </div>
        <div class="v2-panel">
          <h3>Купол чистого воздуха</h3>
          <div class="v2-ring" id="eco-ring" style="--p:0"></div>
          <div class="v2-ring-label"><b id="eco-ring-n">0%</b><span>купол</span></div>
          <div class="v2-stat"><span>Покрытие радара</span><b id="eco-cover">0%</b></div>
          <div class="v2-stat"><span>Остров тепла, лето</span><b id="eco-cool">0 °C</b></div>
          <div class="v2-stat"><span>Оценка на квартал</span><b id="eco-kwh">0</b></div>
          <div class="v2-stat"><span>CO₂</span><b id="eco-co2">0</b></div>
          <div class="v2-stat"><span>Буферы</span><b id="eco-count">0/8</b></div>
          <h3 style="margin-top:12px">План квартала</h3>
          <div id="eco-list">${listHtml()}</div>
          <p class="v2-note">Оценки для квартала, не для одной квартиры: тень, ветер, короткие поездки и ливнёвка. Луч ${reduce ? 'замер' : 'крутится'} — это сектор ЭС-01.</p>
        </div>
      </div>`, {
      foot: [
        el('p', { class: 'ecp-note', id: 'eco-note', text: 'Собери купол.' }),
        el('button', { type: 'button', class: 'btn btn-primary', id: 'eco-apply', text: 'Утвердить план', onclick: apply }),
      ],
    });
    const root = document.getElementById('v2-mod-body');
    if (!root) return;
    root.querySelectorAll('[data-eco]').forEach((node) => {
      node.addEventListener('click', () => toggle(node.getAttribute('data-eco')));
      if (node.tagName !== 'BUTTON') {
        node.addEventListener('keydown', (e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          toggle(node.getAttribute('data-eco'));
        });
      }
    });
  }

  function toggle(id) {
    if (!id || !BUFFERS.some((b) => b.id === id)) return;
    const s = bag();
    s.eco[id] = !s.eco[id];
    persist();
    try { ED.sound.play('click'); } catch (e) { /* тихо */ }
    paint();
  }

  function paint() {
    if (!document.getElementById('eco-cover')) return;
    const s = bag();
    const m = metrics();
    const xp = planXp(m);
    const prev = Number((ED.store.v2 && ED.store.v2.module(MOD).awardedXp) || 0);
    const gain = Math.max(0, xp - prev);
    const why = reason(m);
    document.querySelectorAll('#v2-mod-body [data-eco]').forEach((node) => {
      const id = node.getAttribute('data-eco');
      const on = !!s.eco[id];
      node.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (node.classList.contains('v2-toggle')) node.closest('.v2-row')?.classList.toggle('is-on', on);
      if (node.classList.contains('ecp-ring')) node.classList.toggle('is-on', on);
      document.getElementById(`eco-zone-${id}`)?.classList.toggle('is-on', on);
    });
    document.getElementById('eco-park')?.classList.toggle('is-on', !!s.eco.park);
    document.getElementById('eco-trees')?.classList.toggle('is-on', !!s.eco.park);
    document.getElementById('eco-q4')?.classList.toggle('is-on', !!s.eco.roofs);
    const ring = document.getElementById('eco-ring');
    if (ring) {
      ring.style.setProperty('--p', String(m.cover));
      ring.classList.toggle('is-heat', m.cover < 40);
      ring.classList.toggle('is-mid', m.cover >= 40 && m.cover < 70);
    }
    const set = (id, text) => { const n = document.getElementById(id); if (n) n.textContent = text; };
    set('eco-ring-n', `${m.cover}%`);
    set('eco-cover', `${m.cover}%`);
    set('eco-cool', m.cool > 0.05 ? `−${n1(m.cool)} °C` : '0 °C');
    set('eco-kwh', `${fmt(m.kwh)} кВт·ч/год`);
    set('eco-co2', `−${fmt(m.co2)} кг/год`);
    set('eco-count', `${m.count}/8`);
    set('eco-say', iskra(m));
    const note = document.getElementById('eco-note');
    if (note) {
      note.textContent = why || (gain ? `План на ${fmt(xp)} XP, в журнал добавится ${fmt(gain)}.` : 'Этот купол уже в журнале.');
    }
    const btn = document.getElementById('eco-apply');
    if (btn) btn.textContent = xp ? (gain ? `Утвердить план (+${fmt(gain)} XP)` : 'План уже в журнале') : 'Рано утверждать';
  }

  function apply() {
    const m = metrics();
    const xp = planXp(m);
    if (!xp) {
      ED.ui.toast(reason(m), { ico: 'lock' });
      return;
    }
    const prev = Number((ED.store.v2 && ED.store.v2.module(MOD).awardedXp) || 0);
    const gain = Math.max(0, xp - prev);
    const rec = ED.store.v2 ? ED.store.v2.module(MOD) : {};
    if (rec.sig === m.sig && gain < 8) {
      ED.ui.toast('Этот план уже в журнале опыта', { ico: 'check' });
      return;
    }
    if (ED.store.v2) {
      ED.store.v2.patchModule(MOD, {
        awardedXp: Math.max(prev, xp),
        sig: m.sig,
        cover: m.cover,
        status: 'done',
      });
    }
    if (gain && ED.v2 && ED.v2.addXp) ED.v2.addXp(gain, 'Эко-план квартала');
    else ED.ui.toast('Сильнее этот план опыта не даст', { ico: 'star' });
    if (gain) {
      try { ED.ui.speak('Эко-план района принят. Зелёные буферы усиливают чистый воздух.'); } catch (e) { /* без голоса */ }
    }
    paint();
  }

  function open() {
    try { ED.ui.speak('Эко-радар района. Размещай зелёные буферы там, где воздух грязнее.'); } catch (e) { /* без голоса */ }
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

  const api = { id: 'eco-radar', label: 'Экорадар', open };
  publish('eco-radar', api);
  publish('eco', api);
})(window.ED);
