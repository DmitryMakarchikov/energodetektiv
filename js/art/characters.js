/* персонажи: Искра и Макс + картинка для главного меню */
(function (ED) {
  ED.art = ED.art || {};
  let uid = 0;

  /* искра — робот-помощник */
  ED.art.iskra = (mood = 'happy') => {
    const id = `isk${++uid}`;
    const eyes = mood === 'worried'
      ? '<path d="M40 60 h14 M66 60 h14" stroke="#ffd34d" stroke-width="5" stroke-linecap="round"/>'
      : '<path d="M40 62 q7 -10 14 0 M66 62 q7 -10 14 0" stroke="#7CFF9A" stroke-width="5" fill="none" stroke-linecap="round"/>';
    return `<svg viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <radialGradient id="${id}-g"><stop offset="0" stop-color="#7CFF9A" stop-opacity=".7"/><stop offset="1" stop-color="#7CFF9A" stop-opacity="0"/></radialGradient>
        <linearGradient id="${id}-h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cdd8e6"/></linearGradient>
      </defs>
      <ellipse cx="60" cy="114" rx="22" ry="4" fill="#000" opacity=".25"/>
      <g class="float">
        <circle cx="60" cy="62" r="56" fill="url(#${id}-g)" opacity=".5"/>
        <line x1="60" y1="24" x2="60" y2="12" stroke="#cfd8e3" stroke-width="3"/>
        <circle cx="60" cy="9" r="5" fill="#FF9F43"/>
        <path d="M22 46 L8 24 L30 36 Z" fill="#7CFF9A"/>
        <path d="M98 46 L112 24 L90 36 Z" fill="#7CFF9A"/>
        <rect x="18" y="24" width="84" height="64" rx="30" fill="url(#${id}-h)"/>
        <rect x="28" y="36" width="64" height="40" rx="20" fill="#0c1626"/>
        <g class="blink">${eyes}</g>
        <path d="M52 70 q8 5 16 0" stroke="#7CFF9A" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>
        <ellipse cx="60" cy="100" rx="20" ry="12" fill="#e3e9f1"/>
        <circle cx="60" cy="99" r="6" fill="#7CFF9A"/>
        <path d="M38 96 q-12 -2 -16 8 M82 96 q12 -2 16 8" stroke="#cfd8e3" stroke-width="5" fill="none" stroke-linecap="round"/>
      </g>
    </svg>`;
  };

  /* аватар Искры для подсказок в модулях */
  ED.art.iskraFace = (mood = 'happy') =>
    `<span class="face" aria-hidden="true">${ED.art.iskra(mood)}</span>`;

  /* макс — энергодетектив, 15 лет */
  ED.art.max = () => `<svg viewBox="0 0 240 280" aria-hidden="true">
      <path d="M30 280 Q34 196 120 188 Q206 196 210 280 Z" fill="#e5a23a"/>
      <path d="M86 192 L120 250 L154 192 Q120 182 86 192 Z" fill="#26324a"/>
      <path d="M70 200 Q64 240 72 280 M170 200 Q176 240 168 280" stroke="#c4832a" stroke-width="5" fill="none"/>
      <rect x="104" y="160" width="32" height="34" rx="10" fill="#d9a27e"/>
      <ellipse cx="120" cy="112" rx="46" ry="56" fill="#ecc19f"/>
      <ellipse cx="73" cy="118" rx="9" ry="14" fill="#e3b08c"/>
      <ellipse cx="167" cy="118" rx="9" ry="14" fill="#e3b08c"/>
      <path d="M72 102 Q66 52 104 44 Q126 30 152 44 Q178 58 170 104 Q160 74 136 70 Q112 82 92 72 Q80 84 72 102 Z" fill="#3a2618"/>
      <path d="M100 48 Q112 30 132 36 Q118 42 112 56 Z" fill="#4a3220"/>
      <rect x="70" y="76" width="100" height="12" rx="6" fill="#243d30"/>
      <circle cx="102" cy="82" r="12" fill="#243d30"/><circle cx="102" cy="82" r="8" fill="#7CFF9A"/>
      <circle cx="138" cy="82" r="12" fill="#243d30"/><circle cx="138" cy="82" r="8" fill="#7CFF9A"/>
      <circle cx="99" cy="79" r="2.5" fill="#fff" opacity=".8"/><circle cx="135" cy="79" r="2.5" fill="#fff" opacity=".8"/>
      <path d="M96 104 q8 -5 16 0 M128 104 q8 -5 16 0" stroke="#3a2618" stroke-width="4" fill="none" stroke-linecap="round"/>
      <g class="blink"><ellipse cx="104" cy="116" rx="5" ry="6" fill="#2a1a10"/><ellipse cx="136" cy="116" rx="5" ry="6" fill="#2a1a10"/></g>
      <path d="M118 120 q-4 12 2 14" stroke="#c98d6b" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M106 142 q14 10 28 0" stroke="#8a4a3a" stroke-width="4" fill="none" stroke-linecap="round"/>
      <g transform="translate(150 206) rotate(-14)">
        <rect x="0" y="0" width="64" height="44" rx="10" fill="#1a3326" stroke="#7CFF9A" stroke-width="2"/>
        <rect x="8" y="8" width="48" height="28" rx="6" fill="#0d3b45"/>
        <path d="M14 26 q6 -12 12 0 t12 0 t12 0" stroke="#7CFF9A" stroke-width="3" fill="none"/>
        <rect x="22" y="44" width="16" height="30" rx="5" fill="#1a3326"/>
      </g>
      <ellipse cx="176" cy="246" rx="16" ry="12" fill="#ecc19f"/>
    </svg>`;

  /* картинка главного меню: ночной Энергоград и луч сканера */
  ED.art.menu = () => {
    const rnd = ED.u.seeded(42);
    let stars = '';
    for (let i = 0; i < 60; i++) {
      stars += `<circle class="twinkle" style="animation-delay:${(rnd() * 4).toFixed(2)}s" cx="${(rnd() * 800).toFixed(0)}" cy="${(rnd() * 260).toFixed(0)}" r="${(rnd() * 1.6 + 0.4).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`;
    }
    let city = '';
    let x = -10;
    let n = 0;
    while (x < 820) {
      const w = 50 + rnd() * 60;
      const h = 120 + rnd() * 180;
      const y = 470 - h;
      city += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${n % 2 ? '#12261c' : '#1a3326'}"/>`;
      for (let wy = y + 14; wy < 460; wy += 22) {
        for (let wx = x + 8; wx < x + w - 12; wx += 16) {
          const r = rnd();
          let c = '';
          if (r > 0.93) c = 'fill="#7CFF9A" class="leak-e"';
          else if (r > 0.9) c = 'fill="#FF9F43" class="leak-t"';
          else if (r > 0.5) c = 'fill="#c8e6a0" opacity=".55"';
          if (c) city += `<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="8" height="12" rx="1" ${c}/>`;
        }
      }
      x += w + 6;
      n++;
    }
    const turbine = (tx, ty, s) => `<g transform="translate(${tx} ${ty}) scale(${s})">
        <path d="M-3 0 L-6 140 L6 140 L3 0 Z" fill="#2f4f3c"/>
        ${ED.kit.rotor(70)}
      </g>`;
    return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="mn-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06140f"/><stop offset=".55" stop-color="#0C1A14"/><stop offset="1" stop-color="#1a2e22"/></linearGradient>
        <linearGradient id="mn-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7CFF9A" stop-opacity=".55"/><stop offset="1" stop-color="#7CFF9A" stop-opacity="0"/></linearGradient>
        <radialGradient id="mn-moon"><stop offset="0" stop-color="#fff8dc"/><stop offset=".55" stop-color="#ffe0a8"/><stop offset="1" stop-color="#FF9F43" stop-opacity="0"/></radialGradient>
        <linearGradient id="mn-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#153226"/><stop offset="1" stop-color="#0a1812"/></linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#mn-sky)"/>
      ${stars}
      <circle cx="640" cy="110" r="78" fill="url(#mn-moon)" opacity=".45"/>
      <circle cx="640" cy="110" r="34" fill="#fff6d8"/>
      <path d="M0 400 Q160 330 320 380 T640 360 T800 380 V600 H0 Z" fill="url(#mn-hill)"/>
      ${turbine(150, 270, 0.9)}${turbine(250, 300, 0.7)}${turbine(560, 290, 0.8)}
      ${city}
      <rect x="0" y="468" width="800" height="132" fill="#08140f"/>
      <path d="M0 500 H800" stroke="#1a3a2a" stroke-width="3"/>
      <g class="sweep"><polygon points="262,538 820,230 820,560" fill="url(#mn-beam)"/></g>
      <g transform="translate(40 330) scale(1.05)">${ED.art.max().replace('<svg viewBox="0 0 240 280" aria-hidden="true">', '').replace('</svg>', '')}</g>
      <g transform="translate(560 300) scale(1.25)">${ED.art.iskra().replace(/<svg[^>]*>/, '').replace('</svg>', '')}</g>
    </svg>`;
  };
})(window.ED);
