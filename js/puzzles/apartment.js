/* головоломки квартиры */
(function (ED) {
  const P = ED.puzzles;
  const { fmt, fmt1 } = ED.u;

  /* маленькие иконки приборов */
  const ICON = {
    tv: '<svg viewBox="0 0 48 40"><rect x="3" y="3" width="42" height="28" rx="3" fill="#0c0f14" stroke="#9fb2cc" stroke-width="2"/><rect x="18" y="31" width="12" height="4" fill="#9fb2cc"/><circle cx="40" cy="27" r="1.8" fill="#ff3b3b"/></svg>',
    box: '<svg viewBox="0 0 48 40"><rect x="4" y="14" width="40" height="14" rx="3" fill="#1f2430" stroke="#9fb2cc" stroke-width="2"/><circle cx="37" cy="21" r="2" fill="#4dff88"/><rect x="9" y="19" width="16" height="4" rx="2" fill="#3a4352"/></svg>',
    router: '<svg viewBox="0 0 48 40"><line x1="12" y1="22" x2="8" y2="4" stroke="#e9eef3" stroke-width="3" stroke-linecap="round"/><line x1="36" y1="22" x2="40" y2="4" stroke="#e9eef3" stroke-width="3" stroke-linecap="round"/><rect x="4" y="20" width="40" height="14" rx="4" fill="#e9eef3"/><circle cx="14" cy="27" r="2" fill="#4dff88"/><circle cx="22" cy="27" r="2" fill="#4dff88"/><circle cx="30" cy="27" r="2" fill="#ffd34d"/></svg>',
  };

  /* загадка 1: телевизор-призрак */
  P.tvStandby = {
    title: 'Схема подключений',
    intro: 'Распредели приборы: что отключить на ночь кнопкой сетевого фильтра, а что оставить работать? Перетащи прибор или нажми на него, а потом на зону.',
    hints: ['Подумай, какие приборы ночью никому не нужны.', 'Роутер раздаёт интернет и нужен умным устройствам — его обычно не выключают.'],
    mount(body, api) {
      const devices = [
        { id: 'tv', name: 'Телевизор', note: '~1 Вт в ожидании' },
        { id: 'box', name: 'ТВ-приставка', note: '~8 Вт в ожидании' },
        { id: 'router', name: 'Роутер', note: '~6 Вт, раздаёт интернет' },
      ];
      body.innerHTML = `
        <div class="pz-tv">
          <div class="pz-tray dnd-zone" data-zone="tray" aria-label="Приборы">
            ${devices.map((d) => `<button type="button" class="dnd-item dev-card" data-id="${d.id}">${ICON[d.id]}<b>${d.name}</b><small>${d.note}</small></button>`).join('')}
          </div>
          <div class="pz-zones">
            <section class="pz-zone dnd-zone zone-off" data-zone="off" tabindex="0" aria-label="Отключить на ночь">
              <h4>Отключить на ночь</h4><p>кнопкой сетевого фильтра</p><div class="zone-items"></div>
            </section>
            <section class="pz-zone dnd-zone zone-keep" data-zone="keep" tabindex="0" aria-label="Оставить работать">
              <h4>Оставить работать</h4><p>нужен круглые сутки</p><div class="zone-items"></div>
            </section>
          </div>
        </div>`;
      const tray = body.querySelector('.pz-tray');
      const where = (id) => body.querySelector(`[data-id="${id}"]`).closest('.dnd-zone').dataset.zone;

      ED.dnd(body, {
        onDrop(item, zone) {
          (zone.dataset.zone === 'tray' ? zone : zone.querySelector('.zone-items')).append(item);
          ED.sound.play('click');
          if (item.dataset.id === 'router' && zone.dataset.zone === 'off') api.say('Хм, роутер раздаёт интернет всей квартире. Точно выключать?', 'warn');
          else api.say(null);
        },
      });

      return {
        check() {
          if (devices.some((d) => where(d.id) === 'tray')) return api.say('Распредели все три прибора.', 'warn');
          if (where('router') === 'off') return api.mistake('Без роутера пропадёт интернет — его оставляют работать. Попробуй ещё раз.');
          if (where('tv') === 'keep' || where('box') === 'keep') return api.mistake('Телевизор и приставка ночью не нужны, а энергию тратят. Их — на отключение.');
          return api.done();
        },
        reset() { devices.forEach((d) => tray.append(body.querySelector(`[data-id="${d.id}"]`))); },
      };
    },
  };

  /* загадка 2: слишком прожорливый свет */
  const LAMPS = {
    inc: { name: 'Накаливания', w: 60, lm: 710, color: '#ffc768' },
    led3: { name: 'LED', w: 3, lm: 250, color: '#fff0c8' },
    led9: { name: 'LED', w: 9, lm: 806, color: '#fffaf0' },
    led15: { name: 'LED', w: 15, lm: 1520, color: '#ffffff' },
  };
  const bulbIcon = (c) => `<svg viewBox="0 0 30 40"><path d="M15 3 a11 11 0 0 1 7 19.5 v5 h-14 v-5 A11 11 0 0 1 15 3z" fill="${c}"/><rect x="9" y="29" width="12" height="7" rx="2" fill="#9aa6b2"/></svg>`;

  P.lamps = {
    title: 'Новые лампы для люстры',
    intro: 'Подбери лампы так, чтобы света осталось примерно столько же (около 2 100 лм), а мощность стала как можно меньше. Перетащи лампу на патрон или выбери её и нажми на патрон.',
    hints: ['Сравнивай люмены — это количество света.', 'Лампа накаливания 60 Вт даёт около 700 лм. Найди светодиодную с похожим числом люменов.'],
    mount(body, api) {
      let sockets = ['inc', 'inc', 'inc'];
      const pos = [[70, 150], [150, 168], [230, 150]];
      body.innerHTML = `
        <div class="pz-lamps">
          <figure class="pz-chandelier">
            <svg viewBox="0 0 300 230" aria-label="Люстра на три патрона">
              <line x1="150" y1="0" x2="150" y2="60" stroke="#c9a86a" stroke-width="4"/>
              <ellipse cx="150" cy="66" rx="30" ry="10" fill="#c9a86a"/>
              <path d="M150 70 Q110 110 70 128 M150 70 V146 M150 70 Q190 110 230 128" stroke="#c9a86a" stroke-width="6" fill="none"/>
              ${pos.map(([x, y], i) => `
                <g class="dnd-zone socket" data-i="${i}" tabindex="0" role="button" aria-label="Патрон ${i + 1}">
                  <circle class="bulb-glow" cx="${x}" cy="${y + 18}" r="40" fill="#ffd27a" opacity=".4"/>
                  <rect x="${x - 16}" y="${y - 14}" width="32" height="14" rx="3" fill="#c9a86a"/>
                  <circle class="bulb-fill" cx="${x}" cy="${y + 14}" r="16" fill="#ffc768"/>
                  <circle cx="${x}" cy="${y + 14}" r="24" fill="transparent"/>
                  <text class="bulb-w" x="${x}" y="${y + 58}" text-anchor="middle">60 Вт</text>
                </g>`).join('')}
            </svg>
          </figure>
          <div class="pz-box">
            <h4>Ящик с лампами</h4>
            <div class="bulb-list">
              ${Object.entries(LAMPS).map(([id, t]) => `<button type="button" class="dnd-item bulb-card" data-type="${id}">${bulbIcon(t.color)}<b>${t.name} ${t.w} Вт</b><small>${fmt(t.lm)} лм</small></button>`).join('')}
            </div>
          </div>
          <dl class="pz-readout">
            <div><dt>Свет</dt><dd><b class="r-lm">2 130</b> лм <span class="rbar"><em class="rtarget"></em><i class="r-lm-bar"></i></span></dd></div>
            <div><dt>Мощность</dt><dd><b class="r-w">180</b> Вт <span class="rbar"><i class="r-w-bar w"></i></span></dd></div>
          </dl>
        </div>`;

      function render() {
        let lm = 0;
        let w = 0;
        body.querySelectorAll('.socket').forEach((s, i) => {
          const t = LAMPS[sockets[i]];
          lm += t.lm;
          w += t.w;
          s.querySelector('.bulb-fill').setAttribute('fill', t.color);
          s.querySelector('.bulb-glow').setAttribute('r', (18 + t.lm / 30).toFixed(0));
          s.querySelector('.bulb-glow').setAttribute('fill', sockets[i] === 'inc' ? '#ffb347' : '#fff6dc');
          s.querySelector('.bulb-w').textContent = `${t.w} Вт`;
        });
        body.querySelector('.r-lm').textContent = fmt(lm);
        body.querySelector('.r-w').textContent = fmt(w);
        body.querySelector('.r-lm-bar').style.width = `${Math.min(100, (lm / 4600) * 100)}%`;
        body.querySelector('.r-w-bar').style.width = `${Math.min(100, (w / 180) * 100)}%`;
      }
      render();

      ED.dnd(body, {
        onDrop(item, zone) {
          sockets[Number(zone.dataset.i)] = item.dataset.type;
          ED.sound.play('click');
          api.say(null);
          render();
        },
      });

      return {
        check() {
          if (sockets.every((s) => s === 'inc')) return api.mistake('Это всё те же лампы накаливания. Замени их на другие.');
          if (sockets.includes('inc')) return api.mistake('Осталась лампа накаливания — одна она тратит больше, чем все светодиодные вместе.');
          if (new Set(sockets).size > 1) return api.mistake('В одной люстре лучше одинаковые лампы — иначе свет будет пятнами.');
          if (sockets[0] === 'led3') return api.mistake('Слишком темно: всего 750 лм вместо 2 100. Читать будет тяжело.');
          if (sockets[0] === 'led15') return api.mistake('Ярче, чем нужно: 4 560 лм. Это лишние ватты.');
          return api.done();
        },
        reset() { sockets = ['inc', 'inc', 'inc']; render(); },
      };
    },
  };

  /* загадка 3: кипяток впустую */
  P.kettle = {
    title: 'Сколько воды кипятить?',
    intro: (run) => `Сегодня чай пьют ${run.data.cups} человека, каждому — чашка 250 мл. Налей столько воды, сколько нужно: тяни уровень воды в чайнике или двигай ползунок.`,
    hints: ['Одна чашка — 0,25 л. Сложи все чашки.', 'Но не ниже отметки MIN (0,5 л) — иначе чайник может перегреться.'],
    mount(body, api) {
      const cups = api.run.data.cups;
      const need = Math.max(cups * 0.25, 0.5);
      let level = 1.7;
      const Y0 = 236;
      const H = 176;
      const yOf = (l) => Y0 - (l / 1.8) * H;
      body.innerHTML = `
        <div class="pz-kettle">
          <figure class="kettle-fig">
            <svg viewBox="0 0 240 270" class="kettle-svg" aria-label="Чайник со шкалой">
              <defs><clipPath id="k-clip"><path d="M50 240 L62 60 Q120 40 178 60 L190 240 Z"/></clipPath></defs>
              <path d="M50 240 L62 60 Q120 40 178 60 L190 240 Z" fill="#dfe6ee"/>
              <rect class="k-water" x="40" y="60" width="160" height="180" fill="#5fb4ff" clip-path="url(#k-clip)"/>
              <rect class="k-surface" x="40" y="60" width="160" height="6" fill="#bfe3ff" clip-path="url(#k-clip)"/>
              <path d="M50 240 L62 60 Q120 40 178 60 L190 240 Z" fill="none" stroke="#9aa6b2" stroke-width="4"/>
              <line x1="150" y1="${yOf(1.7)}" x2="186" y2="${yOf(1.7)}" stroke="#ff6074" stroke-width="3"/>
              <text x="152" y="${yOf(1.7) - 6}" class="k-mark">MAX</text>
              <line x1="150" y1="${yOf(0.5)}" x2="190" y2="${yOf(0.5)}" stroke="#ffad4a" stroke-width="3"/>
              <text x="152" y="${yOf(0.5) - 6}" class="k-mark">MIN</text>
              <path d="M188 80 q44 10 26 120" stroke="#2c3440" stroke-width="14" fill="none" stroke-linecap="round"/>
              <path d="M62 82 l-34 -26 l6 34 z" fill="#dfe6ee" stroke="#9aa6b2" stroke-width="3"/>
              <rect x="96" y="38" width="48" height="14" rx="6" fill="#2c3440"/>
              <rect x="40" y="240" width="160" height="16" rx="6" fill="#2c3440"/>
              <rect class="k-drag" x="40" y="40" width="170" height="210" fill="transparent"/>
            </svg>
          </figure>
          <div class="kettle-side">
            <div class="cups" aria-label="${cups} чашки">${Array.from({ length: cups }, () => '<svg viewBox="0 0 50 44"><path d="M6 10 h30 v18 a12 12 0 0 1 -12 12 h-6 a12 12 0 0 1 -12 -12 z" fill="#f2e6d2"/><path d="M36 14 q12 0 10 10 q-2 8 -12 6" stroke="#f2e6d2" stroke-width="4" fill="none"/><ellipse cx="21" cy="11" rx="15" ry="3" fill="#a5703f"/></svg>').join('')}</div>
            <label class="pz-range-label">Воды в чайнике: <b class="k-val">1,7 л</b>
              <input type="range" class="pz-range k-range" min="0.2" max="1.7" step="0.05" value="1.7">
            </label>
            <dl class="pz-readout">
              <div><dt>Нужно на чай</dt><dd>${cups} × 0,25 = <b>${fmt1(cups * 0.25)} л</b></dd></div>
              <div><dt>Энергия на нагрев</dt><dd><b class="k-kwh">0,16</b> кВт·ч</dd></div>
            </dl>
          </div>
        </div>`;

      const water = body.querySelector('.k-water');
      const surface = body.querySelector('.k-surface');
      const range = body.querySelector('.k-range');
      function render() {
        const y = yOf(level);
        water.setAttribute('y', y.toFixed(1));
        water.setAttribute('height', (Y0 - y + 4).toFixed(1));
        surface.setAttribute('y', (y - 2).toFixed(1));
        body.querySelector('.k-val').textContent = `${fmt1(level)} л`;
        body.querySelector('.k-kwh').textContent = fmt1(level * 0.093);
        range.value = level;
      }
      render();

      range.addEventListener('input', () => { level = Number(range.value); render(); api.say(null); });

      /* тянем воду прямо в чайнике */
      const svg = body.querySelector('.kettle-svg');
      const setFromPointer = (e) => {
        const pt = svg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;
        const p = pt.matrixTransform(svg.getScreenCTM().inverse());
        const l = ((Y0 - p.y) / H) * 1.8;
        level = Math.round(Math.min(1.7, Math.max(0.2, l)) * 20) / 20;
        render();
      };
      let dragging = false;
      svg.addEventListener('pointerdown', (e) => { dragging = true; svg.setPointerCapture(e.pointerId); setFromPointer(e); api.say(null); });
      svg.addEventListener('pointermove', (e) => { if (dragging) setFromPointer(e); });
      /* отпустили, система отменила касание или захват потерян — вода больше не тянется за курсором */
      const stop = () => { dragging = false; };
      svg.addEventListener('pointerup', stop);
      svg.addEventListener('pointercancel', stop);
      svg.addEventListener('lostpointercapture', stop);

      return {
        check() {
          if (level < 0.5 - 0.001) return api.mistake('Ниже отметки MIN наливать нельзя — чайник может перегреться и сломаться.');
          if (level + 0.001 < cups * 0.25) return api.mistake('Воды не хватит на всех!');
          if (level > need + 0.15 + 0.001) return api.mistake(`Всё ещё лишнее: ${fmt1(level - need)} л воды придётся греть зря.`);
          return api.done({ value: Math.round((1.7 - level) * 0.093 * 3 * 365), kettleLevel: level });
        },
        reset() { level = 1.7; render(); },
      };
    },
  };

  /* загадка 4: холодильник под подозрением */
  P.fridge = {
    title: 'Новое место для холодильника',
    intro: 'Это план кухни сверху. Перетащи холодильник туда, где ему не будет жарко, а потом выставь зазор от стены по инструкции.',
    hints: ['Холодильнику нужен угол без батареи, плиты и прямого солнца.', 'В инструкции сказано: зазор сзади — не меньше 5 см.'],
    mount(body, api) {
      body.innerHTML = `
        <div class="pz-fridge">
          <div class="plan">
            <svg viewBox="0 0 400 260" class="plan-svg" aria-hidden="true">
              <rect x="10" y="10" width="380" height="240" rx="6" fill="#d9c09a" stroke="#566178" stroke-width="10"/>
              <rect x="210" y="4" width="90" height="12" fill="#bfe3ff"/>
              <rect x="212" y="18" width="86" height="16" rx="4" fill="#ff8a5c"/>
              <path d="M230 40 l-30 60 M260 40 l-10 70 M290 40 l20 60" stroke="#ffd34d" stroke-width="3" stroke-dasharray="6 6" opacity=".7"/>
              <text x="255" y="122" text-anchor="middle" class="plan-t">солнце из окна</text>
              <rect x="110" y="20" width="80" height="50" rx="4" fill="#2c3440"/>
              <circle cx="132" cy="38" r="9" fill="none" stroke="#ff6b3d" stroke-width="3"/><circle cx="166" cy="50" r="9" fill="none" stroke="#ff6b3d" stroke-width="3"/>
              <text x="150" y="66" text-anchor="middle" class="plan-t light">плита</text>
              <rect x="20" y="20" width="70" height="60" rx="4" fill="#8a6a4a" stroke-dasharray="5 4" stroke="#fff" stroke-opacity=".5"/>
              <text x="55" y="96" text-anchor="middle" class="plan-t">шкаф-пенал</text>
              <path d="M10 180 v60 h6" stroke="#9aa6b2" stroke-width="4" fill="none"/>
              <path d="M16 180 a60 60 0 0 1 60 60" stroke="#9aa6b2" stroke-width="2" fill="none" stroke-dasharray="4 4"/>
              <text x="40" y="236" class="plan-t">дверь</text>
            </svg>
            <div class="spot dnd-zone" tabindex="0" role="button" data-spot="a" style="left:76%;top:9%"><span>у батареи</span></div>
            <div class="spot dnd-zone" tabindex="0" role="button" data-spot="b" style="left:28%;top:31%"><span>у плиты</span></div>
            <div class="spot dnd-zone" tabindex="0" role="button" data-spot="c" style="left:5%;top:9%"><span>вместо пенала</span></div>
          </div>
          <p class="plan-legend"><i class="lg-rad"></i>батарея <i class="lg-win"></i>окно <i class="lg-hob"></i>плита</p>
          <div class="pz-gap" hidden>
            <label class="pz-range-label">Зазор сзади: <b class="gap-val">0 см</b>
              <input type="range" class="pz-range gap-range" min="0" max="10" step="1" value="0">
            </label>
            <div class="gap-fig" aria-hidden="true"><i class="gap-wall"></i><i class="gap-air"></i><i class="gap-fridge">❄</i></div>
          </div>
          <blockquote class="pz-quote">Инструкция: «Не устанавливайте рядом с батареями и плитой. Зазор сзади — не менее 5 см».</blockquote>
        </div>`;
      const token = document.createElement('button');
      token.type = 'button';
      token.className = 'dnd-item fridge-token';
      token.innerHTML = '<span aria-hidden="true">❄</span> Холодильник';
      body.querySelector('[data-spot="a"]').append(token);
      let spot = 'a';
      let gap = 0;
      const gapBox = body.querySelector('.pz-gap');
      const gapRange = body.querySelector('.gap-range');
      const renderGap = () => {
        body.querySelector('.gap-val').textContent = `${gap} см`;
        body.querySelector('.gap-air').style.width = `${gap * 6}px`;
      };
      gapRange.addEventListener('input', () => { gap = Number(gapRange.value); renderGap(); api.say(null); });
      renderGap();

      ED.dnd(body, {
        onDrop(item, zone) {
          zone.append(item);
          spot = zone.dataset.spot;
          ED.sound.play('click');
          gapBox.hidden = spot !== 'c';
          if (spot === 'a') api.say('Здесь он и стоял — прямо у горячей батареи.', 'warn');
          else if (spot === 'b') api.say('Хм, плита и духовка тоже греют…', 'warn');
          else api.say('Хорошее место: тут нет источников тепла. Теперь выставь зазор.', 'good');
        },
      });

      return {
        check() {
          if (spot === 'a') return api.mistake('Холодильник всё ещё стоит у батареи.');
          if (spot === 'b') return api.mistake('Плита и духовка тоже греют — холодильнику будет жарко.');
          if (gap < 5) return api.mistake('Решётке сзади нужен воздух — оставь зазор по инструкции.');
          return api.done();
        },
        reset() {
          body.querySelector('[data-spot="a"]').append(token);
          spot = 'a';
          gap = 0;
          gapRange.value = 0;
          renderGap();
          gapBox.hidden = true;
        },
      };
    },
  };

  /* загадка 5: невидимый холод */
  P.windowSeal = {
    title: 'Охота на щели',
    intro: 'Веди курсором или пальцем по раме — термометр покажет температуру. Отметь холодные участки и нажми «Проверить», потом выбери уплотнитель.',
    hints: ['Обычная температура рамы — около +19 °C. Ищи места, где заметно холоднее.', 'Наверху рамы — приточный клапан. Он нужен для свежего воздуха, его не трогаем.'],
    mount(body, api) {
      const expert = ED.store.data.settings.difficulty === 'expert';
      const SEG = [
        { id: 't1', x: 30, y: 20, w: 80, h: 20, t: 19 }, { id: 't2', x: 110, y: 20, w: 80, h: 20, t: 16, valve: true }, { id: 't3', x: 190, y: 20, w: 80, h: 20, t: 10, leak: true },
        { id: 'r1', x: 250, y: 40, w: 20, h: 140, t: 19 }, { id: 'r2', x: 250, y: 180, w: 20, h: 140, t: 20 },
        { id: 'b3', x: 190, y: 320, w: 80, h: 20, t: 19 }, { id: 'b2', x: 110, y: 320, w: 80, h: 20, t: 20 }, { id: 'b1', x: 30, y: 320, w: 80, h: 20, t: 19 },
        { id: 'l2', x: 30, y: 180, w: 20, h: 140, t: 19 }, { id: 'l1', x: 30, y: 40, w: 20, h: 140, t: 11, leak: true },
      ];
      let step = 1;
      const marked = new Set();
      body.innerHTML = `
        <div class="pz-window">
          <figure class="seal-fig">
            <svg viewBox="0 0 300 360" class="seal-svg" aria-label="Рама окна">
              <defs><linearGradient id="seal-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2f5a"/><stop offset="1" stop-color="#2c4a7e"/></linearGradient></defs>
              <rect x="30" y="20" width="240" height="320" rx="6" fill="#e9eef3"/>
              <rect x="50" y="40" width="200" height="280" fill="url(#seal-glass)"/>
              <rect x="146" y="40" width="8" height="280" fill="#e9eef3"/>
              <rect x="172" y="170" width="6" height="30" rx="3" fill="#9aa6b2"/>
              ${SEG.map((s, i) => `<rect class="seg${s.leak && !expert ? ' hint-cold' : ''}" data-i="${i}" x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" tabindex="0" role="button" aria-label="Участок рамы ${i + 1}"/>`).join('')}
              ${[0, 1, 2, 3, 4].map((k) => `<rect x="${124 + k * 11}" y="25" width="6" height="10" rx="2" fill="#7b8794" pointer-events="none"/>`).join('')}
            </svg>
            <output class="thermo" aria-live="polite"><span class="thermo-bulb"></span><b>+19 °C</b></output>
          </figure>
          <div class="seal-side">
            <ol class="pz-steps">
              <li class="is-on" data-step="1">Найди холодные участки</li>
              <li data-step="2">Выбери уплотнитель</li>
              <li data-step="3">Готово</li>
            </ol>
            <p class="seal-count">Отмечено: <b>0</b></p>
            <div class="seal-options" hidden>
              <button type="button" class="opt" data-seal="rubber">Резиновый уплотнитель (профиль по размеру рамы)</button>
              <button type="button" class="opt" data-seal="foam">Поролоновая лента</button>
              <button type="button" class="opt" data-seal="tape">Скотч поверх рамы</button>
              <button type="button" class="opt" data-seal="spray">Монтажная пена</button>
            </div>
          </div>
        </div>`;
      const thermo = body.querySelector('.thermo b');
      const segs = body.querySelectorAll('.seg');
      const showTemp = (i) => {
        const t = SEG[i].t;
        thermo.textContent = `+${t} °C`;
        thermo.parentElement.classList.toggle('cold', t < 14);
        thermo.parentElement.classList.toggle('cool', t >= 14 && t < 18);
      };
      segs.forEach((n) => {
        n.addEventListener('pointerenter', () => showTemp(Number(n.dataset.i)));
        n.addEventListener('pointermove', () => showTemp(Number(n.dataset.i)));
        n.addEventListener('focus', () => showTemp(Number(n.dataset.i)));
        const toggle = () => {
          if (step !== 1) return;
          const i = Number(n.dataset.i);
          if (SEG[i].valve) { api.mistake('Это приточный клапан — через него в комнату идёт свежий воздух. Его не заклеивают!'); return; }
          if (marked.has(i)) marked.delete(i); else marked.add(i);
          n.classList.toggle('marked', marked.has(i));
          body.querySelector('.seal-count b').textContent = marked.size;
          ED.sound.play('click');
        };
        n.addEventListener('click', toggle);
        n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
      });

      const setStep = (k) => {
        step = k;
        body.querySelectorAll('.pz-steps li').forEach((li) => li.classList.toggle('is-on', Number(li.dataset.step) <= k));
        body.querySelector('.seal-options').hidden = k !== 2;
      };

      body.querySelectorAll('[data-seal]').forEach((b) => b.addEventListener('click', () => {
        if (step !== 2) return;
        const why = {
          foam: 'Поролон быстро сминается и через сезон снова пропускает холод. Есть вариант надёжнее.',
          tape: 'Скотч поверх рамы не даст открыть окно — а проветривать нужно!',
          spray: 'Монтажная пена — для щелей между рамой и стеной, а не для створки.',
        };
        if (b.dataset.seal !== 'rubber') { b.classList.add('wrong'); api.mistake(why[b.dataset.seal]); return; }
        b.classList.add('right');
        segs.forEach((n) => { if (n.classList.contains('marked')) n.classList.add('sealed'); });
        setStep(3);
        api.done();
      }));

      const leaks = SEG.map((s, i) => (s.leak ? i : -1)).filter((i) => i >= 0);
      return {
        check() {
          if (step === 2) return api.say('Теперь выбери уплотнитель справа.', 'warn');
          const extra = [...marked].filter((i) => !SEG[i].leak);
          if (extra.length) {
            extra.forEach((i) => { marked.delete(i); segs[i].classList.remove('marked'); });
            body.querySelector('.seal-count b').textContent = marked.size;
            return api.mistake('Тут рама тёплая, щели нет. Ориентируйся на термометр.');
          }
          if (leaks.some((i) => !marked.has(i))) return api.say('Найдены не все холодные участки. Проведи термометром по всей раме.', 'warn');
          api.say('Обе щели найдены! Теперь выбери, чем их устранить.', 'good');
          return setStep(2);
        },
        reset() {
          marked.clear();
          segs.forEach((n) => n.classList.remove('marked', 'sealed'));
          body.querySelectorAll('[data-seal]').forEach((b) => b.classList.remove('wrong', 'right'));
          body.querySelector('.seal-count b').textContent = 0;
          setStep(1);
        },
      };
    },
  };

  /* загадка 6: пропавшее тепло */
  P.sofa = {
    title: 'Освободи батарею',
    intro: 'Это план спальни сверху. Убери плед с батареи и перетащи диван туда, где он не мешает теплу и не перегораживает проход к двери.',
    hints: ['Тёплому воздуху нужно свободно подниматься от батареи.', 'Проход от двери вглубь комнаты должен оставаться свободным.'],
    mount(body, api) {
      body.innerHTML = `
        <div class="pz-sofa">
          <div class="plan">
            <svg viewBox="0 0 400 260" class="plan-svg" aria-hidden="true">
              <rect x="10" y="10" width="380" height="240" rx="6" fill="#a497c2" stroke="#566178" stroke-width="10"/>
              <rect x="200" y="4" width="110" height="12" fill="#bfe3ff"/>
              <rect x="205" y="18" width="100" height="16" rx="4" fill="#ff8a5c"/>
              <rect x="330" y="20" width="50" height="90" rx="4" fill="#6b4a36"/>
              <text x="355" y="70" text-anchor="middle" class="plan-t light">шкаф</text>
              <rect x="4" y="150" width="12" height="80" fill="#5d7aa3"/>
              <path d="M24 190 H220" stroke="#ffd34d" stroke-width="22" stroke-opacity=".18"/>
              <path d="M30 190 H210" stroke="#ffd34d" stroke-width="3" stroke-dasharray="8 8"/>
              <path d="M200 182 l12 8 l-12 8" stroke="#ffd34d" stroke-width="3" fill="none"/>
              <text x="120" y="226" class="plan-t light">проход от двери</text>
            </svg>
            <div class="spot dnd-zone" tabindex="0" role="button" data-spot="a" style="left:48%;top:13%"><span>у батареи</span></div>
            <div class="spot dnd-zone" tabindex="0" role="button" data-spot="b" style="left:6%;top:60%"><span>у двери</span></div>
            <div class="spot dnd-zone" tabindex="0" role="button" data-spot="c" style="left:6%;top:9%"><span>у стены слева</span></div>
            <button type="button" class="plaid-btn" aria-pressed="false" style="left:52%;top:3%">плед на батарее ✕</button>
          </div>
          <p class="plan-legend"><i class="lg-rad"></i>батарея <i class="lg-win"></i>окно <i class="lg-path"></i>проход от двери — его нельзя загораживать</p>
        </div>`;
      const token = document.createElement('button');
      token.type = 'button';
      token.className = 'dnd-item sofa-token';
      token.innerHTML = '<span aria-hidden="true">🛋</span> Диван';
      body.querySelector('[data-spot="a"]').append(token);
      let spot = 'a';
      let plaid = true;
      const plaidBtn = body.querySelector('.plaid-btn');
      plaidBtn.addEventListener('click', () => {
        plaid = false;
        plaidBtn.hidden = true;
        ED.sound.play('whoosh');
        api.say('Плед убран — батарея снова может отдавать тепло.', 'good');
      });

      ED.dnd(body, {
        onDrop(item, zone) {
          zone.append(item);
          spot = zone.dataset.spot;
          ED.sound.play('click');
          if (spot === 'b') api.say('Хм, а как теперь пройти от двери?', 'warn');
          else api.say(null);
        },
      });

      return {
        check() {
          if (plaid) return api.mistake('Плед всё ещё лежит на батарее — тепло уходит в ткань.');
          if (spot === 'a') return api.mistake('Диван всё ещё закрывает батарею.');
          if (spot === 'b') return api.mistake('Теперь диван перегородил проход к двери.');
          return api.done();
        },
        reset() {
          body.querySelector('[data-spot="a"]').append(token);
          spot = 'a';
          plaid = true;
          plaidBtn.hidden = false;
        },
      };
    },
  };
})(window.ED);
