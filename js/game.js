/* движок расследования */
(function (ED) {
  const { $, $$, el, svgEl, icon, fmt, clamp, shuffle, plural, countUp } = ED.u;
  const G = {};
  const store = () => ED.store.data;
  const UI = () => ED.ui;
  const expert = () => store().settings.difficulty === 'expert';
  const MAX_HINTS_EXPERT = 3;
  const MODE_NAME = { look: 'ОСМОТР', electric: 'ЭЛЕКТРО', thermal: 'ТЕПЛО' };

  let run = null;   /* состояние дела (сохраняется) */
  let def = null;   /* данные дела */
  let scene = null; /* модуль сцены */
  let svg = null;   /* svg на экране */
  let view = null;  /* текущая камера */

  /* ---------- состояние ---------- */
  function newRun(caseId) {
    const d = ED.cases[caseId];
    const r = {
      caseId, mode: 'look', time: d.startTime || null, room: null,
      discovered: {}, solved: {}, cleared: {}, verdict: {}, clues: {},
      mistakes: 0, hints: 0, energy: { electric: 0, heat: 0 }, savings: {}, zones: {}, data: {}, cards: [],
    };
    if (d.init) d.init(r);
    return r;
  }

  /* время расследования: считаем только пока игрок на экране игры */
  let tickFrom = null;
  const tick = () => {
    if (!run || !tickFrom) return;
    const now = Date.now();
    run.elapsed = (run.elapsed || 0) + (now - tickFrom);
    tickFrom = now;
  };

  const persist = () => { if (run && !run.finished) { tick(); store().run = run; ED.store.save(); } };

  /* выдать достижение сразу */
  G.award = (id) => {
    if (store().achievements.includes(id)) return;
    store().achievements.push(id);
    ED.store.save();
    const a = ED.achievements.find((x) => x.id === id);
    ED.sound.play('star');
    UI().toast(`Достижение: ${a.title}`, { ico: 'trophy', type: 'gold' });
  };
  const active = (o) => !o.times || o.times.includes(run.time);
  const isAnomaly = (o) => o.kind === 'problem' || o.kind === 'decoy';
  const resolved = (o) => !!(run.solved[o.id] || run.cleared[o.id]);
  const problems = () => def.objects.filter((o) => o.kind === 'problem');
  const prefix = () => (def.scene === 'apartment' ? 'ap' : 'co');

  /* какой предмет сейчас под этим svg-объектом (в колледже зависит от времени) */
  function resolve(target) {
    const list = def.objects.filter((o) => (o.target || o.id) === target && active(o));
    return list.find((o) => o.kind !== 'plain') || list[0] || null;
  }

  /* ---------- брифинг ---------- */
  G.openBriefing = (id) => {
    const c = ED.cases[id];
    if (UI().isLocked(id)) { UI().toast(`Сначала раскрой дело №${UI().prevNum(id)}.`, { ico: 'lock' }); return; }
    $$('dialog[open]').forEach((d) => d.close());
    $('#brief-num').textContent = `ДЕЛО №${c.num}`;
    $('#brief-title').textContent = c.title;
    $('#brief-from').textContent = c.from;
    $('#brief-msg').textContent = c.message;
    $('#brief-goals').innerHTML = c.goals.map((g) => `<li>${g}</li>`).join('');
    $('#brief-quote').textContent = `Искра: ${c.quote}`;
    const saved = store().run && store().run.caseId === id;
    $('#brief-accept').textContent = saved ? 'Продолжить расследование' : 'Принять дело';
    $('#brief-restart').hidden = !saved;
    $('#brief-accept').onclick = () => { UI().hush(); UI().close('dlg-briefing'); G.start(id, { fresh: false }); };
    $('#brief-restart').onclick = () => { UI().hush(); UI().close('dlg-briefing'); G.start(id, { fresh: true }); };
    UI().open('dlg-briefing');
    /* совет Искры в папке дела — тоже вслух */
    if (c.quote) UI().speak(c.quote);
  };

  /* ---------- старт дела ---------- */
  G.start = (id, { fresh = false } = {}) => {
    if (cardTimer) { clearTimeout(cardTimer); cardTimer = null; }
    /* «Начать сначала» / смена дела: остановить голос, закрыть Искру и осмотр */
    UI().hush();
    UI().iskra.hide();
    UI().hideInspect();
    def = ED.cases[id];
    scene = ED.scenes[def.scene];
    const saved = store().run;
    run = !fresh && saved && saved.caseId === id ? saved : newRun(id);
    if (fresh) {
      run.mode = 'look';
      /* чтобы снова проиграть интро Искры */
      store().tutorial[id] = false;
    }
    tickFrom = Date.now();
    persist();

    UI().show('game');
    const caseLine = `Дело №${def.num} · ${def.title}`;
    $('#topbar-case').innerHTML = `Дело №${def.num} · <b></b>`;
    $('#topbar-case b').textContent = def.title;
    $('#topbar-case').title = caseLine;

    /* вкладки комнат */
    $('#rooms').innerHTML = def.rooms.map((r) => `<button type="button" class="room-tab" data-room="${r.id}" aria-pressed="false">${r.name}</button>`).join('');

    /* шкала времени (только колледж) */
    const tb = $('#timebar');
    tb.hidden = !def.times;
    tb.innerHTML = def.times ? def.times.map((t) => `<button type="button" class="time-btn" role="radio" data-time="${t}" aria-checked="false">${icon('clock')}${t}</button>`).join('') : '';

    mountScene();
    scene.update(svg, run);
    view = null;
    const room = run.room && def.rooms.some((r) => r.id === run.room) ? run.room : (sceneIsTall() ? def.rooms[1].id : 'all');
    setCamera(room, false);
    if (def.times) syncTime();
    /* всегда сбрасываем подсветку «нажми Электро» */
    $$('.mode').forEach((b) => b.classList.remove('is-coach'));
    G.setMode(run.mode || 'look', { silent: true });
    updateHints();
    updateFinishBtn();
    $('#journal').classList.remove('is-open');

    /* обучение при первом входе (и после «Начать сначала») */
    if (!store().tutorial[id]) {
      store().tutorial[id] = true;
      ED.store.save();
      setTimeout(() => UI().iskra.say(def.intro, {
        onDone: () => {
          const coach = def.times ? null : $('.mode[data-mode="electric"]');
          if (coach && run.mode === 'look') coach.classList.add('is-coach');
        },
      }), 400);
    }
  };

  G.pause = () => { persist(); tickFrom = null; UI().iskra.hide(); UI().hideInspect(); };

  /* перерисовать после смены настроек */
  G.refresh = () => {
    if (!run) return;
    drawMarks();
    updateHints();
  };

  /* ---------- сцена ---------- */
  function mountScene() {
    const host = $('#scene');
    const old = host.querySelector('.scene-svg');
    if (old) old.remove();
    host.insertAdjacentHTML('afterbegin', scene.render());
    svg = host.querySelector('.scene-svg');

    /* каждому предмету — зона клика и подпись для экранного диктора */
    $$('[data-obj]', svg).forEach((g) => {
      const id = g.dataset.obj;
      const o = def.objects.find((x) => (x.target || x.id) === id);
      const secret = o && o.kind === 'ghost';
      g.setAttribute('tabindex', secret ? '-1' : '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', o ? o.name : id);
      if (secret && store().ghosts[id]) g.classList.add('caught');
      /* зона клика на каждую часть: у ламп — на каждый светильник, а не один огромный прямоугольник */
      partsOf(g).forEach((part) => {
        const b = localBox(part);
        const w = Math.max(b.width + 16, 46);
        const h = Math.max(b.height + 16, 46);
        part.insertBefore(svgEl('rect', { class: 'hit', x: b.x + b.width / 2 - w / 2, y: b.y + b.height / 2 - h / 2, width: w, height: h, rx: 12 }), part.firstChild);
      });
    });

    /* наведение: подсвечиваем ровно тот предмет, который видно под курсором */
    let hoverRaf = 0;
    let hovered = null;
    const setHover = (g) => {
      const id = g ? g.dataset.obj : null;
      if (id === hovered) return;
      hovered = id;
      $$('.is-hover', svg).forEach((n) => n.classList.remove('is-hover'));
      if (id) $$(`[data-obj="${id}"], [data-for="${id}"]`, svg).forEach((n) => n.classList.add('is-hover'));
      svg.classList.toggle('has-hover', !!id);
    };
    svg.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      cancelAnimationFrame(hoverRaf);
      hoverRaf = requestAnimationFrame(() => setHover(G.objAt(e.clientX, e.clientY)));
    });
    svg.addEventListener('pointerleave', () => { cancelAnimationFrame(hoverRaf); setHover(null); });
    svg.addEventListener('pointerdown', (e) => { lastPointer = e.pointerType; lastDown = { x: e.clientX, y: e.clientY }; });

    svg.addEventListener('click', onSceneClick);
    svg.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const g = e.target.closest('[data-obj]');
      if (g) { e.preventDefault(); G.inspect(g.dataset.obj, g); }
    });
  }

  /* сцена узкая и высокая (телефон, планшет вертикально) — лучше показывать одну комнату */
  const sceneIsTall = () => {
    const r = $('#scene').getBoundingClientRect();
    return r.width / Math.max(1, r.height) < 1.05;
  };

  /* какой предмет под точкой экрана.
     1) то, что нарисовано сверху (свет, подписи сканера и метки не в счёт);
     2) если там стена или пусто — ближайший предмет в радиусе reach (мелкие вещи и палец) */
  let lastPointer = 'mouse';
  let lastDown = null; /* где палец или мышь коснулись сцены */
  let cardTimer = null; /* отложенный показ карточки после ложного сигнала */
  /* метки курсор не ловят; призраки и таблички в слоях сканера — ловят только в своём режиме */
  const SKIP = '.hit, .cone, .nobox, .beam, .layer-marks';
  function paintedAt(x, y) {
    for (const n of document.elementsFromPoint(x, y)) {
      if (n === svg || !svg.contains(n)) return null;
      if (n.closest(SKIP)) continue;
      /* табличка «≈100 Вт» или «+55 °C» — это её предмет, даже если она лежит поверх соседнего */
      const tag = n.closest('[data-for]');
      if (tag) return svg.querySelector(`[data-obj="${tag.dataset.for}"]`);
      return n.closest('[data-obj]');
    }
    return null;
  }
  /* при равенстве голосов — проблема/декой важнее «просто мебели» (тумба под ТВ и т.п.) */
  const pickBest = (found) => [...found.entries()].sort((p, q) => {
    if (q[1] !== p[1]) return q[1] - p[1];
    const rank = (g) => {
      const o = resolve(g.dataset.obj);
      if (!o) return 0;
      if (o.kind === 'problem' || o.kind === 'decoy') return 2;
      if (o.kind === 'clue' || o.kind === 'ghost') return 1;
      return 0;
    };
    return rank(q[0]) - rank(p[0]);
  })[0][0];
  G.objAt = (x, y, reach = 12) => {
    if (!svg) return null;
    const direct = paintedAt(x, y);
    if (direct) return direct;
    /* кольца поиска: для пальца (reach 24) — 6, 12 и 24 px, чтобы тонкий столб фонаря не проскочил между кольцами */
    const rings = reach > 12 ? [reach / 4, reach / 2, reach] : [reach / 2, reach];
    for (const r of rings) {
      const found = new Map();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const g = paintedAt(x + r * Math.cos(a), y + r * Math.sin(a));
        if (g) found.set(g, (found.get(g) || 0) + 1);
      }
      if (found.size) return pickBest(found);
    }
    return null;
  };

  /* части предмета: если внутри есть .hit-part — каждая часть отдельно */
  const partsOf = (g) => {
    const parts = $$('.hit-part', g);
    return parts.length ? parts : [g];
  };

  /* рамки всех частей всех групп предмета в координатах сцены */
  const boxesOf = (target) => $$(`[data-obj="${target}"]`, svg).flatMap((g) => partsOf(g).map(rootBox));

  /* общая рамка вокруг нескольких */
  const unionBox = (boxes) => {
    const x1 = Math.min(...boxes.map((b) => b.x));
    const y1 = Math.min(...boxes.map((b) => b.y));
    const x2 = Math.max(...boxes.map((b) => b.x + b.width));
    const y2 = Math.max(...boxes.map((b) => b.y + b.height));
    return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
  };

  /* рамка предмета без свечений и световых конусов */
  function localBox(g) {
    const skip = $$('.cone, .nobox, .beam', g).filter((n) => n.style.display !== 'none');
    skip.forEach((n) => { n.style.display = 'none'; });
    const b = g.getBBox();
    skip.forEach((n) => { n.style.display = ''; });
    return b;
  }

  /* рамка предмета в координатах всей сцены (учитывает сдвиги) */
  function rootBox(g) {
    const b = localBox(g);
    const m = svg.getScreenCTM().inverse().multiply(g.getScreenCTM());
    const pts = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => {
      const p = svg.createSVGPoint();
      p.x = x;
      p.y = y;
      return p.matrixTransform(m);
    });
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
  }

  /* ---------- камера ---------- */
  /* кадр под форму сцены: на телефоне добираем высоту из соседних частей мира,
     чтобы под картинкой не оставалось пустой полосы; за края мира не выходим */
  function fitView(v) {
    const [, , W, H] = def.rooms[0].view;
    const box = $('#scene').getBoundingClientRect();
    if (!box.width || !box.height) return v;
    const aspect = box.width / box.height;
    let [x, y, w, h] = v;
    if (w / h > aspect) {
      const nh = Math.min(H, w / aspect);
      y -= (nh - h) / 2;
      h = nh;
    } else {
      const nw = Math.min(W, h * aspect);
      x -= (nw - w) / 2;
      w = nw;
    }
    return [clamp(x, 0, W - w), clamp(y, 0, H - h), w, h].map((n) => Math.round(n));
  }

  function setCamera(roomId, animate = true) {
    const r = def.rooms.find((x) => x.id === roomId) || def.rooms[0];
    run.room = r.id;
    $$('.room-tab').forEach((b) => b.setAttribute('aria-pressed', b.dataset.room === r.id));
    const to = fitView(r.view.slice());
    const from = view || to;
    view = to;
    const reduce = document.documentElement.classList.contains('reduce-motion');
    if (!animate || reduce) { svg.setAttribute('viewBox', to.join(' ')); return; }
    const start = performance.now();
    const step = (now) => {
      const k = clamp((now - start) / 550, 0, 1);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      svg.setAttribute('viewBox', from.map((f, i) => (f + (to[i] - f) * e).toFixed(1)).join(' '));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- режимы сканера ---------- */
  G.setMode = (mode, { silent = false } = {}) => {
    if (!run) return;
    run.mode = mode;
    $('#scene').dataset.mode = mode;
    $$('.mode').forEach((b) => {
      const on = b.dataset.mode === mode;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on);
      if (mode !== 'look') b.classList.remove('is-coach');
    });
    $('#hud-label').textContent = `ЭС-01 · ${MODE_NAME[mode]}${def.times ? ` · ${run.time}` : ''}`;
    if (!silent) {
      if (mode !== 'look') {
        const line = $('#scan-line');
        line.className = `scan-line${mode === 'thermal' ? ' t' : ''}`;
        void line.offsetWidth;
        line.classList.add('run');
        ED.sound.play('scan');
      } else ED.sound.play('click');
    }
    UI().hideInspect();
    autoDiscover(silent);
    drawMarks();
    renderJournal();
    persist();
  };

  /* ---------- время суток ---------- */
  function syncTime() {
    $$('.time-btn').forEach((b) => b.setAttribute('aria-checked', b.dataset.time === run.time));
  }

  G.setTime = (t) => {
    if (!run || !def.times || run.time === t) return;
    run.time = t;
    syncTime();
    scene.update(svg, run);
    $('#hud-label').textContent = `ЭС-01 · ${MODE_NAME[run.mode]} · ${t}`;
    ED.sound.play('whoosh');
    UI().hideInspect();
    autoDiscover(false);
    drawMarks();
    renderJournal();
    persist();
  };

  /* стажёр: сканер сам находит всё в своём режиме */
  function autoDiscover(silent) {
    if (expert() || run.mode === 'look') return;
    const found = def.objects.filter((o) => isAnomaly(o) && active(o) && o.scanner.includes(run.mode) && !run.discovered[o.id] && !resolved(o));
    found.forEach((o) => { run.discovered[o.id] = true; });
    if (found.length && !silent) {
      setTimeout(() => {
        ED.sound.play('found');
        UI().toast(`Сканер заметил: ${found.map((o) => o.name).join(', ')}`, { ico: run.mode === 'thermal' ? 'temp' : 'bolt' });
      }, 500);
    }
  }

  /* ---------- метки сканера ---------- */
  function drawMarks() {
    if (!svg) return;
    const layer = svg.querySelector('.layer-marks');
    layer.innerHTML = '';
    const t = run.mode === 'thermal' ? 't' : '';
    const tags = tagBoxes();
    def.objects.filter((o) => isAnomaly(o) && active(o)).forEach((o) => {
      const boxes = boxesOf(o.target || o.id);
      if (!boxes.length) return;
      if (resolved(o)) { badge(layer, boxes[0], 'done', o.kind === 'decoy' ? 'calm' : '', tags); return; }
      const inMode = o.scanner.includes(run.mode);
      if (inMode && expert() && !run.discovered[o.id]) { zone(layer, o, unionBox(boxes), t); return; }
      if (inMode) {
        boxes.forEach((b) => layer.append(svgEl('rect', { class: `mark-outline ${t}`, x: b.x - 10, y: b.y - 10, width: b.width + 20, height: b.height + 20, rx: 14 })));
        badge(layer, boxes[0], t === 't' ? 'temp' : 'bolt', t, tags);
      } else if (run.discovered[o.id]) {
        badge(layer, boxes[0], 'q', '', tags);
      }
    });

    /* стажёр: ненайденные улики мерцают в режиме «Осмотр» */
    if (run.mode === 'look' && !expert()) {
      def.objects.filter((o) => o.kind === 'clue' && !run.clues[o.id] && active(o)).forEach((o) => {
        const boxes = boxesOf(o.id);
        if (boxes.length) spark(layer, boxes[0]);
      });
    }

    /* указатель от подсказки */
    if (pointer && pointer.until > Date.now()) {
      const boxes = boxesOf(pointer.target);
      if (boxes.length) pointerMark(layer, boxes);
    }
  }

  /* золотая искорка у улики */
  function spark(layer, b) {
    const pos = svgEl('g', { transform: `translate(${b.x + b.width - 2} ${b.y + 2})` });
    pos.append(svgEl('path', { class: 'mark-spark', d: 'M0 -15 L3.5 -3.5 L15 0 L3.5 3.5 L0 15 L-3.5 3.5 L-15 0 L-3.5 -3.5 Z' }));
    layer.append(pos);
  }

  /* указатель «вот здесь»: рамка точно по предмету + стрелка там, где есть место */
  function pointerMark(layer, boxes) {
    boxes.forEach((b) => layer.append(svgEl('rect', { class: 'mark-pointer-ring', x: b.x - 12, y: b.y - 12, width: b.width + 24, height: b.height + 24, rx: 16 })));
    const b = boxes[0];
    const v = view || [0, 0, 1600, 900];
    const cx = b.x + b.width / 2;
    /* сверху мало места (потолок, край камеры) — стрелка снизу и смотрит вверх */
    const above = b.y - 14 - v[1] > 56;
    const tip = above ? b.y - 14 : b.y + b.height + 14;
    const s = above ? -1 : 1;
    const d = `M${cx} ${tip} l-20 ${s * 18} h11 v${s * 14} h18 v${-s * 14} h11 z`;
    const arrow = svgEl('g', { class: 'mark-pointer-arrow' });
    arrow.append(svgEl('path', { d }));
    layer.append(arrow);
  }

  /* подсказка показывает место: время, режим, камера и указатель */
  let pointer = null;
  let pointerTimer = null;
  function pointTo(o, { mode } = {}) {
    if (!o) return;
    if (o.times && !o.times.includes(run.time)) G.setTime(o.times[0]);
    if (mode && run.mode !== mode) G.setMode(mode);
    if (run.room !== 'all' && o.room) setCamera(o.room);
    pointer = { target: o.target || o.id, until: Date.now() + 9000 };
    drawMarks();
    /* если место внизу сцены — искра говорит сверху, чтобы не закрыть его собой */
    const boxes = boxesOf(pointer.target);
    if (boxes.length && view) {
      const b = unionBox(boxes);
      $('#iskra').classList.toggle('at-top', (b.y + b.height / 2 - view[1]) / view[3] > 0.45);
    }
    clearTimeout(pointerTimer);
    pointerTimer = setTimeout(() => { pointer = null; if (run) drawMarks(); }, 9100);
  }

  /* таблички с ваттами и градусами, которые видны в текущем режиме сканера */
  function tagBoxes() {
    const sel = { electric: '.layer-electric .watt', thermal: '.layer-thermal .temp-tag' }[run.mode];
    return sel ? $$(sel, svg).filter((n) => n.getClientRects().length).map(rootBox) : [];
  }

  /* значок ставим в угол предмета, где он не закрывает табличку: сначала справа сверху, потом другие углы */
  function badge(layer, b, kind, extra, tags = []) {
    const R = 24; /* радиус значка + запас на покачивание */
    const corners = [[b.x + b.width, b.y], [b.x, b.y], [b.x + b.width, b.y + b.height], [b.x, b.y + b.height]];
    const covers = ([cx, cy]) => tags.some((r) => cx + R > r.x && cx - R < r.x + r.width && cy + R > r.y && cy - R < r.y + r.height);
    const [x, y] = corners.find((c) => !covers(c)) || corners[0];
    const g = svgEl('g', { class: `mark-badge ${kind === 'done' ? 'mark-done' : ''} ${kind === 'q' ? 'q' : ''} ${extra}` });
    g.append(svgEl('circle', { cx: x, cy: y, r: 19 }));
    if (kind === 'q') {
      const tx = svgEl('text', { x, y: y + 8, 'text-anchor': 'middle' });
      tx.textContent = '?';
      g.append(tx);
    } else {
      g.append(svgEl('use', { href: `#i-${kind === 'done' ? 'check' : kind}`, x: x - 12, y: y - 12, width: 24, height: 24, class: 'bi' }));
    }
    layer.append(g);
  }

  /* эксперт: только зона, без точного предмета */
  function zone(layer, o, b, t) {
    if (!run.zones[o.id]) run.zones[o.id] = [Math.round((Math.random() - 0.5) * 80), Math.round((Math.random() - 0.5) * 60)];
    const [dx, dy] = run.zones[o.id];
    const r = Math.max(b.width, b.height) / 2 + 70;
    layer.append(svgEl('circle', { class: 'mark-zone', cx: b.x + b.width / 2 + dx, cy: b.y + b.height / 2 + dy, r, fill: `url(#${prefix()}-zone-${t ? 't' : 'e'})` }));
  }

  /* ---------- клик по предмету ---------- */
  function onSceneClick(e) {
    /* клик с клавиатуры или из скрипта — без координат: берём сам элемент */
    const real = e.detail > 0 && (e.clientX || e.clientY);
    /* касание: браузер «доводит» тап к соседней кнопке и сдвигает точку клика на несколько пикселей —
       берём точку, куда палец реально лёг */
    const touch = lastPointer === 'touch' && lastDown;
    const x = touch ? lastDown.x : e.clientX;
    const y = touch ? lastDown.y : e.clientY;
    let g = real ? G.objAt(x, y, touch ? 24 : 12) : e.target.closest('[data-obj]');
    /* палец лёг рядом с тонким предметом и по точке ничего не нашлось — берём то, что выбрал сам браузер
       (кроме света, меток и зон клика: они не предметы) */
    if (!g && touch && e.target.closest && !e.target.closest(SKIP)) g = e.target.closest('[data-obj]');
    if (!g || !svg.contains(g)) return;
    G.inspect(g.dataset.obj, g);
  }

  G.inspect = (target, g) => {
    const o = resolve(target);
    if (!o) return;
    /* не дать отложенной карточке декоя перебить следующий осмотр (InvalidStateError у showModal) */
    if (cardTimer) { clearTimeout(cardTimer); cardTimer = null; }
    if (g) { g.classList.remove('flash'); void g.getBBox(); g.classList.add('flash'); }
    const look = typeof o.look === 'function' ? o.look(run) : o.look;

    if (o.kind === 'plain') { ED.sound.play('click'); UI().inspect(`${o.name}.`, look); return; }
    if (o.kind === 'clue') { openClue(o); return; }
    if (o.kind === 'ghost') { catchGhost(o, g); return; }

    if (resolved(o)) {
      UI().inspect(`${o.name}.`, o.kind === 'decoy' ? 'Это нормальная работа — ты уже разобрался.' : 'Проблема устранена.');
      return;
    }
    if (!run.discovered[o.id]) {
      if (run.mode !== 'look' && o.scanner.includes(run.mode)) {
        run.discovered[o.id] = true;
        ED.sound.play('found');
        drawMarks();
        renderJournal();
        persist();
      } else {
        ED.sound.play('click');
        UI().inspect(`${o.name}.`, look + (expert() ? '' : ' Сканер может показать больше.'));
        return;
      }
    }
    openInvestigation(o);
  };

  /* секретный энергофантом */
  function catchGhost(o, g) {
    if (g) g.classList.add('caught');
    if (store().ghosts[o.id]) return;
    store().ghosts[o.id] = true;
    ED.store.save();
    const n = Object.keys(store().ghosts).length;
    ED.sound.play('good');
    UI().toast(`Энергофантом пойман! ${n} из 3`, { ico: 'star', type: 'gold' });
    UI().iskra.say([n < 3 ? 'Ого, энергофантом! Говорят, их три — по одному в каждом деле, и каждый виден только через сканер.' : 'Все три энергофантома пойманы! Ты самый внимательный детектив в Энергограде.']);
    if (n >= 3) G.award('ghost');
  }

  function openClue(o) {
    const first = !run.clues[o.id];
    run.clues[o.id] = true;
    if (first) {
      ED.sound.play('clue');
      UI().toast(`Новая улика: ${o.name}`, { ico: 'note' });
      scene.update(svg, run);
      renderJournal();
      persist();
    }
    UI().showClue(o.name, typeof o.text === 'function' ? o.text(run) : o.text);
  }

  /* ---------- исследование и вердикт ---------- */
  function openInvestigation(o) {
    UI().hideInspect();
    $('#inv-title').textContent = o.name;
    $('#inv-readings').innerHTML = o.scanner.map((m) => `<p class="reading ${m === 'thermal' ? 't' : 'e'}">${icon(m === 'thermal' ? 'temp' : 'bolt')}<span></span></p>`).join('');
    $$('#inv-readings .reading span').forEach((s, i) => { s.textContent = o.readings[o.scanner[i]]; });

    const ev = $('#inv-evidence');
    ev.innerHTML = '';
    o.evidence.forEach((t) => ev.append(el('li', { text: t })));
    const hasClue = !o.needs || run.clues[o.needs];
    if (o.needs) {
      /* стажёру — точное место, эксперту — только намёк */
      ev.append(hasClue
        ? el('li', { class: 'clue', text: typeof o.clueLine === 'function' ? o.clueLine(run) : o.clueLine })
        : el('li', { class: 'missing', text: expert() ? o.missing : o.where }));
    }

    $('#inv-question').textContent = o.question;
    const box = $('#inv-options');
    box.innerHTML = '';
    const fb = $('#inv-feedback');
    fb.hidden = true;
    const fix = $('#inv-fix');
    fix.hidden = true;
    const fs = $('#inv-verdict');
    fs.disabled = !hasClue;
    $$('#dlg-investigate .inv-lock').forEach((n) => n.remove());
    if (!hasClue) {
      /* кнопка «где искать» — вне fieldset, иначе она тоже будет выключена */
      const lock = el('div', { class: 'inv-lock' }, [el('span', { text: 'Чтобы вынести вердикт, сначала найди улику.' })]);
      const where = el('button', { type: 'button', class: 'btn btn-sm', html: `${icon('hint')}Где искать? <small>(подсказка)</small>` });
      where.addEventListener('click', () => {
        if (!G.canHint()) { UI().toast('Подсказки в этом деле закончились (режим «Эксперт»).', { ico: 'hint', type: 'bad' }); return; }
        G.useHint();
        UI().close('dlg-investigate');
        if (run.mode !== 'look') G.setMode('look');
        pointTo(def.objects.find((c) => c.id === o.needs));
        UI().iskra.say([o.where]);
      });
      lock.append(where);
      fs.after(lock);
    }

    const opts = run.verdict[o.id] ? o.options : shuffle(o.options);
    opts.forEach((opt) => {
      const b = el('button', { type: 'button', class: 'opt', text: opt.text });
      if (run.verdict[o.id]) { b.disabled = true; if (opt.ok) b.classList.add('right'); }
      b.addEventListener('click', () => choose(o, opt, b));
      box.append(b);
    });
    if (run.verdict[o.id]) {
      say(fb, 'Причина найдена. Осталось устранить проблему!', 'good');
      fix.hidden = false;
    }
    fix.onclick = () => {
      UI().close('dlg-investigate');
      ED.puzzle.open(o, run, (extra) => solve(o, extra));
    };
    UI().open('dlg-investigate');
  }

  function say(fb, text, type) {
    fb.className = `inv-feedback ${type}`;
    fb.innerHTML = `<span class="fb-face">${ED.art.iskra(type === 'bad' ? 'worried' : 'happy')}</span><span></span>`;
    fb.lastChild.textContent = text;
    fb.hidden = false;
    UI().speak(text);
  }

  function choose(o, opt, btn) {
    const fb = $('#inv-feedback');
    if (!opt.ok) {
      G.addMistake();
      btn.classList.add('wrong');
      btn.disabled = true;
      say(fb, opt.why, 'bad');
      ED.sound.play('bad');
      ED.puzzle.shake($('#inv-options'));
      return;
    }
    $$('#inv-options .opt').forEach((b) => { b.disabled = true; });
    btn.classList.add('right');
    say(fb, opt.say, 'good');
    if (o.kind === 'problem') {
      run.verdict[o.id] = true;
      ED.sound.play('found');
      $('#inv-fix').hidden = false;
      $('#inv-fix').focus();
    } else {
      run.cleared[o.id] = true;
      ED.sound.play('good');
      const isNew = unlockCard(o.fact);
      if (cardTimer) clearTimeout(cardTimer);
      cardTimer = setTimeout(() => {
        cardTimer = null;
        UI().close('dlg-investigate');
        UI().showCard(o.fact, { isNew }).then(checkFinish);
      }, 1300);
    }
    drawMarks();
    renderJournal();
    persist();
  }

  /* ---------- проблема устранена ---------- */
  function solve(o, extra = {}) {
    run.solved[o.id] = true;
    if (extra.kettleLevel) run.data.kettleLevel = extra.kettleLevel;
    const value = extra.value != null ? extra.value : o.saving.value;
    run.savings[o.id] = { type: o.saving.type, value };
    run.energy[o.saving.type] += value;
    const isNew = unlockCard(o.fact);
    scene.update(svg, run, { animate: true });
    drawMarks();
    setTimeout(drawMarks, 1150);
    renderJournal();
    persist();
    UI().toast(`${o.name}: ≈ ${fmt(value)} кВт·ч ${o.saving.type === 'heat' ? 'тепла за сезон' : 'в год'}`, { ico: o.saving.type === 'heat' ? 'flame' : 'bolt' });
    UI().showCard(o.fact, { saving: run.savings[o.id], isNew }).then(checkFinish);
  }

  function unlockCard(id) {
    if (!run.cards.includes(id)) run.cards.push(id);
    if (store().cards.includes(id)) return false;
    store().cards.push(id);
    ED.store.save();
    return true;
  }

  /* ---------- журнал ---------- */
  function renderJournal() {
    const ps = problems();
    const found = ps.filter((p) => run.discovered[p.id] || run.solved[p.id]).length;
    const solved = ps.filter((p) => run.solved[p.id]).length;
    $('#p-found').textContent = `${found}/${ps.length}`;
    $('#p-solved').textContent = `${solved}/${ps.length}`;
    $('#p-bar').style.width = `${(solved / ps.length) * 100}%`;
    $('#journal-count').textContent = `${solved}/${ps.length}`;

    const items = def.objects.filter((o) => (isAnomaly(o) && (run.discovered[o.id] || resolved(o))) || (o.kind === 'clue' && run.clues[o.id]));
    const list = $('#evidence');
    list.innerHTML = '';
    if (!items.length) list.append(el('li', { class: 'ev-empty', text: 'Пока пусто. Включи сканер и осмотрись.' }));
    items.forEach((o) => {
      let cls = 'found';
      let ic = 'clue';
      let note = 'не исследовано';
      if (o.kind === 'clue') { cls = 'clue'; ic = 'note'; note = 'улика'; }
      else if (run.solved[o.id]) { cls = 'solved'; ic = 'check'; note = `устранено · ≈ ${fmt(run.savings[o.id].value)} кВт·ч`; }
      else if (run.cleared[o.id]) { cls = 'cleared'; ic = 'star'; note = 'норма — ложный сигнал'; }
      else if (run.verdict[o.id]) { cls = 'verdict'; ic = 'gear'; note = 'причина найдена — устрани'; }
      else if (o.needs && !run.clues[o.needs]) note = `нужна улика: ${clueName(o.needs)}`;
      if (o.times && cls !== 'clue') note += ` · ${o.times.join(', ')}`;
      const b = el('button', { type: 'button', class: `ev ${cls}`, html: `${icon(ic)}<span></span><small></small>` });
      b.querySelector('span').textContent = o.name;
      b.querySelector('small').textContent = note;
      b.addEventListener('click', () => openFromJournal(o));
      list.append(el('li', {}, b));
    });

    countUp($('#m-electric'), run.energy.electric);
    countUp($('#m-heat'), run.energy.heat);
    updateGoal();
  }

  function openFromJournal(o) {
    $('#journal').classList.remove('is-open');
    $('#journal-toggle').setAttribute('aria-expanded', 'false');
    if (o.times && !o.times.includes(run.time)) G.setTime(o.times[0]);
    if (run.room !== 'all' && o.room) setCamera(o.room);
    if (o.kind === 'clue') { UI().showClue(o.name, typeof o.text === 'function' ? o.text(run) : o.text); return; }
    if (resolved(o)) { UI().showCard(o.fact, { saving: run.savings[o.id] }); return; }
    openInvestigation(o);
  }

  /* название улики с маленькой буквы: «инструкция к холодильнику» */
  function clueName(id) {
    const c = def.objects.find((x) => x.id === id);
    return c ? c.name.charAt(0).toLowerCase() + c.name.slice(1) : 'улика';
  }

  function updateGoal() {
    const goal = $('#goal');
    const ps = problems();
    const left = ps.filter((p) => !run.solved[p.id]);
    const ver = def.objects.find((o) => run.verdict[o.id] && !run.solved[o.id]);
    const disc = def.objects.find((o) => isAnomaly(o) && run.discovered[o.id] && !resolved(o) && !run.verdict[o.id]);
    let html;
    if (!left.length) html = pendingDecoys().length ? '<b>Все проблемы устранены!</b> Закрой дело или проверь, что ещё подсвечивал сканер' : '<b>Все проблемы устранены!</b>';
    else if (ver) html = `Устрани: <b>${ver.name}</b>`;
    else if (disc && disc.needs && !run.clues[disc.needs]) html = `Найди улику: <b>${clueName(disc.needs)}</b> — режим «Осмотр»`;
    else if (disc) html = `Исследуй: <b>${disc.name}</b>`;
    else if (!Object.keys(run.discovered).length) html = 'Включи сканер: <b>Электро</b> или <b>Тепло</b>';
    else if (def.times) html = `Осталось ${left.length} ${plural(left.length, ['проблема', 'проблемы', 'проблем'])}. Проверь <b>другое время</b> и режимы`;
    else html = `Осталось найти: <b>${left.length}</b>. Попробуй другой режим сканера`;
    goal.innerHTML = `Цель: ${html}`;
  }

  /* ---------- подсказки и ошибки ---------- */
  G.canHint = () => !expert() || run.hints < MAX_HINTS_EXPERT;
  G.useHint = () => { run.hints++; updateHints(); persist(); };
  G.addMistake = () => { run.mistakes++; persist(); };

  function updateHints() {
    $('#hint-left').textContent = expert() ? `осталось ${Math.max(0, MAX_HINTS_EXPERT - run.hints)}` : (run.hints ? `взято ${run.hints}` : '');
  }

  /* следующая подсказка: что сказать и куда показать */
  function nextHint() {
    const ver = def.objects.find((o) => run.verdict[o.id] && !run.solved[o.id]);
    if (ver) return { text: `Ты уже нашёл причину: «${ver.name}». Нажми на него и устрани проблему.`, obj: ver };
    const disc = def.objects.filter((o) => isAnomaly(o) && run.discovered[o.id] && !resolved(o));
    const needClue = disc.find((o) => o.needs && !run.clues[o.needs]);
    if (needClue) return { text: needClue.where, obj: def.objects.find((c) => c.id === needClue.needs), mode: 'look' };
    if (disc.length) return { text: `Исследуй «${disc[0].name}»: нажми на него и вынеси вердикт.`, obj: disc[0] };
    const left = def.objects.filter((o) => o.kind === 'problem' && !run.solved[o.id] && !run.discovered[o.id]);
    const target = left.find(active) || left[0];
    if (target) return { text: target.hint, obj: target, mode: target.scanner[0] };
    const dec = def.objects.find((o) => o.kind === 'decoy' && !resolved(o));
    if (dec) return { text: dec.hint, obj: dec, mode: dec.scanner[0] };
    return { text: 'Ты почти у цели! Загляни в журнал дела.' };
  }

  G.hint = () => {
    if (!run) return;
    if (!G.canHint()) { UI().toast('Подсказки в этом деле закончились (режим «Эксперт»).', { ico: 'hint', type: 'bad' }); return; }
    G.useHint();
    ED.sound.play('click');
    const h = nextHint();
    /* сначала реплика — pointTo мог переключить режим и перебить внимание */
    UI().iskra.say([h.text]);
    if (h.obj) pointTo(h.obj, { mode: h.mode });
  };

  /* ---------- финал ---------- */
  const allSolved = () => problems().every((p) => run.solved[p.id]);
  const pendingDecoys = () => def.objects.filter((o) => o.kind === 'decoy' && !run.cleared[o.id]);

  /* кнопка «закрыть дело» вместо подсказки, когда всё устранено */
  function updateFinishBtn() {
    const done = !!run && !run.finished && allSolved();
    $('#btn-finish').hidden = !done;
    $('#btn-hint').hidden = done;
  }

  /* все проблемы устранены: закрыть дело или поискать секреты */
  function checkFinish() {
    if (!run || run.finished || !allSolved()) return;
    updateFinishBtn();
    if (!pendingDecoys().length) { finishCase(); return; }
    if (run.offeredFinish) return;
    run.offeredFinish = true;
    persist();
    UI().iskra.say(['Все проблемы устранены! Можно закрывать дело. Но сканер подсвечивал ещё кое-что — проверишь? За разгадку дают секретную карточку.'], {
      okLabel: 'Ещё осмотрюсь',
      actions: [{ label: 'Закрыть дело', onClick: finishCase }],
    });
  }

  function finishCase() {
    if (!run || run.finished) return;
    tick();
    tickFrom = null;
    const stars = 1 + (run.hints <= 2 ? 1 : 0) + (run.mistakes <= 1 ? 1 : 0);
    const prev = store().cases[def.id] || {};
    const firstTime = !prev.done;

    /* акт расследования — сохраняем, чтобы открыть и распечатать потом */
    const report = {
      date: new Date().toLocaleDateString('ru-RU'),
      stars,
      elapsed: run.elapsed || 0,
      energy: run.energy,
      rows: problems().map((o) => ({ name: o.name, cause: o.options.find((x) => x.ok).text, action: o.action, saving: run.savings[o.id] })),
      decoys: def.objects.filter((o) => o.kind === 'decoy').map((o) => ({ name: o.name, ok: !!run.cleared[o.id] })),
      tips: [...new Set(problems().map((o) => ED.facts[o.fact].tip))],
    };
    store().cases[def.id] = {
      done: true,
      stars: Math.max(prev.stars || 0, stars),
      plays: (prev.plays || 0) + 1,
      energy: run.energy,
      bestTime: prev.bestTime ? Math.min(prev.bestTime, report.elapsed) : report.elapsed,
      report,
    };

    /* достижения */
    const got = new Set(store().achievements);
    const add = [];
    const give = (id) => { if (!got.has(id)) { got.add(id); add.push(ED.achievements.find((a) => a.id === id)); } };
    give('first');
    if (run.hints === 0) give('nohints');
    if (run.mistakes === 0) give('sharp');
    if (def.objects.filter((o) => o.kind === 'decoy').every((o) => run.cleared[o.id])) give('wise');
    store().lights = store().lights || {};
    const LIGHTS = ['chandelier', 'emptyLights', 'corridor', 'streetLights', 'facade', 'parkLights'];
    LIGHTS.forEach((id) => { if (run.solved[id]) store().lights[id] = true; });
    if (LIGHTS.every((id) => store().lights[id])) give('light');
    if (ED.caseOrder.every((id) => store().cases[id] && store().cases[id].done)) give('city');
    if (ED.caseOrder.every((id) => store().cases[id] && store().cases[id].stars === 3)) give('master');
    store().achievements = [...got];

    const newCards = run.cards.slice();
    const finished = run;
    run.finished = true;
    store().run = null;
    ED.store.save();

    UI().iskra.say([def.finale], {
      onDone: () => {
        UI().renderResults({ def, run: finished, stars, newCards, newAch: add, firstTime });
        UI().show('results');
        ED.sound.play('star');
        add.forEach((a, i) => setTimeout(() => UI().toast(`Достижение: ${a.title}`, { ico: 'trophy', type: 'gold' }), 900 + i * 600));
        run = null;
      },
    });
  }

  /* ---------- обработчики ---------- */
  G.bind = () => {
    $$('.mode').forEach((b) => b.addEventListener('click', () => G.setMode(b.dataset.mode)));
    $('#rooms').addEventListener('click', (e) => {
      const b = e.target.closest('[data-room]');
      if (b) { setCamera(b.dataset.room); persist(); ED.sound.play('click'); }
    });
    $('#timebar').addEventListener('click', (e) => {
      const b = e.target.closest('[data-time]');
      if (b) G.setTime(b.dataset.time);
    });
    $('#btn-hint').addEventListener('click', G.hint);
    $('#btn-finish').addEventListener('click', () => finishCase());

    const toggleJournal = (open) => {
      $('#journal').classList.toggle('is-open', open);
      $('#journal-toggle').setAttribute('aria-expanded', open);
    };
    $('#journal-toggle').addEventListener('click', () => toggleJournal(!$('#journal').classList.contains('is-open')));
    $('#journal-close').addEventListener('click', () => toggleJournal(false));

    /* горячие клавиши */
    document.addEventListener('keydown', (e) => {
      if (UI().current !== 'game' || !run || UI().anyDialog()) return;
      if (e.target.closest('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === '1') G.setMode('look');
      if (k === '2') G.setMode('electric');
      if (k === '3') G.setMode('thermal');
      if (k === 'h' || k === 'р') G.hint();
    });

    /* после поворота экрана: подстроить камеру и перерисовать метки */
    let rt = null;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        if (!run || UI().current !== 'game') return;
        if (run.room === 'all' && sceneIsTall()) setCamera(def.rooms[1].id);
        else setCamera(run.room, false);
        drawMarks();
      }, 200);
    });
  };

  ED.game = G;
})(window.ED);
