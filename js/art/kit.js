/* общие детали для сцен: окна, батареи, лампы, люди */
(function (ED) {
  const K = {};

  /* градиенты, общие для всех сцен (p — префикс, чтобы id не пересекались) */
  K.defs = (p) => `
    <linearGradient id="${p}-sky" x1="0" y1="0" x2="0" y2="1">
      <stop class="sky-a" offset="0" stop-color="#0d1a3d"/><stop class="sky-b" offset="1" stop-color="#2c4275"/>
    </linearGradient>
    <linearGradient id="${p}-shade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#000" stop-opacity=".32"/><stop offset=".35" stop-color="#000" stop-opacity="0"/>
      <stop offset=".85" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/>
    </linearGradient>
    <radialGradient id="${p}-warm">
      <stop offset="0" stop-color="#ffe2a6" stop-opacity=".85"/><stop offset="1" stop-color="#ffe2a6" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${p}-white">
      <stop offset="0" stop-color="#f4fbff" stop-opacity=".9"/><stop offset="1" stop-color="#f4fbff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${p}-heat">
      <stop offset="0" stop-color="#fff3b0"/><stop offset=".35" stop-color="#ffb347"/>
      <stop offset=".7" stop-color="#ff4d2e" stop-opacity=".6"/><stop offset="1" stop-color="#ff2a1a" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${p}-warmth">
      <stop offset="0" stop-color="#ffc56b" stop-opacity=".8"/><stop offset="1" stop-color="#ff8a3d" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${p}-cold">
      <stop offset="0" stop-color="#e8f7ff"/><stop offset=".4" stop-color="#59b8ff"/>
      <stop offset="1" stop-color="#2a6dff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${p}-zone-e">
      <stop offset="0" stop-color="#7CFF9A" stop-opacity=".05"/><stop offset=".75" stop-color="#7CFF9A" stop-opacity=".35"/>
      <stop offset="1" stop-color="#7CFF9A" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${p}-zone-t">
      <stop offset="0" stop-color="#FF9F43" stop-opacity=".05"/><stop offset=".75" stop-color="#FF9F43" stop-opacity=".38"/>
      <stop offset="1" stop-color="#FF9F43" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${p}-cone" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff3d6" stop-opacity=".42"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="${p}-metal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#cdd6df"/><stop offset=".5" stop-color="#f1f5f9"/><stop offset="1" stop-color="#b8c3ce"/>
    </linearGradient>
    <linearGradient id="${p}-screen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3aa0ff"/><stop offset="1" stop-color="#1b4fd6"/>
    </linearGradient>`;

  /* окно с ночным (или дневным) городом за стеклом */
  K.window = ({ x, y, w, h, p, seed = 1, cls = '' }) => {
    const rnd = ED.u.seeded(seed);
    let city = '';
    let bx = x + 2;
    while (bx < x + w - 4) {
      const bw = Math.min(16 + rnd() * 26, x + w - bx - 2);
      const bh = h * (0.2 + rnd() * 0.42);
      const by = y + h - bh;
      city += `<rect class="city-bld" x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="#111c36"/>`;
      for (let wy = by + 6; wy < y + h - 8; wy += 12) {
        for (let wx = bx + 3; wx < bx + bw - 5; wx += 8) {
          if (rnd() > 0.55) city += `<rect class="city-win" x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="4" height="6" fill="#ffd27a" opacity="${(0.45 + rnd() * 0.55).toFixed(2)}"/>`;
        }
      }
      bx += bw + 3;
    }
    const tr = y + h * 0.3;
    return `<g class="win ${cls}">
      <rect x="${x - 9}" y="${y - 9}" width="${w + 18}" height="${h + 18}" rx="4" fill="#dfe6ed"/>
      <rect class="glass" x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${p}-sky)"/>
      <circle class="moon" cx="${x + w * 0.72}" cy="${y + h * 0.16}" r="9" fill="#fff6d8" opacity=".9"/>
      ${city}
      <path d="M${x + 12} ${y + h - 14} L${x + w * 0.42} ${y + 14}" stroke="#fff" stroke-opacity=".1" stroke-width="12"/>
      <rect x="${x + w / 2 - 4}" y="${y}" width="8" height="${h}" fill="#e9eef3"/>
      <rect x="${x}" y="${tr}" width="${w}" height="7" fill="#e9eef3"/>
      <rect x="${x + w / 2 + 10}" y="${y + h * 0.55}" width="5" height="22" rx="2" fill="#b7c2cc"/>
      <rect x="${x - 18}" y="${y + h + 7}" width="${w + 36}" height="12" rx="3" fill="#f4f6f8"/>
    </g>`;
  };

  /* батарея-гармошка */
  K.radiator = (x, y, w, h, cls = '') => {
    const n = Math.max(4, Math.round(w / 15));
    const fw = w / n;
    let fins = '';
    for (let i = 0; i < n; i++) {
      fins += `<rect x="${(x + i * fw + 1.5).toFixed(1)}" y="${y}" width="${(fw - 3).toFixed(1)}" height="${h}" rx="${((fw - 3) / 2).toFixed(1)}" fill="#e3e8ed"/>`;
      fins += `<rect x="${(x + i * fw + fw / 2 - 1).toFixed(1)}" y="${y + 8}" width="2" height="${h - 16}" fill="#c3ccd5"/>`;
    }
    return `<g class="radiator ${cls}">
      <rect x="${x - 10}" y="${y + h - 14}" width="${w + 20}" height="7" rx="3" fill="#c7d0d8"/>
      <rect x="${x - 10}" y="${y + 10}" width="${w + 20}" height="7" rx="3" fill="#c7d0d8"/>
      ${fins}
      <rect x="${x - 16}" y="${y + h - 16}" width="8" height="40" fill="#b8c1ca"/>
    </g>`;
  };

  /* потолочная панель со световым конусом */
  K.panel = (x, y, w, floor, cls = '', p = 'co') => `<g class="hit-part ${cls}">
      <polygon class="cone" points="${x},${y + 8} ${x + w},${y + 8} ${x + w + 46},${floor} ${x - 46},${floor}" fill="url(#${p}-cone)"/>
      <rect class="lamp-off" x="${x}" y="${y}" width="${w}" height="9" rx="3" fill="#8b96a5"/>
      <rect class="lamp-on" x="${x}" y="${y}" width="${w}" height="9" rx="3" fill="#fffbea"/>
    </g>`;

  /* человек со спины (сидит за партой) */
  K.back = (x, y, shirt = '#4f7cac', hair = '#2b1d14', s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
      <path d="M-26 46 Q-26 14 0 12 Q26 14 26 46 Z" fill="${shirt}"/>
      <circle cx="0" cy="0" r="15" fill="#e3b08c"/>
      <path d="M-15 -2 Q-14 -18 0 -17 Q15 -18 15 -2 Q15 8 9 12 L-9 12 Q-15 8 -15 -2 Z" fill="${hair}"/>
    </g>`;

  /* человек лицом (стоит) */
  K.front = (x, y, shirt = '#7a5cc0', hair = '#3a2618', s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
      <rect x="-14" y="64" width="11" height="58" rx="5" fill="#243d30"/>
      <rect x="3" y="64" width="11" height="58" rx="5" fill="#243d30"/>
      <path d="M-22 70 Q-24 24 0 22 Q24 24 22 70 Z" fill="${shirt}"/>
      <circle cx="0" cy="6" r="15" fill="#e8b894"/>
      <path d="M-15 4 Q-15 -12 0 -12 Q15 -12 15 4 Q10 -4 0 -4 Q-10 -4 -15 4 Z" fill="${hair}"/>
      <circle cx="-5" cy="6" r="1.8" fill="#2a1a10"/><circle cx="5" cy="6" r="1.8" fill="#2a1a10"/>
    </g>`;

  /* растение в горшке */
  K.plant = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
      <ellipse cx="-12" cy="-30" rx="9" ry="22" fill="#3f8f5a" transform="rotate(-28 -12 -30)"/>
      <ellipse cx="12" cy="-32" rx="9" ry="22" fill="#4fa36a" transform="rotate(26 12 -32)"/>
      <ellipse cx="0" cy="-40" rx="8" ry="24" fill="#5bb377"/>
      <path d="M-16 -10 h32 l-5 26 h-22 z" fill="#c4683f"/>
    </g>`;

  /* настенные часы — стрелки ставятся из js */
  K.clock = (x, y, r, cls = '') => `<g class="clock ${cls}" transform="translate(${x} ${y})">
      <circle r="${r}" fill="#f7f7f2" stroke="#243d30" stroke-width="4"/>
      ${[0, 1, 2, 3].map((i) => `<rect x="-1.5" y="${-r + 4}" width="3" height="6" fill="#243d30" transform="rotate(${i * 90})"/>`).join('')}
      <line class="hand-h" x1="0" y1="0" x2="0" y2="${-r * 0.5}" stroke="#243d30" stroke-width="4" stroke-linecap="round"/>
      <line class="hand-m" x1="0" y1="0" x2="0" y2="${-r * 0.78}" stroke="#243d30" stroke-width="2.5" stroke-linecap="round"/>
      <circle r="3" fill="#ff6b3d"/>
    </g>`;

  /* провод для электрослоя */
  K.wire = (d, cls = '') => `<path class="wire ${cls}" d="${d}"/>`;

  /* ширина таблички под текст */
  K.tagW = (text) => (text.length * 11.4 + 20).toFixed(0);

  /* табличка с мощностью. obj — предмет, который выбирается щелчком по табличке (по умолчанию тот же ключ) */
  K.watt = (x, y, text, key = '', cls = '', obj = key) => `<g class="watt ${cls}" data-watt="${key}"${obj ? ` data-for="${obj}"` : ''} transform="translate(${x} ${y})">
      <rect x="0" y="-19" width="${K.tagW(text)}" height="32" rx="9"/>
      <text x="10" y="5">${text}</text>
    </g>`;

  /* табличка с температурой; obj — к какому предмету она относится */
  K.temp = (x, y, text, cls = '', obj = '') => `<g class="temp-tag ${cls}"${obj ? ` data-for="${obj}"` : ''} transform="translate(${x} ${y})">
      <rect x="0" y="-19" width="${K.tagW(text)}" height="32" rx="9"/>
      <text x="10" y="5">${text}</text>
    </g>`;

  /* вышка сотовой связи: ствол, секторные антенны, красный проблесковый огонь.
     основание группы — у земли, огонь вверху. */
  K.tower = (h = 120) => {
    const top = -h;
    const ant = top + Math.max(8, h * 0.07);
    return `<g class="cell-tower">
      <ellipse cx="0" cy="2" rx="${(h * 0.11).toFixed(1)}" ry="3" fill="#000" opacity=".28"/>
      <rect x="${(-h * 0.09).toFixed(1)}" y="${(-h * 0.045).toFixed(1)}" width="${(h * 0.18).toFixed(1)}" height="${(h * 0.07).toFixed(1)}" rx="1" fill="#4a5148"/>
      <path d="M${(-h * 0.028).toFixed(1)} 0 L${(-h * 0.012).toFixed(1)} ${top.toFixed(1)} L${(h * 0.012).toFixed(1)} ${top.toFixed(1)} L${(h * 0.028).toFixed(1)} 0 Z" fill="#d5dbe2"/>
      <path d="M${(-h * 0.012).toFixed(1)} 0 L${(-h * 0.004).toFixed(1)} ${top.toFixed(1)} L${(h * 0.004).toFixed(1)} ${top.toFixed(1)} L${(h * 0.008).toFixed(1)} 0 Z" fill="#9aa3ad"/>
      <g fill="#eef2f6" stroke="#6d7680" stroke-width="${Math.max(0.4, h * 0.006).toFixed(2)}">
        <rect x="${(-h * 0.055).toFixed(1)}" y="${ant.toFixed(1)}" width="${(h * 0.04).toFixed(1)}" height="${(h * 0.09).toFixed(1)}" rx="0.4"/>
        <rect x="${(h * 0.015).toFixed(1)}" y="${ant.toFixed(1)}" width="${(h * 0.04).toFixed(1)}" height="${(h * 0.09).toFixed(1)}" rx="0.4"/>
        <rect x="${(-h * 0.016).toFixed(1)}" y="${(ant - h * 0.02).toFixed(1)}" width="${(h * 0.032).toFixed(1)}" height="${(h * 0.07).toFixed(1)}" rx="0.4"/>
      </g>
      <circle class="tower-glow" cx="0" cy="${(top - h * 0.025).toFixed(1)}" r="${(h * 0.045).toFixed(1)}" fill="#ff2a2a" opacity=".4"/>
      <circle class="tower-beacon" cx="0" cy="${(top - h * 0.025).toFixed(1)}" r="${(h * 0.016).toFixed(1)}" fill="#ff3b3b"/>
    </g>`;
  };

  /* секретный энергофантом — виден только в своём режиме сканера */
  K.ghost = (id, x, y, cls, color) => `<g class="obj ghost ${cls}" data-obj="${id}" transform="translate(${x} ${y})">
      <g class="ghost-body">
        <path d="M0 -28 C-20 -28 -24 -10 -24 4 L-24 26 L-16 19 L-8 26 L0 19 L8 26 L16 19 L24 26 L24 4 C24 -10 20 -28 0 -28 Z" fill="${color}"/>
        <circle cx="-8" cy="-6" r="4" fill="#0C1A14"/><circle cx="8" cy="-6" r="4" fill="#0C1A14"/>
        <path d="M-6 6 q6 6 12 0" stroke="#0C1A14" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M3 -24 l-6 10 h5 l-2 8 l7 -11 h-5 z" fill="#FF9F43"/>
      </g>
    </g>`;

  /* тёплый воздух поднимается */
  K.warmFlow = (x, y, p, cls = '') => `<g class="${cls}">
      ${[0, 1, 2].map((i) => `<path class="warm-flow d${i + 1}" d="M${x - 30 + i * 30} ${y} q-14 -24 0 -48 q14 -24 0 -48" stroke="#ffb347" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>`).join('')}
    </g>`;

  ED.kit = K;
})(window.ED);
