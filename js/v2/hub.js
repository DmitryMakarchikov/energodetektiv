/* Энергодетектив 2.0 — штаб (cyber-forest HUD)
   ED.v2.register(id, { open }) / ED.v2.register({ id, open })
   ED.v2.open('standby' | 'hub' | 'eco-radar' | 'false-alarm' | ...)
   ED.v2.openShell(title, html, { foot }) / closeShell()
   ED.v2.state() → ED.store.data.v2 { xp, modules, upgrades, ... }
   ED.v2.addXp(n, note)
   Карточки: standby, eco-radar, calibrate, quiz2, climate, peak,
   false-alarm, symbiosis, teacher, carbon, storm, microgrid, leaderboard.
   Алиасы: eco, verdict, teacher2, league, carbon-light. */
(function (ED) {
  const { $, $$, el } = ED.u;
  const V2 = ED.v2 || (ED.v2 = {});
  const modules = V2._modules || (V2._modules = {});

  const CANON = {
    eco: 'eco-radar',
    verdict: 'false-alarm',
    teacher2: 'teacher',
    league: 'leaderboard',
    'carbon-light': 'carbon',
  };
  const canonId = (id) => CANON[id] || id;

  const RANKS = [
    { xp: 0, name: 'Стажёр рощи' },
    { xp: 200, name: 'Следопыт' },
    { xp: 500, name: 'Оператор ЭС-01' },
    { xp: 1000, name: 'Аналитик сети' },
    { xp: 1600, name: 'Хранитель рощи' },
  ];

  const CARDS = [
    { id: 'standby', reg: 'standby', tag: 'Ожидание', title: 'Охота на режим ожидания', desc: 'Фантомные ватты: телевизор, приставки, зарядки и умные розетки.', heat: true, glyph: 'bolt' },
    { id: 'eco-radar', reg: 'eco', tag: 'Район', title: 'Экорадар', desc: 'Зелёные буферы, крыши и велохабы — купол чистого воздуха над кварталом.', glyph: 'radar' },
    { id: 'calibrate', reg: 'calibrate', tag: 'Верстак', title: 'Калибровка ЭС-01', desc: 'Термооптика, фильтр ложных тревог, батарея и сенсор CO₂.', glyph: 'cross' },
    { id: 'quiz2', reg: 'quiz2', tag: 'Знания', title: 'Квалификация', desc: 'Ситуации про тепло, пики и экологию — с разбором Искры.', glyph: 'quiz' },
    { id: 'climate', reg: 'climate', tag: 'Комфорт', title: 'Климат комнат', desc: 'Держи температуру близко к цели и не грей улицу.', heat: true, glyph: 'temp' },
    { id: 'peak', reg: 'peak', tag: 'Сеть', title: 'Пик нагрузки', desc: 'Уведи стирку и зарядку с вечернего окна 17:00–21:00.', heat: true, glyph: 'peak' },
    { id: 'false-alarm', reg: 'verdict', tag: 'Улики', title: 'Ложная тревога', desc: 'Сканер кричит. Сверь показания с тем, как прибор работает на самом деле.', glyph: 'eye' },
    { id: 'symbiosis', reg: 'symbiosis', tag: 'Симбиоз', title: 'Энергосимбиоз', desc: 'Тепло пекарни и дата-центра — школе, теплице и домам.', heat: true, glyph: 'link' },
    { id: 'teacher', reg: 'teacher2', tag: 'Класс', title: 'Пульт педагога', desc: 'Код класса, пакеты сценариев и детективы этого компьютера.', glyph: 'board' },
    { id: 'carbon', reg: 'carbon', tag: 'Светофор', title: 'Углеродный светофор', desc: 'Когда ватт зелёный, а когда сеть сидит на грязном пике.', stub: true, glyph: 'light', also: ['carbon-light'] },
    { id: 'storm', reg: 'storm', tag: 'Ивент', title: 'Шторм в сети', desc: 'Мороз, жара или обрыв: удержать тепло и свет в районе.', stub: true, heat: true, glyph: 'storm' },
    { id: 'microgrid', reg: 'microgrid', tag: 'Контур', title: 'Микросеть', desc: 'Солнце, ветер и накопитель на одном дворе. Песочница контура.', stub: true, glyph: 'grid' },
    { id: 'leaderboard', reg: 'league', tag: 'Район', title: 'Рейтинг района', desc: 'Детективы этого компьютера и легенды квартала — кто копит опыт.', stub: true, glyph: 'cup' },
  ];

  const GLYPH = {
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
    radar: '<circle cx="12" cy="12" r="3"/><path d="M12 5a7 7 0 0 1 7 7M12 2a10 10 0 0 1 10 10"/><path d="M5 19 3 21M12 12l4 2"/>',
    cross: '<circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
    quiz: '<path d="M8 4h8v16H8z"/><path d="m9 12 2 2 4-4"/>',
    temp: '<path d="M14 5a2 2 0 0 0-4 0v8.2a3.5 3.5 0 1 0 4 0z"/><path d="M12 9v5"/>',
    peak: '<path d="M4 18V10M10 18V6M16 18v-5M20 18V8"/>',
    eye: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.4"/><path d="M5 5l14 14"/>',
    link: '<circle cx="6" cy="8" r="2.2"/><circle cx="18" cy="8" r="2.2"/><circle cx="12" cy="17" r="2.2"/><path d="M8 9.2 10.6 15.2M16 9.2 13.4 15.2M8.2 8h7.6"/>',
    board: '<path d="M5 4h14v12H5z"/><path d="M8 20h8M9 8h6M9 12h4"/>',
    light: '<path d="M8 3h8v18H8z"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="17" r="1.6"/>',
    storm: '<path d="M7 15a4 4 0 0 1-.5-8 5 5 0 0 1 9.6-1.2A3.5 3.5 0 0 1 17 15H7z"/><path d="M12 15v4M10 21h4"/>',
    grid: '<path d="M4 10 12 5l8 5v8l-8 4-8-4z"/><path d="M12 10v7M8 12.5l4 2 4-2"/>',
    cup: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M16 5h2.5a2.5 2.5 0 0 1 0 5H16M8 20h8M12 15v5"/>',
  };

  function glyph(name) {
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${GLYPH[name] || GLYPH.bolt}</svg>`;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function ensure() {
    let v;
    if (ED.store.v2 && ED.store.v2.ensure) v = ED.store.v2.ensure();
    else {
      const d = ED.store.data;
      if (!d.v2 || typeof d.v2 !== 'object') d.v2 = { xp: 0, modules: {}, upgrades: {}, devices: {} };
      if (!Number.isFinite(Number(d.v2.xp))) d.v2.xp = 0;
      ['modules', 'upgrades', 'devices'].forEach((k) => {
        if (!d.v2[k] || typeof d.v2[k] !== 'object') d.v2[k] = {};
      });
      v = d.v2;
    }
    /* симбиоз ждёт массив пар {from, to}; пустой объект от старого черновика ломает .map */
    if (!Array.isArray(v.links)) v.links = [];
    if (v.eco && typeof v.eco === 'object' && !Array.isArray(v.eco) && !Object.keys(v.eco).length) delete v.eco;
    if (!v.verdict || typeof v.verdict !== 'object' || Array.isArray(v.verdict)) v.verdict = {};
    if (!v.verdict.answers || typeof v.verdict.answers !== 'object' || Array.isArray(v.verdict.answers)) v.verdict.answers = {};
    return v;
  }

  function cardBy(id) {
    if (!id) return null;
    const cid = canonId(id);
    return CARDS.find((c) => c.id === id || c.id === cid || c.reg === id || (c.also || []).includes(id)) || null;
  }

  function apiFor(cardOrId) {
    const card = typeof cardOrId === 'string' ? cardBy(cardOrId) : cardOrId;
    const keys = [];
    if (typeof cardOrId === 'string') keys.push(cardOrId, canonId(cardOrId));
    if (card) keys.push(card.id, card.reg, ...(card.also || []));
    for (let i = 0; i < keys.length; i += 1) {
      const api = modules[keys[i]];
      if (api && typeof api.open === 'function') return api;
    }
    return null;
  }

  function rankOf(xp) {
    let i = 0;
    RANKS.forEach((r, idx) => { if (xp >= r.xp) i = idx; });
    const cur = RANKS[i];
    const next = RANKS[i + 1];
    const pct = next ? Math.max(0, Math.min(100, ((xp - cur.xp) / (next.xp - cur.xp)) * 100)) : 100;
    return { name: cur.name, next: next ? next.name : '', pct, left: next ? Math.max(0, next.xp - xp) : 0, maxed: !next };
  }

  function upgradeSum(v) {
    return Object.values(v.upgrades || {}).reduce((a, n) => a + (Number(n) || 0), 0);
  }

  V2.catalog = CARDS;
  V2.state = ensure;
  V2.save = () => { ensure(); ED.store.save(); };
  V2.addXp = (n, note) => {
    const add = Number(n) || 0;
    let total;
    if (ED.store.v2 && ED.store.v2.addXp) total = ED.store.v2.addXp(add);
    else {
      const s = ensure();
      s.xp = Math.max(0, (Number(s.xp) || 0) + add);
      V2.save();
      total = s.xp;
    }
    V2.refreshChips();
    if (note && add) {
      const sign = add > 0 ? `+${add}` : String(add);
      try { ED.ui.toast(`${note} · ${sign} XP`, { ico: 'star', type: 'gold' }); } catch (e) { /* нет тоста */ }
      try { ED.sound.play(add > 0 ? 'star' : 'click'); } catch (e) { /* тихо */ }
    }
    return total;
  };

  V2.register = (id, api) => {
    if (id && typeof id === 'object') { api = id; id = api.id; }
    if (!id || !api) return;
    const key = String(id);
    const prev = (modules[key] && typeof modules[key] === 'object') ? modules[key] : {};
    modules[key] = { ...prev, ...api, id: key };
    const canon = canonId(key);
    if (canon !== key) modules[canon] = modules[key];
    const card = cardBy(key);
    if (card && card.reg && card.reg !== key) modules[card.reg] = modules[key];
    if (ED.ui && ED.ui.current === 'lab') V2.refreshGrid();
  };

  function mark(id) {
    const s = ensure();
    const prev = (s.modules[id] && typeof s.modules[id] === 'object') ? s.modules[id] : {};
    s.modules[id] = { ...prev, seen: true, status: prev.status === 'done' ? 'done' : 'started', opened: Date.now() };
    V2.save();
  }

  V2.open = (id) => {
    if (!id || id === 'hub' || id === 'lab') { V2.showLab(); return true; }
    const card = cardBy(id);
    const api = apiFor(card || id);
    if (api) {
      if (card) { mark(card.id); V2._kicker = `ЭС-02 · ${card.tag}`; }
      try { ED.sound.play('click'); } catch (e) { /* тихо */ }
      api.open();
      return true;
    }
    if (card) { mark(card.id); V2.openStub(card); return true; }
    try { ED.ui.toast('Модуль ещё подключается…', { ico: 'lock' }); } catch (e) { /* нет тоста */ }
    return false;
  };

  function setKicker(text) {
    const k = $('#v2-mod-kicker');
    if (k) k.textContent = text || 'ЭС-02 · МОДУЛЬ';
  }

  V2.openShell = (title, html, { foot } = {}) => {
    const body = $('#v2-mod-body');
    const h = $('#v2-mod-title');
    const footEl = $('#v2-mod-foot-extra');
    if (!body || !h) return;
    setKicker(V2._kicker);
    h.textContent = title || 'Модуль';
    body.innerHTML = html || '';
    if (footEl) {
      footEl.innerHTML = '';
      (foot || []).forEach((f) => { if (f) footEl.append(f); });
    }
    const dlg = $('#dlg-v2');
    if (!dlg) return;
    $$('dialog[open]').forEach((o) => {
      if (o !== dlg) { try { o.close(); } catch (e) { /* уже закрыт */ } }
    });
    if (!dlg.open) {
      try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); }
    }
  };

  V2.closeShell = () => {
    try { ED.ui.hush(); } catch (e) { /* без голоса */ }
    const dlg = $('#dlg-v2');
    if (dlg && dlg.open) dlg.close();
    else if (dlg) dlg.removeAttribute('open');
    V2.refreshChips();
  };

  function carbonBand() {
    const h = new Date().getHours();
    if (h >= 17 && h < 21) return { on: 'red', name: 'Красный · пик', text: 'С 17:00 до 21:00 сеть чаще опирается на грязную генерацию. Стирку, духовку и зарядку лучше сдвинуть.' };
    if (h >= 7 && h < 17) return { on: 'amber', name: 'Жёлтый · ровно', text: 'Дневная нагрузка обычная. Крупные приборы можно включать, но вечерний пик ещё впереди.' };
    return { on: 'green', name: 'Зелёный · тихо', text: 'Ночной провал: удачное окно для накопителя и отложенной стирки.' };
  }

  function stormNow() {
    const m = new Date().getMonth();
    if (m === 11 || m <= 1) return { kicker: 'Морозный фронт', title: 'Держи тепло внутри', text: 'На улице зима. Закрой щели, не перекрывай батареи шторами и не распахивай окна каждый час — тепло уходит быстрее, чем кажется.' };
    if (m >= 5 && m <= 7) return { kicker: 'Тепловой купол', title: 'Не охлаждай улицу', text: 'Жара. Кондиционер работает при закрытых окнах, шторы днём держат солнце, а лишние градусы ниже комфорта — это уже счёт, не прохлада.' };
    return { kicker: 'Учение района', title: 'Обрыв на учебной линии', text: 'Сеть проводит учение. Фонари, насос и связь — в первую очередь. Подсветка и режим ожидания подождут.' };
  }

  function leaderRows() {
    let people = [];
    try {
      people = (ED.store.profiles.list() || []).map((p) => {
        const d = p.data || {};
        const xp = (d.v2 && Number(d.v2.xp)) || 0;
        const stars = (ED.caseOrder || []).reduce((a, cid) => a + ((((d.cases || {})[cid] || {}).stars) || 0), 0);
        return { name: p.name || 'Без имени', xp, stars, you: !!p.current, legend: false };
      });
    } catch (e) { people = []; }
    if (ED.v2data && Array.isArray(ED.v2data.ranks)) {
      ED.v2data.ranks.forEach((r) => people.push({ name: r.name, xp: r.xp, stars: 0, legend: true, note: r.note }));
    } else {
      people.push(
        { name: 'Роща-7', xp: 860, stars: 9, legend: true },
        { name: 'Северный пост', xp: 640, stars: 7, legend: true },
        { name: 'Искра', xp: 420, stars: 6, legend: true },
      );
    }
    return people.sort((a, b) => (b.xp - a.xp) || (b.stars - a.stars));
  }

  V2.openStub = (c) => {
    const card = typeof c === 'string' ? cardBy(c) : c;
    if (!card) return;
    V2._kicker = `ЭС-02 · ${card.tag} · ПРОТОТИП`;
    let body = '';
    if (card.id === 'carbon') {
      const band = carbonBand();
      body = `<div class="v2-layout">
        <div class="v2-panel">
          <h3>Светофор чистоты сети</h3>
          <div class="v2-lights" data-on="${band.on}" aria-hidden="true"><i></i><i></i><i></i></div>
          <p class="v2-lead">${esc(band.name)}. Сейчас ${new Date().getHours()}:00 по часам этого устройства.</p>
          <div class="v2-iskra">${ED.art.iskraFace()}<p>Искра: ${esc(band.text)}</p></div>
        </div>
        <div class="v2-panel">
          <h3>Как читать</h3>
          <div class="v2-stat"><span>Зелёный</span><b>ночь и провал</b></div>
          <div class="v2-stat"><span>Жёлтый</span><b>день, 7–17</b></div>
          <div class="v2-stat"><span class="heat">Красный</span><b class="heat">пик 17–21</b></div>
          <p class="v2-note">Полный светофор района ещё собирается. Правило пика уже можно проверить в канале «Пик нагрузки».</p>
        </div>
      </div>`;
    } else if (card.id === 'storm') {
      const s = stormNow();
      body = `<div class="v2-storm"><p class="v2-kicker">${esc(s.kicker)}</p><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>
        <div class="v2-layout" style="margin-top:14px">
          <div class="v2-panel"><h3>Держать</h3>
            <div class="v2-stat"><span>Тепло жилья</span><b class="heat">первым</b></div>
            <div class="v2-stat"><span>Связь и насос</span><b>вторым</b></div>
            <div class="v2-stat"><span>Подсветка и standby</span><b>отложить</b></div>
          </div>
          <div class="v2-panel"><h3>Искра</h3>
            <div class="v2-iskra">${ED.art.iskraFace()}<p>Это учебный баннер, не тревога спасателей. Когда протокол шторма допишут, здесь появится сценарий на выбор.</p></div>
          </div>
        </div>`;
    } else if (card.id === 'microgrid') {
      body = `<div class="v2-layout">
        <svg class="v2-svg" viewBox="0 0 640 280" role="img" aria-label="Схема микросети">
          <rect width="640" height="280" fill="#08140f"/>
          <path d="M40 200 H600" stroke="rgba(124,255,154,.25)" stroke-width="2"/>
          <path d="M120 200 V120" stroke="#7CFF9A" stroke-width="3"/>
          <path d="M90 120 H150 L120 78 Z" fill="none" stroke="#FF9F43" stroke-width="3"/>
          <circle cx="300" cy="86" r="26" fill="none" stroke="#FF9F43" stroke-width="3"/>
          <path d="M300 52 V120 M274 86 H326" stroke="#FF9F43" stroke-width="2"/>
          <rect x="430" y="130" width="90" height="70" rx="6" fill="#12261c" stroke="#7CFF9A" stroke-width="3"/>
          <path d="M120 120 C 200 120, 230 86, 274 86" fill="none" stroke="#7CFF9A" stroke-width="2" stroke-dasharray="6 5"/>
          <path d="M326 110 C 380 140, 400 150, 430 160" fill="none" stroke="#FF9F43" stroke-width="2" stroke-dasharray="6 5"/>
          <text x="120" y="230" text-anchor="middle" fill="#9bb5a6" font-size="13">ветер</text>
          <text x="300" y="230" text-anchor="middle" fill="#FF9F43" font-size="13">солнце</text>
          <text x="475" y="230" text-anchor="middle" fill="#7CFF9A" font-size="13">дом + накопитель</text>
        </svg>
        <div class="v2-panel">
          <h3>Песочница</h3>
          <p class="v2-lead">Контур нарисован: панели, ветряк и дом уже на одной линии. Ползунки мощности появятся в следующем протоколе.</p>
          <div class="v2-stat"><span>Готовность схемы</span><b>каркас</b></div>
          <div class="v2-gauge-bar" style="--w:38%"><i></i></div>
          <div class="v2-iskra">${ED.art.iskraFace()}<p>Искра: лишнюю дневную генерацию лучше складывать в накопитель, а не выбрасывать в пик.</p></div>
        </div>
      </div>`;
    } else if (card.id === 'leaderboard') {
      const rows = leaderRows().map((p, i) => `<div class="v2-row ${p.you ? 'is-on' : ''}">
        <div class="meta"><strong>${i + 1}. ${esc(p.name)}${p.you ? ' · ты' : ''}</strong><span>${esc(p.note || (p.legend ? 'легенда района' : 'этот компьютер'))}${p.stars ? ` · ★ ${p.stars}` : ''}</span></div>
        <b>${Math.round(p.xp)} XP</b></div>`).join('');
      body = `<div class="v2-panel"><h3>Доска агентства</h3>${rows}
        <p class="v2-note">Строки «легенда района» — учебные ориентиры. Настоящие места берутся из профилей детективов на этом компьютере.</p></div>`;
    } else {
      body = `<div class="v2-layout">
        <div class="v2-panel"><h3>Канал ещё молчит</h3><p class="v2-lead">${esc(card.desc)}</p>
          <div class="v2-iskra">${ED.art.iskraFace()}<p>Искра: модуль «${esc(card.title)}» уже в списке инструментов. Как только протокол подключится, карточка откроет его сама.</p></div>
        </div>
        <div class="v2-panel"><h3>Пока рядом</h3>
          <div class="v2-stat"><span>Охота на ожидание</span><b>standby</b></div>
          <div class="v2-stat"><span>Калибровка</span><b>ЭС-01</b></div>
        </div>
      </div>`;
    }
    V2.openShell(card.title, body, {
      foot: [el('button', { type: 'button', class: 'btn btn-primary', text: 'К карте', onclick: () => V2.closeShell() })],
    });
  };

  function paintMapTool(c) {
    const b = el('button', {
      type: 'button',
      class: `map-tool${c.heat ? ' heat' : ''}${c.stub ? ' stub' : ''}`,
      'data-v2-card': c.id,
    });
    b.innerHTML = `<span class="map-tool-top"><span class="tag">${esc(c.tag)}</span><span class="map-tool-glyph">${glyph(c.glyph)}</span></span><strong></strong><small></small>`;
    b.querySelector('strong').textContent = c.title;
    b.querySelector('small').textContent = c.desc;
    b.addEventListener('click', () => V2.open(c.id));
    return b;
  }

  V2.refreshMapTools = () => {
    const host = $('#map-tools');
    if (!host) return;
    host.innerHTML = '';
    CARDS.filter((c) => !c.stub).forEach((c) => host.append(paintMapTool(c)));
    const raw = Math.max(0, Number(ensure().xp) || 0);
    const rank = rankOf(raw);
    const xp = $('#map-xp');
    if (xp) xp.textContent = `${Math.round(raw)} XP`;
    const bar = $('#map-xp-bar');
    if (bar) bar.style.setProperty('--p', `${Math.round(rank.pct)}%`);
    const note = $('#map-xp-note');
    if (note) note.textContent = rank.maxed ? rank.name : `${rank.name} · ещё ${Math.round(rank.left)}`;
  };

  function paintCard(c, index) {
    const live = !!apiFor(c);
    const seen = !!(ensure().modules[c.id] && ensure().modules[c.id].seen);
    const b = el('button', {
      type: 'button',
      class: `v2-card${c.heat ? ' heat' : ''}${c.stub && !live ? ' stub' : ''}${live ? ' is-live' : ''}${seen ? ' is-seen' : ''}`,
      'data-v2-card': c.id,
    });
    const status = live ? 'В эфире' : (c.stub ? 'Прототип' : 'Ждёт канал');
    const go = live ? 'Войти' : (c.stub ? 'Досье' : 'Скоро');
    b.innerHTML = `<span class="v2-card-top"><span class="tag">${esc(c.tag)}</span><span class="v2-status ${live ? 'live' : (c.stub ? 'proto' : 'wait')}">${status}</span></span>
      <span class="v2-glyph">${glyph(c.glyph)}</span><h3></h3><p></p>
      <span class="go">${go} <b>${String(index + 1).padStart(2, '0')}</b></span>`;
    b.querySelector('h3').textContent = c.title;
    b.querySelector('p').textContent = c.desc;
    b.setAttribute('aria-label', `${c.title}. ${status}`);
    b.addEventListener('click', () => { b.classList.add('is-seen'); V2.open(c.id); });
    return b;
  }

  V2.refreshGrid = () => {
    V2.refreshMapTools();
    const liveHost = $('#v2-grid');
    const stubHost = $('#v2-grid-stub');
    if (!liveHost) return;
    const liveCards = CARDS.filter((c) => !c.stub);
    const stubCards = CARDS.filter((c) => c.stub);
    liveHost.innerHTML = '';
    liveCards.forEach((c, i) => liveHost.append(paintCard(c, i)));
    if (stubHost) {
      stubHost.innerHTML = '';
      stubCards.forEach((c, i) => stubHost.append(paintCard(c, liveCards.length + i)));
    } else {
      stubCards.forEach((c, i) => liveHost.append(paintCard(c, liveCards.length + i)));
    }
    const n = $('#v2-live');
    if (n) n.textContent = `${liveCards.filter((c) => apiFor(c)).length}/${liveCards.length}`;
    const head = document.getElementById('v2-stub-head');
    const empty = stubCards.length === 0;
    if (stubHost) stubHost.hidden = empty;
    if (head) head.hidden = empty;
  };

  V2.refreshChips = () => {
    const s = ensure();
    const xp = Math.max(0, Math.round(Number(s.xp) || 0));
    const rank = rankOf(Number(s.xp) || 0);
    const xpNode = $('#v2-xp');
    if (xpNode) xpNode.textContent = String(xp);
    const rankNode = $('#v2-rank');
    if (rankNode) rankNode.textContent = rank.name;
    const ups = $('#v2-ups');
    if (ups) ups.textContent = String(upgradeSum(s));
    const bar = $('#v2-xpbar');
    if (bar) bar.style.width = `${rank.pct.toFixed(1)}%`;
    const meta = $('#v2-xpmeta');
    if (meta) {
      meta.textContent = rank.maxed
        ? `${rank.name} · ранг на максимуме`
        : `${rank.name} · до «${rank.next}» ещё ${Math.ceil(rank.left)} XP`;
    }
  };

  let origin = 'menu';

  V2.showLab = () => {
    /* одна игра: инструменты на карте, отдельный штаб не открываем */
    if (V2._openingTools) return;
    V2._openingTools = true;
    try {
      ensure();
      if (ED.ui && ED.ui.current && ED.ui.current !== 'map' && ED.ui.current !== 'lab') origin = ED.ui.current;
      const dlg = $('#dlg-v2');
      if (dlg && dlg.open) { try { dlg.close(); } catch (e) { /* */ } }
      if (ED.ui) {
        if (ED.ui.renderMap) ED.ui.renderMap();
        ED.ui.show('map');
      }
      V2.refreshMapTools();
      V2.refreshChips();
      const strip = $('#map-tools');
      if (strip) {
        strip.classList.add('is-focus');
        try { strip.scrollIntoView({ block: 'nearest' }); } catch (e) { /* */ }
      }
      const live = CARDS.filter((c) => !c.stub);
      const list = live.map((c) => `<button type="button" class="v2-opt" data-pick="${esc(c.id)}"><b>${esc(c.title)}</b><small>${esc(c.desc)}</small></button>`).join('');
      V2._kicker = 'ЭС-01 · район';
      V2.openShell('Инструменты детектива', `<div class="v2-opts">${list}</div>`, {
        foot: [el('button', { type: 'button', class: 'btn', text: 'Закрыть', onclick: () => V2.closeShell() })],
      });
      const body = $('#dlg-v2-body');
      body?.querySelectorAll('[data-pick]').forEach((b) => {
        b.addEventListener('click', () => { V2.closeShell(); V2.open(b.getAttribute('data-pick')); });
      });
    } finally {
      V2._openingTools = false;
    }
  };

  function leave() {
    const back = origin === 'map' ? 'map' : 'menu';
    if (back === 'map' && ED.ui.renderMap) ED.ui.renderMap();
    if (back === 'menu' && ED.ui.updateMenu) ED.ui.updateMenu();
    ED.ui.show(back);
  }

  /* экраны, которые соседние файлы рисуют сами — подключаем, если разметка уже есть */
  function bridgeModules() {
    if (document.getElementById('screen-verdict') && ED.v2verdict && !modules.verdict) {
      V2.register('verdict', {
        open() {
          if (ED.ui && ED.ui.current && ED.ui.current !== 'verdict') origin = ED.ui.current;
          ED.ui.show('verdict');
        },
      });
    }
    if (document.getElementById('screen-symbiosis') && ED.v2sym && !modules.symbiosis) {
      V2.register('symbiosis', {
        open() {
          if (ED.ui && ED.ui.current && ED.ui.current !== 'symbiosis') origin = ED.ui.current;
          ED.ui.show('symbiosis');
        },
      });
    }
  }

  /* бэнто района (светофор, рейтинг, шторм), если разметка есть */
  let carbonLevel = null;
  function carbonAuto() {
    const h = new Date().getHours();
    if (h >= 17 && h <= 21) return 'red';
    if (h >= 7 && h <= 10) return 'amber';
    return 'green';
  }
  function paintDistrict() {
    if (!ED.v2data) return;
    const meters = document.getElementById('v-hero-meters');
    if (meters && typeof V2.metersHtml === 'function') meters.innerHTML = V2.metersHtml();
    const verdictMeta = document.getElementById('v-meta-verdict');
    if (verdictMeta && typeof V2.stats === 'function') {
      const st = V2.stats();
      verdictMeta.textContent = st.total ? `${st.correct} верно из ${st.total}` : '6 улик ждут вердикта';
    }
    const storm = document.getElementById('v-storm-line');
    if (storm) {
      const s = stormNow();
      storm.textContent = `${s.kicker}. ${s.text}`;
    }
    if (!carbonLevel) carbonLevel = carbonAuto();
    const info = ED.v2data.carbonLevels && ED.v2data.carbonLevels[carbonLevel];
    const box = document.getElementById('v-traffic');
    if (box) box.dataset.level = carbonLevel;
    if (info) {
      const g = document.getElementById('v-carbon-g');
      const label = document.getElementById('v-carbon-label');
      const name = document.getElementById('v-carbon-name');
      if (g) g.textContent = String(info.g);
      if (name) name.textContent = info.title;
      if (label) label.textContent = info.text;
    }
    const list = document.getElementById('v-ranks');
    if (list && Array.isArray(ED.v2data.ranks)) {
      const youName = ((ED.store.data.settings && ED.store.data.settings.name) || '').trim() || 'Ваш отряд';
      const rows = ED.v2data.ranks.concat([{ name: youName, xp: ensure().xp || 0, note: 'этот компьютер', you: true }]);
      rows.sort((a, b) => b.xp - a.xp || String(a.name).localeCompare(b.name, 'ru'));
      list.innerHTML = rows.map((row, i) => `<li class="v-rank${row.you ? ' is-you' : ''}">
        <span class="n">${i + 1}</span>
        <span><b>${esc(row.name)}</b><small>${esc(row.note || '')}</small></span>
        <em>${Math.round(row.xp)} XP</em>
      </li>`).join('');
    }
    const symMeta = document.getElementById('v-meta-sym');
    if (symMeta && ED.v2sym && ED.v2sym.evaluate) {
      try {
        const ev = ED.v2sym.evaluate(ensure().links);
        symMeta.textContent = ev.routes && ev.routes.length
          ? `КПД ${Math.round((ev.eff || 0) * 100)}% · ${ED.v2.fmt ? ED.v2.fmt(ev.rub) : Math.round(ev.rub)} ₽`
          : 'Соедини жар и тех, кому тепло нужно';
      } catch (e) { /* схема ещё не посчитана */ }
    }
    const next = document.getElementById('v-carbon-next');
    if (next && !next.dataset.bound) {
      next.dataset.bound = '1';
      next.addEventListener('click', () => {
        const order = ['green', 'amber', 'red'];
        if (!carbonLevel) carbonLevel = carbonAuto();
        carbonLevel = order[(order.indexOf(carbonLevel) + 1) % order.length];
        try { ED.sound.play('click'); } catch (e) { /* тихо */ }
        paintDistrict();
      });
    }
  }

  function hookShow() {
    if (!ED.ui || ED.ui._v2hook) return;
    ED.ui._v2hook = true;
    const orig = ED.ui.show.bind(ED.ui);
    ED.ui.show = (name) => {
      if (name === 'lab' && !V2._allowLab) {
        V2.showLab();
        return;
      }
      orig(name);
      if (name === 'lab') {
        try {
          if (ED.ui.prev && ED.ui.prev !== 'lab') origin = ED.ui.prev;
          V2.refreshGrid();
          V2.refreshChips();
          paintDistrict();
          const back = $('#v2-back');
          if (back) back.textContent = origin === 'map' ? 'К карте' : 'В меню';
        } catch (e) { /* щит ещё не в DOM */ }
      }
      if (name === 'verdict' && ED.v2verdict && ED.v2verdict.refresh) {
        try { ED.v2verdict.refresh(); } catch (e) { /* экран ещё пуст */ }
      }
      if (name === 'symbiosis' && ED.v2sym && ED.v2sym.refresh) {
        try { ED.v2sym.refresh(); } catch (e) { /* экран ещё пуст */ }
      }
    };
  }

  function armDeepLink() {
    if (V2._linkArmed) return;
    V2._linkArmed = true;
    const run = () => {
      if (V2._linked) return;
      let open = '';
      try { open = new URLSearchParams(location.search).get('v2') || ''; } catch (e) { open = ''; }
      if (!open) return;
      V2._linked = true;
      if (open === 'checklist') {
        try { ED.ui.renderChecklist(); ED.ui.open('dlg-checklist'); } catch (e) { /* нет чек-листа */ }
        return;
      }
      V2.open(open === 'lab' ? 'hub' : open);
    };
    window.addEventListener('load', run, { once: true });
  }

  let bound = false;
  V2.bind = () => {
    bridgeModules();
    hookShow();
    armDeepLink();
    if (bound) return;
    bound = true;
    ensure();
    $('#v2-back')?.addEventListener('click', () => leave());
    $('#v2-mod-close')?.addEventListener('click', () => V2.closeShell());
    $('#dlg-v2')?.addEventListener('close', () => {
      V2.refreshChips();
      V2.refreshMapTools();
      $('#map-tools')?.classList.remove('is-focus');
    });
    V2.refreshChips();
    V2.refreshMapTools();
  };

  const queued = Array.isArray(V2._pending) ? V2._pending.splice(0) : [];
  queued.forEach((item) => {
    if (Array.isArray(item)) V2.register(item[0], item[1]);
    else V2.register(item);
  });

  ED.v2 = V2;
  V2.ready = true;
  ED.v2hub = {
    paint() { V2.refreshGrid(); V2.refreshChips(); paintDistrict(); },
    boot() { V2.bind(); },
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => V2.bind(), { once: true });
  else V2.bind();
  try { window.dispatchEvent(new CustomEvent('ed:v2-ready', { detail: V2 })); } catch (e) { /* старый браузер */ }
})(window.ED);
