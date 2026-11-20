/* иллюстрации городских акций — всё нарисовано кодом в SVG */
(function (ED) {
  const A = {};

  /* окна дома: часть гаснет во время акции, часть горит (там люди дома) */
  const windows = (x0, y0, cols, rows, keep = []) => {
    let s = '';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const k = r * cols + c;
        const cls = keep.includes(k) ? 'ev-win-keep' : 'ev-win';
        s += `<rect class="${cls}" x="${x0 + c * 22}" y="${y0 + r * 26}" width="12" height="15" rx="2"/>`;
      }
    }
    return s;
  };

  /* площадь Энергограда: «до» и «во время» Часа Земли */
  A.earthCity = () => {
    const stars = [[40, 30], [96, 52], [150, 22], [212, 44], [268, 18], [330, 36], [388, 24], [446, 50], [502, 20], [560, 40], [612, 26], [70, 72], [590, 70], [250, 64], [470, 74]];
    const bulbs = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const x = 150 + 340 * t;
      const y = 112 + 4 * 34 * t * (1 - t);
      bulbs.push(`<circle class="ev-deco ev-bulb" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="4.5" fill="${['#ffd34d', '#ff6b6b', '#3fe0c5', '#63b8ff'][i % 4]}"/>`);
    }
    return `<svg class="ev-art ev-city" viewBox="0 0 640 290" role="img" aria-label="Площадь Энергограда вечером: ратуша, дома, магазин, светофор и переход">
      <defs>
        <linearGradient id="ev-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050b1a"/><stop offset="1" stop-color="#1c3260"/></linearGradient>
        <radialGradient id="ev-glow"><stop offset="0" stop-color="#ffe7a1" stop-opacity=".85"/><stop offset="1" stop-color="#ffe7a1" stop-opacity="0"/></radialGradient>
        <linearGradient id="ev-cone" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe7a1" stop-opacity=".55"/><stop offset="1" stop-color="#ffe7a1" stop-opacity="0"/></linearGradient>
      </defs>
      <rect width="640" height="290" fill="url(#ev-sky)"/>
      <g class="ev-stars" fill="#e9f1ff">${stars.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.4 : 2}"/>`).join('')}</g>
      <!-- дома слева и справа -->
      <g fill="#14233f">
        <rect x="10" y="96" width="120" height="150"/><rect x="510" y="86" width="120" height="160"/>
      </g>
      <g>${windows(24, 110, 5, 5, [3, 11, 17])}${windows(524, 100, 5, 5, [1, 8, 14, 22])}</g>
      <!-- ратуша -->
      <rect x="248" y="104" width="144" height="142" fill="#1d2f52"/>
      <rect x="296" y="56" width="48" height="56" fill="#22375f"/>
      <path d="M290 58 L320 30 L350 58 Z" fill="#2a4373"/>
      <circle cx="320" cy="80" r="13" fill="#e9f1ff"/><path d="M320 72 V80 L326 84" stroke="#14233f" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <g fill="#2b4677">${[0, 1, 2, 3].map((i) => `<rect x="${262 + i * 34}" y="128" width="16" height="40" rx="8"/>`).join('')}</g>
      <rect x="306" y="196" width="28" height="50" fill="#0e1a30"/>
      <g class="ev-keep"><circle cx="320" cy="190" r="4" fill="#ffe7a1"/></g>
      <!-- подсветка фасада: два луча снизу вверх -->
      <g class="ev-deco"><path d="M262 246 L232 104 L300 104 Z" fill="url(#ev-cone)"/><path d="M378 246 L340 104 L408 104 Z" fill="url(#ev-cone)"/></g>
      <!-- гирлянда -->
      <path d="M150 112 Q320 180 490 112" fill="none" stroke="#3a4a66" stroke-width="1.5"/>
      ${bulbs.join('')}
      <!-- магазин с рекламой -->
      <rect x="140" y="186" width="96" height="60" fill="#182a49"/>
      <g class="ev-deco"><rect x="146" y="170" width="84" height="20" rx="4" fill="#ff6b9a"/><text x="188" y="185" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">РЕКЛАМА</text></g>
      <rect x="150" y="200" width="34" height="38" fill="#0e1a30"/>
      <!-- улица и переход -->
      <rect y="246" width="640" height="44" fill="#232c3d"/>
      <g fill="#e9f1ff" opacity=".85">${[0, 1, 2, 3, 4].map((i) => `<rect x="${430 + i * 14}" y="250" width="8" height="36"/>`).join('')}</g>
      <!-- фонарь у перехода — работает всегда -->
      <g class="ev-keep"><rect x="414" y="168" width="4" height="78" fill="#7d8aa3"/><rect x="404" y="164" width="24" height="7" rx="3" fill="#7d8aa3"/><ellipse cx="416" cy="214" rx="38" ry="44" fill="url(#ev-glow)"/></g>
      <!-- светофор — работает всегда -->
      <g class="ev-keep"><rect x="486" y="176" width="4" height="70" fill="#7d8aa3"/><rect x="478" y="150" width="20" height="44" rx="5" fill="#0b1424" stroke="#7d8aa3"/><circle cx="488" cy="161" r="5" fill="#ff6b6b"/><circle cx="488" cy="176" r="5" fill="#3a2a10"/><circle cx="488" cy="186" r="4" fill="#123a22"/></g>
      <!-- подписи во время акции -->
      <g class="ev-tags" font-size="12" font-weight="700">
        <g transform="translate(372 132)"><rect width="108" height="22" rx="6" fill="rgba(11,20,36,.9)" stroke="#4ade80"/><text x="54" y="15" text-anchor="middle" fill="#bdf5cf">переход освещён</text></g>
        <g transform="translate(500 120)"><rect width="92" height="22" rx="6" fill="rgba(11,20,36,.9)" stroke="#4ade80"/><text x="46" y="15" text-anchor="middle" fill="#bdf5cf">светофор горит</text></g>
        <g transform="translate(20 66)"><rect width="104" height="22" rx="6" fill="rgba(11,20,36,.9)" stroke="#ffd34d"/><text x="52" y="15" text-anchor="middle" fill="#ffe9a8">видно звёзды!</text></g>
      </g>
    </svg>`;
  };

  /* карта: дом → колледж, три пути */
  A.routes = {
    a: 'M90 104 V121 H200 V199 H560 V216',
    b: 'M90 104 V121 H420 V199 H560 V216',
    c: 'M90 104 L150 64 L330 64 L420 112 V199 H560 V216',
  };
  A.carRoute = () => `<svg class="ev-art ev-route" viewBox="0 0 640 300" role="img" aria-label="Схема района: дом, дорога с пешеходным переходом, стройка и колледж">
      <rect width="640" height="300" fill="#11233c"/>
      <!-- стройка -->
      <rect x="140" y="26" width="220" height="80" rx="6" fill="#2b2a24" stroke="#ffad4a" stroke-width="3" stroke-dasharray="10 7"/>
      <path d="M300 96 V40 H346 M300 40 L270 58" stroke="#ffad4a" stroke-width="4" fill="none"/>
      <text x="196" y="72" font-size="16" font-weight="800" fill="#ffd9a6">СТРОЙКА</text>
      <!-- тротуары и дорога -->
      <rect y="112" width="640" height="18" fill="#3a4a63"/><rect y="190" width="640" height="18" fill="#3a4a63"/>
      <rect y="130" width="640" height="60" fill="#262f40"/>
      <path d="M0 160 H640" stroke="#e9f1ff" stroke-width="2" stroke-dasharray="18 14" opacity=".5"/>
      <g fill="#e9f1ff">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="404" y="${133 + i * 9.4}" width="32" height="5"/>`).join('')}</g>
      <!-- машины -->
      <g><rect x="240" y="138" width="48" height="20" rx="6" fill="#ff6b6b"/><rect x="520" y="164" width="48" height="20" rx="6" fill="#63b8ff"/></g>
      <!-- дом и колледж -->
      <g><rect x="50" y="34" width="80" height="70" fill="#2a4373"/><path d="M44 36 L90 8 L136 36 Z" fill="#3d5a94"/><rect x="82" y="78" width="16" height="26" fill="#0e1a30"/><text x="90" y="26" text-anchor="middle" font-size="12" font-weight="800" fill="#e9f1ff">ДОМ</text></g>
      <g><rect x="500" y="216" width="120" height="76" fill="#1d6b5e"/><rect x="552" y="262" width="16" height="30" fill="#0e1a30"/><text x="560" y="244" text-anchor="middle" font-size="12" font-weight="800" fill="#e9fff9">КОЛЛЕДЖ</text></g>
      <!-- пути -->
      <g class="ev-paths" fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
        ${Object.entries(A.routes).map(([id, d]) => `<path data-r="${id}" d="${d}"/>`).join('')}
      </g>
      <g class="ev-walker"></g>
    </svg>`;

  /* остановка с табло */
  A.busBoard = () => `<svg class="ev-art ev-bus" viewBox="0 0 640 220" role="img" aria-label="Остановка с электронным табло: автобус №3 до рынка через 4 минуты, №12 до колледжа через 7 минут">
      <rect width="640" height="220" fill="#12233d"/>
      <rect y="182" width="640" height="38" fill="#262f40"/>
      <!-- навес -->
      <rect x="40" y="40" width="250" height="10" rx="4" fill="#7d8aa3"/><rect x="50" y="50" width="6" height="132" fill="#7d8aa3"/><rect x="274" y="50" width="6" height="132" fill="#7d8aa3"/>
      <!-- табло -->
      <rect x="70" y="62" width="190" height="78" rx="8" fill="#060a12" stroke="#33415c" stroke-width="3"/>
      <g font-family="Consolas, monospace" font-size="15" font-weight="700" fill="#ffb347">
        <text x="84" y="92">№3</text><text x="124" y="92">Рынок</text><text x="246" y="92" text-anchor="end">4 мин</text>
        <text x="84" y="122" class="ev-blink">№12</text><text x="124" y="122">Колледж</text><text x="246" y="122" text-anchor="end">7 мин</text>
      </g>
      <rect x="92" y="150" width="150" height="10" rx="4" fill="#33415c"/>
      <!-- автобус -->
      <g transform="translate(340 92)">
        <rect width="260" height="86" rx="14" fill="#3fe0c5"/>
        <rect x="14" y="12" width="232" height="34" rx="6" fill="#0e3a4a"/>
        <rect x="14" y="56" width="40" height="30" fill="#0e3a4a"/>
        <rect x="200" y="2" width="46" height="18" rx="3" fill="#060a12"/><text x="223" y="16" text-anchor="middle" font-size="13" font-weight="800" fill="#ffb347">12</text>
        <circle cx="62" cy="88" r="14" fill="#1b2433"/><circle cx="206" cy="88" r="14" fill="#1b2433"/>
        <path d="M70 70 h20 l6 -10" stroke="#0e3a4a" stroke-width="4" fill="none"/>
      </g>
    </svg>`;

  /* кухня: кран, чайник, шкафчик под раковиной */
  A.waterKitchen = (spots) => `<svg class="ev-art ev-kitchen" viewBox="0 0 640 300" role="img" aria-label="Кухня: раковина с краном, чайник и шкафчик под раковиной">
      <rect width="640" height="300" fill="#1a2c4a"/>
      <g stroke="#22385d" stroke-width="2">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M${i * 80} 0 V150"/>`).join('')}<path d="M0 50 H640 M0 100 H640"/></g>
      <rect y="150" width="640" height="16" fill="#c9d6ea"/>
      <rect y="166" width="640" height="134" fill="#2d4470"/>
      <!-- лужица — подсказка -->
      <ellipse class="ev-puddle" cx="300" cy="292" rx="70" ry="7" fill="#63b8ff" opacity=".45"/>
      <!-- шкафчик -->
      <g class="ev-spot" data-spot="cabinet" tabindex="0" role="button" aria-label="${spots.cabinet}">
        <rect class="ev-hit" x="200" y="170" width="200" height="118" rx="6"/>
        <g class="ev-inside">
          <rect x="206" y="174" width="188" height="110" fill="#0e1a30"/>
          <path d="M300 174 V214 Q300 228 316 228 H360" stroke="#9aa7bd" stroke-width="10" fill="none"/>
          <circle cx="330" cy="228" r="7" fill="#ff6b3d"/>
          <g class="ev-drops" fill="#63b8ff"><path d="M330 238 q-5 8 0 12 q5 -4 0 -12z"/><path class="d2" d="M330 238 q-5 8 0 12 q5 -4 0 -12z"/></g>
          <g transform="translate(232 240)"><rect width="66" height="22" rx="6" fill="rgba(30,10,4,.9)" stroke="#ffad4a"/><text x="33" y="16" text-anchor="middle" font-size="13" font-weight="800" fill="#ffd9a6">+48 °C</text></g>
        </g>
        <g class="ev-doors"><rect x="206" y="174" width="92" height="110" rx="4" fill="#3d5a94"/><rect x="302" y="174" width="92" height="110" rx="4" fill="#3d5a94"/><rect x="282" y="220" width="8" height="20" rx="3" fill="#c9d6ea"/><rect x="310" y="220" width="8" height="20" rx="3" fill="#c9d6ea"/></g>
      </g>
      <!-- раковина и кран -->
      <rect x="236" y="140" width="128" height="16" rx="6" fill="#9aa7bd"/>
      <g class="ev-spot" data-spot="tap" tabindex="0" role="button" aria-label="${spots.tap}">
        <rect class="ev-hit" x="270" y="64" width="64" height="80" rx="8"/>
        <path d="M300 140 V92 Q300 78 314 78 H326 V94" stroke="#c9d6ea" stroke-width="10" fill="none" stroke-linecap="round"/>
        <rect x="290" y="96" width="22" height="8" rx="3" fill="#ff6b6b"/><rect x="290" y="110" width="22" height="8" rx="3" fill="#63b8ff"/>
      </g>
      <!-- чайник -->
      <g class="ev-spot" data-spot="kettle" tabindex="0" role="button" aria-label="${spots.kettle}">
        <rect class="ev-hit" x="452" y="74" width="98" height="80" rx="8"/>
        <path d="M466 150 L474 96 H528 L536 150 Z" fill="#e9f1ff"/><path d="M536 108 q18 4 10 26" stroke="#e9f1ff" stroke-width="6" fill="none"/><rect x="486" y="86" width="30" height="10" rx="4" fill="#9aa7bd"/>
      </g>
    </svg>`;

  /* питьевой фонтанчик в парке */
  A.fountain = () => `<svg class="ev-art ev-fountain" viewBox="0 0 640 240" role="img" aria-label="Питьевой фонтанчик в парке, вода течёт без остановки">
      <rect width="640" height="240" fill="#173a35"/>
      <rect y="196" width="640" height="44" fill="#2a4a3a"/>
      <g fill="#1f6b4f"><circle cx="90" cy="96" r="58"/><circle cx="560" cy="88" r="64"/><circle cx="470" cy="120" r="40"/></g>
      <g fill="#5a3d26"><rect x="84" y="140" width="12" height="60"/><rect x="554" y="140" width="12" height="60"/></g>
      <!-- фонтанчик -->
      <rect x="300" y="110" width="40" height="90" rx="6" fill="#9aa7bd"/>
      <ellipse cx="320" cy="110" rx="46" ry="12" fill="#c9d6ea"/>
      <rect x="326" y="128" width="20" height="10" rx="4" fill="#3fe0c5"/>
      <path class="ev-stream" d="M322 104 Q336 70 352 106" stroke="#8fd3ff" stroke-width="5" fill="none" stroke-dasharray="8 6"/>
      <ellipse class="ev-pool" cx="330" cy="204" rx="64" ry="7" fill="#63b8ff" opacity=".5"/>
      <g class="ev-tag-bad" transform="translate(380 70)"><rect width="150" height="24" rx="6" fill="rgba(11,20,36,.9)" stroke="#ff6074"/><text x="75" y="16" text-anchor="middle" font-size="13" font-weight="700" fill="#ffc2cb">течёт без остановки</text></g>
      <g class="ev-tag-ok" transform="translate(380 70)"><rect width="150" height="24" rx="6" fill="rgba(11,20,36,.9)" stroke="#4ade80"/><text x="75" y="16" text-anchor="middle" font-size="13" font-weight="700" fill="#bdf5cf">вода — по кнопке</text></g>
    </svg>`;

  /* значок акции: медаль с цветом и символом */
  A.eventBadge = (ev) => {
    const sym = {
      drop: '<path d="M60 30 C60 30 80 52 80 66 a20 20 0 0 1 -40 0 C40 52 60 30 60 30 Z" fill="#fff"/>',
      hint: '<path d="M60 30 a20 20 0 0 1 12 36 v8 h-24 v-8 a20 20 0 0 1 12 -36 Z" fill="#fff"/><rect x="50" y="78" width="20" height="6" rx="2" fill="#fff"/>',
      bike: '<g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><circle cx="44" cy="68" r="12"/><circle cx="78" cy="68" r="12"/><path d="M44 68 l12 -20 h16 l6 20 M56 48 l-4 -8 h-6"/></g>',
    }[ev.icon] || '';
    return `<svg class="ev-badge" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="56" fill="${ev.color}"/>
      <circle cx="60" cy="60" r="47" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="5 5" opacity=".7"/>
      ${sym}
    </svg>`;
  };

  ED.art.events = A;
})(window.ED);
