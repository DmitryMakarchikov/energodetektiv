/* Прототип · полевое досье: домовой щиток на учебный обрыв, лимит 800 Вт */
(function (ED) {
  const { el } = ED.u;

  function kicker() {
    if (ED.v2) ED.v2._kicker = 'ЭС-02 · Ивент · ПРОТОТИП';
  }
  const LIMIT = 800;
  const LOADS = [
    { id: 'heat', name: 'Насос отопления', w: 60, keep: true },
    { id: 'fridge', name: 'Холодильник', w: 120, keep: true },
    { id: 'link', name: 'Роутер и связь', w: 12, keep: true },
    { id: 'lamp', name: 'Дежурный свет', w: 9, keep: true },
    { id: 'pc', name: 'Игровой компьютер', w: 280, keep: false },
    { id: 'decor', name: 'Подсветка фасада', w: 180, keep: false },
    { id: 'wash', name: 'Стиральная', w: 2000, keep: false },
    { id: 'kettle', name: 'Чайник', w: 2000, keep: false },
  ];

  function bag() {
    const s = ED.v2.state();
    if (!s.storm || typeof s.storm !== 'object' || Array.isArray(s.storm)) s.storm = {};
    LOADS.forEach((l) => { if (typeof s.storm[l.id] !== 'boolean') s.storm[l.id] = true; });
    return s;
  }

  function sum(s) {
    return LOADS.reduce((n, l) => n + (s.storm[l.id] ? l.w : 0), 0);
  }

  function open() {
    kicker();
    const s = bag();
    const now = sum(s);
    const over = now > LIMIT;
    const rows = LOADS.map((l) => `<div class="v2-row ${s.storm[l.id] ? (l.keep ? 'is-on' : 'is-crit') : ''}"><div class="meta"><strong>${l.name}</strong><span>${l.w} Вт · ${l.keep ? 'лучше оставить' : 'можно отложить'}</span></div><button type="button" class="v2-toggle" aria-pressed="${s.storm[l.id] ? 'true' : 'false'}" aria-label="${l.name}" data-storm="${l.id}"></button></div>`).join('');
    const dropped = LOADS.filter((l) => l.keep && !s.storm[l.id]);
    const mood = over || dropped.length ? 'worried' : 'happy';
    ED.v2.openShell('Шторм в сети', `
      <div class="v2-storm">
        <p class="v2-kicker">Кибер-роща · полевое досье · учебный обрыв</p>
        <h3>Лимит дома ${LIMIT} Вт</h3>
        <p>Линия слабая. Оставь тепло, холод еды, связь и один свет. Чайник, стирка, подсветка и игра подождут — это не тревога спасателей.</p>
      </div>
      <div class="v2-layout" style="margin-top:12px">
        <div class="v2-panel">
          <h3>Щиток квартиры</h3>
          ${rows}
          <div class="v2-stat"><span>Сейчас на линии</span><b class="${over ? 'heat' : ''}">${now} Вт</b></div>
          <div class="v2-gauge-bar ${over ? 'heat' : ''}" style="--w:${Math.min(100, (now / LIMIT) * 100)}%"><i></i></div>
          <p class="v2-note">${dropped.length ? `Без ${dropped.map((l) => l.name.toLowerCase()).join(', ')} дом хуже переживает обрыв.` : (over ? 'Лимит ещё пробит — сними лишнее.' : 'Линия держит быт.')}</p>
          <p class="v2-formula">сумма включённых линий ≤ ${LIMIT} Вт; обязательные цепи не гасим.</p>
        </div>
        <div class="v2-panel">
          <h3>Приоритет рощи</h3>
          <div class="v2-stat"><span>Тепло и холод еды</span><b class="heat">первым</b></div>
          <div class="v2-stat"><span>Связь и насос</span><b>вторым</b></div>
          <div class="v2-stat"><span>Комфорт и standby</span><b>отложить</b></div>
          <div class="v2-iskra">${ED.art.iskraFace(mood)}<p>Искра: на учебной линии сначала держим жизнь дома, потом удобства. Полный протокол района — мороз, жара и обрыв — допишут в следующем канале.</p></div>
        </div>
      </div>`, {
      foot: [el('button', { type: 'button', class: 'btn btn-primary', text: 'Закрепить щиток', onclick: apply })],
    });
    document.querySelectorAll('#v2-mod-body [data-storm]').forEach((b) => {
      b.addEventListener('click', () => {
        s.storm[b.dataset.storm] = !s.storm[b.dataset.storm];
        ED.v2.save();
        try { ED.sound.play('click'); } catch (e) { /* тихо */ }
        open();
      });
    });
  }

  function apply() {
    const s = bag();
    const ok = sum(s) <= LIMIT && LOADS.every((l) => !l.keep || s.storm[l.id]);
    if (!ok) {
      ED.ui.toast(sum(s) > LIMIT ? 'Сними лишнее, лимит 800 Вт' : 'Насос, холодильник, связь и дежурный свет оставь', { ico: 'lock' });
      return;
    }
    const prev = Number((ED.store.v2 && ED.store.v2.module('storm').awardedXp) || 0);
    if (!prev && ED.v2.addXp) ED.v2.addXp(140, 'Щиток удержал шторм');
    if (ED.store.v2) ED.store.v2.patchModule('storm', { awardedXp: Math.max(prev, 140), status: 'done' });
    else if (prev) ED.ui.toast('Уже в журнале', { ico: 'check' });
    ED.v2.closeShell();
  }

  if (ED.v2 && ED.v2.register) ED.v2.register('storm', { id: 'storm', open });
})(window.ED);
