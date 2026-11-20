/* карта Энергограда */
(function (ED) {
  ED.art = ED.art || {};

  const POS = { apartment: [290, 380], college: [720, 250], city: [990, 470] };

  /* дома-кубики */
  function block(x, y, w, h, seed, roof = '#2a3a58') {
    const rnd = ED.u.seeded(seed);
    let win = '';
    for (let wy = y + 8; wy < y + h - 6; wy += 12) {
      for (let wx = x + 6; wx < x + w - 6; wx += 10) {
        if (rnd() > 0.45) win += `<rect x="${wx}" y="${wy}" width="5" height="6" fill="#ffd27a" opacity="${(0.4 + rnd() * 0.6).toFixed(2)}"/>`;
      }
    }
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#1f2d48"/><rect x="${x}" y="${y}" width="${w}" height="6" rx="3" fill="${roof}"/>${win}`;
  }

  const tree = (x, y, r = 12) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#1f5a45"/><circle cx="${x - 3}" cy="${y - 3}" r="${r * 0.6}" fill="#2b7a5c"/>`;

  function pin(c, compact) {
    const [x, y] = POS[c.id];
    /* на телефоне: пины крупнее, подписи — в списке под картой */
    if (compact) {
      const color = c.locked ? '#4a5a73' : c.done ? '#ffd34d' : '#3fe0c5';
      return `<g class="map-pin${c.locked ? ' is-locked' : ''}" data-case="${c.id}" transform="translate(${x} ${y}) scale(2)" tabindex="0" role="button" aria-label="Дело №${c.num}: ${c.title}">
        ${c.locked ? '' : `<circle class="pin-pulse" cx="0" cy="-58" r="30" fill="none" stroke="${color}" stroke-width="3"/>`}
        <g class="pin-body">
          <path class="pin-ring" d="M0 0 C-22 -28 -28 -44 -28 -58 a28 28 0 1 1 56 0 c0 14 -6 30 -28 58z" fill="${color}" stroke="#0b1424" stroke-width="3"/>
          <circle cx="0" cy="-58" r="17" fill="#0b1424"/>
          ${c.locked
            ? '<rect x="-7" y="-60" width="14" height="11" rx="2" fill="#8a9bb5"/><path d="M-4 -60 v-4 a4 4 0 0 1 8 0 v4" stroke="#8a9bb5" stroke-width="2.4" fill="none"/>'
            : `<text x="0" y="-52" text-anchor="middle" font-size="17" font-weight="800" fill="${color}">${Number(c.num)}</text>`}
        </g>
      </g>`;
    }
    const color = c.locked ? '#4a5a73' : c.done ? '#ffd34d' : '#3fe0c5';
    const stars = [0, 1, 2].map((i) => `<use href="#i-star" x="${-36 + i * 26}" y="40" width="20" height="20" class="${i < (c.stars || 0) ? 'mstar on' : 'mstar'}"/>`).join('');
    const label = c.locked ? 'закрыто' : c.done ? 'раскрыто' : 'новое дело';
    return `<g class="map-pin${c.locked ? ' is-locked' : ''}" data-case="${c.id}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="Дело №${c.num}: ${c.title} — ${label}">
      ${c.locked ? '' : `<circle class="pin-pulse" cx="0" cy="-58" r="30" fill="none" stroke="${color}" stroke-width="3"/>`}
      <g class="pin-body">
        <path class="pin-ring" d="M0 0 C-22 -28 -28 -44 -28 -58 a28 28 0 1 1 56 0 c0 14 -6 30 -28 58z" fill="${color}" stroke="#0b1424" stroke-width="3"/>
        <circle cx="0" cy="-58" r="17" fill="#0b1424"/>
        ${c.locked
          ? '<rect x="-7" y="-60" width="14" height="11" rx="2" fill="#8a9bb5"/><path d="M-4 -60 v-4 a4 4 0 0 1 8 0 v4" stroke="#8a9bb5" stroke-width="2.4" fill="none"/>'
          : `<text x="0" y="-52" text-anchor="middle" font-size="17" font-weight="800" fill="${color}">${Number(c.num)}</text>`}
      </g>
      <g transform="translate(0 12)">
        <rect x="-104" y="0" width="208" height="66" rx="12" fill="#09111f" fill-opacity=".92" stroke="${color}" stroke-opacity=".6"/>
        <text x="0" y="22" text-anchor="middle" font-size="15" font-weight="700" fill="#e9f1ff">№${c.num} · ${c.title}</text>
        ${stars}
      </g>
    </g>`;
  }

  ED.art.map = (cases, { compact = false } = {}) => {
    let blocks = '';
    blocks += block(200, 230, 46, 90, 1) + block(254, 210, 58, 110, 2) + block(320, 240, 40, 80, 3);
    blocks += block(620, 150, 200, 70, 4, '#3a4a6a');
    blocks += block(880, 330, 50, 70, 5) + block(940, 300, 40, 100, 6) + block(1040, 340, 60, 60, 7) + block(1110, 300, 46, 100, 8);
    blocks += block(90, 470, 60, 60, 9) + block(470, 470, 70, 50, 10) + block(560, 500, 50, 40, 11);
    let trees = '';
    [[470, 300], [500, 330], [450, 340], [530, 300], [560, 360], [150, 330], [120, 300], [860, 520], [900, 560], [1080, 560], [400, 560], [660, 400], [690, 430]].forEach(([x, y], i) => { trees += tree(x, y, 10 + (i % 3) * 3); });
    const turbine = (tx, ty) => `<g transform="translate(${tx} ${ty})"><rect x="-2" y="0" width="4" height="60" fill="#41557a"/>${ED.kit.rotor(34)}</g>`;
    return `<svg viewBox="0 0 1200 640" role="group" aria-label="Карта Энергограда">
      <defs>
        <pattern id="mp-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0 H0 V40" fill="none" stroke="#ffffff" stroke-opacity=".03"/></pattern>
        <linearGradient id="mp-river" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b4d7a"/><stop offset="1" stop-color="#143a5e"/></linearGradient>
      </defs>
      <rect width="1200" height="640" fill="#0e2034"/>
      <rect width="1200" height="640" fill="url(#mp-grid)"/>
      <path d="M1200 60 C 980 120, 900 220, 820 330 S 560 600, 380 640 L 300 640 C 500 580, 700 420, 760 320 S 980 100, 1200 20 Z" fill="url(#mp-river)"/>
      <path d="M0 430 H1200 M600 0 V640 M0 150 C 300 190, 500 120, 1200 200" stroke="#23344e" stroke-width="22" fill="none"/>
      <path d="M0 430 H1200 M600 0 V640 M0 150 C 300 190, 500 120, 1200 200" stroke="#3a4d6b" stroke-width="2" stroke-dasharray="14 12" fill="none"/>
      <rect x="520" y="404" width="160" height="52" fill="#23344e"/>
      ${trees}${blocks}
      ${turbine(1100, 90)}${turbine(1150, 120)}${turbine(60, 60)}
      <text x="1000" y="610" font-size="14" fill="#5d7aa3" letter-spacing="3">р. ЭНЕРГИЧКА</text>
      ${cases.map((c) => pin(c, compact)).join('')}
    </svg>`;
  };
})(window.ED);
