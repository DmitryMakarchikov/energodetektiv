/* Прототип · полевое досье: углеродный светофор и три лампы на один свет */
(function (ED) {
  const { el } = ED.u;

  function kicker() {
    if (ED.v2) ED.v2._kicker = 'ЭС-02 · Светофор · ПРОТОТИП';
  }
  const LAMPS = [
    { id: 'inc', name: 'Накаливания', w: 60 },
    { id: 'cfl', name: 'КЛЛ', w: 15 },
    { id: 'led', name: 'LED', w: 9 },
  ];
  const ORDER = ['green', 'amber', 'red'];

  function level() {
    const h = new Date().getHours();
    if (h >= 17 && h < 21) return 'red';
    if (h >= 7 && h < 17) return 'amber';
    return 'green';
  }

  function info(id) {
    const table = (ED.v2data && ED.v2data.carbonLevels) || {
      green: { g: 180, title: 'Низкая', text: 'Хороший час для зарядки и стирки.' },
      amber: { g: 340, title: 'Средняя', text: 'Крупную нагрузку лучше не добавлять без нужды.' },
      red: { g: 520, title: 'Пик', text: 'Сеть грязнее обычного — отложи то, что может подождать.' },
    };
    return table[id] || table.amber;
  }

  function kwh(w, hours) { return w * hours * 365 / 1000; }

  function open() {
    kicker();
    const s = ED.v2.state();
    if (!s.carbon || typeof s.carbon !== 'object') s.carbon = { band: level(), hours: 4 };
    const band = ORDER.includes(s.carbon.band) ? s.carbon.band : level();
    s.carbon.band = band;
    const meta = info(band);
    const hours = Number(s.carbon.hours) || 4;
    const g = Number(meta.g) || 340;
    const rows = LAMPS.map((l) => {
      const year = kwh(l.w, hours);
      const kg = year * g / 1000;
      const w = Math.max(8, Math.round((l.w / 60) * 100));
      return `<div class="v2-bar"><span>${l.name}</span><i><b style="--w:${w}%"></b></i><em>${year.toFixed(0)} кВт·ч · ${kg.toFixed(1).replace('.', ',')} кг</em></div>`;
    }).join('');
    const mood = band === 'red' ? 'worried' : 'happy';
    ED.v2.openShell('Углеродный светофор', `
      <p class="v2-kicker">Кибер-роща · полевое досье · учебный час сети</p>
      <div class="v2-layout">
        <div class="v2-panel">
          <h3>Час сети</h3>
          <div class="v2-lights" data-on="${band}" aria-hidden="true"><i></i><i></i><i></i></div>
          <p class="v2-lead">${meta.title}. ${meta.text}</p>
          <div class="v2-stat"><span>Зелёный</span><b>ночь, провал</b></div>
          <div class="v2-stat"><span>Жёлтый</span><b>день 7–17</b></div>
          <div class="v2-stat"><span class="heat">Красный</span><b class="heat">пик 17–21</b></div>
          <p class="v2-note">На часах устройства ${new Date().getHours()}:00. Кнопка «Другой час» листает учебные режимы — не датчик энергосистемы.</p>
          <div class="v2-iskra">${ED.art.iskraFace(mood)}<p>Искра: один и тот же киловатт-час в красный час тяжелее для климата. Лампу всё равно бери по люменам: LED на 9 Вт светит как накал на 60.</p></div>
        </div>
        <div class="v2-panel">
          <h3>Три лампы на один свет · ${hours} ч/день</h3>
          <input class="v2-range" id="carb-hours" type="range" min="1" max="10" step="1" value="${hours}" aria-label="Часов света в день">
          <div class="v2-bars" style="margin-top:12px">${rows}</div>
          <p class="v2-formula">кВт·ч/год = Вт × часы × 365 / 1000. кг = кВт·ч × ${g} г / 1000. Коэффициент часа — учебный.</p>
        </div>
      </div>`, {
      foot: [
        el('button', { type: 'button', class: 'btn', text: 'Другой час', onclick: () => { s.carbon.band = ORDER[(ORDER.indexOf(s.carbon.band) + 1) % 3]; ED.v2.save(); open(); } }),
        el('button', { type: 'button', class: 'btn btn-primary', text: 'В журнал', onclick: () => {
          const prev = Number((ED.store.v2 && ED.store.v2.module('carbon').awardedXp) || 0);
          if (!prev && ED.v2.addXp) ED.v2.addXp(80, 'Светофор сети');
          if (ED.store.v2) ED.store.v2.patchModule('carbon', { awardedXp: Math.max(prev, 80), status: 'done' });
          else if (prev) ED.ui.toast('Уже в журнале', { ico: 'check' });
          ED.v2.closeShell();
        } }),
      ],
    });
    const slider = document.getElementById('carb-hours');
    if (slider) {
      slider.addEventListener('input', () => {
        s.carbon.hours = +slider.value;
        ED.v2.save();
        open();
      });
    }
  }

  if (ED.v2 && ED.v2.register) ED.v2.register('carbon', { id: 'carbon', open });
})(window.ED);
