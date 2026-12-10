/* проверка улик: сканер против контекста, вердикт, XP и точность */
(function (ED) {
  const GAIN_OK = 30;
  const GAIN_TRY = 8;
  let cursor = null;

  function face(ok) {
    try {
      return ED.art && ED.art.iskra ? ED.art.iskra(ok ? 'happy' : 'worried') : '';
    } catch (e) {
      return '';
    }
  }

  function chart(c) {
    const values = c.chart;
    const w = 340;
    const h = 92;
    const gap = 3;
    const bw = (w - gap * (values.length - 1)) / values.length;
    const warn = c.chartTone === 'warn';
    const bars = values.map((v, i) => {
      const bh = Math.max(3, v * 62);
      const x = i * (bw + gap);
      const y = 68 - bh;
      const fill = warn ? '#FF9F43' : '#7CFF9A';
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(2, bw).toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${fill}" opacity="${(0.35 + v * 0.65).toFixed(2)}"/>`;
    }).join('');
    return `<svg class="v-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escAttr(c.chartLabel)}">
      <line x1="0" y1="68" x2="${w}" y2="68" stroke="rgba(155,181,166,.35)" stroke-width="1"/>
      ${bars}
      <text x="0" y="86">${escText(c.chartLabel)}</text>
    </svg>`;
  }

  function escText(s) {
    return ED.v2.esc(s);
  }
  function escAttr(s) {
    return ED.v2.esc(s);
  }

  function scene(c) {
    const id = `vs-${c.id}`;
    if (c.scene === 'fridge' || c.scene === 'fridge-rad') {
      const rad = c.scene === 'fridge-rad';
      return `<svg viewBox="0 0 360 230" aria-hidden="true">
        <defs>
          <radialGradient id="${id}-heat" cx="58%" cy="78%" r="48%">
            <stop offset="0" stop-color="#fff4e5"/>
            <stop offset=".28" stop-color="#FF9F43"/>
            <stop offset=".62" stop-color="#c43b6e" stop-opacity=".75"/>
            <stop offset="1" stop-color="#140818" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="${id}-body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="${rad ? '#ffd0a4' : '#d9fff2'}"/>
            <stop offset="1" stop-color="${rad ? '#c4552a' : '#2a6d86'}"/>
          </linearGradient>
          <linearGradient id="${id}-rad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#7a2a22"/>
            <stop offset="1" stop-color="#ffb15a"/>
          </linearGradient>
        </defs>
        <rect width="360" height="230" fill="#100816"/>
        <rect x="0" y="0" width="360" height="230" fill="url(#${id}-heat)" opacity="${rad ? '1' : '.85'}"/>
        <rect x="118" y="28" width="112" height="176" rx="12" fill="url(#${id}-body)"/>
        <rect x="128" y="40" width="92" height="78" rx="6" fill="#0c1a14" opacity=".35"/>
        <rect x="128" y="126" width="92" height="64" rx="6" fill="#0c1a14" opacity=".28"/>
        <rect x="214" y="36" width="6" height="160" rx="3" fill="#fff" opacity=".25"/>
        <circle cx="176" cy="176" r="${rad ? 46 : 28}" fill="#FF9F43" opacity="${rad ? '.55' : '.8'}"/>
        <text x="176" y="180" text-anchor="middle" fill="#1a0c06" font-size="16" font-weight="700">${rad ? '52°' : '41°'}</text>
        ${rad ? `<g>
          <rect x="246" y="48" width="28" height="140" rx="6" fill="url(#${id}-rad)"/>
          <path d="M252 62 h16 M252 78 h16 M252 94 h16 M252 110 h16 M252 126 h16 M252 142 h16 M252 158 h16" stroke="#ffd7a8" stroke-width="2"/>
          <text x="286" y="40" fill="#FF9F43" font-size="12">батарея</text>
        </g>` : `<text x="24" y="36" fill="#7CFF9A" font-size="12" letter-spacing="1">ЭС-01 · ТЕПЛО</text>`}
      </svg>`;
    }
    if (c.scene === 'server') {
      return `<svg viewBox="0 0 360 230" aria-hidden="true">
        <rect width="360" height="230" fill="#07140f"/>
        <text x="20" y="32" fill="#7CFF9A" font-size="12" letter-spacing="1">ЭС-01 · ЭЛЕКТРО</text>
        <g>
          ${[0, 1].map((rack) => {
            const x = 78 + rack * 110;
            const leds = Array.from({ length: 8 }, (_, i) => `<circle cx="${x + 18 + (i % 4) * 16}" cy="${78 + Math.floor(i / 4) * 28}" r="3.5" fill="#7CFF9A"/>`).join('');
            return `<rect x="${x}" y="52" width="92" height="140" rx="8" fill="#12261c" stroke="rgba(124,255,154,.45)"/>
              <rect x="${x + 8}" y="64" width="76" height="48" rx="4" fill="#0C1A14"/>
              ${leds}
              <rect x="${x + 8}" y="150" width="76" height="28" rx="4" fill="#0C1A14"/>
              <circle cx="${x + 22}" cy="164" r="4" fill="#7CFF9A"/>
              <text x="${x + 34}" y="168" fill="#9bb5a6" font-size="11">180 Вт</text>`;
          }).join('')}
        </g>
        <text x="250" y="200" fill="#7CFF9A" font-size="13">линия ровная</text>
      </svg>`;
    }
    if (c.scene === 'tv') {
      return `<svg viewBox="0 0 360 230" aria-hidden="true">
        <rect width="360" height="230" fill="#07110e"/>
        <text x="20" y="32" fill="#FF9F43" font-size="12" letter-spacing="1">ЭС-01 · ЭЛЕКТРО</text>
        <rect x="78" y="58" width="200" height="118" rx="10" fill="#050807" stroke="#FF9F43" stroke-opacity=".7"/>
        <rect x="92" y="70" width="172" height="86" fill="#0a1210"/>
        <circle cx="168" cy="168" r="4" fill="#ff4d6a"/>
        <text x="180" y="172" fill="#FF9F43" font-size="13">9 Вт · экран чёрный</text>
        <rect x="156" y="176" width="48" height="8" rx="2" fill="#1c2a24"/>
        <path d="M40 190 H320" stroke="rgba(255,159,67,.35)" stroke-dasharray="4 6"/>
      </svg>`;
    }
    if (c.scene === 'aqua') {
      return `<svg viewBox="0 0 360 230" aria-hidden="true">
        <defs>
          <linearGradient id="${id}-w" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#8ee7ff"/>
            <stop offset="1" stop-color="#146b86"/>
          </linearGradient>
        </defs>
        <rect width="360" height="230" fill="#07140f"/>
        <text x="20" y="32" fill="#7CFF9A" font-size="12" letter-spacing="1">ЭС-01 · ЭЛЕКТРО</text>
        <rect x="96" y="48" width="168" height="140" rx="8" fill="#12343a" stroke="rgba(124,255,154,.4)"/>
        <rect x="106" y="70" width="148" height="108" fill="url(#${id}-w)"/>
        <ellipse cx="150" cy="120" rx="16" ry="8" fill="#ffd36a"/>
        <ellipse cx="196" cy="146" rx="12" ry="6" fill="#7CFF9A"/>
        <rect x="118" y="158" width="70" height="8" rx="3" fill="#FF9F43"/>
        <text x="196" y="166" fill="#1a1208" font-size="11">25°</text>
        <text x="104" y="64" fill="#d9fff2" font-size="12">импульсы 80 Вт</text>
      </svg>`;
    }
    return `<svg viewBox="0 0 360 230" aria-hidden="true">
      <defs>
        <linearGradient id="${id}-plume" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#fff1df"/>
          <stop offset=".4" stop-color="#FF9F43"/>
          <stop offset="1" stop-color="#FF9F43" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="360" height="230" fill="#102033"/>
      <rect x="0" y="150" width="360" height="80" fill="#0C1A14"/>
      <text x="20" y="32" fill="#FF9F43" font-size="12" letter-spacing="1">ЭС-01 · ТЕПЛО · −7°</text>
      <rect x="70" y="48" width="150" height="130" fill="#1a3328"/>
      <rect x="86" y="64" width="48" height="36" fill="#16324a"/>
      <rect x="148" y="64" width="48" height="36" fill="#16324a"/>
      <rect x="118" y="108" width="46" height="70" fill="#07140f"/>
      <path d="M164 112 H300 L280 168 H150 Z" fill="url(#${id}-plume)" opacity=".9"/>
      <text x="214" y="146" fill="#1a0e06" font-size="14" font-weight="700">+18°</text>
      <text x="78" y="206" fill="#9bb5a6" font-size="12">завеса выключена</text>
    </svg>`;
  }

  function ensureCursor() {
    const n = ED.v2data.cases.length;
    if (cursor == null || cursor < 0 || cursor >= n) {
      const answers = ED.v2.state().verdict.answers;
      const idx = ED.v2data.cases.findIndex((c) => !answers[c.id]);
      cursor = idx === -1 ? 0 : idx;
    }
  }

  function render(opts = {}) {
    ensureCursor();
    const c = ED.v2data.cases[cursor];
    const answers = ED.v2.state().verdict.answers;
    const picked = answers[c.id] || '';
    const locked = !!picked;
    const ok = locked && picked === c.answer;
    const head = document.getElementById('v-head-stats');
    if (head) head.innerHTML = ED.v2.metersHtml();

    const rail = document.getElementById('v-rail');
    if (rail) {
      rail.innerHTML = ED.v2data.cases.map((item, i) => {
        const choice = answers[item.id];
        const good = choice && choice === item.answer;
        const cls = [
          i === cursor ? 'is-now' : '',
          choice ? (good ? 'is-ok' : 'is-bad') : '',
        ].filter(Boolean).join(' ');
        const mark = !choice ? '···' : (good ? 'верно' : 'мимо');
        return `<li><button type="button" data-vcase="${i}" class="${cls}"><b>0${i + 1}</b><small>${escText(item.short)}</small><em>${mark}</em></button></li>`;
      }).join('');
    }

    const stage = document.getElementById('v-stage');
    if (!stage) return;
    const btn = (kind, label, hint) => {
      const classes = ['v-choice', kind === 'real' ? 'v-choice-real' : 'v-choice-false'];
      if (locked && c.answer === kind) classes.push('is-correct');
      if (locked && picked === kind && c.answer !== kind) classes.push('is-wrong');
      return `<button type="button" class="${classes.join(' ')}" data-choice="${kind}" ${locked ? 'disabled' : ''}>
        <b>${label}</b><small>${hint}</small>
      </button>`;
    };

    let feedback = '';
    if (locked) {
      const text = ok ? c.iskraOk : c.iskraBad;
      const gain = ok ? GAIN_OK : GAIN_TRY;
      feedback = `<div class="v-feedback ${ok ? 'is-ok' : 'is-bad'}" id="v-feedback" role="status">
        <div class="v-face">${face(ok)}</div>
        <div>
          <p class="kicker">${ok ? 'Искра · верно' : 'Искра · мимо'}</p>
          <p>${escText(text)}</p>
        </div>
        <div class="v-feedback-side">
          <b class="v-xp">${ok ? '+' : '+'}${gain} XP</b>
          <button type="button" class="btn btn-sm btn-primary" data-vnext>Дальше</button>
        </div>
      </div>`;
    }

    const st = ED.v2.stats();
    const done = st.total === ED.v2data.cases.length;
    let summary = '';
    if (done) {
      const pct = Math.round((st.pct || 0) * 100);
      const comment = pct >= 85
        ? 'Глаз уже отличает работу прибора от потери.'
        : pct >= 60
          ? 'Середина пути: смотри на паузы и на то, кому эта энергия нужна.'
          : 'Пока сканер ведёт тебя за цвет. Ответ почти всегда в контексте справа.';
      summary = `<aside class="v-summary">
        <p class="kicker">Все улики проверены</p>
        <p><b>${st.correct} из ${st.total}</b> · точность ${pct}% · ${ED.v2.fmt(st.xp)} XP</p>
        <p>${comment}</p>
        <button type="button" class="btn btn-sm" data-vretry>Пройти ещё раз</button>
      </aside>`;
    }

    const mode = c.scanMode === 'thermal' ? 'Тепло' : 'Электро';
    stage.innerHTML = `
      <div class="v-split-captions">
        <span>Что кричит сканер</span>
        <i>≠</i>
        <span>Что происходит на самом деле</span>
      </div>
      <div class="v-split">
        <article class="v-pane v-pane-scan">
          <header>
            <span class="v-live"><i></i> ЭС-01</span>
            <b>${mode}</b>
            <span>${escText(c.place)}</span>
          </header>
          <div class="v-scope ${c.scanMode === 'thermal' ? 'is-thermal' : 'is-electric'}">
            ${scene(c)}
            <i class="v-scanline"></i>
            <i class="v-br tl"></i><i class="v-br tr"></i><i class="v-br bl"></i><i class="v-br br"></i>
          </div>
          <dl class="v-reads">${c.readouts.map(([k, val]) => `<div><dt>${escText(k)}</dt><dd>${escText(val)}</dd></div>`).join('')}</dl>
          <p class="v-alarm">${escText(c.alarm)}</p>
        </article>
        <article class="v-pane v-pane-real">
          <header>
            <span class="v-live is-calm"><i></i> Контекст</span>
            <b>${escText(c.short)}</b>
            <span>улика ${cursor + 1} / ${ED.v2data.cases.length}</span>
          </header>
          <h3>${escText(c.contextTitle)}</h3>
          <p class="v-lead">${escText(c.contextLead)}</p>
          ${chart(c)}
          <ul class="v-facts">${c.facts.map(([k, val]) => `<li><b>${escText(k)}</b><span>${escText(val)}</span></li>`).join('')}</ul>
        </article>
      </div>
      <h3 class="v-case-title">${escText(c.title)}</h3>
      <p class="v-ask">${locked ? 'Вердикт принят. Можно листать улики стрелками.' : 'Сравни две половины. Клавиши <kbd>1</kbd> — потеря, <kbd>2</kbd> — ложная тревога.'}</p>
      <div class="v-actions">
        ${btn('real', 'Настоящая потеря', 'энергия уходит зря')}
        ${btn('false', 'Ложная тревога', 'прибор работает по делу')}
      </div>
      ${feedback}
      ${summary}`;

    if (opts.announce) {
      const text = ok ? c.iskraOk : c.iskraBad;
      try { ED.ui.speak(text); } catch (e) { /* без голоса */ }
      const fb = document.getElementById('v-feedback');
      if (fb) {
        const reduce = document.documentElement.classList.contains('reduce-motion');
        fb.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
      }
    }
  }

  function choose(choice) {
    if (choice !== 'real' && choice !== 'false') return;
    ensureCursor();
    const c = ED.v2data.cases[cursor];
    const s = ED.v2.state();
    if (s.verdict.answers[c.id]) return;
    const good = choice === c.answer;
    s.verdict.answers[c.id] = choice;
    const gain = good ? GAIN_OK : GAIN_TRY;
    if (ED.v2.addXp) ED.v2.addXp(gain);
    else {
      s.xp = Math.max(0, (Number(s.xp) || 0) + gain);
      ED.v2.save();
    }
    try { ED.sound.play(good ? 'good' : 'bad'); } catch (e) { /* тишина */ }
    render({ announce: true });
  }

  function step(dir) {
    ensureCursor();
    const n = ED.v2data.cases.length;
    cursor = (cursor + dir + n) % n;
    try { ED.ui.hush(); } catch (e) { /* нет озвучки */ }
    render();
    cueCase();
  }

  function verdictAward(answers) {
    let n = 0;
    const cases = (ED.v2data && ED.v2data.cases) || [];
    Object.entries(answers || {}).forEach(([id, choice]) => {
      const c = cases.find((x) => x.id === id);
      if (!c) return;
      n += choice === c.answer ? GAIN_OK : GAIN_TRY;
    });
    return n;
  }

  async function retry() {
    let ok = true;
    try {
      ok = await ED.ui.confirm('Пройти проверку заново?', 'Вердикты и XP за них на этом детективе сбросятся. Схема симбиоза останется.');
    } catch (e) { ok = true; }
    if (!ok) return;
    const s = ED.v2.state();
    const spent = verdictAward(s.verdict.answers);
    s.verdict.answers = {};
    cursor = 0;
    if (ED.v2.addXp) ED.v2.addXp(-spent);
    else {
      s.xp = Math.max(0, (Number(s.xp) || 0) - spent);
      ED.v2.save();
    }
    try { ED.ui.hush(); } catch (e) { /* нет */ }
    render();
    cueCase();
  }

  function cueCase() {
    try { ED.ui.speak('Не торопись. Сверь сканер с контекстом.'); } catch (e) { /* без голоса */ }
  }

  function bind() {
    const root = document.getElementById('screen-verdict');
    if (!root || root.dataset.bound) return;
    root.dataset.bound = '1';
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-vretry]')) { retry(); return; }
      if (e.target.closest('[data-vnext]')) { step(1); return; }
      const railBtn = e.target.closest('[data-vcase]');
      if (railBtn) {
        cursor = Number(railBtn.dataset.vcase);
        try { ED.ui.hush(); } catch (err) { /* нет */ }
        render();
        cueCase();
        return;
      }
      const choice = e.target.closest('[data-choice]');
      if (choice && !choice.disabled) choose(choice.dataset.choice);
    });
    document.addEventListener('keydown', (e) => {
      if (!ED.ui || ED.ui.current !== 'verdict') return;
      if (ED.ui.anyDialog && ED.ui.anyDialog()) return;
      if (e.target.closest && e.target.closest('input, textarea')) return;
      if (e.key === '1') { e.preventDefault(); choose('real'); }
      if (e.key === '2') { e.preventDefault(); choose('false'); }
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
  }

  ED.v2verdict = {
    bind,
    refresh() { render(); },
  };

  if (document.getElementById('screen-verdict')) bind();
  if (ED.v2 && ED.v2.register) {
    ED.v2.register('verdict', {
      open() {
        const dlg = document.getElementById('dlg-v2');
        if (dlg && dlg.open) { try { dlg.close(); } catch (e) { /* уже закрыт */ } }
        ED.ui.show('verdict');
        try { ED.ui.speak('Вынеси вердикт: настоящая потеря или ложная тревога?'); } catch (e) { /* без голоса */ }
      },
    });
  }
})(window.ED = window.ED || {});
