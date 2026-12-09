/* сцена: квартира №24 (кухня, гостиная, спальня) */
(function (ED) {
  const K = ED.kit;
  const P = 'ap';
  ED.scenes = ED.scenes || {};

  /* дом: перекрытия, соседи, наружные стены */
  const building = () => `
    <rect width="1600" height="900" fill="#0A1812"/>
    <rect x="0" y="0" width="1600" height="78" fill="#152820"/>
    <rect x="140" y="18" width="160" height="60" fill="#2a2416" opacity=".55"/>
    <rect x="880" y="10" width="220" height="68" fill="#1a3326" opacity=".7"/>
    <rect x="1320" y="22" width="140" height="56" fill="#2a2416" opacity=".45"/>
    <rect x="0" y="78" width="1600" height="44" fill="#3a5244"/>
    <rect x="0" y="78" width="1600" height="6" fill="#4c6454"/>
    <rect x="0" y="800" width="1600" height="46" fill="#3a5244"/>
    <rect x="0" y="800" width="1600" height="5" fill="#566e5c"/>
    <rect x="0" y="846" width="1600" height="54" fill="#0e1624"/>
    <rect x="260" y="860" width="180" height="40" fill="#2a2416" opacity=".4"/>
    <rect x="1100" y="858" width="200" height="42" fill="#1a3326" opacity=".6"/>
    <rect x="0" y="122" width="24" height="678" fill="#4a5e50"/>
    <rect x="1576" y="122" width="24" height="678" fill="#4a5e50"/>`;

  /* межкомнатные стены — рисуются поверх комнат */
  const walls = () => `
    <rect x="500" y="122" width="20" height="678" fill="#566e5c"/>
    <rect x="500" y="122" width="4" height="678" fill="#6b8470"/>
    <rect x="1010" y="122" width="20" height="678" fill="#566e5c"/>
    <rect x="1010" y="122" width="4" height="678" fill="#6b8470"/>`;

  /* пол-паркет */
  const parquet = (x1, x2, color) => {
    let lines = '';
    for (let x = x1 + 30; x < x2; x += 46) lines += `<line x1="${x}" y1="740" x2="${x - 8}" y2="800" stroke="#000" stroke-opacity=".18" stroke-width="2"/>`;
    return `<rect x="${x1}" y="740" width="${x2 - x1}" height="60" fill="${color}"/>${lines}
      <line x1="${x1}" y1="770" x2="${x2}" y2="770" stroke="#000" stroke-opacity=".12" stroke-width="2"/>
      <rect x="${x1}" y="736" width="${x2 - x1}" height="6" fill="#000" opacity=".25"/>`;
  };

  /* кухня */
  const kitchen = () => {
    let tiles = '';
    for (let x = 124; x <= 282; x += 26) tiles += `<line x1="${x}" y1="420" x2="${x}" y2="558" stroke="#d8ccb2" stroke-width="2"/>`;
    for (let y = 420; y <= 558; y += 23) tiles += `<line x1="124" y1="${y}" x2="282" y2="${y}" stroke="#d8ccb2" stroke-width="2"/>`;
    let floor = `<rect x="24" y="740" width="476" height="60" fill="#b49c7c"/>`;
    for (let x = 24; x < 500; x += 40) floor += `<line x1="${x}" y1="740" x2="${x - 6}" y2="800" stroke="#8f7a5d" stroke-width="2"/>`;
    floor += `<line x1="24" y1="770" x2="500" y2="770" stroke="#8f7a5d" stroke-width="2"/><rect x="24" y="736" width="476" height="6" fill="#000" opacity=".25"/>`;
    return `
    <rect x="24" y="122" width="476" height="618" fill="url(#ap-wall-k)"/>
    <rect x="24" y="122" width="476" height="618" fill="url(#ap-shade)"/>
    ${floor}
    <ellipse cx="200" cy="330" rx="220" ry="200" fill="url(#ap-warm)" opacity=".28" pointer-events="none"/>
    <g data-obj="kitchenLamp" class="obj">
      <line x1="200" y1="122" x2="200" y2="166" stroke="#2a2f38" stroke-width="2"/>
      <path d="M178 166 h44 l10 22 h-64z" fill="#2a4034"/>
      <ellipse cx="200" cy="190" rx="20" ry="5" fill="#fff4d6"/>
    </g>
    <g data-obj="cabinets" class="obj">
      <rect x="128" y="190" width="150" height="120" rx="4" fill="#5d7f6a"/>
      <rect x="134" y="196" width="66" height="108" rx="3" fill="#6b8f78"/><rect x="206" y="196" width="66" height="108" rx="3" fill="#6b8f78"/>
      <rect x="190" y="280" width="5" height="18" rx="2" fill="#d9d9d9"/><rect x="211" y="280" width="5" height="18" rx="2" fill="#d9d9d9"/>
    </g>
    <rect x="124" y="420" width="158" height="138" fill="#efe6d2"/>${tiles}
    <rect x="264" y="468" width="15" height="22" rx="3" fill="#fbfbfb" stroke="#c9c0ae"/>
    <circle cx="269" cy="479" r="1.6" fill="#777"/><circle cx="274" cy="479" r="1.6" fill="#777"/>
    <rect x="124" y="558" width="158" height="16" rx="3" fill="#8a6a4a"/>
    <rect x="128" y="574" width="150" height="211" fill="#5d7f6a"/>
    <rect x="132" y="616" width="70" height="160" rx="3" fill="#6b8f78"/>
    <rect x="190" y="640" width="5" height="30" rx="2" fill="#d9d9d9"/>
    <g data-obj="oven" class="obj">
      <rect x="208" y="586" width="66" height="10" rx="2" fill="#243a2e"/>
      <circle cx="220" cy="591" r="3" fill="#9aa5b1"/><circle cx="234" cy="591" r="3" fill="#9aa5b1"/><circle cx="248" cy="591" r="3" fill="#9aa5b1"/><circle cx="262" cy="591" r="3" fill="#9aa5b1"/>
      <rect x="208" y="600" width="66" height="112" rx="4" fill="#243a2e"/>
      <rect x="216" y="618" width="50" height="62" rx="4" fill="#141a22"/>
      <rect x="220" y="606" width="42" height="5" rx="2" fill="#9aa5b1"/>
    </g>
    <g data-obj="manual" class="obj">
      <rect x="132" y="580" width="70" height="30" rx="3" fill="#6b8f78"/>
      <rect x="157" y="592" width="22" height="5" rx="2" fill="#d9d9d9"/>
      <!-- из ящика торчит уголок инструкции, пока её не нашли -->
      <g class="st-manual-hint">
        <path d="M138 583 L146 571 L176 575 L172 583 Z" fill="#fffbe8" stroke="#c9bf9f" stroke-width="1.5"/>
        <line x1="149" y1="576" x2="168" y2="578" stroke="#7a8fc9" stroke-width="2"/>
      </g>
    </g>
    <g data-obj="sink" class="obj">
      <rect x="136" y="554" width="62" height="7" rx="2" fill="#9aa5b1"/>
      <path d="M166 554 v-32 q0 -10 10 -10 h8" stroke="#b9c3cc" stroke-width="5" fill="none" stroke-linecap="round"/>
      <rect x="160" y="548" width="12" height="7" rx="2" fill="#b9c3cc"/>
    </g>
    <g data-obj="kettle" class="obj">
      <g class="st-kettle-steam">
        <path class="steam-p" d="M236 494 q-9 -14 0 -26 q9 -12 0 -24" stroke="#fff" stroke-width="4" fill="none" opacity=".55" stroke-linecap="round"/>
        <path class="steam-p s2" d="M246 496 q-8 -12 0 -22 q8 -10 0 -20" stroke="#fff" stroke-width="3" fill="none" opacity=".4" stroke-linecap="round"/>
      </g>
      <rect x="212" y="550" width="52" height="8" rx="3" fill="#243a2e"/>
      <path d="M220 550 L224 508 Q238 500 252 508 L256 550 Z" fill="#dfe6ee"/>
      <rect x="232" y="512" width="11" height="34" rx="3" fill="#2c3f55"/>
      <rect class="kettle-water" x="232" y="512" width="11" height="34" rx="3" fill="#5fb4ff"/>
      <path d="M256 514 q15 4 9 30" stroke="#243a2e" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M224 518 l-12 -8 l2 10 z" fill="#dfe6ee"/>
      <rect x="228" y="502" width="20" height="6" rx="3" fill="#243a2e"/>
    </g>
    <g data-obj="kWindow" class="obj">${K.window({ x: 296, y: 200, w: 92, h: 236, p: P, seed: 3 })}</g>
    <g data-obj="kRadiator" class="obj">${K.radiator(296, 604, 92, 104)}</g>
    <g id="ap-pantry" data-obj="pantry" class="obj">
      <rect x="28" y="300" width="92" height="485" rx="4" fill="#7a5a3e"/>
      <rect x="34" y="306" width="80" height="220" rx="3" fill="#8a6a4a"/>
      <rect x="34" y="532" width="80" height="246" rx="3" fill="#8a6a4a"/>
      <rect x="104" y="400" width="5" height="34" rx="2" fill="#d9c9a8"/><rect x="104" y="560" width="5" height="34" rx="2" fill="#d9c9a8"/>
    </g>
    <g id="ap-fridge" data-obj="fridge" class="obj">
      <rect x="402" y="380" width="92" height="405" rx="12" fill="url(#ap-metal)"/>
      <line x1="402" y1="520" x2="494" y2="520" stroke="#a9b4bf" stroke-width="3"/>
      <rect x="410" y="450" width="6" height="56" rx="3" fill="#8f9ba8"/><rect x="410" y="532" width="6" height="90" rx="3" fill="#8f9ba8"/>
      <rect x="410" y="778" width="12" height="9" fill="#243a2e"/><rect x="476" y="778" width="12" height="9" fill="#243a2e"/>
      <circle cx="470" cy="560" r="6" fill="#ff6b6b"/><circle cx="452" cy="600" r="5" fill="#ffd34d"/><circle cx="478" cy="618" r="5" fill="#4fa3ff"/>
    </g>
    <!-- записка — отдельный объект поверх холодильника (а не кнопка внутри кнопки) -->
    <g id="ap-note" data-obj="note" class="obj st-note">
      <rect x="424" y="404" width="44" height="50" fill="#fff8c4" transform="rotate(4 446 429)"/>
      <line x1="430" y1="418" x2="462" y2="420" stroke="#7a8fc9" stroke-width="2"/>
      <line x1="430" y1="428" x2="460" y2="430" stroke="#7a8fc9" stroke-width="2"/>
      <line x1="430" y1="438" x2="454" y2="440" stroke="#7a8fc9" stroke-width="2"/>
      <circle cx="446" cy="404" r="5" fill="#ff6b6b"/>
    </g>`;
  };

  /* гостиная */
  const living = () => `
    <rect x="520" y="122" width="490" height="618" fill="url(#ap-wall-l)"/>
    <rect x="520" y="122" width="490" height="618" fill="url(#ap-shade)"/>
    ${parquet(520, 1010, '#7a4f33')}
    <ellipse cx="760" cy="778" rx="150" ry="16" fill="#9c4a4a" opacity=".9"/>
    <ellipse cx="760" cy="300" rx="260" ry="230" fill="url(#ap-warm)" class="ch-glow st-ch-old" opacity=".42" pointer-events="none"/>
    <ellipse cx="760" cy="300" rx="260" ry="230" fill="url(#ap-white)" class="ch-glow st-ch-led" opacity=".3" pointer-events="none" style="display:none"/>
    <g data-obj="picture" class="obj">
      <rect x="840" y="250" width="104" height="74" rx="4" fill="#3b2a1e"/>
      <rect x="847" y="257" width="90" height="60" fill="#8ec5c9"/>
      <path d="M847 300 q24 -22 46 -6 q22 -16 44 2 v21 h-90z" fill="#4f9a6a"/>
      <circle cx="918" cy="272" r="7" fill="#ffd34d"/>
      <line x1="872" y1="296" x2="872" y2="272" stroke="#fff" stroke-width="2"/>
      <path d="M872 272 l-8 -6 M872 272 l9 -3 M872 272 l-1 10" stroke="#fff" stroke-width="2"/>
    </g>
    <g data-obj="lWindow" class="obj">${K.window({ x: 676, y: 200, w: 112, h: 236, p: P, seed: 7 })}</g>
    <g data-obj="lRadiator" class="obj">${K.radiator(676, 604, 112, 104)}</g>
    <g data-obj="aquarium" class="obj">
      <rect x="534" y="600" width="118" height="185" rx="4" fill="#3c2f28"/>
      <rect x="540" y="612" width="50" height="160" rx="3" fill="#4a3a30"/><rect x="596" y="612" width="50" height="160" rx="3" fill="#4a3a30"/>
      <rect x="534" y="480" width="118" height="10" rx="3" fill="#2a2f38"/>
      <rect x="538" y="490" width="110" height="108" rx="3" fill="#1f7fa3" opacity=".9"/>
      <rect x="538" y="490" width="110" height="20" fill="#fff" opacity=".08"/>
      <rect x="540" y="580" width="106" height="16" fill="#c9a56b"/>
      <path d="M556 582 q-6 -30 4 -52 M562 582 q8 -26 -2 -44 M626 582 q-4 -24 6 -40" stroke="#3faa6a" stroke-width="5" fill="none" stroke-linecap="round"/>
      <rect x="630" y="494" width="12" height="40" rx="3" fill="#2a2f38"/>
      <rect x="542" y="500" width="5" height="60" rx="2" fill="#d9a03c" opacity=".8"/>
      <g class="fish f1"><path d="M580 530 q12 -9 24 0 q-12 9 -24 0 z M604 530 l9 -7 v14 z" fill="#ff9d3c"/><circle cx="586" cy="528" r="1.6" fill="#222"/></g>
      <g class="fish f2"><path d="M600 560 q10 -7 20 0 q-10 7 -20 0 z M620 560 l7 -6 v12 z" fill="#ffd34d"/><circle cx="605" cy="559" r="1.4" fill="#222"/></g>
      <circle class="bubble" cx="636" cy="570" r="3" fill="#bfe9ff" opacity=".7"/>
      <circle class="bubble b2" cx="632" cy="580" r="2" fill="#bfe9ff" opacity=".7"/>
    </g>
    <g data-obj="tvStand" class="obj">
      <rect x="814" y="690" width="186" height="95" rx="5" fill="#4a3a30"/>
      <rect x="822" y="702" width="82" height="72" rx="3" fill="#57463a"/><rect x="910" y="702" width="82" height="72" rx="3" fill="#57463a"/>
      <rect x="858" y="734" width="12" height="4" rx="2" fill="#c9b08a"/><rect x="944" y="734" width="12" height="4" rx="2" fill="#c9b08a"/>
    </g>
    <rect x="966" y="606" width="14" height="20" rx="3" fill="#fbfbfb" stroke="#9fb8b6"/>
    <g data-obj="tv" class="obj">
      <rect x="826" y="586" width="124" height="86" rx="5" fill="#0c0f14" stroke="#2a2f38" stroke-width="4"/>
      <path d="M836 594 h40 l-30 70 h-10 z" fill="#fff" opacity=".05"/>
      <rect x="878" y="672" width="20" height="8" fill="#2a2f38"/>
      <circle class="st-tv-on led-red" cx="942" cy="666" r="2.6" fill="#ff3b3b"/>
      <rect x="828" y="676" width="48" height="14" rx="2" fill="#1a241c"/>
      <circle class="st-tv-on" cx="870" cy="683" r="2.2" fill="#4dff88"/>
    </g>
    <!-- удлинитель отдельно: иначе bbox ТВ тянется к полу и центр клика попадает в тумбу -->
    <g data-obj="tv" class="obj">
      <rect x="936" y="772" width="58" height="12" rx="4" fill="#e9eef3"/>
      <rect class="strip-switch st-tv-on" x="940" y="774" width="10" height="8" rx="2" fill="#ff4d4d"/>
      <rect class="st-tv-off" x="940" y="774" width="10" height="8" rx="2" fill="#7b8794" style="display:none"/>
      <path d="M994 778 q14 -10 8 -40" stroke="#e9eef3" stroke-width="3" fill="none"/>
    </g>
    <g data-obj="router" class="obj">
      <line x1="962" y1="674" x2="958" y2="648" stroke="#e9eef3" stroke-width="3" stroke-linecap="round"/>
      <line x1="990" y1="674" x2="994" y2="648" stroke="#e9eef3" stroke-width="3" stroke-linecap="round"/>
      <rect x="956" y="672" width="40" height="18" rx="4" fill="#e9eef3"/>
      <circle class="led-blink" cx="966" cy="681" r="2" fill="#4dff88"/><circle class="led-blink l2" cx="974" cy="681" r="2" fill="#4dff88"/><circle class="led-blink l3" cx="982" cy="681" r="2" fill="#ffd34d"/>
    </g>
    <g data-obj="table" class="obj">
      <rect x="688" y="738" width="128" height="10" rx="3" fill="#8a6a4a"/>
      <rect x="698" y="748" width="8" height="40" fill="#6b4f36"/><rect x="798" y="748" width="8" height="40" fill="#6b4f36"/>
      <rect x="770" y="724" width="26" height="14" rx="3" fill="#fff" opacity=".9"/><path d="M796 728 q8 0 8 6 q0 4 -8 4" stroke="#fff" stroke-width="3" fill="none"/>
    </g>
    <g data-obj="bill" class="obj">
      <rect x="712" y="728" width="46" height="10" fill="#fdfdf6" transform="rotate(-5 735 733)"/>
      <rect x="716" y="730" width="20" height="2" fill="#4f7cac" transform="rotate(-5 735 733)"/>
    </g>
    <g data-obj="chandelier" class="obj">
      <line x1="760" y1="122" x2="760" y2="178" stroke="#c9a86a" stroke-width="3"/>
      <ellipse cx="760" cy="184" rx="22" ry="8" fill="#c9a86a"/>
      <path d="M760 188 q-22 30 -48 40 M760 188 v46 M760 188 q22 30 48 40" stroke="#c9a86a" stroke-width="4" fill="none"/>
      ${[[712, 236], [760, 246], [808, 236]].map(([x, y]) => `
        <path d="M${x - 14} ${y - 10} h28 l-4 8 h-20 z" fill="#c9a86a"/>
        <circle class="st-ch-old" cx="${x}" cy="${y + 6}" r="11" fill="#ffc768"/>
        <circle class="st-ch-old" cx="${x}" cy="${y + 6}" r="20" fill="#ffb347" opacity=".35"/>
        <circle class="st-ch-led" cx="${x}" cy="${y + 6}" r="11" fill="#fffaf0" style="display:none"/>
        <circle class="st-ch-led" cx="${x}" cy="${y + 6}" r="18" fill="#ffffff" opacity=".3" style="display:none"/>`).join('')}
    </g>`;

  /* спальня */
  const bedroom = () => `
    <rect x="1030" y="122" width="546" height="618" fill="url(#ap-wall-b)"/>
    <rect x="1030" y="122" width="546" height="618" fill="url(#ap-shade)"/>
    ${parquet(1030, 1576, '#6e4a33')}
    <ellipse cx="1300" cy="780" rx="190" ry="15" fill="#5a6fa8" opacity=".75"/>
    <g data-obj="poster" class="obj">
      <rect x="1060" y="230" width="110" height="140" rx="4" fill="#16223d"/>
      <circle cx="1115" cy="280" r="26" fill="none" stroke="#7CFF9A" stroke-width="5"/>
      <path d="M1118 262 l-10 20 h10 l-4 16 l12 -22 h-10 z" fill="#FF9F43"/>
      <rect x="1074" y="324" width="82" height="8" rx="4" fill="#7CFF9A"/><rect x="1084" y="340" width="62" height="6" rx="3" fill="#9fb2cc"/>
    </g>
    <g data-obj="shelf" class="obj">
      <rect x="1060" y="420" width="170" height="10" rx="3" fill="#8a6a4a"/>
      <rect x="1070" y="380" width="14" height="40" fill="#c95b5b"/><rect x="1086" y="372" width="12" height="48" fill="#4f7cac"/>
      <rect x="1100" y="384" width="16" height="36" fill="#e9a83a"/><rect x="1118" y="376" width="12" height="44" fill="#5bb377"/>
      <rect x="1180" y="396" width="34" height="24" rx="4" fill="#dfe6ed"/>
    </g>
    <g data-obj="nightlamp" class="obj">
      <ellipse class="nobox" cx="1268" cy="560" rx="90" ry="80" fill="url(#ap-warm)" opacity=".35" pointer-events="none"/>
      <path d="M1248 536 h40 l10 40 h-60z" fill="#e9d7b0"/>
      <rect x="1265" y="576" width="5" height="205" fill="#2a2f38"/>
      <ellipse cx="1268" cy="784" rx="20" ry="5" fill="#2a2f38"/>
    </g>
    <g data-obj="curtains" class="obj">
      <rect x="1296" y="166" width="206" height="7" rx="3" fill="#c9a86a"/>
      <path d="M1300 172 h34 q4 140 -2 284 h-30 q-6 -140 -2 -284 z" fill="#7d3f5a"/>
      <path d="M1312 176 q4 130 0 276 M1322 176 q-3 130 2 276" stroke="#5e2c43" stroke-width="2" fill="none"/>
      <path d="M1462 172 h34 q4 140 -2 284 h-30 q-6 -140 -2 -284 z" fill="#7d3f5a"/>
      <path d="M1474 176 q4 130 0 276 M1484 176 q-3 130 2 276" stroke="#5e2c43" stroke-width="2" fill="none"/>
    </g>
    <g data-obj="window" class="obj">
      ${K.window({ x: 1340, y: 200, w: 116, h: 236, p: P, seed: 11 })}
      <rect x="1372" y="192" width="52" height="5" rx="2" fill="#8f9ba8"/>
      <rect class="st-win-fixed" x="1338" y="198" width="120" height="240" fill="none" stroke="#3a4a3e" stroke-width="3" style="display:none"/>
    </g>
    <g data-obj="wardrobe" class="obj">
      <rect x="1500" y="290" width="72" height="496" rx="4" fill="#6b4a36"/>
      <rect x="1506" y="298" width="60" height="480" rx="3" fill="#7a5a3e"/>
      <rect x="1512" y="520" width="5" height="40" rx="2" fill="#d9c9a8"/>
    </g>
    <g data-obj="radiator" class="obj">
      ${K.radiator(1342, 604, 112, 104)}
      <g class="st-plaid">
        <path d="M1336 598 h124 v52 q-62 14 -124 0 z" fill="#c75b39"/>
        <path d="M1336 610 h124 M1336 626 h124 M1336 642 h124" stroke="#f1d38a" stroke-width="4"/>
      </g>
      <g id="ap-sofa">
        <rect x="1300" y="636" width="188" height="86" rx="20" fill="#3f7f72"/>
        <rect x="1310" y="648" width="80" height="62" rx="14" fill="#4c8f81"/><rect x="1398" y="648" width="80" height="62" rx="14" fill="#4c8f81"/>
        <rect x="1294" y="706" width="200" height="54" rx="14" fill="#356d62"/>
        <rect x="1284" y="680" width="30" height="90" rx="12" fill="#2f6157"/><rect x="1474" y="680" width="30" height="90" rx="12" fill="#2f6157"/>
        <rect x="1300" y="768" width="10" height="16" fill="#2a2f38"/><rect x="1478" y="768" width="10" height="16" fill="#2a2f38"/>
      </g>
    </g>`;

  /* электрослой: провода и мощность */
  const electric = () => `
    ${K.wire('M272 490 C 280 515, 272 540, 258 552', 'hot')}
    ${K.watt(150, 470, '2 000 Вт · 1,7 л', 'kettle', 'warn')}
    ${K.watt(214, 214, '9 Вт', 'kitchenLamp')}
    <g id="ap-fridge-e">
      ${K.wire('M494 770 C 486 772, 482 764, 478 752')}
      ${K.watt(404, 362, '≈100 Вт', 'fridge', 'warn')}
    </g>
    ${K.wire('M656 740 C 664 680, 662 560, 640 500')}
    ${K.watt(540, 462, '15 Вт', 'aquarium')}
    <g class="st-tv-on">
      ${K.wire('M973 626 C 1000 680, 1000 760, 992 776')}
      ${K.wire('M950 776 C 930 740, 900 700, 888 676')}
      ${K.wire('M944 778 C 910 770, 880 720, 860 690')}
      <ellipse class="glow-e pulse" cx="888" cy="640" rx="70" ry="44"/>
    </g>
    ${K.wire('M973 626 C 976 646, 976 660, 976 672')}
    ${K.watt(836, 570, '9 Вт · ожидание', 'tv', 'warn')}
    ${K.watt(946, 632, '6 Вт', 'router')}
    ${K.wire('M760 122 V 180', 'hot')}
    ${K.watt(784, 160, '180 Вт', 'chandelier', 'warn')}
    ${K.watt(1284, 520, '4 Вт', 'nightlamp')}
    ${K.ghost('ghostA', 1536, 262, 'ghost-e', '#c9fff4')}`;

  /* тепловой слой: батареи, щели, холодильник */
  const thermal = () => `
    <ellipse class="heat-blob" cx="342" cy="656" rx="80" ry="66" fill="url(#ap-heat)"/>
    <ellipse cx="342" cy="318" rx="44" ry="110" fill="url(#ap-cold)" opacity=".25"/>
    <ellipse class="heat-blob" cx="238" cy="528" rx="30" ry="32" fill="url(#ap-heat)"/>
    <g id="ap-fridge-t">
      <ellipse cx="448" cy="590" rx="38" ry="160" fill="url(#ap-cold)" opacity=".55"/>
      <ellipse class="heat-blob st-fridge-hot" cx="410" cy="640" rx="24" ry="110" fill="url(#ap-heat)"/>
      ${K.temp(330, 520, '+38 °C', 'st-fridge-hot', 'fridge')}
    </g>
    <ellipse class="heat-blob" cx="732" cy="656" rx="84" ry="64" fill="url(#ap-heat)"/>
    ${K.warmFlow(732, 600, P)}
    <ellipse cx="732" cy="318" rx="44" ry="110" fill="url(#ap-cold)" opacity=".22"/>
    ${[[712, 242], [760, 252], [808, 242]].map(([x, y]) => `<circle class="heat-blob st-ch-old" cx="${x}" cy="${y}" r="26" fill="url(#ap-heat)"/><circle class="st-ch-led" cx="${x}" cy="${y}" r="12" fill="url(#ap-warmth)" style="display:none"/>`).join('')}
    <ellipse class="st-tv-on" cx="888" cy="640" rx="44" ry="34" fill="url(#ap-warmth)" opacity=".6"/>
    <ellipse cx="593" cy="545" rx="52" ry="46" fill="url(#ap-warmth)" opacity=".55"/>
    <rect class="st-rad-blocked" x="1030" y="122" width="546" height="618" fill="#2a6dff" opacity=".16"/>
    <ellipse class="heat-blob st-rad-blocked" cx="1398" cy="640" rx="96" ry="54" fill="url(#ap-heat)"/>
    <g class="st-rad-blocked">${K.temp(1060, 600, '+55 °C за диваном', '', 'radiator')}</g>
    <rect class="st-rad-fixed" x="1030" y="122" width="546" height="618" fill="#ff8a3d" opacity=".1" style="display:none"/>
    <ellipse class="heat-blob st-rad-fixed" cx="1398" cy="656" rx="76" ry="54" fill="url(#ap-heat)" style="display:none"/>
    <g class="st-rad-fixed" style="display:none">${K.warmFlow(1398, 600, P)}</g>
    <ellipse cx="1398" cy="318" rx="48" ry="110" fill="url(#ap-cold)" opacity=".22"/>
    <g class="st-win-leak">
      <ellipse cx="1340" cy="300" rx="16" ry="64" fill="url(#ap-cold)"/>
      <ellipse cx="1432" cy="202" rx="40" ry="14" fill="url(#ap-cold)"/>
      <ellipse class="cold-flow" cx="1398" cy="490" rx="70" ry="28" fill="url(#ap-cold)" opacity=".8"/>
      ${K.temp(1196, 300, '+11 °C у рамы', 'cold', 'window')}
    </g>`;

  function render() {
    return `<svg class="scene-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Квартира №24 в разрезе: кухня, гостиная и спальня">
      <defs>
        ${K.defs(P)}
        <linearGradient id="ap-wall-k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9c09a"/><stop offset="1" stop-color="#c4a57e"/></linearGradient>
        <linearGradient id="ap-wall-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7aa3a1"/><stop offset="1" stop-color="#5b8381"/></linearGradient>
        <linearGradient id="ap-wall-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a497c2"/><stop offset="1" stop-color="#8378a3"/></linearGradient>
      </defs>
      <g class="layer-world">
        ${building()}${kitchen()}${living()}${bedroom()}${walls()}
      </g>
      <g class="layer-electric">${electric()}</g>
      <g class="layer-thermal">${thermal()}</g>
      <g class="layer-marks"></g>
    </svg>`;
  }

  /* показать/спрятать элементы по состоянию */
  const vis = (svg, sel, on) => svg.querySelectorAll(sel).forEach((n) => { n.style.display = on ? '' : 'none'; });

  function setWatt(svg, key, text, warn) {
    const g = svg.querySelector(`[data-watt="${key}"]`);
    if (!g) return;
    g.querySelector('text').textContent = text;
    g.querySelector('rect').setAttribute('width', K.tagW(text));
    g.classList.toggle('warn', !!warn);
  }

  function move(node, x, y, animate) {
    if (!node) return Promise.resolve();
    if (animate) return ED.u.tweenTranslate(node, x, y, 1000);
    node.setAttribute('transform', `translate(${x} ${y})`);
    return Promise.resolve();
  }

  function update(svg, run, opts = {}) {
    const s = run.solved;
    const anim = !!opts.animate;

    /* телевизор */
    vis(svg, '.st-tv-on', !s.tv);
    vis(svg, '.st-tv-off', s.tv);
    setWatt(svg, 'tv', s.tv ? '0 Вт · отключён' : '9 Вт · ожидание', !s.tv);

    /* люстра */
    vis(svg, '.st-ch-old', !s.chandelier);
    vis(svg, '.st-ch-led', s.chandelier);
    setWatt(svg, 'chandelier', s.chandelier ? '27 Вт · LED' : '180 Вт', !s.chandelier);

    /* чайник */
    const level = s.kettle ? (run.data.kettleLevel || 0.5) : 1.7;
    const h = 34 * level / 1.7;
    const water = svg.querySelector('.kettle-water');
    water.setAttribute('y', (546 - h).toFixed(1));
    water.setAttribute('height', h.toFixed(1));
    vis(svg, '.st-kettle-steam', !s.kettle);
    setWatt(svg, 'kettle', `2 000 Вт · ${ED.u.fmt1(level).replace(/0$/, '')} л`, !s.kettle);

    /* холодильник меняется местами со шкафом */
    const dx = s.fridge ? -374 : 0;
    move(svg.querySelector('#ap-fridge'), dx, 0, anim && s.fridge);
    move(svg.querySelector('#ap-note'), dx, 0, anim && s.fridge);
    move(svg.querySelector('#ap-fridge-e'), dx, 0, anim && s.fridge);
    move(svg.querySelector('#ap-fridge-t'), dx, 0, anim && s.fridge);
    move(svg.querySelector('#ap-pantry'), -dx, 0, anim && s.fridge);
    vis(svg, '.st-fridge-hot', !s.fridge);
    setWatt(svg, 'fridge', s.fridge ? '≈80 Вт · с паузами' : '≈100 Вт', !s.fridge);

    /* окно */
    vis(svg, '.st-win-leak', !s.window);
    vis(svg, '.st-win-fixed', s.window);

    /* батарея и диван */
    move(svg.querySelector('#ap-sofa'), s.radiator ? -250 : 0, 0, anim && s.radiator);
    vis(svg, '.st-plaid', !s.radiator);
    vis(svg, '.st-rad-blocked', !s.radiator);
    vis(svg, '.st-rad-fixed', s.radiator);

    /* улики: уголок инструкции пропадает, когда её забрали */
    vis(svg, '.st-manual-hint', !run.clues.manual);
  }

  ED.scenes.apartment = { render, update };
})(window.ED);
