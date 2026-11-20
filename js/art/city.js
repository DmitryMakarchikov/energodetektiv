/* сцена: улицы энергограда (остановка, магазин, переход, парк) */
(function (ED) {
  const K = ED.kit;
  const P = 'ci';
  ED.scenes = ED.scenes || {};

  /* дальние дома на горизонте */
  function skyline() {
    const rnd = ED.u.seeded(77);
    let out = '';
    let x = -20;
    while (x < 1620) {
      const w = 60 + rnd() * 90;
      const h = 140 + rnd() * 200;
      const y = 700 - h;
      out += `<rect class="sky-bld" x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="#141c33"/>`;
      for (let wy = y + 12; wy < 690; wy += 20) {
        for (let wx = x + 8; wx < x + w - 10; wx += 14) {
          if (rnd() > 0.6) out += `<rect class="sky-win" x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="6" height="9" fill="#ffd27a" opacity="${(0.4 + rnd() * 0.5).toFixed(2)}"/>`;
        }
      }
      x += w + 4;
    }
    return out;
  }

  /* звёзды */
  function stars() {
    const rnd = ED.u.seeded(5);
    let out = '';
    for (let i = 0; i < 70; i++) out += `<circle cx="${(rnd() * 1600).toFixed(0)}" cy="${(rnd() * 330).toFixed(0)}" r="${(rnd() * 1.6 + 0.5).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`;
    return `<g class="night-only">${out}</g>`;
  }

  /* окна квартир над магазином: рамы рисуются в мире, свет — поверх темноты */
  function aptWindows(lights) {
    const rnd = ED.u.seeded(19);
    let out = '';
    [240, 320, 400].forEach((y) => {
      for (let x = 390; x < 880; x += 70) {
        const lit = rnd() > 0.45;
        if (!lights) out += `<rect x="${x}" y="${y}" width="40" height="52" rx="2" fill="#2b3550"/>`;
        else if (lit) out += `<rect class="apt-win" x="${x + 3}" y="${y + 3}" width="34" height="46" fill="#ffd27a"/>`;
      }
    });
    return out;
  }

  /* уличный фонарь (в сторону дороги) */
  const streetLamp = (x, dir = 1) => `<g class="hit-part">
      <polygon class="cone sl-cone" points="${x + dir * 40},${442} ${x + dir * 80},${442} ${x + dir * 150},860 ${x - dir * 30},860" fill="url(#ci-cone)"/>
      <rect x="${x - 5}" y="420" width="10" height="340" rx="3" fill="#3a4458"/>
      <path d="M${x} 430 H${x + dir * 72}" stroke="#3a4458" stroke-width="8" stroke-linecap="round"/>
      <rect x="${Math.min(x + dir * 38, x + dir * 84)}" y="428" width="46" height="14" rx="6" fill="#2b3446"/>
      <rect class="sl-on" x="${Math.min(x + dir * 42, x + dir * 80)}" y="440" width="38" height="6" rx="3" fill="#fff6d6"/>
    </g>`;

  /* старый парковый фонарь */
  const parkLamp = (x) => `<g class="hit-part">
      <ellipse class="cone pk-glow-old" cx="${x}" cy="610" rx="120" ry="110" fill="url(#ci-orange)"/>
      <ellipse class="cone pk-glow-led" cx="${x}" cy="620" rx="95" ry="90" fill="url(#ci-white)"/>
      <rect x="${x - 3}" y="560" width="6" height="140" fill="#2b3446"/>
      <circle class="pk-old" cx="${x}" cy="552" r="13" fill="#ffb347"/>
      <path class="pk-led" d="M${x - 16} 546 h32 l-6 10 h-20 z" fill="#f4fbff"/>
      <rect x="${x - 6}" y="562" width="12" height="5" fill="#2b3446"/>
    </g>`;

  const world = () => `
    <rect width="1600" height="900" fill="url(#ci-sky)"/>
    ${stars()}
    <circle class="day-only" cx="1270" cy="140" r="46" fill="#fff3c4"/>
    <circle class="day-only" cx="1270" cy="140" r="80" fill="#fff3c4" opacity=".25"/>
    <ellipse class="dusk-only" cx="1420" cy="700" rx="520" ry="170" fill="url(#ci-orange)" opacity=".7"/>
    <circle class="night-only" cx="1390" cy="110" r="30" fill="#fff6d8"/>
    ${skyline()}

    <!-- тротуар и дорога -->
    <rect x="0" y="700" width="1600" height="62" fill="#9aa3ad"/>
    ${Array.from({ length: 33 }, (_, i) => `<line x1="${i * 50}" y1="700" x2="${i * 50 - 10}" y2="762" stroke="#86909b" stroke-width="2"/>`).join('')}
    <rect x="0" y="758" width="1600" height="8" fill="#c9d0d7"/>
    <rect x="0" y="766" width="1600" height="96" fill="#2b313b"/>
    ${Array.from({ length: 16 }, (_, i) => `<rect x="${i * 110 + 20}" y="811" width="60" height="6" rx="2" fill="#e9eef3" opacity=".7"/>`).join('')}
    <g>${[935, 965, 995, 1025].map((x) => `<polygon points="${x},770 ${x + 18},770 ${x + 26},858 ${x + 8},858" fill="#f4f6f8"/>`).join('')}</g>
    <rect x="0" y="862" width="1600" height="38" fill="#26402e"/>

    <!-- остановка -->
    <g data-obj="busStop" class="obj">
      <rect x="36" y="538" width="222" height="14" rx="4" fill="#2b3446"/>
      <rect x="44" y="552" width="200" height="148" fill="#bfe3ff" opacity=".22" stroke="#9fb8d0" stroke-width="2"/>
      <rect x="44" y="552" width="6" height="148" fill="#3a4458"/><rect x="238" y="552" width="6" height="148" fill="#3a4458"/>
      <rect x="70" y="664" width="110" height="9" rx="3" fill="#7a5a3e"/>
      <rect x="78" y="673" width="6" height="27" fill="#3a4458"/><rect x="166" y="673" width="6" height="27" fill="#3a4458"/>
      <rect x="254" y="500" width="5" height="200" fill="#3a4458"/>
      <circle cx="256" cy="500" r="16" fill="#e9eef3" stroke="#2b6fd6" stroke-width="4"/>
      <text x="256" y="507" text-anchor="middle" font-size="18" font-weight="800" fill="#2b6fd6">А</text>
    </g>

    <!-- шкаф управления освещением (улика) -->
    <g data-obj="passport" class="obj">
      <rect x="272" y="618" width="50" height="82" rx="4" fill="#7b8794"/>
      <rect x="277" y="624" width="40" height="70" rx="2" fill="#8f9ba8"/>
      <rect x="306" y="652" width="6" height="12" rx="2" fill="#3a4458"/>
      <path d="M287 636 l-5 10 h6 l-3 8 l9 -12 h-6 z" fill="#ffd34d"/>
      <rect class="st-passport-hint" x="281" y="676" width="26" height="12" rx="1" fill="#fffbe8" transform="rotate(-8 294 682)"/>
    </g>

    <!-- дом с магазином -->
    <rect x="360" y="206" width="540" height="494" fill="#c9b79c"/>
    <rect x="360" y="206" width="540" height="12" fill="#a8977c"/>
    ${aptWindows(false)}
    <rect x="370" y="520" width="520" height="180" fill="#3a4458"/>
    <rect x="384" y="546" width="320" height="146" fill="#1b2433"/>
    <rect x="716" y="556" width="90" height="144" fill="#2b3446"/>
    <g data-obj="shopDoor" class="obj">
      <rect x="722" y="562" width="78" height="138" fill="#141a22"/>
      <g class="door-closed"><rect x="724" y="564" width="74" height="136" rx="2" fill="#9fc6e0" opacity=".55" stroke="#c9d3dc" stroke-width="3"/><rect x="786" y="620" width="5" height="26" rx="2" fill="#c9d3dc"/></g>
      <g class="door-open"><polygon points="724,564 760,574 760,690 724,700" fill="#9fc6e0" opacity=".6" stroke="#c9d3dc" stroke-width="3"/><path d="M752 700 l16 -10 h10 v10 z" fill="#c4683f"/></g>
      <rect x="716" y="544" width="90" height="13" rx="3" fill="#cfd8e1"/>
      <g class="st-door-closer"><rect x="770" y="566" width="24" height="6" rx="2" fill="#2b3446"/></g>
    </g>
    <g data-obj="shopHours" class="obj">
      <rect x="738" y="596" width="46" height="30" rx="2" fill="#fbfaf5"/>
      <rect x="744" y="603" width="34" height="3" fill="#2b6fd6"/>
      <rect x="744" y="611" width="28" height="2.5" fill="#9aa6b2"/>
      <rect x="744" y="617" width="22" height="2.5" fill="#9aa6b2"/>
    </g>

    <!-- переход -->
    <rect x="1060" y="760" width="10" height="4" fill="#9aa3ad"/>

    <!-- парк -->
    <rect x="1096" y="640" width="504" height="60" fill="#3f7a4d"/>
    <path d="M1096 690 Q1300 668 1600 690 L1600 700 L1096 700 Z" fill="#c9b48c"/>
    ${[[1150, 560, 62], [1305, 515, 78], [1470, 560, 66]].map(([x, y, r]) => `<rect x="${x - 7}" y="${y + r - 20}" width="14" height="${700 - y - r + 20}" fill="#5a3f2e"/><circle cx="${x}" cy="${y}" r="${r}" fill="#2f6b45"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.25}" r="${r * 0.55}" fill="#3a8255"/>`).join('')}
    <g data-obj="parkBench" class="obj"><rect x="1240" y="664" width="90" height="8" rx="3" fill="#7a5a3e"/><rect x="1240" y="650" width="90" height="6" rx="3" fill="#7a5a3e"/><rect x="1246" y="672" width="5" height="22" fill="#3a4458"/><rect x="1318" y="672" width="5" height="22" fill="#3a4458"/></g>
    <path d="M1096 700 V676 M1096 676 H1110" stroke="#2b3446" stroke-width="4"/>

    <!-- люди и машины -->
    <g class="ppl-day">${K.front(110, 586, '#c75b5b', '#2b1d14', 0.9)}${K.front(180, 590, '#4f7cac', '#6b3a1e', 0.85)}${K.front(990, 610, '#5bb377', '#1a1a1a', 0.85)}</g>
    <g class="ppl-dusk">${K.front(840, 592, '#7a5cc0', '#3a2618', 0.9)}</g>
    <g class="ppl-night">${K.front(1390, 584, '#2b3a5a', '#2a2a2a', 0.85)}<path d="M1418 690 q10 -18 30 -10 l8 -8 l4 8 q8 4 4 14 h-6 v-6 h-26 v6 h-6 z" fill="#8a5a2e"/></g>
    <g class="car-day">
      <path d="M1150 836 v-26 q4 -14 20 -16 l26 -26 q8 -6 20 -6 h70 q14 0 22 10 l18 22 q22 2 26 16 v26 z" fill="#c75b39"/>
      <path d="M1204 790 l18 -22 h34 v22 z M1262 768 h24 q8 0 12 6 l12 16 h-48 z" fill="#bfe3ff"/>
      <circle cx="1190" cy="838" r="16" fill="#1b212b"/><circle cx="1190" cy="838" r="7" fill="#9aa6b2"/>
      <circle cx="1300" cy="838" r="16" fill="#1b212b"/><circle cx="1300" cy="838" r="7" fill="#9aa6b2"/>
    </g>`;

  /* то, что светится */
  const emissive = () => `
    <rect class="dark-all" x="0" y="0" width="1600" height="900" fill="#040a16" opacity="0" pointer-events="none"/>
    <g class="apt">${aptWindows(true)}</g>
    <g data-obj="facade" class="obj">
      ${[400, 630, 860].map((x) => `<g class="hit-part">
        <polygon class="cone fc-beam" points="${x - 8},470 ${x + 8},470 ${x + 60},214 ${x - 60},214" fill="url(#ci-gold)"/>
        <rect x="${x - 4}" y="470" width="8" height="12" fill="#2b3446"/>
        <path d="M${x - 14} 470 h28 l-6 -14 h-16 z" fill="#4a5468"/>
        <ellipse class="fc-on" cx="${x}" cy="458" rx="9" ry="4" fill="#fff1b8"/>
      </g>`).join('')}
    </g>
    <g data-obj="shopSign" class="obj">
      <rect x="420" y="478" width="440" height="36" rx="6" fill="#1b2433"/>
      <text class="sign-text" x="640" y="503" text-anchor="middle" font-size="20" font-weight="800" letter-spacing="2" fill="#5d6b80">МАГАЗИН «РОМАШКА»</text>
    </g>
    <rect class="shop-light" x="384" y="546" width="320" height="146" fill="#fff4d6" opacity=".18" pointer-events="none"/>
    <g data-obj="fridges" class="obj">
      ${[392, 458, 524].map((x, i) => `<g>
        <rect x="${x}" y="596" width="58" height="94" rx="3" fill="#d9e2ea"/>
        <rect x="${x + 4}" y="604" width="50" height="78" fill="#7fb8d6"/>
        ${[612, 630, 648, 666].map((y, k) => `<rect x="${x + 7}" y="${y}" width="44" height="10" rx="2" fill="${['#ff9d6b', '#ffd34d', '#8fd18a', '#ff7aa0'][(k + i) % 4]}"/>`).join('')}
        <rect class="blind" x="${x + 2}" y="600" width="54" height="86" fill="#f4f6f8" opacity=".86"/>
        <rect class="blind" x="${x + 2}" y="680" width="54" height="5" fill="#9aa6b2"/>
      </g>`).join('')}
      <rect x="600" y="586" width="92" height="104" rx="3" fill="#d9e2ea"/>
      <rect x="606" y="592" width="38" height="92" fill="#a9d4ee" opacity=".8"/><rect x="648" y="592" width="38" height="92" fill="#a9d4ee" opacity=".8"/>
      <rect x="640" y="620" width="3" height="20" fill="#9aa6b2"/><rect x="651" y="620" width="3" height="20" fill="#9aa6b2"/>
    </g>
    <rect class="door-glow" x="724" y="564" width="74" height="136" fill="#ffd27a" opacity=".35" pointer-events="none"/>
    <rect class="curtain-hot" x="716" y="554" width="90" height="8" rx="3" fill="#ff6b3d" pointer-events="none"/>
    <g data-obj="busLightbox" class="obj">
      <rect x="198" y="566" width="44" height="124" rx="3" fill="#2b3446"/>
      <rect class="lb-on" x="202" y="570" width="36" height="116" fill="#7fe0d0"/>
      <path class="lb-on" d="M206 640 q14 -30 28 0 z" fill="#2b6fd6"/>
      <text class="lb-on" x="220" y="600" text-anchor="middle" font-size="11" font-weight="800" fill="#0b1424">ЭКО</text>
    </g>
    <g data-obj="streetLights" class="obj">
      ${streetLamp(345, 1)}${streetLamp(905, 1)}${streetLamp(1592, -1)}
      <g class="hit-part">
        <circle cx="297" cy="610" r="9" fill="#f4f6f8"/>
        <path class="st-leaf" d="M285 606 q10 -16 26 -6 q-6 12 -26 6 z" fill="#c9a03c"/>
        <path class="st-leaf" d="M288 606 q8 -6 18 -4" stroke="#7a5a1e" stroke-width="1.5" fill="none"/>
      </g>
    </g>
    <g data-obj="crossingLight" class="obj">
      <polygon class="cone cr-cone" points="985,482 1015,482 1060,860 940,860" fill="url(#ci-cone)"/>
      <rect x="925" y="466" width="7" height="296" fill="#3a4458"/>
      <path d="M928 472 H1000" stroke="#3a4458" stroke-width="7" stroke-linecap="round"/>
      <rect x="982" y="468" width="36" height="12" rx="5" fill="#2b3446"/>
      <rect class="cr-on" x="986" y="478" width="28" height="5" rx="2" fill="#ffffff"/>
      <rect x="912" y="520" width="34" height="34" rx="3" fill="#2b6fd6"/>
      <path d="M929 526 l-6 18 h12 z" fill="#fff"/>
    </g>
    <g data-obj="trafficLight" class="obj">
      <rect x="1052" y="560" width="8" height="200" fill="#3a4458"/>
      <rect x="1038" y="556" width="36" height="88" rx="8" fill="#1b212b"/>
      <circle class="tl tl-r" cx="1056" cy="572" r="9" fill="#ff4d4d"/>
      <circle class="tl tl-y" cx="1056" cy="600" r="9" fill="#ffd34d"/>
      <circle class="tl tl-g" cx="1056" cy="628" r="9" fill="#4dff88"/>
    </g>
    <g data-obj="parkLights" class="obj">
      ${parkLamp(1210)}${parkLamp(1380)}${parkLamp(1540)}
    </g>
    <g class="car-day car-lights"><ellipse cx="1146" cy="818" rx="14" ry="6" fill="#fff6d6"/></g>`;

  const electric = () => `
    <g class="st-sl">${K.wire('M297 700 V745 H345 M345 745 V430 M345 745 H905 V430 M905 745 H1592 V430', 'hot')}${K.watt(300, 384, '3×120 Вт', 'streetLights', 'warn')}</g>
    <g class="st-fc">${K.wire('M380 745 V700 M400 520 V482 M630 520 V482 M860 520 V482')}${K.watt(560, 196, '400 Вт · прожекторы', 'facade', 'warn')}</g>
    <g class="st-fr">${K.wire('M392 745 V690 M458 745 V690 M524 745 V690')}${K.watt(392, 572, '3×0,8 кВт', 'fridges', 'warn')}</g>
    <g class="st-cu">${K.wire('M806 548 H830 V745', 'hot')}${K.watt(812, 530, 'завеса 3 кВт', 'curtain', 'warn', 'shopDoor')}</g>
    <g class="st-pk">${K.wire('M1100 745 H1540 M1210 745 V556 M1380 745 V556 M1540 745 V556')}${K.watt(1236, 470, '3×250 Вт', 'parkLights', 'warn')}</g>
    ${K.wire('M1056 760 V644')}${K.watt(1084, 664, 'светофор 24/7', 'traffic', '', 'trafficLight')}
    <g class="st-cr">${K.wire('M928 745 V474')}${K.watt(936, 404, 'переход', 'crossing', '', 'crossingLight')}</g>
    ${K.ghost('ghostC', 1152, 476, 'ghost-e', '#c9fff4')}`;

  const thermal = () => `
    <rect x="0" y="0" width="1600" height="900" fill="#2a6dff" opacity=".12"/>
    <g class="ppl-day">${[[110, 650], [180, 652], [990, 670]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="30" ry="62" fill="url(#ci-warmth)"/>`).join('')}</g>
    <g class="ppl-dusk"><ellipse cx="840" cy="652" rx="30" ry="62" fill="url(#ci-warmth)"/></g>
    <g class="ppl-night"><ellipse cx="1390" cy="646" rx="30" ry="62" fill="url(#ci-warmth)"/><ellipse cx="1436" cy="684" rx="22" ry="12" fill="url(#ci-warmth)"/></g>
    <g class="car-day"><ellipse class="heat-blob" cx="1180" cy="812" rx="50" ry="26" fill="url(#ci-heat)"/></g>
    <g class="st-door-heat">
      <ellipse class="heat-blob" cx="760" cy="640" rx="70" ry="80" fill="url(#ci-heat)"/>
      ${K.warmFlow(800, 600, P)}
      <ellipse class="heat-blob" cx="760" cy="552" rx="56" ry="16" fill="url(#ci-heat)"/>
      ${K.temp(812, 498, '+24 °C тепло уходит на улицу', '', 'shopDoor')}
    </g>
    <g class="st-fridge-cold">
      <ellipse class="cold-flow" cx="490" cy="690" rx="140" ry="30" fill="url(#ci-cold)"/>
      <ellipse cx="490" cy="640" rx="120" ry="60" fill="url(#ci-cold)" opacity=".8"/>
      ${K.temp(392, 560, '−2 °C холод уходит в пустой зал', 'cold', 'fridges')}
    </g>
    <g class="pk-heat">${[1210, 1380, 1540].map((x) => `<circle class="heat-blob" cx="${x}" cy="552" r="26" fill="url(#ci-heat)"/>`).join('')}</g>
    <g class="sl-heat">${[383, 943, 1554].map((x) => `<ellipse class="heat-blob" cx="${x}" cy="440" rx="30" ry="14" fill="url(#ci-heat)"/>`).join('')}</g>
    <ellipse cx="1056" cy="600" rx="22" ry="40" fill="url(#ci-warmth)"/>`;

  function render() {
    return `<svg class="scene-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Улица Энергограда: остановка, магазин, пешеходный переход и парк">
      <defs>
        ${K.defs(P)}
        <radialGradient id="ci-orange"><stop offset="0" stop-color="#ffb347" stop-opacity=".55"/><stop offset="1" stop-color="#ff8a3d" stop-opacity="0"/></radialGradient>
        <linearGradient id="ci-gold" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe2a6" stop-opacity=".55"/><stop offset="1" stop-color="#ffe2a6" stop-opacity="0"/></linearGradient>
      </defs>
      <g class="layer-world">${world()}${emissive()}</g>
      <g class="layer-electric">${electric()}</g>
      <g class="layer-thermal">${thermal()}</g>
      <g class="layer-marks"></g>
    </svg>`;
  }

  const SKY = {
    '13:00': ['#6fb0f0', '#d6ecff'],
    '18:00': ['#1f2a5a', '#e0805a'],
    '23:00': ['#050b20', '#16224a'],
  };

  const vis = (svg, sel, on) => svg.querySelectorAll(sel).forEach((n) => { n.style.display = on ? '' : 'none'; });

  function setWatt(svg, key, text, warn) {
    const g = svg.querySelector(`[data-watt="${key}"]`);
    if (!g) return;
    g.querySelector('text').textContent = text;
    g.querySelector('rect').setAttribute('width', K.tagW(text));
    g.classList.toggle('warn', !!warn);
  }

  function update(svg, run) {
    const t = run.time || '13:00';
    const s = run.solved;
    const day = t === '13:00';
    const dusk = t === '18:00';
    const night = t === '23:00';

    /* небо */
    const [a, b] = SKY[t];
    svg.querySelector('#ci-sky .sky-a').setAttribute('stop-color', a);
    svg.querySelector('#ci-sky .sky-b').setAttribute('stop-color', b);
    vis(svg, '.day-only', day);
    vis(svg, '.dusk-only', dusk);
    vis(svg, '.night-only', night);
    svg.querySelectorAll('.sky-bld').forEach((n) => n.setAttribute('fill', day ? '#9fb3cc' : dusk ? '#2a3554' : '#111a30'));
    vis(svg, '.sky-win', !day);
    vis(svg, '.apt-win', !day);
    svg.querySelector('.dark-all').setAttribute('opacity', day ? 0 : dusk ? 0.32 : 0.5);

    /* люди и машины */
    vis(svg, '.ppl-day', day || dusk);
    vis(svg, '.ppl-dusk', dusk);
    vis(svg, '.ppl-night', night);
    vis(svg, '.car-day', day || dusk);
    vis(svg, '.car-lights', dusk);

    /* уличные фонари: днём горят из-за грязного датчика */
    const slOn = !day || !s.streetLights;
    vis(svg, '.sl-on', slOn);
    vis(svg, '.sl-cone', slOn);
    svg.querySelectorAll('.sl-cone').forEach((n) => n.setAttribute('opacity', day ? '.45' : '1'));
    vis(svg, '.st-leaf', !s.streetLights);
    vis(svg, '.sl-heat', slOn);

    /* подсветка фасада: по графику — только вечером */
    const fcOn = dusk || !s.facade;
    vis(svg, '.fc-on', fcOn);
    vis(svg, '.fc-beam', fcOn);
    svg.querySelectorAll('.fc-beam').forEach((n) => n.setAttribute('opacity', day ? '.5' : '1'));

    /* магазин */
    vis(svg, '.shop-light', !night);
    const signOn = dusk;
    svg.querySelector('.sign-text').setAttribute('fill', signOn ? '#ffd34d' : '#5d6b80');
    const doorOpen = dusk && !s.shopDoor;
    vis(svg, '.door-open', doorOpen);
    vis(svg, '.door-closed', !doorOpen);
    vis(svg, '.door-glow', doorOpen);
    vis(svg, '.curtain-hot', doorOpen);
    vis(svg, '.st-door-heat', doorOpen);
    vis(svg, '.st-door-closer', !!s.shopDoor);
    vis(svg, '.blind', night && !!s.fridges);
    vis(svg, '.st-fridge-cold', night && !s.fridges);

    /* остановка и переход */
    vis(svg, '.lb-on', !day);
    vis(svg, '.cr-on', !day);
    vis(svg, '.cr-cone', !day);

    /* парк: старые лампы на полную или LED с приглушением */
    const pkOn = !day;
    const led = !!s.parkLights;
    vis(svg, '.pk-old', !led);
    svg.querySelectorAll('.pk-old').forEach((n) => n.setAttribute('fill', pkOn ? '#ffb347' : '#c9d0d7'));
    svg.querySelectorAll('.pk-led').forEach((n) => n.setAttribute('fill', pkOn ? '#f4fbff' : '#c9d0d7'));
    vis(svg, '.pk-led', led);
    vis(svg, '.pk-glow-old', pkOn && !led);
    vis(svg, '.pk-glow-led', pkOn && led);
    svg.querySelectorAll('.pk-glow-led').forEach((n) => n.setAttribute('opacity', night ? '.55' : '1'));
    vis(svg, '.pk-heat', pkOn && !led);

    /* улики */
    vis(svg, '.st-passport-hint', !run.clues.passport);

    /* электрослой */
    vis(svg, '.st-sl', slOn);
    setWatt(svg, 'streetLights', day ? '3×120 Вт · днём!' : '3×120 Вт', day && !s.streetLights);
    vis(svg, '.st-fc', fcOn);
    setWatt(svg, 'facade', '400 Вт · прожекторы', (day || night) && !s.facade);
    vis(svg, '.st-fr', true);
    setWatt(svg, 'fridges', s.fridges ? '3×0,6 кВт · шторки' : '3×0,8 кВт', night && !s.fridges);
    vis(svg, '.st-cu', !night);
    setWatt(svg, 'curtain', doorOpen ? 'завеса 3 кВт · без остановки' : 'завеса · по двери', doorOpen);
    vis(svg, '.st-pk', pkOn);
    setWatt(svg, 'parkLights', led ? '3×60 Вт LED · ночью 50 %' : '3×250 Вт', night && !led);
    vis(svg, '.st-cr', !day);
  }

  ED.scenes.city = { render, update };
})(window.ED);
