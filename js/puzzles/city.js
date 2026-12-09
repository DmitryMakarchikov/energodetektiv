/* головоломки города */
(function (ED) {
  const P = ED.puzzles;
  const { fmt, fmt1 } = ED.u;

  /* переключатель-сегменты: [{ id, label }] */
  const seg = (name, items, value) => `<div class="seg-ctl" role="radiogroup" aria-label="${name}">
      ${items.map((it) => `<button type="button" role="radio" data-${name}="${it.id}" aria-checked="${it.id === value}">${it.label}</button>`).join('')}
    </div>`;

  /* датчик освещённости */
  P.photocell = {
    title: 'Датчик освещённости',
    intro: 'Сначала освободи датчик: убери лист и протри стекло. Потом настрой, при какой темноте включать фонари, — сверься с паспортом.',
    hints: ['Датчик видит только темноту — что-то закрывает ему «глаз».', 'В паспорте освещения указано: включать, когда темнее 20 лк.'],
    mount(body, api) {
      let leaf = true;
      let dirt = true;
      let lux = 200;
      body.innerHTML = `
        <div class="pz-photo">
          <figure class="photo-fig">
            <svg viewBox="0 0 300 230" aria-hidden="true">
              <rect width="300" height="230" rx="14" fill="#cfe7ff"/>
              <circle cx="250" cy="46" r="24" fill="#fff3c4"/><circle cx="250" cy="46" r="40" fill="#fff3c4" opacity=".3"/>
              <rect x="105" y="128" width="90" height="102" rx="6" fill="#7b8794"/>
              <rect x="112" y="136" width="76" height="86" rx="4" fill="#8f9ba8"/>
              <circle cx="150" cy="112" r="28" fill="#f4f6f8" stroke="#9aa6b2" stroke-width="3"/>
              <circle cx="150" cy="112" r="14" fill="#9fd0ff"/>
              <circle class="ph-dirt" cx="150" cy="112" r="26" fill="#6b5a3a" opacity=".55"/>
            </svg>
            <button type="button" class="ph-leaf" aria-label="Убрать лист с датчика">
              <svg viewBox="0 0 90 50" aria-hidden="true"><path d="M4 30 q34 -46 82 -14 q-24 34 -82 14 z" fill="#c9a03c"/><path d="M10 28 q30 -12 70 -10" stroke="#7a5a1e" stroke-width="2" fill="none"/></svg>
            </button>
            <output class="photo-read" aria-live="polite"></output>
          </figure>
          <div class="photo-side">
            <button type="button" class="btn ph-wipe">Протереть стекло датчика</button>
            <label class="pz-range-label">Включать фонари, когда темнее: <b class="lux-val"></b>
              <input type="range" class="pz-range lux" min="2" max="300" step="1" value="200">
            </label>
            <ul class="lux-scale">
              <li><b>20 000 лк</b> солнечный день</li>
              <li><b>1 000 лк</b> пасмурный день</li>
              <li><b>10–50 лк</b> сумерки</li>
              <li><b>&lt; 1 лк</b> ночь на улице</li>
            </ul>
            <p class="pz-quote">Паспорт: включать, когда темнее 20 лк, выключать, когда светлее 30 лк.</p>
          </div>
        </div>`;
      const read = body.querySelector('.photo-read');
      const range = body.querySelector('.lux');
      function render() {
        body.querySelector('.ph-leaf').hidden = !leaf;
        body.querySelector('.ph-dirt').style.display = dirt ? '' : 'none';
        const sees = leaf ? '3 лк — «ночь»' : dirt ? '40 лк — «сумерки»' : '20 000 лк — солнце';
        read.innerHTML = `Датчик видит: <b>${sees}</b>`;
        read.classList.toggle('ok', !leaf && !dirt);
        body.querySelector('.lux-val').textContent = `${lux} лк`;
      }
      render();
      body.querySelector('.ph-leaf').addEventListener('click', () => { leaf = false; ED.sound.play('whoosh'); api.say('Лист убран. Но стекло всё ещё грязное.', 'warn'); render(); });
      body.querySelector('.ph-wipe').addEventListener('click', () => {
        if (leaf) { api.say('Сначала убери лист с датчика.', 'warn'); return; }
        dirt = false;
        ED.sound.play('click');
        api.say('Датчик снова видит солнце. Осталось настроить порог.', 'good');
        render();
      });
      range.addEventListener('input', () => { lux = Number(range.value); api.say(null); render(); });
      return {
        check() {
          if (leaf) return api.mistake('Датчик всё ещё закрыт листом — он «видит» ночь.');
          if (dirt) return api.mistake('Стекло датчика грязное — протри его.');
          if (lux > 30) return api.mistake(`При ${lux} лк фонари включатся засветло — ещё до заката или в пасмурный день.`);
          if (lux < 10) return api.mistake('Фонари включатся, когда станет совсем темно, — пешеходам опасно.');
          return api.done();
        },
        reset() { leaf = true; dirt = true; lux = 200; range.value = 200; render(); },
      };
    },
  };

  /* таймер подсветки фасада */
  P.facadeTimer = {
    title: 'Таймер подсветки фасада',
    intro: 'Настрой, когда подсветка включается и когда гаснет. Сверься с паспортом освещения.',
    hints: ['Декоративную подсветку видно только в темноте.', 'В паспорте: с заката до 23:00.'],
    mount(body, api) {
      const st = { on: 'always', off: 'never' };
      const ON = { always: 0, noon: 13, sunset: 17 };
      const OFF = { never: 24, eleven: 23, three: 27 };
      body.innerHTML = `
        <div class="pz-timer">
          <fieldset class="cg"><legend>Включение</legend>${seg('on', [{ id: 'always', label: 'Горит всегда' }, { id: 'noon', label: 'В 13:00' }, { id: 'sunset', label: 'На закате — по датчику' }], st.on)}</fieldset>
          <fieldset class="cg"><legend>Выключение</legend>${seg('off', [{ id: 'never', label: 'Никогда' }, { id: 'eleven', label: 'В 23:00' }, { id: 'three', label: 'В 03:00' }], st.off)}</fieldset>
          <figure class="day-bar">
            <div class="day-track"><i class="day-sun"></i><i class="day-lit"></i><i class="day-lit2"></i></div>
            <div class="day-ticks"><span>0:00</span><span>6:00</span><span>12:00</span><span>18:00</span><span>24:00</span></div>
            <figcaption class="day-cap"></figcaption>
          </figure>
          <p class="pz-quote">Паспорт: декоративная подсветка фасадов — с заката до 23:00.</p>
        </div>`;
      function render() {
        body.querySelectorAll('[data-on]').forEach((b) => b.setAttribute('aria-checked', b.dataset.on === st.on));
        body.querySelectorAll('[data-off]').forEach((b) => b.setAttribute('aria-checked', b.dataset.off === st.off));
        const from = ON[st.on];
        const to = OFF[st.off];
        const lit = st.on === 'always' ? 24 : Math.min(24, to - from);
        const main = body.querySelector('.day-lit');
        const extra = body.querySelector('.day-lit2');
        if (st.on === 'always') { main.style.left = '0%'; main.style.width = '100%'; extra.style.width = '0'; }
        else {
          main.style.left = `${(from / 24) * 100}%`;
          main.style.width = `${(Math.min(24, to) - from) / 24 * 100}%`;
          extra.style.left = '0%';
          extra.style.width = to > 24 ? `${((to - 24) / 24) * 100}%` : '0';
        }
        body.querySelector('.day-cap').textContent = `Подсветка горит ${lit} ч в сутки${st.on === 'always' ? ' — даже днём' : ''}`;
      }
      render();
      body.addEventListener('click', (e) => {
        const b = e.target.closest('[data-on], [data-off]');
        if (!b) return;
        if (b.dataset.on) st.on = b.dataset.on; else st.off = b.dataset.off;
        ED.sound.play('click');
        api.say(null);
        render();
      });
      return {
        check() {
          if (st.on === 'always') return api.mistake('Днём подсветку не видно — она тратит энергию зря.');
          if (st.on === 'noon') return api.mistake('В 13:00 ещё светло. Пусть включается сама, когда стемнеет.');
          if (st.off === 'never') return api.mistake('Ночью подсветкой никто не любуется. По паспорту — до 23:00.');
          if (st.off === 'three') return api.mistake('По паспорту подсветка работает до 23:00, а не до трёх ночи.');
          return api.done();
        },
        reset() { st.on = 'always'; st.off = 'never'; render(); },
      };
    },
  };

  /* вход в магазин: доводчик и тепловая завеса */
  P.airCurtain = {
    title: 'Вход в магазин',
    intro: 'Сделай так, чтобы тепло не уходило на улицу, а покупатели не мёрзли у входа.',
    hints: ['Двери нужно закрываться самой — для этого есть доводчик.', 'Завесе не нужно дуть всё время — только когда дверь открыта.'],
    mount(body, api) {
      const st = { door: 'wedge', curtain: 'always' };
      body.innerHTML = `
        <div class="pz-door">
          <figure class="door-fig">
            <svg viewBox="0 0 260 220" aria-hidden="true">
              <rect width="260" height="220" rx="12" fill="#1b2433"/>
              <rect x="70" y="40" width="120" height="170" fill="#3a5244"/>
              <rect class="dc-curtain" x="64" y="28" width="132" height="14" rx="4" fill="#cfd8e1"/>
              <rect class="dc-hot" x="64" y="38" width="132" height="6" rx="3" fill="#ff6b3d"/>
              <rect class="dc-closed" x="76" y="46" width="108" height="164" fill="#9fc6e0" opacity=".6" stroke="#c9d3dc" stroke-width="3"/>
              <polygon class="dc-open" points="76,46 120,58 120,198 76,210" fill="#9fc6e0" opacity=".6" stroke="#c9d3dc" stroke-width="3"/>
              <path class="dc-open" d="M112 210 l18 -12 h12 v12 z" fill="#c4683f"/>
              <rect class="dc-closer" x="140" y="48" width="36" height="8" rx="3" fill="#243d30"/>
              <g class="dc-heat">${[0, 1, 2].map((i) => `<path class="warm-flow d${i + 1}" d="M${200 + i * 16} 180 q-14 -24 0 -48 q14 -24 0 -48" stroke="#ff8a3d" stroke-width="6" fill="none" stroke-linecap="round"/>`).join('')}</g>
              <text x="210" y="30" class="dc-t">−8 °C</text>
            </svg>
          </figure>
          <div class="door-side">
            <fieldset class="cg"><legend>Дверь</legend>${seg('door', [{ id: 'wedge', label: 'Подпёрта клином' }, { id: 'closer', label: 'Закрывается доводчиком' }], st.door)}</fieldset>
            <fieldset class="cg"><legend>Тепловая завеса 3 кВт</legend>${seg('curtain', [{ id: 'off', label: 'Выключена' }, { id: 'always', label: 'Работает всегда' }, { id: 'auto', label: 'Когда дверь открыта' }], st.curtain)}</fieldset>
            <dl class="pz-readout">
              <div><dt>Тепло уходит на улицу</dt><dd><b class="dr-heat"></b></dd></div>
              <div><dt>Завеса тратит</dt><dd><b class="dr-power"></b></dd></div>
            </dl>
          </div>
        </div>`;
      const vis = (sel, on) => body.querySelectorAll(sel).forEach((n) => { n.style.display = on ? '' : 'none'; });
      function render() {
        body.querySelectorAll('[data-door]').forEach((b) => b.setAttribute('aria-checked', b.dataset.door === st.door));
        body.querySelectorAll('[data-curtain]').forEach((b) => b.setAttribute('aria-checked', b.dataset.curtain === st.curtain));
        const open = st.door === 'wedge';
        vis('.dc-open', open);
        vis('.dc-closed', !open);
        vis('.dc-closer', !open);
        vis('.dc-heat', open);
        vis('.dc-hot', st.curtain === 'always' || (st.curtain === 'auto' && open));
        body.querySelector('.dr-heat').textContent = open ? 'много' : 'почти нет';
        body.querySelector('.dr-power').textContent = st.curtain === 'off' ? '0 кВт' : st.curtain === 'always' ? '3 кВт без остановки' : '≈ 0,6 кВт в среднем';
      }
      render();
      body.addEventListener('click', (e) => {
        const b = e.target.closest('[data-door], [data-curtain]');
        if (!b) return;
        if (b.dataset.door) st.door = b.dataset.door; else st.curtain = b.dataset.curtain;
        ED.sound.play('click');
        api.say(null);
        render();
      });
      return {
        check() {
          if (st.door === 'wedge') return api.mistake('Дверь всё ещё подпёрта — тепло уходит на улицу.');
          if (st.curtain === 'off') return api.mistake('Без завесы каждый покупатель впустит волну мороза — у кассы станет холодно.');
          if (st.curtain === 'always') return api.mistake('Завеса на 3 кВт работает впустую, даже когда дверь закрыта.');
          return api.done();
        },
        reset() { st.door = 'wedge'; st.curtain = 'always'; render(); },
      };
    },
  };

  /* ночные шторки на витринах */
  P.nightBlinds = {
    title: 'Ночные шторки',
    intro: 'Опусти ночные шторки на открытых витринах — нажимай на каждую. Холодильники при этом должны продолжать работать.',
    hints: ['Шторки нужны только витринам без дверок.', 'Выключать холодильники нельзя — продукты испортятся.'],
    mount(body, api) {
      const down = [false, false, false];
      body.innerHTML = `
        <div class="pz-blinds">
          <div class="cases">
            ${[0, 1, 2].map((i) => `<button type="button" class="case" data-i="${i}" aria-pressed="false" aria-label="Открытая витрина ${i + 1}">
                <span class="case-goods">${'<i></i>'.repeat(4)}</span><span class="case-blind"></span><small>шторка поднята</small>
              </button>`).join('')}
            <button type="button" class="case freezer" aria-label="Морозильник со стеклянными дверями"><span class="case-glass"></span><small>двери закрыты</small></button>
          </div>
          <button type="button" class="btn btn-danger blinds-off">Выключить все витрины до утра</button>
        </div>`;
      function render() {
        body.querySelectorAll('.case[data-i]').forEach((b) => {
          const on = down[Number(b.dataset.i)];
          b.setAttribute('aria-pressed', on);
          b.querySelector('small').textContent = on ? 'шторка опущена' : 'шторка поднята';
        });
      }
      render();
      body.addEventListener('click', (e) => {
        const c = e.target.closest('.case[data-i]');
        if (c) { const i = Number(c.dataset.i); down[i] = !down[i]; ED.sound.play('whoosh'); api.say(null); render(); return; }
        if (e.target.closest('.freezer')) { api.say('У морозильника уже есть стеклянные двери — шторка не нужна.', 'warn'); return; }
        if (e.target.closest('.blinds-off')) api.mistake('Продукты испортятся! Холодильники должны работать и ночью.');
      });
      return {
        check() {
          const left = down.filter((d) => !d).length;
          if (left) return api.say(`Осталось опустить шторки ещё на ${left} ${ED.u.plural(left, ['витрине', 'витринах', 'витринах'])}.`, 'warn');
          return api.done();
        },
        reset() { down.fill(false); render(); },
      };
    },
  };

  /* фонари в парке */
  P.parkLed = {
    title: 'Новые фонари для парка',
    intro: 'Выбери светильник, который даст достаточно света для дорожки (не меньше 6 000 лм), и настрой ночной режим с 23:00 до 5:00.',
    hints: ['Сравни световой поток: дорожке нужно не меньше 6 000 лм.', 'Совсем выключать свет в парке нельзя, а приглушить глубокой ночью — можно.'],
    mount(body, api) {
      const LAMPS = {
        old: { name: 'Старая ртутная лампа', w: 250, lm: 9000 },
        led60: { name: 'LED-фонарь', w: 60, lm: 7800 },
        led20: { name: 'LED-фонарь', w: 20, lm: 2600 },
      };
      const st = { lamp: 'old', night: 'full' };
      body.innerHTML = `
        <div class="pz-park">
          <div class="park-lamps" role="radiogroup" aria-label="Светильник">
            ${Object.entries(LAMPS).map(([id, l]) => `<button type="button" class="park-lamp" role="radio" data-lamp="${id}" aria-checked="${id === st.lamp}">
                <b>${l.name}</b><span>${l.w} Вт · ${fmt(l.lm)} лм</span>
              </button>`).join('')}
          </div>
          <fieldset class="cg"><legend>С 23:00 до 5:00</legend>${seg('night', [{ id: 'full', label: '100 %' }, { id: 'half', label: '50 %' }, { id: 'off', label: 'Выключить' }], st.night)}</fieldset>
          <dl class="pz-readout">
            <div><dt>Света на дорожке</dt><dd><b class="pk-lm"></b></dd></div>
            <div><dt>Три фонаря за ночь</dt><dd><b class="pk-kwh"></b></dd></div>
          </dl>
        </div>`;
      function render() {
        body.querySelectorAll('[data-lamp]').forEach((b) => b.setAttribute('aria-checked', b.dataset.lamp === st.lamp));
        body.querySelectorAll('[data-night]').forEach((b) => b.setAttribute('aria-checked', b.dataset.night === st.night));
        const l = LAMPS[st.lamp];
        const k = st.night === 'full' ? 1 : st.night === 'half' ? 0.5 : 0;
        body.querySelector('.pk-lm').textContent = `${fmt(l.lm)} лм${l.lm < 6000 ? ' — мало' : ''}`;
        body.querySelector('.pk-kwh').textContent = `${fmt1((3 * l.w * (5 + 6 * k)) / 1000)} кВт·ч`;
      }
      render();
      body.addEventListener('click', (e) => {
        const b = e.target.closest('[data-lamp], [data-night]');
        if (!b) return;
        if (b.dataset.lamp) st.lamp = b.dataset.lamp; else st.night = b.dataset.night;
        ED.sound.play('click');
        api.say(null);
        render();
      });
      return {
        check() {
          if (st.lamp === 'old') return api.mistake('Старые ртутные лампы тратят в четыре раза больше энергии. Выбери современный светильник.');
          if (st.lamp === 'led20') return api.mistake('2 600 лм — слишком темно для дорожки. Нужно не меньше 6 000 лм.');
          if (st.night === 'off') return api.mistake('В тёмном парке опасно — свет должен гореть всю ночь.');
          if (st.night === 'full') return api.mistake('Глубокой ночью свет можно приглушить вдвое — его всё равно хватит.');
          return api.done();
        },
        reset() { st.lamp = 'old'; st.night = 'full'; render(); },
      };
    },
  };
})(window.ED);
