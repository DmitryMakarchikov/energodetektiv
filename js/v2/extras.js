/* Полевые протоколы лаборатории: светофор сети, шторм, микросеть, рейтинг.
   Вслух — только фразы из каталога Silero TTS (WAV). Подсказка на экране остаётся текстом, если файла нет. */
(function (ED) {
  const { el } = ED.u;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function kicker(tag) {
    if (ED.v2) ED.v2._kicker = `ЭС-02 · ${tag}`;
  }

  const heard = {};
  function cueOnce(key, text) {
    if (heard[key]) return;
    heard[key] = true;
    try { ED.ui.speak(text); } catch (e) { /* без голоса */ }
  }
  function cue(text) {
    try { ED.ui.speak(text); } catch (e) { /* без голоса */ }
  }

  function grant(id, xp, note, extra) {
    const prev = Number((ED.store.v2 && ED.store.v2.module(id).awardedXp) || 0);
    const next = Math.max(prev, Math.round(xp) || 0);
    const gain = next - prev;
    if (ED.store.v2) ED.store.v2.patchModule(id, Object.assign({ awardedXp: next, status: 'done', done: true }, extra || {}));
    if (gain && ED.v2.addXp) ED.v2.addXp(gain, note);
    else ED.ui.toast('Этот протокол уже в журнале', { ico: 'check' });
    return gain;
  }

  function grams(h) {
    const hour = ((h % 24) + 24) % 24;
    if (hour >= 11 && hour <= 15) return 140;
    if (hour >= 17 && hour <= 20) return 540;
    if (hour >= 7 && hour <= 9) return 400;
    if (hour >= 21 || hour <= 5) return 260;
    return 320;
  }

  const JOBS = [
    { id: 'wash', name: 'Стирка', hours: 2 },
    { id: 'ev', name: 'Зарядка', hours: 4 },
    { id: 'boiler', name: 'Бойлер', hours: 2 },
  ];

  function carbonBag() {
    const s = ED.v2.state();
    if (!s.carbonPlan || typeof s.carbonPlan !== 'object') s.carbonPlan = { wash: 18, ev: 19, boiler: 18 };
    JOBS.forEach((j) => {
      const n = Number(s.carbonPlan[j.id]);
      s.carbonPlan[j.id] = Number.isFinite(n) ? ((n % 24) + 24) % 24 : 12;
    });
    return s;
  }

  function carbonScore(plan) {
    let sum = 0;
    let n = 0;
    JOBS.forEach((j) => {
      for (let i = 0; i < j.hours; i += 1) {
        sum += grams(plan[j.id] + i);
        n += 1;
      }
    });
    return n ? Math.round(sum / n) : 0;
  }

  function hourBar(start, len) {
    let html = '';
    for (let h = 0; h < 24; h += 1) {
      const on = h >= start && h < start + len || (start + len > 24 && h < (start + len) % 24);
      const peak = h >= 17 && h < 21;
      html += `<i class="${on ? 'on' : ''}${peak ? ' peak' : ''}" title="${h}:00 · ${grams(h)} г"></i>`;
    }
    return `<div class="v2-hours" aria-hidden="true">${html}</div>`;
  }

  function openCarbon() {
    kicker('Светофор');
    const s = carbonBag();
    const avg = carbonScore(s.carbonPlan);
    const rows = JOBS.map((j) => {
      const start = s.carbonPlan[j.id];
      return `<div class="v2-row"><div class="meta"><strong>${esc(j.name)}</strong><span>${j.hours} ч · старт ${String(start).padStart(2, '0')}:00</span></div>
        <span class="v2-step"><button type="button" class="btn btn-sm" data-job="${j.id}" data-dir="-1" aria-label="Раньше">−</button><b>${String(start).padStart(2, '0')}</b><button type="button" class="btn btn-sm" data-job="${j.id}" data-dir="1" aria-label="Позже">+</button></span>
        </div>${hourBar(start, j.hours)}`;
    }).join('');
    const tone = avg <= 200 ? 'зелёный' : avg <= 320 ? 'жёлтый' : 'красный';
    const mood = avg > 320 ? 'worried' : 'happy';
    ED.v2.openShell('Углеродный светофор', `
      <p class="v2-kicker">Кибер-роща · полевое досье · сутки нагрузки</p>
      <div class="v2-layout">
        <div class="v2-panel">
          <h3>Учебная модель суток</h3>
          <p class="v2-lead">Днём в модели много солнца (около 140 г CO₂/кВт·ч). Вечер 17:00–21:00 — резерв, около 540 г. Ночь чище вечера, но грязнее полудня.</p>
          ${rows}
        </div>
        <div class="v2-panel">
          <h3>Средняя чистота</h3>
          <div class="v2-lights" data-on="${avg <= 200 ? 'green' : avg <= 320 ? 'amber' : 'red'}" aria-hidden="true"><i></i><i></i><i></i></div>
          <div class="v2-stat"><span>Граммы на кВт·ч</span><b class="${avg > 320 ? 'heat' : ''}">${avg}</b></div>
          <div class="v2-stat"><span>Светофор</span><b>${tone}</b></div>
          <div class="v2-gauge-bar${avg > 320 ? ' heat' : ''}" style="--w:${Math.min(100, Math.round(avg / 6))}%" ><i></i></div>
          <div class="v2-iskra">${ED.art.iskraFace(mood)}<p>Искра: это не датчик энергосистемы. Правило одно — гибкую нагрузку уводи с красного часа. Полуденное солнце в этой модели чище ночи.</p></div>
        </div>
      </div>`, {
      foot: [el('button', { type: 'button', class: 'btn btn-primary', text: 'Записать час', onclick: () => {
        const now = carbonScore(carbonBag().carbonPlan);
        const xp = Math.max(40, Math.round((560 - now) / 3));
        const gain = grant('carbon', now <= 220 ? xp : Math.round(xp * 0.4), 'Светофор сети', { grams: now });
        if (now > 220) ED.ui.toast('Ещё грязно: сдвинь старт ближе к 11–15', { ico: 'bolt' });
        else {
          ED.v2.closeShell();
          if (gain) cue('Сэкономленный ватт в зелёный час чище, чем тот же ватт в пик на мазуте.');
        }
      } })],
    });
    cueOnce('carbon', 'Сэкономленный ватт в зелёный час чище, чем тот же ватт в пик на мазуте.');
    document.querySelectorAll('#v2-mod-body [data-job]').forEach((b) => {
      b.addEventListener('click', () => {
        const plan = carbonBag().carbonPlan;
        plan[b.dataset.job] = (plan[b.dataset.job] + Number(b.dataset.dir) + 24) % 24;
        ED.v2.save();
        try { ED.sound.play('click'); } catch (e) { /* тихо */ }
        openCarbon();
      });
    });
  }

  const SCENES = [
    {
      id: 'frost',
      title: 'Мороз −28',
      budget: 100,
      text: 'ЛЭП на пределе. Тепло домов и больница важнее катка и подсветки.',
      loads: [
        { id: 'hosp', name: 'Больница', w: 36, crit: true },
        { id: 'heat', name: 'Тепло домов', w: 40, crit: true },
        { id: 'traffic', name: 'Светофоры', w: 8, crit: true },
        { id: 'school', name: 'Школа на полную', w: 22 },
        { id: 'facade', name: 'Подсветка фасадов', w: 15, waste: true },
        { id: 'rink', name: 'Каток', w: 20, waste: true },
      ],
    },
    {
      id: 'heat',
      title: 'Жара',
      budget: 90,
      text: 'Кондиционер палаты — да. Охлаждать весь торговый зал — нет.',
      loads: [
        { id: 'hosp', name: 'Больница', w: 36, crit: true },
        { id: 'ward', name: 'Охлаждение палат', w: 22, crit: true },
        { id: 'traffic', name: 'Светофоры', w: 8, crit: true },
        { id: 'mall', name: 'Торговый зал', w: 30, waste: true },
        { id: 'fountain', name: 'Фонтаны', w: 6, waste: true },
        { id: 'school', name: 'Школа', w: 18 },
      ],
    },
    {
      id: 'outage',
      title: 'Обрыв линии',
      budget: 55,
      text: 'Островной режим. Связь, медицина и холодильник аптеки. Остальное ждёт.',
      loads: [
        { id: 'hosp', name: 'Больница', w: 30, crit: true },
        { id: 'traffic', name: 'Светофоры', w: 8, crit: true },
        { id: 'pharmacy', name: 'Холодильник аптеки', w: 6, crit: true },
        { id: 'decor', name: 'Праздничная иллюминация', w: 12, waste: true },
        { id: 'ev', name: 'Зарядки', w: 15, waste: true },
        { id: 'bakery', name: 'Печи пекарни', w: 18 },
      ],
    },
  ];

  function stormBag() {
    const s = ED.v2.state();
    if (!s.stormOn || typeof s.stormOn !== 'object') s.stormOn = {};
    SCENES.forEach((sc) => {
      if (!s.stormOn[sc.id]) {
        s.stormOn[sc.id] = {};
        sc.loads.forEach((ld) => { s.stormOn[sc.id][ld.id] = true; });
      }
    });
    return s;
  }

  let stormId = 'frost';

  function stormOk(sc, on) {
    const used = sc.loads.reduce((n, ld) => n + (on[ld.id] ? ld.w : 0), 0);
    const crit = sc.loads.every((ld) => !ld.crit || on[ld.id]);
    const waste = sc.loads.every((ld) => !ld.waste || !on[ld.id]);
    return { used, crit, waste, pass: used <= sc.budget && crit && waste };
  }

  function openStorm() {
    kicker('Ивент');
    const s = stormBag();
    const sc = SCENES.find((x) => x.id === stormId) || SCENES[0];
    const on = s.stormOn[sc.id];
    const ev = stormOk(sc, on);
    const tabs = SCENES.map((x) => `<button type="button" class="btn btn-sm${x.id === sc.id ? ' btn-primary' : ''}" data-scene="${x.id}">${esc(x.title)}</button>`).join(' ');
    const rows = sc.loads.map((ld) => `<div class="v2-row ${on[ld.id] ? (ld.waste ? 'is-crit' : 'is-on') : ''}"><div class="meta"><strong>${esc(ld.name)}</strong><span>${ld.w} усл. ед.${ld.crit ? ' · держать' : ''}${ld.waste ? ' · можно отложить' : ''}</span></div><button type="button" class="v2-toggle" aria-pressed="${on[ld.id] ? 'true' : 'false'}" data-load="${ld.id}" aria-label="${esc(ld.name)}"></button></div>`).join('');
    const passed = SCENES.filter((x) => stormOk(x, s.stormOn[x.id]).pass).length;
    const mood = ev.pass ? 'happy' : 'worried';
    ED.v2.openShell('Шторм в сети', `
      <div class="v2-storm"><p class="v2-kicker">Кибер-роща · полевое досье · не тревога спасателей</p><h3>${esc(sc.title)}</h3><p>${esc(sc.text)}</p></div>
      <div class="v2-layout" style="margin-top:12px">
        <div class="v2-panel"><h3>Что оставить включённым</h3><div class="v2-step" style="margin-bottom:10px">${tabs}</div>${rows}</div>
        <div class="v2-panel">
          <h3>Бюджет ${sc.budget}</h3>
          <div class="v2-stat"><span>Сейчас</span><b class="${ev.used > sc.budget ? 'heat' : ''}">${ev.used}</b></div>
          <div class="v2-stat"><span>Жизненно важное</span><b>${ev.crit ? 'на месте' : 'выключено'}</b></div>
          <div class="v2-stat"><span>Лишнее</span><b class="${ev.waste ? '' : 'heat'}">${ev.waste ? 'погашено' : 'ещё горит'}</b></div>
          <div class="v2-gauge-bar${ev.used > sc.budget ? ' heat' : ''}" style="--w:${Math.min(100, Math.round((ev.used / sc.budget) * 100))}%" ><i></i></div>
          <div class="v2-stat"><span>Сценарии сданы</span><b>${passed}/3</b></div>
          <div class="v2-iskra">${ED.art.iskraFace(mood)}<p>Искра: сначала больница, тепло или холод для людей и светофоры. Подсветка и каток подождут.</p></div>
        </div>
      </div>`, {
      foot: [el('button', { type: 'button', class: 'btn btn-primary', text: 'Сдать сценарии', onclick: () => {
        const bag = stormBag();
        const n = SCENES.filter((x) => stormOk(x, bag.stormOn[x.id]).pass).length;
        if (!n) { ED.ui.toast('Ни один сценарий ещё не держит бюджет', { ico: 'lock' }); return; }
        const gain = grant('storm', n * 40, 'Штормовой протокол', { scenes: n });
        if (n < 3) ED.ui.toast(`Сдано ${n} из 3. Дожми остальные.`, { ico: 'bolt' });
        else ED.v2.closeShell();
        if (gain) cue('Да! Экономия не должна мешать безопасности.');
      } })],
    });
    cueOnce('storm', 'И помни: на улице нельзя экономить на безопасности. Светофоры и переходы должны светить всегда.');
    document.querySelectorAll('#v2-mod-body [data-scene]').forEach((b) => {
      b.addEventListener('click', () => { stormId = b.dataset.scene; openStorm(); });
    });
    document.querySelectorAll('#v2-mod-body [data-load]').forEach((b) => {
      b.addEventListener('click', () => {
        on[b.dataset.load] = !on[b.dataset.load];
        ED.v2.save();
        try { ED.sound.play('click'); } catch (e) { /* тихо */ }
        openStorm();
      });
    });
  }

  /* микросеть — только js/v2/microgrid.js; кнопки района открывают зарегистрированный модуль */
  function bindDistrict() {
    const map = [
      ['v-storm-open', 'storm'],
      ['v-carbon-open', 'carbon'],
      ['v-open-micro', 'microgrid'],
    ];
    map.forEach(([id, mod]) => {
      const b = document.getElementById(id);
      if (!b || b.dataset.xbound) return;
      b.dataset.xbound = '1';
      b.addEventListener('click', () => {
        try { ED.sound.play('click'); } catch (e) { /* тихо */ }
        if (ED.v2 && ED.v2.open) ED.v2.open(mod);
      });
    });
  }

  function ensureEntry() {
    /* одна игра: без входа в «Лабораторию 2.0».
       Кнопки «Назад» на уликах и симбиозе не трогаем — showLab ведёт их на арсенал карты. */
    document.getElementById('btn-lab')?.remove();
    document.getElementById('btn-lab-map')?.remove();
    document.querySelectorAll('[data-go="lab"]').forEach((n) => {
      if (n.closest('#screen-verdict, #screen-symbiosis')) return;
      n.remove();
    });
  }

  /* carbon/storm/microgrid/leaderboard — в своих файлах; не перерегистрируем */
  function bootExtras() { bindDistrict(); ensureEntry(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootExtras, { once: true });
  else bootExtras();
})(window.ED);
