/* Прототип · полевое досье: солнце, ветер и накопитель двора */
(function (ED) {
  const { el } = ED.u;
  const NIGHT = 12;

  function kicker() {
    if (ED.v2) ED.v2._kicker = 'ЭС-02 · Контур · ПРОТОТИП';
  }

  function bag() {
    const s = ED.v2.state();
    if (!s.micro || typeof s.micro !== 'object') s.micro = { kw: 4, kwh: 12 };
    s.micro.kw = Math.max(0, Math.min(12, Number(s.micro.kw) || 0));
    s.micro.kwh = Math.max(0, Math.min(20, Number(s.micro.kwh) || 0));
    return s;
  }

  function model(s) {
    const solar = s.micro.kw * 3.5;
    const cost = s.micro.kw * 4 + s.micro.kwh * 2;
    const stored = Math.min(s.micro.kwh, solar);
    const cover = Math.min(100, Math.round((stored / NIGHT) * 100));
    const ok = stored >= NIGHT && cost <= 40;
    return { solar, cost, stored, cover, ok };
  }

  function schema(s, m) {
    const r = 6 + s.micro.kwh / 4;
    return `<svg class="v2-svg" viewBox="0 0 640 280" role="img" aria-label="Схема микросети двора">
      <rect width="640" height="280" fill="#08140f"/>
      <path d="M40 200 H600" stroke="rgba(124,255,154,.25)" stroke-width="2"/>
      <path d="M120 200 V120" stroke="#7CFF9A" stroke-width="3"/>
      <path d="M90 120 H150 L120 78 Z" fill="none" stroke="#FF9F43" stroke-width="3"/>
      <circle cx="300" cy="86" r="26" fill="none" stroke="#FF9F43" stroke-width="3"/>
      <path d="M300 52 V120 M274 86 H326" stroke="#FF9F43" stroke-width="2"/>
      <circle cx="520" cy="160" r="${r}" fill="#12261c" stroke="#7CFF9A" stroke-width="3"/>
      <path d="M120 120 C 200 120, 230 86, 274 86" fill="none" stroke="#7CFF9A" stroke-width="2" stroke-dasharray="6 5"/>
      <path d="M326 110 C 380 140, 400 150, 475 160" fill="none" stroke="#FF9F43" stroke-width="2" stroke-dasharray="6 5"/>
      <text x="120" y="230" text-anchor="middle" fill="#9bb5a6" font-size="13">солнце ${s.micro.kw} кВт</text>
      <text x="300" y="230" text-anchor="middle" fill="#FF9F43" font-size="13">день ≈ ${m.solar.toFixed(0)} кВт·ч</text>
      <text x="520" y="230" text-anchor="middle" fill="#7CFF9A" font-size="13">батарея ${s.micro.kwh} кВт·ч</text>
    </svg>`;
  }

  function bind(root, s) {
    const refresh = () => {
      const m = model(s);
      const set = (id, text) => { const n = root.querySelector('#' + id); if (n) n.textContent = text; };
      set('mg-kw', `${s.micro.kw} кВт`);
      set('mg-kwh', `${s.micro.kwh} кВт·ч`);
      set('mg-cost', `${m.cost} / 40`);
      set('mg-cover', `автономия ${m.cover}%`);
      const fill = root.querySelector('#mg-fill');
      if (fill) fill.style.width = `${Math.min(100, s.micro.kwh * 5)}%`;
      const status = root.querySelector('#mg-status');
      if (status) {
        status.textContent = m.ok
          ? 'Ночь закрыта батареей, бюджет двора цел.'
          : 'Нужно 12 кВт·ч на вечер и бюджет ≤ 40.';
      }
      root.querySelector('#mg-cost-card')?.classList.toggle('is-wait', !m.ok);
      const bar = root.querySelector('.v2-gauge-bar');
      if (bar) {
        bar.style.setProperty('--w', `${m.cover}%`);
        bar.classList.toggle('heat', !m.ok);
      }
    };
    root.querySelector('#mg-kw-range')?.addEventListener('input', (e) => { s.micro.kw = +e.target.value; ED.v2.save(); refresh(); });
    root.querySelector('#mg-kwh-range')?.addEventListener('input', (e) => { s.micro.kwh = +e.target.value; ED.v2.save(); refresh(); });
  }

  function mount(root) {
    const s = bag();
    const m = model(s);
    root.innerHTML = `
      <p class="v2-kicker">Кибер-роща · карта · микросеть</p>
      <div class="v2-panel">
        ${schema(s, m)}
        <h3>Двор школы</h3>
        <div class="micro-grid">
          <article><span>Панели</span><b id="mg-kw">${s.micro.kw} кВт</b><small>цена 4 за кВт</small>
            <input class="v2-range" id="mg-kw-range" type="range" min="0" max="12" step="1" value="${s.micro.kw}" aria-label="Мощность панелей"></article>
          <article><span>Батарея</span><b id="mg-kwh">${s.micro.kwh} кВт·ч</b><small>цена 2 за кВт·ч</small>
            <input class="v2-range" id="mg-kwh-range" type="range" min="0" max="20" step="1" value="${s.micro.kwh}" aria-label="Ёмкость батареи">
            <i class="micro-fill" id="mg-fill" style="width:${Math.min(100, s.micro.kwh * 5)}%"></i></article>
          <article><span>Ночная нагрузка</span><b>${NIGHT} кВт·ч</b><small>свет, сервер, насос</small></article>
          <article class="${m.ok ? '' : 'is-wait'}" id="mg-cost-card"><span>Смета</span><b id="mg-cost">${m.cost} / 40</b><small id="mg-cover">автономия ${m.cover}%</small></article>
        </div>
        <p class="v2-note" id="mg-status">${m.ok ? 'Ночь закрыта батареей, бюджет двора цел.' : 'Нужно 12 кВт·ч на вечер и бюджет ≤ 40.'}</p>
        <div class="v2-iskra">${ED.art.iskraFace(m.ok ? 'happy' : 'worried')}<p>Искра: лишнюю дневную генерацию лучше складывать в накопитель, а не в пик.</p></div>
      </div>`;
    bind(root, s);
  }

  function open() {
    kicker();
    const s = bag();
    const m = model(s);
    ED.v2.openShell('Микросеть двора', `
      <p class="v2-kicker">Кибер-роща · полевое досье · песочница контура</p>
      <div class="v2-layout">
        ${schema(s, m)}
        <div class="v2-panel">
          <h3>Двор школы</h3>
          <p class="v2-lead">Подкрути панели и батарею. Ночь просит ${NIGHT} кВт·ч. Смета двора — не больше 40 условных единиц.</p>
          <div class="micro-grid">
            <article><span>Панели</span><b id="mg-kw">${s.micro.kw} кВт</b><small>цена 4 за кВт</small>
              <input class="v2-range" id="mg-kw-range" type="range" min="0" max="12" step="1" value="${s.micro.kw}" aria-label="Мощность панелей"></article>
            <article><span>Батарея</span><b id="mg-kwh">${s.micro.kwh} кВт·ч</b><small>цена 2 за кВт·ч</small>
              <input class="v2-range" id="mg-kwh-range" type="range" min="0" max="20" step="1" value="${s.micro.kwh}" aria-label="Ёмкость батареи">
              <i class="micro-fill" id="mg-fill" style="width:${Math.min(100, s.micro.kwh * 5)}%"></i></article>
            <article><span>Ночная нагрузка</span><b>${NIGHT} кВт·ч</b><small>свет, сервер, насос</small></article>
            <article class="${m.ok ? '' : 'is-wait'}" id="mg-cost-card"><span>Смета</span><b id="mg-cost">${m.cost} / 40</b><small id="mg-cover">автономия ${m.cover}%</small></article>
          </div>
          <div class="v2-gauge-bar${m.ok ? '' : ' heat'}" style="--w:${m.cover}%"><i></i></div>
          <p class="v2-note" id="mg-status">${m.ok ? 'Ночь закрыта батареей, бюджет двора цел.' : 'Нужно 12 кВт·ч на вечер и бюджет ≤ 40.'}</p>
          <div class="v2-iskra">${ED.art.iskraFace(m.ok ? 'happy' : 'worried')}<p>Искра: ветер и солнце на одной линии — каркас готов. Полный суточный симулятор допишут в канале микросети.</p></div>
          <p class="v2-formula">день ≈ кВт×3,5; в батарею попадает не больше её ёмкости.</p>
        </div>
      </div>`, {
      foot: [el('button', { type: 'button', class: 'btn btn-primary', text: 'Закрыть досье', onclick: () => ED.v2.closeShell() })],
    });
    const body = document.getElementById('v2-mod-body');
    if (body) bind(body, s);
  }

  function boot() {
    const body = document.querySelector('#dlg-micro .micro-body');
    if (body) mount(body);
    if (ED.v2 && ED.v2.register) ED.v2.register('microgrid', { id: 'microgrid', open });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})(window.ED);