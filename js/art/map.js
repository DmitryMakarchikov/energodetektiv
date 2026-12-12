/* карта Энергограда — изометрия уровня IsoCity / CSS3D Lab / modern city packs */
(function (ED) {
  ED.art = ED.art || {};

  const POS = { apartment: [300, 410], college: [720, 280], city: [980, 500] };

  function pts(list) {
    return list.map((p) => `${(+p[0]).toFixed(1)},${(+p[1]).toFixed(1)}`).join(' ');
  }

  function lerp(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }

  function quad(a, b, c, d, fill, opacity = 1, cls = '') {
    const heat = cls === 'heat-win' ? ' stroke="#ffd7a8" stroke-width="0.9"' : '';
    return `<polygon class="${cls}" points="${pts([a, b, c, d])}" fill="${fill}" opacity="${opacity}"${heat}/>`;
  }

  function shade(hex, amt) {
    const n = hex.replace('#', '');
    const v = parseInt(n.length === 3 ? n.split('').map((c) => c + c).join('') : n, 16);
    const r = Math.max(0, Math.min(255, ((v >> 16) & 255) + amt));
    const g = Math.max(0, Math.min(255, ((v >> 8) & 255) + amt));
    const b = Math.max(0, Math.min(255, (v & 255) + amt));
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }

  /* маленький изо-бокс (AC, бак, антенна-основание) */
  function isoBox(x, y, w, d, h, face, side, top) {
    const tw = w / 2;
    const td = d / 2;
    const gl = [x - tw, y];
    const gf = [x, y + td];
    const gr = [x + tw, y];
    const ul = [x - tw, y - h];
    const uf = [x, y + td - h];
    const ur = [x + tw, y - h];
    const ub = [x, y - td - h];
    return `${quad(gl, gf, uf, ul, side)}${quad(gr, gf, uf, ur, face)}${quad(ul, ub, ur, uf, top)}`;
  }

  function isoBuilding(x, y, opt = {}) {
    const {
      w = 52, d = 40, h = 72,
      face = '#2a5a40', side = '#163528', roof = '#3f9a5c',
      floors = 3, heat = false, solar = false, garden = false,
      balcony = true, setback = false, neon = true,
      seed = 1, landmark = '',
    } = opt;
    const rnd = ED.u.seeded(seed);
    /* изометрия ~2:1, но с «игровой» глубиной — иначе домики сплющиваются */
    const tw = w / 2;
    const td = Math.max(w * 0.22, d * 0.38);
    const sideC = shade(side, -12);
    const faceC = shade(face, 18);
    const roofC = shade(roof, 8);
    const plinth = Math.max(7, Math.round(h * 0.07));
    const bodyH = h - plinth;
    const topH = setback ? Math.max(16, bodyH * 0.24) : 0;
    const midH = bodyH - topH;

    const gl = [x - tw, y];
    const gf = [x, y + td];
    const gr = [x + tw, y];
    const gb = [x, y - td];

    /* участок под домом — как лот в IsoCity */
    const lotW = tw * 1.45;
    const lotD = td * 1.55;
    const lotPoly = quad(
      [x - lotW, y], [x, y + lotD], [x + lotW, y], [x, y - lotD],
      '#07140e', 0.9, 'iso-lot',
    ) + `<path d="M${x - lotW} ${y} L${x} ${y + lotD} L${x + lotW} ${y} L${x} ${y - lotD} Z" fill="none" stroke="rgba(124,255,154,.12)" stroke-width="1"/>`;

    const shadow = `<ellipse cx="${x + 4}" cy="${y + 10}" rx="${tw * 1.15}" ry="${td * 0.7}" fill="#04110c" opacity=".5"/>`;

    /* цоколь */
    const pgl = gl;
    const pgf = gf;
    const pgr = gr;
    const pul = [gl[0], gl[1] - plinth];
    const puf = [gf[0], gf[1] - plinth];
    const pur = [gr[0], gr[1] - plinth];
    const pub = [gb[0], gb[1] - plinth];
    const plinthSide = shade(sideC, -24);
    const plinthFace = shade(faceC, -28);
    const plinthHtml =
      quad(pgl, pgf, puf, pul, plinthSide) +
      quad(pgr, pgf, puf, pur, plinthFace) +
      `<path d="M${pts([pul])} L${pts([puf])} L${pts([pur])}" stroke="rgba(124,255,154,.22)" stroke-width="1.3" fill="none"/>`;

    /* основной объём */
    const bl = [pul[0], pul[1] - midH];
    const bf = [puf[0], puf[1] - midH];
    const br = [pur[0], pur[1] - midH];
    const bb = [pub[0], pub[1] - midH];

    const leftFace = quad(pul, puf, bf, bl, sideC, 1, 'iso-side');
    const rightFace = quad(pur, puf, bf, br, faceC, 1, 'iso-face');

    /* площадка середины перед setback */
    const mid = [(bl[0] + br[0] + bf[0] + bb[0]) / 4, (bl[1] + br[1] + bf[1] + bb[1]) / 4];
    const inset = (p, t = 0.14) => lerp(p, mid, t);
    const il = inset(bl);
    const ib = inset(bb);
    const ir = inset(br);
    const iff = inset(bf);
    const roofMid = setback
      ? quad(il, ib, ir, iff, shade(roofC, -40), 1, 'eco-roof')
      : '';

    /* setback-этаж */
    let setHtml = '';
    let roofPts = { ul: bl, ub: bb, ur: br, uf: bf };
    if (setback && topH > 0) {
      const sw = tw * 0.7;
      const sd = td * 0.7;
      const sBaseY = (bl[1] + br[1] + bf[1] + bb[1]) / 4;
      const sgl = [x - sw, sBaseY];
      const sgf = [x, sBaseY + sd];
      const sgr = [x + sw, sBaseY];
      const sgb = [x, sBaseY - sd];
      const sul = [sgl[0], sgl[1] - topH];
      const suf = [sgf[0], sgf[1] - topH];
      const sur = [sgr[0], sgr[1] - topH];
      const sub = [sgb[0], sgb[1] - topH];
      setHtml =
        quad(sgl, sgf, suf, sul, shade(sideC, 14), 1, 'iso-side') +
        quad(sgr, sgf, suf, sur, shade(faceC, 16), 1, 'iso-face');
      roofPts = { ul: sul, ub: sub, ur: sur, uf: suf };
    }

    /* крыша: толщина карниза + ободок (приём CSS3D Lab / modern packs) */
    const { ul, ub, ur, uf } = roofPts;
    const eave = 5;
    const el2 = [ul[0], ul[1] + eave];
    const eb = [ub[0], ub[1] + eave];
    const er = [ur[0], ur[1] + eave];
    const ef = [uf[0], uf[1] + eave];
    const roofEave =
      quad(el2, ef, uf, ul, shade(sideC, -20)) +
      quad(er, ef, uf, ur, shade(faceC, -28));
    const roofFill = quad(ul, ub, ur, uf, roofC, 1, 'eco-roof');
    const roofMid2 = [(ul[0] + ub[0] + ur[0] + uf[0]) / 4, (ul[1] + ub[1] + ur[1] + uf[1]) / 4];
    const rin = (p) => lerp(p, roofMid2, 0.18);
    const roofRim =
      quad(rin(ul), rin(ub), rin(ur), rin(uf), shade(roofC, -45), 0.96, 'eco-roof') +
      `<path d="M${pts([ul])} L${pts([ub])} L${pts([ur])} L${pts([uf])} Z" fill="none" stroke="rgba(124,255,154,.45)" stroke-width="1.6"/>`;

    /* ребро объёма */
    const edge = `<path d="M${puf[0]} ${puf[1]} L${bf[0]} ${bf[1]}" stroke="rgba(232,245,238,.32)" stroke-width="2" fill="none"/>`;

    /* неон-полоса на фасаде (scifi pack vibe) */
    let neonStrip = '';
    if (neon) {
      const n0 = lerp(pur, puf, 0.03);
      const n1 = lerp(br, bf, 0.03);
      neonStrip = `<path d="M${n0[0]} ${n0[1]} L${n1[0]} ${n1[1]}" stroke="#7CFF9A" stroke-opacity=".7" stroke-width="2.6"/>`;
    }

    /* окна: крупные ленты как в CSS3D Lab */
    let wins = '';
    let bals = '';
    const rows = Math.max(1, floors);
    for (let r = 0; r < rows; r++) {
      const band = 0.78 / rows;
      const t0 = 0.12 + r * band + 0.04;
      const t1 = t0 + band * 0.55;
      const cols = w > 80 ? 4 : w > 55 ? 3 : 2;
      for (let col = 0; col < cols; col++) {
        const gap = 0.08;
        const span = (0.78 - gap * (cols - 1)) / cols;
        const s0 = 0.12 + col * (span + gap);
        const s1 = s0 + span;
        const hot = heat && rnd() > 0.45;
        const lit = hot || rnd() > 0.22;
        if (!lit && rnd() > 0.4) continue;
        const fill = hot ? '#FF9F43' : lit ? '#e7ffd4' : '#0a1812';
        const op = lit ? (0.62 + rnd() * 0.35).toFixed(2) : '0.4';
        const cls = hot ? 'heat-win' : 'lit-win';

        const L = (sv, tv) => [
          pul[0] + (puf[0] - pul[0]) * sv + (bl[0] - pul[0]) * tv,
          pul[1] + (puf[1] - pul[1]) * sv + (bl[1] - pul[1]) * tv,
        ];
        const R = (sv, tv) => [
          pur[0] + (puf[0] - pur[0]) * sv + (br[0] - pur[0]) * tv,
          pur[1] + (puf[1] - pur[1]) * sv + (br[1] - pur[1]) * tv,
        ];

        const pad = 0.015;
        wins += quad(L(s0 - pad, t0 - pad), L(s1 + pad, t0 - pad), L(s1 + pad, t1 + pad), L(s0 - pad, t1 + pad), '#06140e', 0.95);
        wins += quad(L(s0, t0), L(s1, t0), L(s1, t1), L(s0, t1), fill, op, cls);
        if (rnd() > 0.12) {
          wins += quad(R(s0 - pad, t0 - pad), R(s1 + pad, t0 - pad), R(s1 + pad, t1 + pad), R(s0 - pad, t1 + pad), '#06140e', 0.9);
          wins += quad(R(s0, t0), R(s1, t0), R(s1, t1), R(s0, t1), fill, op, cls);
        }

        if (balcony && r > 0 && r < rows - 1 && col === Math.floor(cols / 2) - 1 && rnd() > 0.35) {
          const b0 = R(s0 - 0.02, t1 + 0.01);
          const b1 = R(s1 + 0.06, t1 + 0.01);
          const out = 9;
          const b2 = [b1[0] + out * 0.7, b1[1] + out * 0.28];
          const b3 = [b0[0] + out * 0.7, b0[1] + out * 0.28];
          bals += quad(b0, b1, b2, b3, shade(faceC, -50), 0.96);
          bals += `<path d="M${b3[0]} ${b3[1]} L${b2[0]} ${b2[1]}" stroke="#7CFF9A" stroke-opacity=".45" stroke-width="1.4"/>`;
        }
      }
    }

    /* дверь */
    const doorT0 = 0.02;
    const doorT1 = 0.12;
    const doorS0 = 0.38;
    const doorS1 = 0.58;
    const Rd = (sv, tv) => [
      pur[0] + (puf[0] - pur[0]) * sv + (br[0] - pur[0]) * tv,
      pur[1] + (puf[1] - pur[1]) * sv + (br[1] - pur[1]) * tv,
    ];
    const door =
      quad(Rd(doorS0, doorT0), Rd(doorS1, doorT0), Rd(doorS1, doorT1), Rd(doorS0, doorT1), '#0e1a14', 1) +
      `<circle cx="${((Rd(doorS1, (doorT0 + doorT1) / 2)[0] + Rd(doorS0, (doorT0 + doorT1) / 2)[0]) / 2 + 3).toFixed(1)}" cy="${Rd(doorS1, (doorT0 + doorT1) / 2)[1].toFixed(1)}" r="1.4" fill="#7CFF9A" opacity=".7"/>`;

    /* крыша: техника */
    let extras = '';
    const roofY = (ul[1] + ur[1] + uf[1] + ub[1]) / 4;
    if (solar) {
      extras += isoBox(x - tw * 0.15, roofY - 2, tw * 0.7, td * 0.55, 4, '#143828', '#0e241c', '#7CFF9A');
      extras += isoBox(x + tw * 0.25, roofY + 1, tw * 0.45, td * 0.4, 3, '#1a4030', '#10281c', '#9dffc0');
    }
    if (rnd() > 0.35 || heat) {
      extras += isoBox(x + tw * 0.2, roofY - td * 0.15, 10, 8, 7, '#3a5244', '#2a3a32', '#5a7a68');
    }
    if (rnd() > 0.5) {
      extras += `<rect x="${(x - 1.5).toFixed(1)}" y="${(roofY - 22).toFixed(1)}" width="3" height="18" fill="#2f4f3c"/>`;
      extras += `<circle cx="${x}" cy="${(roofY - 24).toFixed(1)}" r="3" fill="#FF9F43" opacity=".85"/>`;
    }
    if (garden) {
      extras += `<ellipse class="eco-tree" cx="${x - tw - 12}" cy="${y + 4}" rx="12" ry="8" fill="#1f5a45"/>`;
      extras += `<ellipse class="eco-tree" cx="${x - tw - 12}" cy="${y - 2}" rx="9" ry="7" fill="#2b7a5c"/>`;
      extras += `<ellipse class="eco-tree" cx="${x + tw + 10}" cy="${y + 2}" rx="10" ry="7" fill="#246b50"/>`;
    }

    if (landmark === 'school') {
      extras += `<rect x="${x - 5}" y="${ub[1] - 26}" width="4" height="22" fill="#2f4f3c"/>`;
      extras += isoBox(x - 2, ub[1] - 4, 28, 14, 10, '#7CFF9A', '#3dd968', '#b8ffd0');
      extras += `<text x="${x - 2}" y="${(ub[1] - 8).toFixed(1)}" text-anchor="middle" font-size="8" font-weight="800" fill="#0C1A14">ШК</text>`;
    }
    if (landmark === 'cafe') {
      const awn = [
        [x - 18, y - 10], [x + 18, y - 10], [x + 16, y + 4], [x - 16, y + 4],
      ];
      extras += quad(awn[0], awn[1], awn[2], awn[3], '#FF9F43', 0.95);
      extras += `<text x="${x}" y="${(y - 1).toFixed(1)}" text-anchor="middle" font-size="8" font-weight="800" fill="#2a1400">КАФЕ</text>`;
    }
    if (landmark === 'substation') {
      extras += isoBox(x, roofY - 4, 22, 14, 8, '#FF9F43', shade('#FF9F43', -42), shade('#FF9F43', 28));
      extras += `<path d="M${x - 6} ${roofY - 18} L${x} ${roofY - 10} L${x + 6} ${roofY - 18}" fill="none" stroke="#7CFF9A" stroke-width="2"/>`;
    }

    return {
      y,
      html: `<g class="map-iso" data-seed="${seed}">${lotPoly}${shadow}${plinthHtml}${leftFace}${rightFace}${roofMid}${wins}${bals}${door}${neonStrip}${edge}${setHtml}${roofEave}${roofFill}${roofRim}${extras}</g>`,
    };
  }

  /* узкая изометрическая мачта: тот же ракурс, что у домов, рисуется в их очереди */
  function isoTower(x, y, h = 150) {
    const td = 8;
    const hw = 5;
    const gl = [x - hw, y];
    const gf = [x, y + td];
    const gr = [x + hw, y];
    const gb = [x, y - td * 0.55];
    const ul = [gl[0], gl[1] - h];
    const uf = [gf[0], gf[1] - h];
    const ur = [gr[0], gr[1] - h];
    const ub = [gb[0], gb[1] - h];
    const ay = y - h;
    return {
      y: y - 8,
      html: `<g class="eco-tower">
        <ellipse cx="${x + 4}" cy="${y + 8}" rx="14" ry="5" fill="#04110c" opacity=".4"/>
        ${quad(gl, gf, uf, ul, '#7d8b98')}
        ${quad(gr, gf, uf, ur, '#c5d0db')}
        ${quad(ul, ub, ur, uf, '#e6edf3')}
        <rect x="${x - 14}" y="${ay + 6}" width="5" height="14" rx="0.8" fill="#d5dee8" transform="rotate(-24 ${x - 11} ${ay + 13})"/>
        <rect x="${x - 2}" y="${ay + 2}" width="4.5" height="16" rx="0.8" fill="#eef3f8"/>
        <rect x="${x + 9}" y="${ay + 6}" width="5" height="14" rx="0.8" fill="#b7c3cf" transform="rotate(22 ${x + 11} ${ay + 13})"/>
        <circle class="tower-glow" cx="${x}" cy="${ay - 8}" r="7" fill="#ff2a2a" opacity=".55"/>
        <circle class="tower-beacon" cx="${x}" cy="${ay - 8}" r="3.2" fill="#ff1e1e" stroke="#fff" stroke-width="0.8"/>
      </g>`,
    };
  }

  const tree = (x, y, r = 12) => ({
    y,
    html: `<g class="eco-tree">
      <ellipse cx="${x}" cy="${y + 6}" rx="${r * 0.75}" ry="${r * 0.35}" fill="#04110c" opacity=".4"/>
      <circle cx="${x}" cy="${y}" r="${r}" fill="#1f5a45"/>
      <circle cx="${x - 3}" cy="${y - 3}" r="${r * 0.55}" fill="#2b7a5c"/>
      <circle cx="${x + 4}" cy="${y - 2}" r="${r * 0.4}" fill="#3a8f6a"/>
      <circle cx="${x}" cy="${y - r * 0.35}" r="${r * 0.28}" fill="#4ade80" opacity=".35"/>
    </g>`,
  });

  function pin(c, compact) {
    const [x, y] = POS[c.id];
    const color = c.locked ? '#4a5e50' : c.done ? '#ffd34d' : '#7CFF9A';
    const num = Number(c.num);
    const body = `
      ${c.locked ? '' : `<circle class="pin-pulse" cx="0" cy="-58" r="30" fill="none" stroke="${color}" stroke-width="3"/>`}
      <g class="pin-body">
        <path class="pin-ring" d="M0 0 C-22 -28 -28 -44 -28 -58 a28 28 0 1 1 56 0 c0 14 -6 30 -28 58z" fill="${color}" stroke="#0C1A14" stroke-width="3"/>
        <circle cx="0" cy="-58" r="17" fill="#0C1A14"/>
        ${c.locked
          ? '<rect x="-7" y="-60" width="14" height="11" rx="2" fill="#7a9486"/><path d="M-4 -60 v-4 a4 4 0 0 1 8 0 v4" stroke="#7a9486" stroke-width="2.4" fill="none"/>'
          : `<text x="0" y="-52" text-anchor="middle" font-size="17" font-weight="800" fill="${color}">${num}</text>`}
      </g>`;

    if (compact) {
      return `<g class="map-pin${c.locked ? ' is-locked' : ''}${c.done ? ' is-done' : ''}" data-case="${c.id}" transform="translate(${x} ${y}) scale(1.75)" tabindex="0" role="button" aria-label="Дело №${c.num}: ${c.title}">${body}</g>`;
    }

    const label = c.locked ? 'закрыто' : c.done ? 'раскрыто' : 'новое дело';
    const stars = [0, 1, 2].map((i) => {
      const on = i < (c.stars || 0);
      return `<span class="pin-star${on ? ' on' : ''}">★</span>`;
    }).join('');
    const safeTitle = String(c.title || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

    return `<g class="map-pin${c.locked ? ' is-locked' : ''}${c.done ? ' is-done' : ''}" data-case="${c.id}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="Дело №${c.num}: ${c.title} — ${label}">
      ${body}
      <foreignObject x="-120" y="10" width="240" height="72">
        <div xmlns="http://www.w3.org/1999/xhtml" class="pin-card" style="border-color:${color}">
          <div class="pin-card-title">№${c.num} · ${safeTitle}</div>
          <div class="pin-card-stars">${stars}</div>
        </div>
      </foreignObject>
    </g>`;
  }

  ED.art.map = (cases, { compact = false } = {}) => {
    const props = [];

    /* жилой квартал · дело 001 — крупнее, читаемее */
    props.push(isoBuilding(215, 375, { w: 58, d: 52, h: 96, floors: 4, heat: true, balcony: true, seed: 11, face: '#3a7a52', side: '#143528', roof: '#2f8f55' }));
    props.push(isoBuilding(305, 405, { w: 68, d: 58, h: 128, floors: 5, heat: true, solar: true, setback: true, seed: 12, face: '#3d8a58', side: '#153a2c', roof: '#4ade80' }));
    props.push(isoBuilding(385, 355, { w: 50, d: 46, h: 74, floors: 3, garden: true, balcony: true, seed: 13, face: '#356f4a', side: '#122e24' }));
    props.push(isoBuilding(175, 450, { w: 48, d: 44, h: 62, floors: 2, seed: 14, face: '#2f5a42', side: '#10261c', roof: '#3a5244', neon: false }));
    props.push(isoBuilding(410, 460, { w: 54, d: 48, h: 88, floors: 3, heat: true, balcony: true, seed: 15, face: '#3a7550', side: '#143226' }));

    /* колледж · дело 002 */
    props.push(isoBuilding(705, 240, { w: 128, d: 72, h: 88, floors: 3, landmark: 'school', solar: true, setback: true, seed: 21, face: '#2a6b48', side: '#0e281c', roof: '#3dd968' }));
    props.push(isoBuilding(825, 260, { w: 56, d: 50, h: 68, floors: 2, garden: true, seed: 22, face: '#356f4a', side: '#123024' }));
    props.push(isoBuilding(630, 300, { w: 50, d: 46, h: 60, floors: 2, heat: true, balcony: true, seed: 23, face: '#3a7a52', side: '#143528' }));

    /* город · дело 003 */
    props.push(isoBuilding(920, 455, { w: 56, d: 50, h: 72, floors: 3, landmark: 'cafe', heat: true, seed: 31, roof: '#d4842e', face: '#4a5a32', side: '#243018' }));
    props.push(isoBuilding(1015, 475, { w: 70, d: 60, h: 110, floors: 4, solar: true, setback: true, balcony: true, seed: 32, face: '#3d8a58', side: '#153a2c', roof: '#4ade80' }));
    props.push(isoBuilding(1110, 445, { w: 52, d: 48, h: 82, floors: 3, heat: true, seed: 33, face: '#3a7550', side: '#143226' }));
    props.push(isoBuilding(945, 540, { w: 48, d: 44, h: 54, floors: 2, landmark: 'substation', seed: 34, face: '#5a4820', side: '#2a220e', roof: '#FF9F43', neon: false }));
    props.push(isoBuilding(1145, 520, { w: 56, d: 50, h: 92, floors: 4, garden: true, balcony: true, seed: 35, face: '#356f4a', side: '#122e24' }));

    /* фон */
    props.push(isoBuilding(125, 315, { w: 42, d: 38, h: 54, floors: 2, seed: 41, face: '#2f5a42', side: '#10261c', neon: false }));
    props.push(isoBuilding(515, 310, { w: 48, d: 44, h: 68, floors: 3, solar: true, seed: 42, face: '#3a7a52', side: '#143528' }));
    props.push(isoBuilding(565, 540, { w: 44, d: 40, h: 52, floors: 2, garden: true, seed: 43, face: '#356f4a', side: '#123024' }));
    props.push(isoBuilding(875, 345, { w: 50, d: 46, h: 78, floors: 3, heat: true, setback: true, seed: 44, face: '#3d8a58', side: '#153a2c' }));

    [[470, 310], [505, 340], [450, 350], [540, 310], [570, 370], [155, 340], [125, 310], [860, 540], [905, 575], [1085, 575], [410, 575], [665, 415], [695, 445], [310, 495], [760, 315]].forEach(([tx, ty], i) => {
      props.push(tree(tx, ty, 10 + (i % 3) * 3));
    });

    props.push(isoTower(248, 348, 150));
    props.push(isoTower(590, 268, 128));
    props.push(isoTower(1045, 430, 142));

    props.sort((a, b) => a.y - b.y);
    const district = props.map((p) => p.html).join('');

    const drone = `<g class="map-drone" transform="translate(520 170)">
      <ellipse cx="0" cy="20" rx="24" ry="7" fill="#7CFF9A" opacity=".12"/>
      <rect x="-11" y="-5" width="22" height="11" rx="3" fill="#1a3326" stroke="#7CFF9A" stroke-width="1.6"/>
      <circle cx="0" cy="1" r="3.2" fill="#7CFF9A"/>
      <path d="M-18 0 H-11 M11 0 H18" stroke="#7CFF9A" stroke-width="2"/>
      <path d="M0 10 L0 52" stroke="#7CFF9A" stroke-width="1.5" stroke-dasharray="3 4" opacity=".65"/>
    </g>`;

    return `<svg viewBox="0 0 1200 640" role="group" aria-label="Карта Энергограда">
      <defs>
        <pattern id="mp-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0 H0 V40" fill="none" stroke="#7CFF9A" stroke-opacity=".05"/></pattern>
        <linearGradient id="mp-river" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16382c"/><stop offset="1" stop-color="#0e281f"/></linearGradient>
        <radialGradient id="mp-glow" cx="55%" cy="35%" r="65%"><stop offset="0" stop-color="#7CFF9A" stop-opacity=".09"/><stop offset="1" stop-color="#7CFF9A" stop-opacity="0"/></radialGradient>
        <radialGradient id="mp-eco" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7CFF9A" stop-opacity=".26"/><stop offset=".5" stop-color="#7CFF9A" stop-opacity=".08"/><stop offset="1" stop-color="#7CFF9A" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="1200" height="640" fill="#0C1A14"/>
      <rect width="1200" height="640" fill="url(#mp-glow)"/>
      <rect width="1200" height="640" fill="url(#mp-grid)"/>
      <path d="M1200 60 C 980 120, 900 220, 820 330 S 560 600, 380 640 L 300 640 C 500 580, 700 420, 760 320 S 980 100, 1200 20 Z" fill="url(#mp-river)"/>
      <path d="M0 430 H1200 M600 0 V640 M0 150 C 300 190, 500 120, 1200 200" stroke="#1a3326" stroke-width="22" fill="none"/>
      <path class="scan-route" d="M0 430 H1200 M600 0 V640 M0 150 C 300 190, 500 120, 1200 200" stroke="#7CFF9A" stroke-width="2" stroke-dasharray="14 12" fill="none" opacity=".4"/>
      <rect x="520" y="404" width="160" height="52" fill="#1a3326"/>
      <g class="map-eco-glow" aria-hidden="true">
        <ellipse cx="300" cy="430" rx="190" ry="110" fill="url(#mp-eco)"/>
        <ellipse cx="700" cy="330" rx="170" ry="100" fill="url(#mp-eco)"/>
        <ellipse cx="1040" cy="490" rx="200" ry="120" fill="url(#mp-eco)"/>
        <ellipse cx="150" cy="320" rx="110" ry="70" fill="url(#mp-eco)"/>
      </g>
      ${district}
      ${drone}
      <text x="1000" y="610" font-size="14" fill="#5a7a68" letter-spacing="3">р. ЭНЕРГИЧКА</text>
      ${cases.map((c) => pin(c, compact)).join('')}
    </svg>`;
  };
})(window.ED);
