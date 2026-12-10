/* сцена: энергоградский колледж (аудитория, коридор, серверная, компьютерный класс, учительская) */
(function (ED) {
  const K = ED.kit;
  const P = 'co';
  ED.scenes = ED.scenes || {};

  const room = (x, w, grad) => `
    <rect x="${x}" y="122" width="${w}" height="618" fill="url(#${grad})"/>
    <rect x="${x}" y="122" width="${w}" height="618" fill="url(#co-shade)"/>
    <rect x="${x}" y="740" width="${w}" height="60" fill="#8d8a84"/>
    <rect x="${x}" y="736" width="${w}" height="6" fill="#000" opacity=".22"/>
    <line x1="${x}" y1="770" x2="${x + w}" y2="770" stroke="#000" stroke-opacity=".12" stroke-width="2"/>`;

  /* парта: столешница + передняя панель */
  const desk = (x, y, w) => `<rect x="${x}" y="${y}" width="${w}" height="10" rx="2" fill="#a77c55"/>
    <rect x="${x + 6}" y="${y + 10}" width="${w - 12}" height="38" fill="#8a6446"/>`;

  /* монитор */
  const monitor = (x, y) => `<g>
    <rect x="${x}" y="${y}" width="44" height="32" rx="3" fill="#1b212b"/>
    <rect class="pc-scr" x="${x + 3}" y="${y + 3}" width="38" height="24" rx="2" fill="url(#co-screen)"/>
    <rect class="pc-win" x="${x + 7}" y="${y + 7}" width="14" height="8" rx="1" fill="#fff" opacity=".5"/>
    <rect x="${x + 19}" y="${y + 32}" width="6" height="8" fill="#1b212b"/>
    <rect x="${x + 12}" y="${y + 39}" width="20" height="4" rx="2" fill="#1b212b"/>
    <circle class="pc-led" cx="${x + 40}" cy="${y + 30}" r="2" fill="#ffb347" style="display:none"/>
  </g>`;

  const building = () => `
    <rect width="1600" height="900" fill="#0A1812"/>
    <rect x="0" y="0" width="1600" height="78" fill="#152820"/>
    <rect x="0" y="78" width="1600" height="44" fill="#3a5244"/><rect x="0" y="78" width="1600" height="6" fill="#4c6454"/>
    <rect x="0" y="800" width="1600" height="46" fill="#3a5244"/><rect x="0" y="800" width="1600" height="5" fill="#566e5c"/>
    <rect x="0" y="846" width="1600" height="54" fill="#0e1624"/>
    <rect x="0" y="122" width="24" height="678" fill="#4a5e50"/><rect x="1576" y="122" width="24" height="678" fill="#4a5e50"/>`;

  const walls = () => [480, 780, 920, 1330].map((x) => `<rect x="${x}" y="122" width="20" height="678" fill="#566e5c"/><rect x="${x}" y="122" width="4" height="678" fill="#6b8470"/>`).join('');

  /* статичный мир: стены, мебель, окна */
  const world = () => `
    ${room(24, 456, 'co-wall-a')}
    ${room(500, 280, 'co-wall-c')}
    ${room(800, 120, 'co-wall-s')}
    ${room(940, 390, 'co-wall-p')}
    ${room(1350, 226, 'co-wall-t')}

    <!-- аудитория 101 -->
    <g data-obj="screen101" class="obj">
      <rect x="54" y="180" width="222" height="156" rx="4" fill="#243d30"/>
      <rect x="60" y="186" width="210" height="144" fill="#eef2f6"/>
    </g>
    ${K.clock(424, 172, 18, 'clk')}
    <g data-obj="window101" class="obj">
      ${K.window({ x: 330, y: 200, w: 120, h: 236, p: P, seed: 21 })}
      ${K.radiator(334, 604, 112, 104)}
      <g class="st-w101-open">
        <polygon points="394,200 450,200 444,436 394,436" fill="#e9eef3" opacity=".55"/>
        <polygon points="396,196 452,196 446,214 398,214" fill="#0d1526"/>
        <path d="M410 186 q10 -16 24 -4" stroke="#bfe3ff" stroke-width="3" fill="none" opacity=".8"/>
      </g>
      <g class="st-w101-note" style="display:none">
        <rect x="346" y="442" width="86" height="22" rx="2" fill="#fff8c4" transform="rotate(-3 389 453)"/>
        <text x="352" y="458" font-size="11" fill="#5a4a1e" transform="rotate(-3 389 453)">Проветриваем на переменах!</text>
      </g>
    </g>
    ${desk(44, 600, 268)}
    <g class="ppl ppl-101">${K.back(84, 604, '#4f7cac', '#2b1d14')}${K.back(150, 606, '#c75b5b', '#6b3a1e')}${K.back(216, 604, '#5bb377', '#1a1a1a')}${K.back(280, 606, '#e9a83a', '#4a3220')}</g>
    ${desk(30, 694, 292)}
    <g class="ppl ppl-101">${K.back(70, 700, '#7a5cc0', '#2b1d14', 1.12)}${K.back(150, 702, '#3fa7a0', '#8a5a2e', 1.12)}${K.back(232, 700, '#d46a8f', '#1a1a1a', 1.12)}${K.back(300, 702, '#4f7cac', '#5a3a20', 1.12)}</g>
    <g class="ppl ppl-101">${K.front(306, 478, '#2f4f7f', '#5a4a3a', 0.95)}</g>

    <!-- коридор -->
    <rect x="510" y="462" width="102" height="324" rx="3" fill="#7a8796"/>
    <rect x="518" y="470" width="86" height="316" rx="2" fill="#c9d3dc"/>
    <rect x="526" y="604" width="70" height="8" rx="4" fill="#8f9ba8"/>
    <rect x="560" y="480" width="34" height="80" rx="2" fill="#a8d0e6" opacity=".6"/>
    <g data-obj="schedule" class="obj">
      <rect x="640" y="318" width="124" height="154" rx="4" fill="#8a6a4a"/>
      <rect x="648" y="326" width="108" height="138" fill="#c9a06a"/>
      <rect x="656" y="334" width="48" height="60" fill="#fff" transform="rotate(-2 680 364)"/>
      <rect x="710" y="338" width="40" height="50" fill="#fffbe0" transform="rotate(3 730 363)"/>
      <rect x="660" y="402" width="88" height="54" fill="#fff"/>
      <line x1="666" y1="414" x2="738" y2="414" stroke="#4f7cac" stroke-width="3"/>
      <line x1="666" y1="426" x2="730" y2="426" stroke="#9aa6b2" stroke-width="2"/>
      <line x1="666" y1="436" x2="734" y2="436" stroke="#9aa6b2" stroke-width="2"/>
      <line x1="666" y1="446" x2="716" y2="446" stroke="#ff6b3d" stroke-width="2"/>
      <circle cx="680" cy="336" r="3" fill="#ff4d4d"/><circle cx="730" cy="340" r="3" fill="#4f7cac"/><circle cx="704" cy="404" r="3" fill="#5bb377"/>
    </g>
    ${K.clock(702, 252, 24, 'clk')}
    <g data-obj="extinguisher" class="obj">
      <rect x="618" y="650" width="18" height="56" rx="7" fill="#d93a3a"/>
      <rect x="622" y="642" width="10" height="10" fill="#2a2f38"/>
      <path d="M632 646 q12 2 10 18" stroke="#2a2f38" stroke-width="3" fill="none"/>
    </g>
    <g data-obj="bench" class="obj">
      <rect x="650" y="700" width="116" height="12" rx="3" fill="#a77c55"/>
      <rect x="658" y="712" width="8" height="40" fill="#5a4a3a"/><rect x="750" y="712" width="8" height="40" fill="#5a4a3a"/>
    </g>
    <g class="ppl ppl-corr">${K.front(574, 610, '#2b4034', '#2a2a2a', 1)}<rect x="560" y="640" width="28" height="7" rx="2" fill="#ffd34d" opacity=".9"/></g>

    <!-- серверная -->
    <rect x="812" y="196" width="96" height="24" rx="3" fill="#ffd34d"/>
    <text x="818" y="213" font-size="13" font-weight="700" fill="#2a2416">СЕРВЕРНАЯ</text>
    <rect x="812" y="240" width="96" height="38" rx="6" fill="#e9eef3"/>
    <line x1="820" y1="268" x2="900" y2="268" stroke="#9aa6b2" stroke-width="3"/>

    <!-- компьютерный класс -->
    <g data-obj="whiteboard" class="obj">
      <rect x="966" y="192" width="150" height="112" rx="4" fill="#9aa6b2"/>
      <rect x="972" y="198" width="138" height="100" fill="#fbfdff"/>
      <path d="M984 220 h60 M984 236 h90 M984 252 h40" stroke="#4f7cac" stroke-width="3"/>
      <path d="M1052 270 l14 -20 l14 20 z" fill="none" stroke="#ff6b3d" stroke-width="3"/>
    </g>
    <g data-obj="pcWindow" class="obj">
      ${K.window({ x: 1190, y: 200, w: 116, h: 236, p: P, seed: 33 })}
      ${K.radiator(1194, 604, 108, 104)}
    </g>
    ${desk(950, 616, 230)}
    <g class="ppl ppl-pc">${K.back(990, 620, '#5bb377', '#2b1d14')}${K.back(1044, 622, '#4f7cac', '#1a1a1a')}${K.back(1098, 620, '#e9a83a', '#6b3a1e')}${K.back(1150, 622, '#c75b5b', '#2b1d14')}</g>
    ${desk(960, 700, 230)}
    <g class="ppl ppl-pc">${K.back(1000, 706, '#7a5cc0', '#4a3220', 1.1)}${K.back(1056, 708, '#3fa7a0', '#1a1a1a', 1.1)}${K.back(1110, 706, '#d46a8f', '#2b1d14', 1.1)}${K.back(1164, 708, '#4f7cac', '#8a5a2e', 1.1)}</g>

    <!-- учительская -->
    <g data-obj="staffWindow" class="obj">
      ${K.window({ x: 1446, y: 200, w: 96, h: 236, p: P, seed: 44 })}
      ${K.radiator(1448, 604, 92, 104)}
    </g>
    <rect x="1358" y="650" width="78" height="10" rx="2" fill="#a77c55"/>
    <rect x="1364" y="660" width="8" height="126" fill="#6b4f36"/><rect x="1422" y="660" width="8" height="126" fill="#6b4f36"/>
    ${K.plant(1560, 786, 0.9)}
    <g class="ppl ppl-staff">${K.front(1494, 598, '#9a4f7c', '#3a2618', 1)}</g>`;

  /* то, что светится: лампы, экраны, проектор, сервер */
  const emissive = () => `
    <g data-obj="emptyLights" class="obj">
      ${K.panel(36, 123, 70, 740, 'l-101', P)}${K.panel(232, 123, 70, 740, 'l-101', P)}${K.panel(360, 123, 70, 740, 'l-101', P)}
    </g>
    <g data-obj="emptyLights" class="obj">
      ${K.panel(1372, 123, 42, 740, 'l-staff', P)}${K.panel(1480, 123, 42, 740, 'l-staff', P)}
    </g>
    <g data-obj="pcLights" class="obj">
      ${K.panel(990, 123, 80, 740, 'l-pc', P)}${K.panel(1190, 123, 80, 740, 'l-pc', P)}
    </g>
    <g data-obj="corridor" class="obj">
      ${K.panel(520, 123, 52, 740, 'l-corr', P)}${K.panel(612, 123, 52, 740, 'l-corr', P)}${K.panel(704, 123, 52, 740, 'l-corr', P)}
      <g class="hit-part">
        <ellipse class="nobox" cx="628" cy="320" rx="60" ry="50" fill="url(#co-warm)" opacity=".5" pointer-events="none"/>
        <path d="M618 300 h22 l-4 18 h-14 z" fill="#ffe2a6"/>
        <rect x="626" y="290" width="6" height="10" fill="#2a2f38"/>
      </g>
    </g>
    <g data-obj="exitSign" class="obj">
      <rect x="518" y="426" width="86" height="34" rx="4" fill="#1fae5b"/>
      <rect x="518" y="426" width="86" height="34" rx="4" fill="none" stroke="#bfffd9" stroke-width="2" opacity=".6"/>
      <text x="530" y="449" font-size="16" font-weight="800" fill="#fff">ВЫХОД</text>
      <ellipse class="nobox" cx="561" cy="443" rx="70" ry="30" fill="#1fae5b" opacity=".2" pointer-events="none"/>
    </g>
    <g data-obj="projector" class="obj">
      <polygon class="beam" points="150,152 60,190 60,328 270,328 270,190" fill="#fffbe0" opacity=".12" pointer-events="none"/>
      <g class="slide-lesson">
        <rect x="62" y="188" width="206" height="140" fill="#1f4f8f"/>
        <text x="74" y="214" font-size="16" font-weight="800" fill="#fff">Связь района</text>
        <rect x="76" y="290" width="22" height="26" fill="#7CFF9A"/><rect x="106" y="270" width="22" height="46" fill="#7CFF9A"/><rect x="136" y="250" width="22" height="66" fill="#ffd34d"/>
        <line x1="214" y1="316" x2="214" y2="248" stroke="#fff" stroke-width="3"/>
        <rect x="206" y="246" width="6" height="12" fill="#fff"/><rect x="216" y="246" width="6" height="12" fill="#fff"/>
        <circle cx="214" cy="240" r="3" fill="#ff3b3b"/>
      </g>
      <g class="slide-nosignal">
        <rect x="62" y="188" width="206" height="140" fill="#1b3fd6"/>
        <text x="112" y="264" font-size="17" font-weight="700" fill="#fff">Нет сигнала</text>
      </g>
      <rect x="172" y="122" width="6" height="18" fill="#2a2f38"/>
      <rect x="146" y="138" width="60" height="22" rx="6" fill="#dfe6ed"/>
      <circle cx="152" cy="149" r="7" fill="#1a3326"/><circle cx="152" cy="149" r="3" fill="#8fd3ff" class="proj-lens"/>
      <circle class="proj-led" cx="198" cy="145" r="2.5" fill="#4dff88"/>
    </g>
    <g data-obj="server" class="obj">
      <rect x="822" y="378" width="76" height="408" rx="4" fill="#1c222c"/>
      ${Array.from({ length: 12 }, (_, i) => `<rect x="828" y="${388 + i * 32}" width="64" height="24" rx="2" fill="#262e3a"/>
        <circle class="led-blink l${(i % 3) + 1}" cx="836" cy="${400 + i * 32}" r="2.4" fill="${i % 4 === 0 ? '#ffd34d' : '#4dff88'}"/>
        <circle class="led-blink l${((i + 1) % 3) + 1}" cx="844" cy="${400 + i * 32}" r="2.4" fill="#4dff88"/>
        <rect x="856" y="${396 + i * 32}" width="30" height="8" rx="1" fill="#11161d"/>`).join('')}
    </g>
    <g data-obj="pcs" class="obj">
      ${monitor(962, 574)}${monitor(1016, 574)}${monitor(1070, 574)}${monitor(1124, 574)}
      ${monitor(974, 658)}${monitor(1028, 658)}${monitor(1082, 658)}${monitor(1136, 658)}
    </g>
    <g data-obj="printer" class="obj">
      <rect x="1364" y="612" width="66" height="38" rx="5" fill="#e9eef3"/>
      <rect x="1370" y="604" width="54" height="10" rx="3" fill="#cfd8e1"/>
      <rect class="lcd" x="1372" y="620" width="34" height="14" rx="2" fill="#8dff9c"/>
      <text class="lcd-text" x="1375" y="631" font-size="10" font-weight="700" fill="#0d3b18">Готов</text>
      <circle cx="1416" cy="627" r="4" fill="#7CFF9A"/>
      <rect x="1376" y="640" width="42" height="6" rx="2" fill="#fff"/>
    </g>`;

  const darkness = () => `
    <rect class="dark dark-101" x="24" y="122" width="456" height="678" fill="#040a16" opacity="0" pointer-events="none"/>
    <rect class="dark dark-corr" x="500" y="122" width="280" height="678" fill="#040a16" opacity="0" pointer-events="none"/>
    <rect class="dark dark-srv" x="800" y="122" width="120" height="678" fill="#040a16" opacity="0" pointer-events="none"/>
    <rect class="dark dark-pc" x="940" y="122" width="390" height="678" fill="#040a16" opacity="0" pointer-events="none"/>
    <rect class="dark dark-staff" x="1350" y="122" width="226" height="678" fill="#040a16" opacity="0" pointer-events="none"/>`;

  const electric = () => `
    <g class="st-l101">${K.wire('M480 130 H 60', 'hot')}${K.watt(300, 176, '3×36 Вт', 'l101', 'warn', 'emptyLights')}</g>
    <g class="st-proj">${K.wire('M175 122 V 138')}${K.watt(180, 372, '250 Вт', 'projector', 'warn')}</g>
    <g class="st-corr">${K.wire('M500 130 H 780', 'hot')}${K.watt(560, 170, '3×36 Вт', 'corridor')}</g>
    ${K.wire('M628 280 V 296')}
    ${K.watt(522, 404, 'аварийный · всегда', 'exit', '', 'exitSign')}
    ${K.wire('M860 340 V 378', 'hot')}${K.watt(812, 352, '400 Вт', 'server')}
    <g class="st-pcs">${K.wire('M940 760 H 1180')}${K.wire('M990 760 V 616 M1044 760 V 616 M1098 760 V 616 M1150 760 V 616')}${K.watt(990, 548, '8×60 Вт', 'pcs')}</g>
    <g class="st-lpc">${K.wire('M940 130 H 1300')}</g>
    ${K.wire('M1396 700 V 650')}${K.watt(1360, 584, '25 Вт', 'printer', 'warn')}
    <g class="st-lstaff">${K.wire('M1350 130 H 1540', 'hot')}${K.watt(1400, 176, '2×18 Вт', 'lstaff', 'warn', 'emptyLights')}</g>`;

  const thermal = () => `
    <ellipse class="heat-blob" cx="390" cy="656" rx="80" ry="64" fill="url(#co-heat)"/>
    <ellipse class="heat-blob" cx="1248" cy="656" rx="76" ry="62" fill="url(#co-heat)"/>
    <ellipse class="heat-blob" cx="1494" cy="656" rx="68" ry="60" fill="url(#co-heat)"/>
    <g class="st-w101-cold">
      <ellipse cx="420" cy="214" rx="40" ry="14" fill="url(#co-heat)" opacity=".8"/>
      <ellipse class="cold-flow" cx="380" cy="490" rx="110" ry="46" fill="url(#co-cold)"/>
      <ellipse cx="300" cy="560" rx="170" ry="60" fill="url(#co-cold)" opacity=".55"/>
      ${K.temp(200, 470, '+14 °C у окна', 'cold', 'window101')}
    </g>
    <g class="ppl ppl-101">
      ${[84, 150, 216, 280].map((x) => `<ellipse cx="${x}" cy="625" rx="30" ry="38" fill="url(#co-warmth)"/>`).join('')}
      ${[70, 150, 232, 300].map((x) => `<ellipse cx="${x}" cy="722" rx="32" ry="40" fill="url(#co-warmth)"/>`).join('')}
      <ellipse cx="306" cy="530" rx="34" ry="66" fill="url(#co-warmth)"/>
    </g>
    <g class="ppl ppl-pc">
      ${[990, 1044, 1098, 1150].map((x) => `<ellipse cx="${x}" cy="640" rx="28" ry="36" fill="url(#co-warmth)"/>`).join('')}
      ${[1000, 1056, 1110, 1164].map((x) => `<ellipse cx="${x}" cy="726" rx="30" ry="38" fill="url(#co-warmth)"/>`).join('')}
    </g>
    <g class="ppl ppl-staff"><ellipse cx="1494" cy="660" rx="34" ry="66" fill="url(#co-warmth)"/></g>
    <g class="ppl ppl-corr"><ellipse cx="574" cy="672" rx="34" ry="66" fill="url(#co-warmth)"/></g>
    <ellipse class="heat-blob" cx="860" cy="580" rx="52" ry="170" fill="url(#co-heat)"/>
    <ellipse cx="860" cy="290" rx="50" ry="24" fill="url(#co-cold)"/>
    ${K.temp(812, 760, '+35 °C', '', 'server')}
    <g class="st-pcs">
      ${[984, 1038, 1092, 1146].map((x) => `<ellipse cx="${x}" cy="592" rx="24" ry="20" fill="url(#co-warmth)"/>`).join('')}
      ${[996, 1050, 1104, 1158].map((x) => `<ellipse cx="${x}" cy="676" rx="24" ry="20" fill="url(#co-warmth)"/>`).join('')}
    </g>
    <circle class="heat-blob st-proj" cx="176" cy="150" r="34" fill="url(#co-heat)"/>
    <ellipse cx="1396" cy="628" rx="36" ry="22" fill="url(#co-warmth)"/>
    ${K.ghost('ghostB', 1118, 200, 'ghost-t', '#9fd6ff')}`;

  function render() {
    return `<svg class="scene-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Этаж колледжа в разрезе: аудитория 101, коридор, серверная, компьютерный класс и учительская">
      <defs>
        ${K.defs(P)}
        <linearGradient id="co-wall-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9c6d6"/><stop offset="1" stop-color="#97a7bc"/></linearGradient>
        <linearGradient id="co-wall-c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9c6b6"/><stop offset="1" stop-color="#86a796"/></linearGradient>
        <linearGradient id="co-wall-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4c5e50"/><stop offset="1" stop-color="#3a4a3e"/></linearGradient>
        <linearGradient id="co-wall-p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7d0c4"/><stop offset="1" stop-color="#bbb2a3"/></linearGradient>
        <linearGradient id="co-wall-t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9c3d8"/><stop offset="1" stop-color="#a9a2bf"/></linearGradient>
      </defs>
      <g class="layer-world">
        ${building()}${world()}${darkness()}${emissive()}${walls()}
      </g>
      <g class="layer-electric">${electric()}</g>
      <g class="layer-thermal">${thermal()}</g>
      <g class="layer-marks"></g>
    </svg>`;
  }

  const SKY = {
    '09:00': ['#6fb0f0', '#cfe7ff'],
    '15:00': ['#8fbde6', '#f3dcae'],
    '19:00': ['#28366b', '#f0905f'],
    '23:00': ['#060c22', '#1b2550'],
  };

  const vis = (svg, sel, on) => svg.querySelectorAll(sel).forEach((n) => { n.style.display = on ? '' : 'none'; });

  function lamps(svg, cls, on, day) {
    svg.querySelectorAll(`.${cls}`).forEach((g) => {
      g.querySelector('.lamp-on').style.display = on ? '' : 'none';
      g.querySelector('.lamp-off').style.display = on ? 'none' : '';
      const cone = g.querySelector('.cone');
      cone.style.display = on ? '' : 'none';
      cone.setAttribute('opacity', day ? '.35' : '1');
    });
  }

  function setWatt(svg, key, text, warn) {
    const g = svg.querySelector(`[data-watt="${key}"]`);
    if (!g) return;
    g.querySelector('text').textContent = text;
    g.querySelector('rect').setAttribute('width', K.tagW(text));
    g.classList.toggle('warn', !!warn);
  }

  function update(svg, run) {
    const t = run.time || '19:00';
    const s = run.solved;
    const day = t === '09:00' || t === '15:00';
    const night = t === '23:00';

    /* небо и город за окнами */
    const [a, b] = SKY[t];
    svg.querySelector('#co-sky .sky-a').setAttribute('stop-color', a);
    svg.querySelector('#co-sky .sky-b').setAttribute('stop-color', b);
    svg.querySelectorAll('.city-win').forEach((n) => { n.style.display = day ? 'none' : ''; });
    svg.querySelectorAll('.city-bld').forEach((n) => n.setAttribute('fill', day ? '#7d97b8' : '#111c36'));
    vis(svg, '.moon', night);

    /* часы */
    const hour = Number(t.slice(0, 2)) % 12;
    svg.querySelectorAll('.clk .hand-h').forEach((n) => n.setAttribute('transform', `rotate(${hour * 30})`));
    svg.querySelectorAll('.clk .hand-m').forEach((n) => n.setAttribute('transform', 'rotate(0)'));

    /* люди по расписанию */
    vis(svg, '.ppl-101', day);
    vis(svg, '.ppl-pc', t === '09:00');
    vis(svg, '.ppl-staff', day);
    vis(svg, '.ppl-corr', night);

    /* свет */
    const lit101 = day || !s.emptyLights;
    const litStaff = day || !s.emptyLights;
    const litPc = t === '09:00' || t === '19:00';
    const corrMain = !night || !s.corridor;
    lamps(svg, 'l-101', lit101, day);
    lamps(svg, 'l-staff', litStaff, day);
    lamps(svg, 'l-pc', litPc, day);
    lamps(svg, 'l-corr', corrMain, day);

    /* проектор */
    const projOn = day || !s.projector;
    vis(svg, '.beam', projOn);
    vis(svg, '.slide-lesson', projOn && day);
    vis(svg, '.slide-nosignal', projOn && !day);
    svg.querySelector('.proj-led').setAttribute('fill', projOn ? '#4dff88' : '#ff4d4d');

    /* компьютеры */
    const pcsOn = t === '09:00' || t === '19:00' || (night && !s.pcs);
    const pcsSleep = night && s.pcs;
    svg.querySelectorAll('.pc-scr').forEach((n) => n.setAttribute('fill', pcsOn ? 'url(#co-screen)' : '#10151d'));
    vis(svg, '.pc-win', pcsOn);
    vis(svg, '.pc-led', pcsSleep);

    /* принтер */
    svg.querySelector('.lcd').setAttribute('fill', s.printer ? '#2c4a33' : '#8dff9c');
    svg.querySelector('.lcd-text').textContent = s.printer ? 'Сон' : 'Готов';
    svg.querySelector('.lcd-text').setAttribute('fill', s.printer ? '#8dff9c' : '#0d3b18');

    /* окно в 101 */
    const wOpen = t === '15:00' && !s.window101;
    vis(svg, '.st-w101-open', wOpen);
    vis(svg, '.st-w101-cold', wOpen);
    vis(svg, '.st-w101-note', t === '15:00' && s.window101);

    /* темнота в комнатах без света */
    const dark = (lit) => (day ? 0 : lit ? (night ? 0.04 : 0) : (night ? 0.68 : 0.45));
    svg.querySelector('.dark-101').setAttribute('opacity', dark(lit101));
    svg.querySelector('.dark-corr').setAttribute('opacity', corrMain ? 0 : 0.42);
    svg.querySelector('.dark-srv').setAttribute('opacity', day ? 0.1 : 0.5);
    svg.querySelector('.dark-pc').setAttribute('opacity', dark(litPc));
    svg.querySelector('.dark-staff').setAttribute('opacity', dark(litStaff));

    /* электрослой */
    const evening = t === '19:00' || night;
    vis(svg, '.st-l101', lit101);
    setWatt(svg, 'l101', '3×36 Вт', evening && !s.emptyLights);
    vis(svg, '.st-lstaff', litStaff);
    setWatt(svg, 'lstaff', '2×18 Вт', evening && !s.emptyLights);
    vis(svg, '.st-lpc', litPc);
    vis(svg, '.st-proj', projOn);
    setWatt(svg, 'projector', '250 Вт', evening && !s.projector);
    vis(svg, '.st-corr', corrMain);
    setWatt(svg, 'corridor', night && !s.corridor ? '3×36 Вт · всю ночь' : '3×36 Вт', night && !s.corridor);
    vis(svg, '.st-pcs', pcsOn);
    setWatt(svg, 'pcs', '8×60 Вт', night && !s.pcs);
    setWatt(svg, 'printer', s.printer ? '2 Вт · сон' : '25 Вт · ждёт', !s.printer);
  }

  ED.scenes.college = { render, update };
})(window.ED);
