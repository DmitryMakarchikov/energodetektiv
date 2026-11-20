/* головоломки колледжа */
(function (ED) {
  const P = ED.puzzles;
  const { shuffle } = ED.u;

  const SCHEDULE = `<aside class="pz-schedule">
      <h4>Расписание</h4>
      <ul>
        <li><b>Ауд. 101</b> 09:00–15:20</li>
        <li><b>Комп. класс</b> 09:00–14:00</li>
        <li><b>П-21, комп. класс</b> 19:30–21:00</li>
        <li><b>Учительская</b> до 17:00</li>
      </ul>
    </aside>`;

  /* щиток освещения */
  P.roomLights = {
    title: 'Щиток освещения',
    intro: (run) => `Сейчас ${run.time}. Выключи свет там, где по расписанию никого нет и никто не придёт. Нажимай на выключатели.`,
    hints: ['Сверь каждое помещение с расписанием справа.', 'Свет нужен там, где люди есть сейчас или скоро придут.'],
    mount(body, api) {
      const t = api.run.time;
      const rooms = [
        { id: 'r101', name: 'Аудитория 101', start: true, need: false, why: 'В 101-й занятия закончились в 15:20 — свет там не нужен.' },
        { id: 'staff', name: 'Учительская', start: true, need: false, why: 'Учительская закрыта с 17:00.' },
        { id: 'pc', name: 'Компьютерный класс', start: t === '19:00', need: t === '19:00', why: t === '19:00' ? 'В 19:30 здесь занятие у П-21 — свет понадобится.' : 'Занятие П-21 закончилось в 21:00 — в классе никого.' },
        { id: 'corr', name: 'Коридор', start: true, need: true, why: 'По коридору ходят люди — без света там нельзя.' },
      ];
      const state = {};
      rooms.forEach((r) => { state[r.id] = r.start; });
      body.innerHTML = `
        <div class="pz-lights">
          <div class="panel-box">
            <p class="panel-name">ЩИТОК · ЭТАЖ 1</p>
            ${rooms.map((r) => `<button type="button" class="rocker" data-id="${r.id}" aria-pressed="${r.start}">
                <span class="rocker-key"><i></i></span><span class="rocker-name">${r.name}</span><span class="rocker-state"></span>
              </button>`).join('')}
          </div>
          ${SCHEDULE}
        </div>`;
      const render = () => body.querySelectorAll('.rocker').forEach((b) => {
        const on = state[b.dataset.id];
        b.setAttribute('aria-pressed', on);
        b.querySelector('.rocker-state').textContent = on ? 'вкл' : 'выкл';
      });
      render();
      body.querySelectorAll('.rocker').forEach((b) => b.addEventListener('click', () => {
        state[b.dataset.id] = !state[b.dataset.id];
        ED.sound.play('click');
        api.say(null);
        render();
      }));
      return {
        check() {
          const wrong = rooms.find((r) => state[r.id] !== r.need);
          if (wrong) return api.mistake(wrong.why);
          return api.done();
        },
        reset() { rooms.forEach((r) => { state[r.id] = r.start; }); render(); },
      };
    },
  };

  /* электропитание компьютеров */
  P.pcPower = {
    title: 'Электропитание компьютерного класса',
    intro: 'Настрой компьютеры так, чтобы они сами засыпали без дела и выключались после последнего занятия.',
    hints: ['Компьютеры должны работать до конца занятия П-21 — до 21:00.', 'Сон через 15–30 минут бездействия — обычная рекомендация.'],
    mount(body, api) {
      body.innerHTML = `
        <div class="pz-os">
          <div class="os-bar"><i></i><i></i><i></i><span>Электропитание — компьютерный класс</span></div>
          <div class="os-body">
            <label class="os-row"><span>Переход в спящий режим</span>
              <select class="os-sleep"><option value="never">Никогда</option><option value="5">Через 5 минут</option><option value="15">Через 15 минут</option><option value="30">Через 30 минут</option><option value="120">Через 2 часа</option></select>
            </label>
            <label class="os-row"><span>Отключать экран</span>
              <select class="os-screen"><option value="never">Никогда</option><option value="5">Через 5 минут</option><option value="10">Через 10 минут</option><option value="30">Через 30 минут</option></select>
            </label>
            <div class="os-row">
              <label class="os-check"><input type="checkbox" class="os-sched"> Выключение по расписанию</label>
              <select class="os-time" aria-label="Время выключения"><option>20:00</option><option>21:15</option><option selected>23:00</option><option>02:00</option></select>
            </div>
            <label class="os-row os-check"><input type="checkbox" class="os-all"> Применить ко всем 8 компьютерам класса</label>
            <p class="os-info">Последнее занятие сегодня: П-21, 19:30–21:00</p>
          </div>
        </div>`;
      const $ = (s) => body.querySelector(s);
      body.addEventListener('change', () => api.say(null));
      return {
        check() {
          const sleep = $('.os-sleep').value;
          const screen = $('.os-screen').value;
          const time = $('.os-time').value;
          if (sleep === 'never') return api.mistake('Без сна компьютер так и будет тратить энергию, пока его не выключат вручную.');
          if (sleep === '120') return api.mistake('Два часа простоя — слишком долго. Выбери покороче.');
          if (screen === 'never') return api.mistake('Монитор тоже должен гаснуть сам — он тратит заметную часть энергии.');
          if (!$('.os-sched').checked) return api.mistake('Включи выключение по расписанию — на ночь компьютеры лучше выключать совсем.');
          if (time === '20:00') return api.mistake('В 20:00 ещё идёт занятие — компьютеры выключатся у ребят посреди работы!');
          if (time !== '21:15') return api.mistake('Можно раньше: занятие заканчивается в 21:00, зачем ждать?');
          if (!$('.os-all').checked) return api.mistake('Настрой сразу все компьютеры, иначе остальные так и будут работать.');
          return api.done();
        },
        reset() {
          $('.os-sleep').value = 'never';
          $('.os-screen').value = 'never';
          $('.os-sched').checked = false;
          $('.os-time').value = '23:00';
          $('.os-all').checked = false;
        },
      };
    },
  };

  /* правильное выключение проектора */
  P.projector = {
    title: 'Порядок выключения проектора',
    intro: 'Нажимай шаги в правильном порядке. Проектору с лампой важно успеть остыть!',
    hints: ['Сначала проектор выключают кнопкой, а не вилкой.', 'Лампе нужно остыть, прежде чем отключать питание.'],
    mount(body, api) {
      const ORDER = ['power', 'confirm', 'cool', 'strip'];
      const STEPS = {
        power: 'Нажать POWER на пульте',
        confirm: 'Подтвердить: ещё раз POWER',
        cool: 'Дождаться, пока вентилятор остудит лампу',
        strip: 'Выключить сетевой фильтр',
      };
      let progress = 0;
      let busy = false;
      body.innerHTML = `
        <div class="pz-proj">
          <figure class="proj-fig">
            <svg viewBox="0 0 300 150" aria-hidden="true">
              <polygon class="pj-beam" points="70,70 300,10 300,140" fill="#fffbe0" opacity=".25"/>
              <rect x="40" y="50" width="120" height="60" rx="12" fill="#dfe6ed"/>
              <circle cx="70" cy="80" r="18" fill="#1e2a3c"/><circle class="pj-lens" cx="70" cy="80" r="9" fill="#8fd3ff"/>
              <g class="pj-fan"><circle cx="128" cy="80" r="16" fill="#9aa6b2"/><path d="M128 80 l0 -14 M128 80 l12 7 M128 80 l-12 7" stroke="#2c3440" stroke-width="4"/></g>
              <circle class="pj-led" cx="150" cy="60" r="4" fill="#4dff88"/>
              <text class="pj-temp" x="100" y="138" text-anchor="middle">лампа +60 °C</text>
            </svg>
          </figure>
          <ol class="seq-track">${ORDER.map((_, i) => `<li data-slot="${i}"><span>${i + 1}</span></li>`).join('')}</ol>
          <div class="seq-cards">${shuffle(ORDER).map((id) => `<button type="button" class="seq-card" data-id="${id}">${STEPS[id]}</button>`).join('')}</div>
        </div>`;
      const fig = body.querySelector('.proj-fig');
      const setState = (k) => {
        fig.dataset.state = k;
        body.querySelector('.pj-led').setAttribute('fill', k === 0 ? '#4dff88' : k < 4 ? '#ffb347' : '#ff4d4d');
      };
      setState(0);

      body.querySelectorAll('.seq-card').forEach((b) => b.addEventListener('click', () => {
        if (busy || b.disabled) return;
        const id = b.dataset.id;
        if (id !== ORDER[progress]) {
          const msg = id === 'strip'
            ? 'Стоп! Если обесточить горячий проектор, лампа может перегреться и сгореть.'
            : 'Не тот порядок. Подумай, что делают сначала.';
          api.mistake(msg);
          return reset();
        }
        const slot = body.querySelector(`[data-slot="${progress}"]`);
        slot.classList.add('filled');
        slot.innerHTML = `<span>${progress + 1}</span>${STEPS[id]}`;
        b.disabled = true;
        progress++;
        setState(progress);
        ED.sound.play('click');
        if (id === 'cool') {
          busy = true;
          let temp = 60;
          const tEl = body.querySelector('.pj-temp');
          api.say('Вентилятор охлаждает лампу…', 'info');
          const timer = setInterval(() => {
            temp -= 5;
            tEl.textContent = `лампа +${temp} °C`;
            if (temp <= 35) {
              clearInterval(timer);
              busy = false;
              api.say('Лампа остыла. Теперь можно отключить питание.', 'good');
            }
          }, 450);
        }
        if (progress === ORDER.length) api.done();
        return null;
      }));

      function reset() {
        progress = 0;
        busy = false;
        setState(0);
        body.querySelector('.pj-temp').textContent = 'лампа +60 °C';
        body.querySelectorAll('.seq-card').forEach((b) => { b.disabled = false; });
        body.querySelectorAll('.seq-track li').forEach((li, i) => { li.classList.remove('filled'); li.innerHTML = `<span>${i + 1}</span>`; });
      }
      return { reset };
    },
  };

  /* ночной коридор */
  P.corridor = {
    title: 'Свет в ночном коридоре',
    intro: 'Сейчас 23:00, в здании только охранник. Настрой освещение: экономно, но безопасно.',
    hints: ['Полный свет ради одного охранника не нужен.', 'Но какие светильники обязаны гореть всегда?'],
    mount(body, api) {
      const st = { main: 'on', duty: true };
      body.innerHTML = `
        <div class="pz-corr">
          <figure class="corr-fig">
            <svg viewBox="0 0 320 140" aria-hidden="true">
              <rect width="320" height="140" rx="10" fill="#1d2a3c"/>
              ${[50, 160, 270].map((x) => `<g class="c-main"><polygon points="${x - 22},12 ${x + 22},12 ${x + 46},130 ${x - 46},130" fill="#fff3d6" opacity=".25"/><rect x="${x - 22}" y="8" width="44" height="6" rx="2" fill="#fffbea"/></g>`).join('')}
              <g class="c-duty"><circle cx="110" cy="40" r="22" fill="#ffd27a" opacity=".25"/><rect x="104" y="34" width="12" height="10" rx="2" fill="#ffe2a6"/></g>
              <g class="c-sensor"><circle cx="210" cy="30" r="8" fill="#3fe0c5"/><path d="M196 30 a14 14 0 0 1 28 0" stroke="#3fe0c5" stroke-width="2" fill="none"/></g>
              <rect x="230" y="60" width="64" height="22" rx="3" fill="#1fae5b"/><text x="238" y="76" font-size="12" font-weight="800" fill="#fff">ВЫХОД</text>
              <circle cx="150" cy="100" r="9" fill="#e8b894"/><rect x="141" y="108" width="18" height="24" rx="6" fill="#2b3a5a"/>
            </svg>
          </figure>
          <div class="corr-groups">
            <fieldset class="cg">
              <legend>Основной свет · 3 светильника</legend>
              <div class="seg-ctl" role="radiogroup">
                <button type="button" role="radio" data-main="on">Вкл</button>
                <button type="button" role="radio" data-main="off">Выкл</button>
                <button type="button" role="radio" data-main="sensor">По датчику движения</button>
              </div>
            </fieldset>
            <div class="cg cg-row"><span>Дежурное освещение</span><button type="button" class="tgl tgl-duty" aria-pressed="true"><i></i></button></div>
            <div class="cg cg-row is-locked"><span>Аварийный свет и «Выход» <small>опломбировано</small></span><button type="button" class="tgl tgl-exit" aria-pressed="true"><i></i></button></div>
          </div>
        </div>`;
      const fig = body.querySelector('.corr-fig');
      const render = () => {
        body.querySelectorAll('[data-main]').forEach((b) => b.setAttribute('aria-checked', b.dataset.main === st.main));
        body.querySelector('.tgl-duty').setAttribute('aria-pressed', st.duty);
        fig.querySelectorAll('.c-main').forEach((g) => { g.style.display = st.main === 'on' ? '' : 'none'; });
        fig.querySelector('.c-duty').style.display = st.duty ? '' : 'none';
        fig.querySelector('.c-sensor').style.display = st.main === 'sensor' ? '' : 'none';
      };
      render();
      body.querySelectorAll('[data-main]').forEach((b) => b.addEventListener('click', () => { st.main = b.dataset.main; ED.sound.play('click'); api.say(null); render(); }));
      body.querySelector('.tgl-duty').addEventListener('click', () => { st.duty = !st.duty; ED.sound.play('click'); api.say(null); render(); });
      body.querySelector('.tgl-exit').addEventListener('click', (e) => {
        ED.puzzle.shake(e.currentTarget.parentElement);
        api.mistake('Аварийный свет и указатели «Выход» выключать нельзя: по ним люди найдут выход при пожаре или отключении электричества.');
      });
      return {
        check() {
          if (st.main === 'on') return api.mistake('Основной свет всё ещё горит на полную всю ночь.');
          if (!st.duty) return api.mistake('Совсем без света охраннику не пройти — дежурное освещение оставляем.');
          return api.done({ value: st.main === 'off' ? 315 : 252 });
        },
        reset() { st.main = 'on'; st.duty = true; render(); },
      };
    },
  };

  /* меню принтера */
  P.printer = {
    title: 'Меню принтера',
    intro: 'Найди настройку, которая разрешит принтеру засыпать. ▲ ▼ — выбор, OK — войти, ◄ — назад. Можно нажимать и прямо на пункты экрана.',
    hints: ['Ищи раздел с настройками.', 'Настройки → Энергосбережение → Режим сна.'],
    mount(body, api) {
      const MENUS = {
        root: { title: 'Меню', items: [{ label: 'Копирование', leaf: 'Положите документ на стекло' }, { label: 'Сканирование', leaf: 'Сканер готов' }, { label: 'Настройки', go: 'settings' }, { label: 'Информация', leaf: 'Ожидание: 25 Вт · Сон: 2 Вт' }] },
        settings: { title: 'Настройки', items: [{ label: 'Яркость экрана', go: 'bright' }, { label: 'Звук', leaf: 'Звук: включён' }, { label: 'Энергосбережение', go: 'eco' }, { label: 'Язык', leaf: 'Язык: русский' }] },
        bright: { title: 'Яркость', items: [{ label: 'Низкая', leaf: 'Сохранено' }, { label: 'Средняя', leaf: 'Сохранено' }, { label: 'Высокая', leaf: 'Сохранено' }] },
        eco: { title: 'Энергосбережение', items: [{ label: 'Режим сна', go: 'sleep' }, { label: 'Автовыключение', go: 'auto' }] },
        sleep: { title: 'Режим сна', items: [{ label: 'Выкл ●', val: 'off' }, { label: 'Через 1 мин', val: 1 }, { label: 'Через 15 мин', val: 15 }, { label: 'Через 60 мин', val: 60 }] },
        auto: { title: 'Автовыключение', items: [{ label: 'Выкл', leaf: 'Сохранено' }, { label: 'Через 4 ч', leaf: 'Сохранено' }, { label: 'Через 8 ч', leaf: 'Сохранено' }] },
      };
      const stack = [];
      let menu = 'root';
      let idx = 0;
      let message = '';
      body.innerHTML = `
        <div class="pz-printer">
          <div class="printer-body">
            <div class="printer-top"></div>
            <div class="lcd-screen" role="listbox" aria-label="Экран принтера"></div>
            <div class="printer-keys">
              <button type="button" data-k="back" aria-label="Назад">◄</button>
              <button type="button" data-k="up" aria-label="Вверх">▲</button>
              <button type="button" data-k="down" aria-label="Вниз">▼</button>
              <button type="button" data-k="ok" class="ok" aria-label="OK">OK</button>
            </div>
            <div class="printer-tray"></div>
          </div>
        </div>`;
      const screen = body.querySelector('.lcd-screen');
      function render() {
        const m = MENUS[menu];
        screen.innerHTML = `<p class="lcd-title">${m.title}</p>${message
          ? `<p class="lcd-msg">${message}</p>`
          : m.items.map((it, i) => `<p class="lcd-item${i === idx ? ' sel' : ''}" role="option" aria-selected="${i === idx}" data-i="${i}">${i === idx ? '► ' : '  '}${it.label}</p>`).join('')}`;
      }
      function ok() {
        if (message) { message = ''; return render(); }
        const it = MENUS[menu].items[idx];
        if (it.go) { stack.push([menu, idx]); menu = it.go; idx = 0; }
        else if (it.leaf) { message = it.leaf; }
        else if ('val' in it) {
          if (it.val === 'off') api.say('Так принтер и не будет засыпать.', 'warn');
          else if (it.val === 60) api.say('Час ожидания — это долго. Можно быстрее.', 'warn');
          else { message = 'Сохранено ✓'; render(); return api.done(); }
        }
        return render();
      }
      function key(k) {
        ED.sound.play('click');
        if (k === 'up') { message = ''; idx = (idx - 1 + MENUS[menu].items.length) % MENUS[menu].items.length; }
        if (k === 'down') { message = ''; idx = (idx + 1) % MENUS[menu].items.length; }
        if (k === 'back') { if (message) message = ''; else if (stack.length) [menu, idx] = stack.pop(); }
        if (k === 'ok') return ok();
        return render();
      }
      body.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => key(b.dataset.k)));
      screen.addEventListener('click', (e) => {
        const item = e.target.closest('.lcd-item');
        if (!item) return;
        idx = Number(item.dataset.i);
        ok();
      });
      render();
      return {
        reset() { stack.length = 0; menu = 'root'; idx = 0; message = ''; render(); },
      };
    },
  };

  /* проветривание: сравнение способов */
  P.airing = {
    title: 'Как проветривать зимой?',
    intro: 'Выбери способ и посмотри на графики за учебный день: качество воздуха (CO₂) и температуру. Потом нажми «Проверить», чтобы применить лучший.',
    hints: ['Нужны и свежий воздух, и тепло одновременно.', 'Короткое широкое проветривание меняет воздух быстрее, чем щёлка, а стены не успевают остыть.'],
    mount(body, api) {
      const OPTS = {
        tilt: { name: 'Окно приоткрыто весь день', loss: 100 },
        closed: { name: 'Окно закрыто весь день', loss: 8 },
        short: { name: 'Широко на 5–10 минут на перемене', loss: 30 },
      };
      const N = 33;
      const series = (id) => {
        const co2 = [];
        const temp = [];
        for (let i = 0; i < N; i++) {
          const h = (i / (N - 1)) * 8;
          if (id === 'tilt') { co2.push(760 + 60 * Math.sin(i)); temp.push(21 - 3 * (1 - Math.exp(-h / 1.5))); }
          if (id === 'closed') { co2.push(Math.min(2500, 600 + 230 * h)); temp.push(21.6); }
          if (id === 'short') {
            const ph = h % 1.5;
            co2.push(600 + 230 * ph);
            temp.push(ph < 0.17 ? 19.8 : 21 - 1.2 * Math.exp(-(ph - 0.17) * 3));
          }
        }
        return { co2, temp };
      };
      body.innerHTML = `
        <div class="pz-air">
          <div class="air-opts" role="radiogroup" aria-label="Способ проветривания">
            ${Object.entries(OPTS).map(([id, o]) => `<button type="button" class="air-opt" role="radio" aria-checked="false" data-id="${id}">${o.name}</button>`).join('')}
          </div>
          <figure class="air-chart">
            <svg viewBox="0 0 520 230" aria-label="График за учебный день">
              <rect x="40" y="10" width="440" height="180" rx="6" fill="#0b1626"/>
              <line x1="40" y1="${190 - ((1000 - 400) / 2100) * 180}" x2="480" y2="${190 - ((1000 - 400) / 2100) * 180}" stroke="#4ade80" stroke-dasharray="6 6" opacity=".6"/>
              <text x="484" y="${194 - ((1000 - 400) / 2100) * 180}" class="ax">1000</text>
              <text x="44" y="26" class="ax">CO₂, ppm</text>
              <text x="430" y="26" class="ax t">°C</text>
              ${[0, 2, 4, 6, 8].map((h) => `<text x="${40 + h * 55}" y="210" class="ax" text-anchor="middle">${9 + h}:00</text>`).join('')}
              <polyline class="air-co2" fill="none" stroke="#3fe0c5" stroke-width="4" stroke-linejoin="round"/>
              <polyline class="air-temp" fill="none" stroke="#ffad4a" stroke-width="4" stroke-linejoin="round"/>
              <text x="260" y="110" text-anchor="middle" class="air-empty">Выбери способ проветривания</text>
            </svg>
          </figure>
          <dl class="air-meters">
            <div><dt>CO₂ в конце дня</dt><dd class="m-co2">—</dd></div>
            <div><dt>Температура</dt><dd class="m-temp">—</dd></div>
            <div><dt>Теплопотери</dt><dd><span class="rbar"><i class="m-loss"></i></span></dd></div>
          </dl>
        </div>`;
      let choice = null;
      const pts = (arr, min, max) => arr.map((v, i) => `${(40 + (i / (N - 1)) * 440).toFixed(1)},${(190 - ((v - min) / (max - min)) * 180).toFixed(1)}`).join(' ');
      function show(id) {
        choice = id;
        body.querySelectorAll('.air-opt').forEach((b) => b.setAttribute('aria-checked', b.dataset.id === id));
        const s = series(id);
        const co2 = body.querySelector('.air-co2');
        const temp = body.querySelector('.air-temp');
        co2.setAttribute('points', pts(s.co2, 400, 2500));
        temp.setAttribute('points', pts(s.temp, 15, 24));
        [co2, temp].forEach((l) => { l.classList.remove('draw'); void l.getBoundingClientRect(); l.classList.add('draw'); });
        body.querySelector('.air-empty').style.display = 'none';
        const endCo2 = Math.round(Math.max(...s.co2.slice(-6)) / 10) * 10;
        body.querySelector('.m-co2').textContent = `${endCo2} ppm`;
        body.querySelector('.m-co2').className = `m-co2 ${endCo2 > 1400 ? 'bad' : 'ok'}`;
        const tEnd = Math.min(...s.temp);
        body.querySelector('.m-temp').textContent = `до +${tEnd.toFixed(1).replace('.', ',')} °C`;
        body.querySelector('.m-temp').className = `m-temp ${tEnd < 19 ? 'bad' : 'ok'}`;
        body.querySelector('.m-loss').style.width = `${OPTS[id].loss}%`;
        ED.sound.play('click');
        api.say(null);
      }
      body.querySelectorAll('.air-opt').forEach((b) => b.addEventListener('click', () => show(b.dataset.id)));
      return {
        check() {
          if (!choice) return api.say('Сначала выбери способ проветривания.', 'warn');
          if (choice === 'tilt') return api.mistake('Батарея весь день греет улицу, а у окна холодно — до +18 °C.');
          if (choice === 'closed') return api.mistake('Без свежего воздуха CO₂ растёт до 2 000 ppm и выше: духота, болит голова, падает внимание.');
          return api.done();
        },
      };
    },
  };
})(window.ED);
