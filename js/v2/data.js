/* лаборатория 2.0: улики, симбиоз, учебные ранги. Всё локально, без сети. */
(function (ED) {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

  const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('ru-RU');

  const cases = [
    {
      id: 'fridge-cycle',
      short: 'Холодильник',
      title: 'Тёплый бок холодильника',
      place: 'Кухня · квартира',
      answer: 'false',
      scanMode: 'thermal',
      scene: 'fridge',
      chart: [1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0],
      chartLabel: '20 минут: работа, потом длинная пауза',
      chartTone: 'ok',
      readouts: [
        ['Корпус', '41 °C'],
        ['Цикл', '8 / 16 мин'],
        ['Метка', 'тепло'],
      ],
      alarm: 'Сканер красит компрессор оранжевым и предлагает записать потерю.',
      contextTitle: 'Компрессор дышит циклами',
      contextLead: 'Холодильник забирает тепло из камеры и отдаёт его со спины. Пока мотор работает, бок обязан быть тёплым.',
      facts: [
        ['Пауза', 'дольше работы: около 8 и 16 минут'],
        ['Дверца', 'уплотнитель держит, инея нет'],
        ['Батарея', 'дальше метра, не греет бок'],
      ],
      iskraOk: 'Не верь всему, что показывает сканер. Иногда энергия расходуется вполне оправданно. Сначала найди причину!',
      iskraBad: 'Обычно компрессор делает паузы. Без пауз — значит, ему жарко.',
    },
    {
      id: 'fridge-rad',
      short: 'У батареи',
      title: 'Холодильник прижат к батарее',
      place: 'Кухня · стояк',
      answer: 'real',
      scanMode: 'thermal',
      scene: 'fridge-rad',
      chart: [1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1],
      chartLabel: 'Почти нет паузы: мотор не успевает остыть',
      chartTone: 'warn',
      readouts: [
        ['Корпус', '52 °C'],
        ['Скважность', '92 %'],
        ['Зазор', '8 см'],
      ],
      alarm: 'Тепловая карта горит почти непрерывно, без холодных пауз.',
      contextTitle: 'Батарея греет конденсатор',
      contextLead: 'Компрессор почти не отдыхает: соседняя батарея подогревает то, что холодильник пытается охладить.',
      facts: [
        ['Пауза', 'короче минуты из каждых десяти'],
        ['Зазор', 'до батареи меньше ладони'],
        ['Счётчик', 'кухня зимой ест больше обычного'],
      ],
      iskraOk: 'Да! Холодильнику жарко — он тратит больше энергии.',
      iskraBad: 'Холодильник всё ещё стоит у батареи.',
    },
    {
      id: 'server-night',
      short: 'Сервер',
      title: 'Сервер колледжа ночью',
      place: 'Серверная · 23:40',
      answer: 'false',
      scanMode: 'electric',
      scene: 'server',
      chart: [0.7, 0.7, 0.72, 0.7, 0.71, 0.7, 0.69, 0.7, 0.72, 0.7, 0.7, 0.71],
      chartLabel: 'Ночь: ровная линия, без забытого пика',
      chartTone: 'ok',
      readouts: [
        ['Линия', '180 Вт'],
        ['Характер', 'ровно'],
        ['Задача', 'журнал'],
      ],
      alarm: 'Электрорежим видит ночную нагрузку и ставит метку «лишнее».',
      contextTitle: 'Этот сервер обязан не спать',
      contextLead: 'На нём журнал и резервные копии. Нагрузка ровная — не как у забытого проектора, который уже погашен.',
      facts: [
        ['Расписание', 'не выключать, отвечает лаборант'],
        ['Тепло', 'вентиляторы в штатном коридоре'],
        ['Рядом', 'проектор погашен — лишним был он'],
      ],
      iskraOk: 'Журналом и сайтом пользуются и ночью — родители, студенты. Сервер нужен.',
      iskraBad: 'Без охлаждения сервер перегреется и сломается.',
    },
    {
      id: 'tv-standby',
      short: 'Телевизор',
      title: '«Выключенный» телевизор',
      place: 'Гостиная',
      answer: 'real',
      scanMode: 'electric',
      scene: 'tv',
      chart: [0.38, 0.38, 0.38, 0.38, 0.38, 0.38, 0.38, 0.38, 0.38, 0.38, 0.38, 0.38],
      chartLabel: 'Сутки без эфира: тихое, но постоянное потребление',
      chartTone: 'warn',
      readouts: [
        ['Ожидание', '9 Вт'],
        ['Экран', 'чёрный'],
        ['Год', '≈ 70 кВт·ч'],
      ],
      alarm: 'Сканер ловит тихий, но непрерывный ток при выключенной картинке.',
      contextTitle: 'Ждёт пульт — и ест киловатт-часы',
      contextLead: 'Картинки нет, а блок питания не спит. За год такие «выключенные» экраны складываются в заметный счёт.',
      facts: [
        ['Эфир', 'за сутки экран никто не включал'],
        ['Кнопка', 'полного выключения нет, только пульт'],
        ['Оценка', 'около 70 кВт·ч в год на один экран'],
      ],
      iskraOk: 'Ночью телевизор никому не нужен, а энергия идёт круглые сутки. Это лишнее.',
      iskraBad: 'Телевизор и приставка ночью не нужны, а энергию тратят. Их — на отключение.',
    },
    {
      id: 'aquarium',
      short: 'Аквариум',
      title: 'Нагреватель аквариума',
      place: 'Кабинет биологии',
      answer: 'false',
      scanMode: 'electric',
      scene: 'aqua',
      chart: [0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1],
      chartLabel: 'Нагреватель включается короткими импульсами',
      chartTone: 'ok',
      readouts: [
        ['Нагрев', '80 Вт'],
        ['Вода', '25 °C'],
        ['Насос', '6 Вт'],
      ],
      alarm: 'Банка светится и на тепле, и на электрорежиме.',
      contextTitle: 'Рыбам нужна стабильная вода',
      contextLead: 'Нагреватель держит 25 °C короткими импульсами. Насос не выключают: без кислорода жителям плохо.',
      facts: [
        ['Температура', 'в коридоре нормы для этих рыб'],
        ['Доля', 'нагреватель работает треть времени'],
        ['Риск', 'обесточить банку — остудить живой уголок'],
      ],
      iskraOk: 'Без фильтра и подогрева рыбам станет плохо. Это нужная работа.',
      iskraBad: 'Сканер подсвечивает аквариум. Но всегда ли подсветка означает проблему?',
    },
    {
      id: 'shop-door',
      short: 'Дверь',
      title: 'Открытая дверь магазина',
      place: 'Улица · −7 °C',
      answer: 'real',
      scanMode: 'thermal',
      scene: 'door',
      chart: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      chartLabel: 'Тепло уходит на улицу всё время, пока дверь на крючке',
      chartTone: 'warn',
      readouts: [
        ['Факел', '+18 °C'],
        ['Улица', '−7 °C'],
        ['Завеса', 'выкл'],
      ],
      alarm: 'Тепловая карта показывает язык тёплого воздуха на морозе.',
      contextTitle: 'Приглашение, которое отапливает улицу',
      contextLead: 'Дверь зафиксирована открытой, «чтобы заходили». Тепловая завеса есть, но тумблер на нуле.',
      facts: [
        ['Перепад', 'на улице −7 °C, в зале +20 °C'],
        ['Доводчик', 'снят, дверь висит на крючке'],
        ['Завеса', 'над проёмом есть, питание выключено'],
      ],
      iskraOk: 'Да! Двери нужен доводчик, а завесе — автоматика.',
      iskraBad: 'Дверь всё ещё подпёрта — тепло уходит на улицу.',
    },
  ];

  const sources = [
    {
      id: 'bakery',
      title: 'Пекарня «Колос»',
      tone: 'hot',
      temp: '80–95 °C',
      kw: 90,
      hours: 14,
      days: 280,
      text: 'Печи и расстойка выбрасывают жар в вытяжку. Его можно забрать, пока пекарня работает.',
    },
    {
      id: 'dc',
      title: 'Дата-центр колледжа',
      tone: 'cool',
      temp: '32–40 °C',
      kw: 50,
      hours: 24,
      days: 365,
      text: 'Серверы греют воздух круглые сутки. Тепло нежаркое, зато ровное — им хорошо греть воду.',
    },
  ];

  const sinks = [
    {
      id: 'pool',
      title: 'Бассейн школы',
      need: 70,
      hours: 14,
      days: 320,
      text: 'Вода стынет медленно и любит постоянный подогрев, даже не очень горячий.',
    },
    {
      id: 'greenhouse',
      title: 'Теплица',
      need: 40,
      hours: 16,
      days: 200,
      text: 'Рассаде нужен ровный воздух. Жар пекарни ложится сюда почти без потерь.',
    },
    {
      id: 'housing',
      title: 'Жилой квартал',
      need: 100,
      hours: 10,
      days: 180,
      text: 'Батареи квартала просят горячее. Слабое тепло серверов сюда доходит хуже.',
    },
  ];

  /* доля полезного тепла: не каждая пара одинаково удачна */
  const match = {
    bakery: { pool: 0.58, greenhouse: 0.91, housing: 0.8 },
    dc: { pool: 0.88, greenhouse: 0.72, housing: 0.46 },
  };

  const model = {
    boiler: 0.92,
    kwhPerM3: 9.3,
    rubPerM3: 6.5,
    kgPerM3: 1.9,
  };

  const exampleLinks = [
    { from: 'bakery', to: 'greenhouse' },
    { from: 'bakery', to: 'housing' },
    { from: 'dc', to: 'pool' },
  ];

  const ranks = [
    { name: 'Лицей №3', xp: 2460, note: 'учебное место · центр' },
    { name: 'Гимназия «Полюс»', xp: 2210, note: 'учебное место · север' },
    { name: 'Школа №17', xp: 1980, note: 'учебное место · юг' },
    { name: 'Колледж связи', xp: 1640, note: 'учебное место · вокзал' },
    { name: 'Школа №9', xp: 1420, note: 'учебное место · парк' },
  ];

  const carbonLevels = {
    green: { g: 180, title: 'Низкая', text: 'Хороший час для зарядки и стирки: сеть сейчас чище.' },
    amber: { g: 340, title: 'Средняя', text: 'Крупную нагрузку лучше не добавлять без нужды.' },
    red: { g: 520, title: 'Пик', text: 'Сеть грязнее обычного — отложи то, что может подождать.' },
  };

  const packages = [
    { id: 'cases', title: 'Три дела Энергограда', text: 'Квартира, колледж и ночной город.', max: 3 },
    { id: 'events', title: 'Городские акции', text: 'Вода, Час Земли, день без автомобиля.', max: 3 },
    { id: 'verdict', title: 'Проверка улик', text: 'Шесть разборов: потеря или ложная тревога.', max: 6 },
    { id: 'sym', title: 'Энергосимбиоз', text: 'Три живые ветки тепла — уже целая схема.', max: 3 },
  ];

  function state() {
    if (!ED.store || !ED.store.data) {
      return { xp: 0, verdict: { answers: {} }, links: [], symAwarded: false };
    }
    const d = ED.store.data;
    if (!d.v2 || typeof d.v2 !== 'object') d.v2 = {};
    const v = d.v2;
    if (!v.verdict || typeof v.verdict !== 'object') v.verdict = {};
    if (!v.verdict.answers || typeof v.verdict.answers !== 'object' || Array.isArray(v.verdict.answers)) {
      v.verdict.answers = {};
    }
    if (!Array.isArray(v.links)) v.links = [];
    if (typeof v.xp !== 'number' || !Number.isFinite(v.xp)) v.xp = 0;
    const seen = new Set();
    v.links = v.links.filter((l) => {
      if (!l || !match[l.from] || match[l.from][l.to] == null) return false;
      const key = `${l.from}>${l.to}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).map((l) => ({ from: l.from, to: l.to }));
    return v;
  }

  function stats() {
    const answers = state().verdict.answers || {};
    let correct = 0;
    let total = 0;
    Object.entries(answers).forEach(([id, choice]) => {
      const c = cases.find((x) => x.id === id);
      if (!c) return;
      total += 1;
      if (c.answer === choice) correct += 1;
    });
    return {
      correct,
      total,
      pct: total ? correct / total : null,
      xp: state().xp || 0,
    };
  }

  function breakdown(answers) {
    const out = { okFalse: 0, okReal: 0, bad: 0 };
    Object.entries(answers || {}).forEach(([id, choice]) => {
      const c = cases.find((x) => x.id === id);
      if (!c) return;
      if (choice === c.answer) {
        if (c.answer === 'false') out.okFalse += 1;
        else out.okReal += 1;
      } else out.bad += 1;
    });
    return out;
  }

  function ring(pct, caption) {
    const known = typeof pct === 'number' && !Number.isNaN(pct);
    const p = known ? Math.max(0, Math.min(1, pct)) : 0;
    const r = 28;
    const circ = 2 * Math.PI * r;
    const dash = p * circ;
    const shown = known ? `${Math.round(p * 100)}%` : '—';
    const label = esc(caption || 'Точность');
    return `<svg class="v-ring" viewBox="0 0 72 72" role="img" aria-label="${label}: ${shown}">
      <circle cx="36" cy="36" r="${r}" fill="none" stroke="rgba(124,255,154,.16)" stroke-width="6"/>
      <circle cx="36" cy="36" r="${r}" fill="none" stroke="#7CFF9A" stroke-width="6" stroke-linecap="round"
        stroke-dasharray="${dash.toFixed(2)} ${(circ - dash).toFixed(2)}" transform="rotate(-90 36 36)"/>
      <text x="36" y="40" text-anchor="middle">${shown}</text>
    </svg>`;
  }

  function metersHtml() {
    const st = stats();
    const acc = st.total ? `${st.correct}/${st.total}` : '—';
    return `<div class="v-stat">${ring(st.pct, 'Точность вердиктов')}<span><b>${acc}</b><small>вердикты</small></span></div>
      <div class="v-stat v-stat-xp"><span><b>${fmt(st.xp)}</b><small>XP</small></span></div>`;
  }

  ED.v2data = {
    cases, sources, sinks, match, model, exampleLinks, ranks, carbonLevels, packages,
  };
  /* не затираем штаб: register/open уже могли появиться */
  const extras = { esc, fmt, stats, breakdown, ring, metersHtml };
  const hub = ED.v2;
  if (hub && (hub.register || hub.open || hub.ready)) Object.assign(hub, extras);
  else {
    ED.v2 = Object.assign(hub || {}, extras, {
      state,
      save() { try { if (ED.store) ED.store.save(); } catch (e) { /* играем без диска */ } },
    });
  }
})(window.ED = window.ED || {});
