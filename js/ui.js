/* интерфейс: экраны, модалки, искра, архив, чек-лист */
(function (ED) {
  const { $, $$, el, icon, fmt } = ED.u;
  const UI = { current: 'menu', prev: 'menu' };
  const store = () => ED.store.data;

  /* один раз на заход: только фраза, которая есть в plainToId */
  UI.voiceCue = (slot, text) => {
    if (!text || !store().settings.voice || !UI.canSpeak()) return;
    UI._voiceOnce = UI._voiceOnce || {};
    if (slot && UI._voiceOnce[slot]) return;
    if (slot) UI._voiceOnce[slot] = true;
    UI.speak(text);
  };

  /* экраны */
  UI.show = (name) => {
    const changed = UI.current !== name;
    if (changed) {
      UI.prev = UI.current;
      try { UI.hush(); } catch (e) { /* дорожки ещё нет */ }
    }
    UI.current = name;
    $$('.screen').forEach((s) => s.classList.toggle('is-active', s.id === `screen-${name}`));
    document.body.dataset.screen = name;
    $('#topbar-case').hidden = name !== 'game';
    if (name !== 'game') UI.iskra.hide();
    if (name === 'menu') {
      UI.updateMenu();
      UI.voiceCue('menu', 'Привет! Я Искра. Теперь я буду говорить вслух.');
    }
    window.scrollTo(0, 0);
    const h = $(`#screen-${name} h1, #screen-${name} h2`);
    if (h && name !== 'game') {
      h.setAttribute('tabindex', '-1');
      h.focus({ preventScroll: true });
    }
  };

  /* один модальный диалог за раз — иначе showModal() бросает InvalidStateError */
  UI.open = (id) => {
    const d = $(`#${id}`);
    if (!d) return;
    $$('dialog[open]').forEach((o) => {
      if (o !== d) { try { o.close(); } catch (e) { /* ignore */ } }
    });
    if (!d.open) {
      try { d.showModal(); } catch (e) { /* уже открыт / старый браузер */ }
    }
  };
  UI.close = (id) => { const d = $(`#${id}`); if (d && d.open) d.close(); };
  UI.anyDialog = () => $$('dialog').some((d) => d.open);

  /* уведомления */
  UI.toast = (text, { ico = 'check', type = '', ms = 3200 } = {}) => {
    /* уведомления в верхнем слое — чтобы их было видно и поверх открытого окна */
    const box = $('#toasts');
    if (box.showPopover) {
      try {
        const open = box.matches(':popover-open');
        if (open && UI.anyDialog()) box.hidePopover();
        if (!open || UI.anyDialog()) box.showPopover();
      } catch (e) { /* старый браузер — покажем как обычно */ }
    }
    const t = el('div', { class: `toast ${type}`, html: `${icon(ico)}<span></span>` });
    t.querySelector('span').textContent = text;
    $('#toasts').append(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, ms);
  };

  /* окно открылось сразу после уведомления («Новая улика» → записка, экономия → карточка):
     окно ложится в верхний слой последним и закрывает уведомление — поднимаем уведомления над ним */
  UI.raiseToasts = () => {
    const box = $('#toasts');
    if (!box.showPopover || !box.children.length) return;
    try {
      if (box.matches(':popover-open')) box.hidePopover();
      box.showPopover();
    } catch (e) { /* старый браузер — уведомления останутся как есть */ }
  };
  if (window.HTMLDialogElement) {
    const showModal = HTMLDialogElement.prototype.showModal;
    HTMLDialogElement.prototype.showModal = function (...args) {
      showModal.apply(this, args);
      UI.raiseToasts();
    };
  }

  /* осмотр предмета — короткая подпись над сценой */
  let inspectTimer = null;
  UI.inspect = (title, text) => {
    const box = $('#inspect');
    box.innerHTML = '<b></b> <span></span>';
    box.querySelector('b').textContent = title;
    box.querySelector('span').textContent = text;
    box.hidden = false;
    box.style.animation = 'none';
    void box.offsetWidth;
    box.style.animation = '';
    clearTimeout(inspectTimer);
    inspectTimer = setTimeout(() => { box.hidden = true; }, 5200);
  };
  UI.hideInspect = () => { $('#inspect').hidden = true; };

  /* защита от html в том, что вводит игрок */
  UI.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* озвучка Искры: предгенерированные neural MP3 (edge-tts), Web Speech — запасной путь. */
  UI.hasWebSpeech = () => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  UI.canSpeak = () => (ED.iskraTts?.hasNeural?.() || UI.hasWebSpeech());
  UI.voiceList = [];
  UI.refreshVoices = () => {
    if (!UI.hasWebSpeech()) return;
    try { UI.voiceList = window.speechSynthesis.getVoices(); } catch (e) { UI.voiceList = []; }
  };
  UI.pickIskraVoice = () => {
    const ru = UI.voiceList.filter((v) => /^ru/i.test(v.lang));
    if (!ru.length) return null;
    const rank = (v) => {
      const n = (v.name || '').toLowerCase();
      let s = 0;
      if (/neural|natural|online/.test(n)) s += 8;
      if (/google|microsoft/.test(n)) s += 4;
      if (/dmitri|pavel|svetlana/.test(n)) s += 3;
      if (v.localService) s += 1;
      if (/espeak|robot|synthetic/.test(n)) s -= 6;
      return s;
    };
    return ru.slice().sort((a, b) => rank(b) - rank(a))[0];
  };
  UI.speakWeb = (plain) => {
    if (!UI.hasWebSpeech() || !plain) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(plain);
      u.lang = 'ru-RU';
      const v = UI.pickIskraVoice();
      if (v) u.voice = v;
      u.rate = 0.96;
      u.pitch = 1;
      u.volume = 1;
      window.speechSynthesis.speak(u);
    } catch (e) { /* без голоса */ }
  };
  UI.speak = (text) => {
    if (!text || !store().settings.voice || !UI.canSpeak()) return;
    const plain = ED.iskraTts?.normalize ? ED.iskraTts.normalize(text) : String(text).replace(/[«»"„"]/g, '').trim();
    if (!plain) return;
    /* сначала глушим прошлую дорожку — иначе при рестарте/подсказке старый WAV продолжает играть */
    UI.hush();
    if (ED.iskraTts?.play?.(text)) return;
    /* при озвучке куратора Web Speech (=«старый» голос) не включаем */
    const eng = window.ISKRA_TTS_MANIFEST?.engine;
    if (eng === 'curator') return;
    UI.speakWeb(plain);
  };
  UI.hush = () => {
    try { ED.iskraTts?.stop?.(); } catch (e) { /* ничего */ }
    try { if (UI.hasWebSpeech()) window.speechSynthesis.cancel(); } catch (e) { /* ничего */ }
  };
  UI.toggleVoice = ({ sample = false } = {}) => {
    if (!UI.canSpeak()) return false;
    const s = store().settings;
    const wasOff = !s.voice;
    s.voice = !s.voice;
    ED.store.save();
    UI.applySettings();
    if (!s.voice) UI.hush();
    else if (sample) {
      UI.speak(wasOff
        ? 'Голос включён. Я Искра, помощник энергосканера эс-ноль один.'
        : 'Привет! Я Искра. Теперь я буду говорить вслух.');
      UI._voiceOnce = UI._voiceOnce || {};
      UI._voiceOnce.menu = true;
    }
    return s.voice;
  };

  /* искра говорит */
  UI.iskra = {
    lines: [],
    typing: null,
    done: null,
    say(lines, { onDone, actions = [], okLabel = 'Понятно' } = {}) {
      this.lines = [].concat(lines);
      this.done = onDone || null;
      this.actions = actions;
      this.okLabel = okLabel;
      $('#iskra').hidden = false;
      this.next();
    },
    next() {
      $$('#iskra-actions .extra').forEach((b) => b.remove());
      const text = this.lines.shift();
      if (text == null) { this.hide(); if (this.done) { const f = this.done; this.done = null; f(); } return; }
      const node = $('#iskra-text');
      const btn = $('#iskra-next');
      btn.textContent = this.lines.length ? 'Дальше' : this.okLabel;
      btn.classList.toggle('btn-primary', !!this.lines.length || !this.actions.length);
      /* дополнительные кнопки на последней реплике */
      if (!this.lines.length) {
        this.actions.forEach((a) => {
          const b = el('button', { type: 'button', class: 'btn btn-sm btn-primary extra', text: a.label });
          b.addEventListener('click', () => { this.done = null; this.hide(); a.onClick(); });
          btn.before(b);
        });
      }
      clearInterval(this.typing);
      UI.speak(text);
      if (document.documentElement.classList.contains('reduce-motion')) { node.textContent = text; this.typing = null; return; }
      let i = 0;
      node.textContent = '';
      this.full = text;
      this.typing = setInterval(() => {
        i += 2;
        node.textContent = text.slice(0, i);
        if (i % 6 === 0) ED.sound.play('type');
        if (i >= text.length) { clearInterval(this.typing); this.typing = null; }
      }, 22);
    },
    click() {
      /* «Дальше» всегда глушит текущую дорожку — иначе WAV доигрывает поверх текста */
      UI.hush();
      if (this.typing) { clearInterval(this.typing); this.typing = null; $('#iskra-text').textContent = this.full; return; }
      this.next();
    },
    hide() {
      clearInterval(this.typing);
      this.typing = null;
      $('#iskra').hidden = true;
      $('#iskra').classList.remove('at-top');
      UI.hush();
    },
  };

  /* экономия для карточки */
  UI.savingLine = (factId, saving) => {
    const f = ED.facts[factId];
    if (!saving || !f.assume) return '';
    const unit = saving.type === 'heat' ? 'кВт·ч тепла за отопительный сезон' : 'кВт·ч электроэнергии в год';
    return `Экономия: ≈ ${fmt(saving.value)} ${unit}. Допущения: ${f.assume}.`;
  };

  UI.defaultSaving = (factId) => {
    for (const c of Object.values(ED.cases)) {
      const o = (c.objects || []).find((x) => x.fact === factId && x.saving);
      if (o) return o.saving;
    }
    return null;
  };

  /* карточка знаний */
  UI.showCard = (factId, { saving = null, isNew = false } = {}) => new Promise((res) => {
    const f = ED.facts[factId];
    const cat = ED.categories.find((c) => c.id === f.cat);
    $('#kcard').classList.toggle('is-secret', !!f.secret);
    $('#card-cat').textContent = `${f.secret ? 'Секретная карточка' : cat.name}${isNew ? ' · новое открытие' : ''}`;
    $('#card-title').textContent = f.title;
    $('#card-text').textContent = f.text;
    $('#card-tip').textContent = f.tip;
    $('#card-save').textContent = UI.savingLine(factId, saving);
    const dlg = $('#dlg-card');
    dlg.addEventListener('close', () => res(), { once: true });
    ED.sound.play('card');
    UI.open('dlg-card');
  });

  /* улика */
  UI.showClue = (title, text) => new Promise((res) => {
    $('#clue-title').textContent = title;
    $('#clue-text').textContent = text;
    const dlg = $('#dlg-clue');
    dlg.addEventListener('close', () => res(), { once: true });
    UI.open('dlg-clue');
  });

  /* подтверждение */
  UI.confirm = (title, text) => new Promise((res) => {
    $('#cf-title').textContent = title;
    $('#cf-text').textContent = text;
    const dlg = $('#dlg-confirm');
    let ok = false;
    $('#cf-ok').onclick = () => { ok = true; dlg.close(); };
    dlg.addEventListener('close', () => res(ok), { once: true });
    UI.open('dlg-confirm');
  });

  /* меню */
  UI.updateMenu = () => {
    const run = store().run;
    const btn = $('#btn-continue');
    btn.hidden = !run;
    if (run) btn.textContent = `Продолжить: дело №${ED.cases[run.caseId].num}`;
    $('#profile-name').textContent = store().settings.name || 'без имени';
  };

  /* детективы этого компьютера — локальная база профилей */
  UI.openProfiles = () => {
    const list = ED.store.profiles.list();
    $('#pf-list').innerHTML = list.map((p) => {
      const d = p.data;
      const done = ED.caseOrder.filter((id) => (d.cases[id] || {}).done).length;
      const stars = ED.caseOrder.reduce((a, id) => a + ((d.cases[id] || {}).stars || 0), 0);
      const ev = ED.eventOrder.filter((id) => (d.events || {})[id] && d.events[id].done).length;
      const q = d.quiz || {};
      const test = q.pre || q.post ? `тест ${q.pre ? q.pre.score : '—'} → ${q.post ? q.post.score : '—'}` : 'тест не пройден';
      return `<li class="pf-item${p.current ? ' is-current' : ''}">
          <span class="pf-ava" aria-hidden="true"></span>
          <div class="pf-info"><b></b><small>Дела ${done}/3 · ★ ${stars}/9 · акции ${ev}/3 · ${test}</small></div>
          ${p.current ? '<span class="pf-now">играет сейчас</span>' : `<button type="button" class="btn btn-sm btn-primary" data-pf-play="${p.id}">Играть</button><button type="button" class="icon-btn" data-pf-del="${p.id}">${icon('close')}</button>`}
        </li>`;
    }).join('');
    $$('#pf-list .pf-item').forEach((li, i) => {
      const name = list[i].name || 'Без имени';
      li.querySelector('.pf-info b').textContent = name;
      li.querySelector('.pf-ava').textContent = name.charAt(0).toUpperCase();
      const del = li.querySelector('[data-pf-del]');
      if (del) del.setAttribute('aria-label', `Удалить профиль: ${name}`);
    });
    $('#pf-name').value = '';
    UI.open('dlg-profiles');
  };

  /* карта */
  /* дела открываются по порядку: квартира → колледж → город */
  const PREV = { college: 'apartment', city: 'college' };
  UI.isLocked = (id) => {
    const prev = PREV[id];
    if (!prev || store().settings.demo) return false;
    return !(store().cases[prev] && store().cases[prev].done);
  };
  UI.prevNum = (id) => (PREV[id] ? ED.cases[PREV[id]].num : '');

  /* все три дела раскрыты? */
  UI.allDone = () => ED.caseOrder.every((id) => store().cases[id] && store().cases[id].done);

  const MAP_LAYERS = ['scan', 'heat', 'eco'];
  UI.setMapLayer = (layer) => {
    const name = MAP_LAYERS.includes(layer) ? layer : 'scan';
    const mapEl = $('#map');
    if (mapEl) {
      mapEl.dataset.layer = name;
      mapEl.classList.remove('is-scan', 'is-heat', 'is-eco');
      mapEl.classList.add(`is-${name}`);
    }
    document.querySelectorAll('.map-layers [data-layer]').forEach((b) => {
      const on = b.dataset.layer === name;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  };

  UI.renderMap = () => {
    const list = ED.caseOrder.map((id) => {
      const c = ED.cases[id];
      const res = store().cases[id] || {};
      return { id, num: c.num, title: c.title, locked: UI.isLocked(id), done: !!res.done, stars: res.stars || 0 };
    });
    const doneN = list.filter((c) => c.done).length;
    const eco = Math.round((doneN / Math.max(1, list.length)) * 100);
    const ecoEl = $('#map-eco');
    const ecoBar = $('#map-eco-bar');
    const ecoNote = $('#map-eco-note');
    if (ecoEl) ecoEl.textContent = `${eco}%`;
    if (ecoBar) ecoBar.style.setProperty('--p', `${Math.max(0, Math.min(100, eco))}%`);
    if (ecoNote) ecoNote.textContent = `закрыто ${doneN}/${list.length}`;

    const map = $('#map');
    const layer = map?.dataset.layer || 'scan';
    if (map) map.innerHTML = ED.art.map(list, { compact: window.innerWidth < 640 });
    UI.setMapLayer(layer);

    const activeId = (list.find((c) => !c.locked && !c.done) || {}).id;
    $('#case-list').innerHTML = list.map((c) => {
      const status = c.locked ? 'закрыто' : c.done ? 'раскрыто' : 'в работе';
      const hint = c.locked ? 'после предыдущего' : c.done ? 'в архиве' : 'можно начать';
      const cls = `case-card${c.locked ? ' is-locked' : ''}${c.done ? ' is-done' : ''}${c.id === activeId ? ' is-active' : ''}`;
      return `<li>
        <button type="button" class="${cls}" data-case="${c.id}" ${c.locked ? 'aria-disabled="true"' : ''}>
          <span class="num">ДЕЛО №${c.num} ${c.locked ? icon('lock') : ''}<span class="status">${status}</span></span>
          <h3>${c.title}</h3>
          <p>${c.locked ? `Откроется после дела №${UI.prevNum(c.id)}` : ED.cases[c.id].place}</p>
          <span class="case-foot">
            <span class="case-stars">${[0, 1, 2].map((i) => `<svg class="ico${i < c.stars ? ' on' : ''}"><use href="#i-star"/></svg>`).join('')}</span>
            <span class="case-meta">${hint}</span>
          </span>
        </button>
        ${c.done ? `<button type="button" class="btn btn-sm btn-ghost case-report" data-report="${c.id}">${icon('doc')}Акт расследования</button>` : ''}
      </li>`;
    }).join('');
    UI.updateQuizButtons();
    if (ED.cityEvents) ED.cityEvents.renderList();
    if (ED.v2 && ED.v2.refreshMapTools) ED.v2.refreshMapTools();
  };

  /* итоги дела */
  UI.renderResults = ({ def, run, stars, newCards, newAch }) => {
    const ps = def.objects.filter((o) => o.kind === 'problem');
    const ds = def.objects.filter((o) => o.kind === 'decoy');
    $('#res-kicker').textContent = `Дело №${def.num} закрыто`;
    $('#res-title').textContent = def.resultTitle || 'Дело раскрыто!';
    $('#res-stars').innerHTML = [0, 1, 2].map((i) => `<svg class="star${i < stars ? ' on' : ''}" viewBox="0 0 24 24"><use href="#i-star"/></svg>`).join('');
    $('#res-stars').setAttribute('aria-label', `Оценка: ${stars} из 3 звёзд`);
    const e = run.energy.electric;
    const h = run.energy.heat;
    const best = store().cases[def.id] && store().cases[def.id].bestTime;
    const rows = [
      ['Проблем устранено', `${ps.filter((o) => run.solved[o.id]).length}/${ps.length}`],
      ['Ложных сигналов распознано', `${ds.filter((o) => run.cleared[o.id]).length}/${ds.length}`],
      ['Ошибочных решений', run.mistakes],
      ['Подсказок', run.hints],
      ['Время расследования', `${UI.time(run.elapsed)}${best && best < run.elapsed ? ` (рекорд ${UI.time(best)})` : ''}`],
      e ? ['Электроэнергия, кВт·ч в год', `≈ ${fmt(e)}`, 'e'] : null,
      h ? ['Тепло, кВт·ч за сезон', `≈ ${fmt(h)}`, 'h'] : null,
    ].filter(Boolean);

    /* где экономия больше всего */
    const bars = ps.filter((o) => run.savings[o.id]).map((o) => ({ name: o.name, ...run.savings[o.id] })).sort((a, b) => b.value - a.value);
    const max = Math.max(1, ...bars.map((b) => b.value));
    $('#res-bars').innerHTML = bars.map((b) => `<li class="${b.type === 'heat' ? 'h' : 'e'}">
        <span>${b.name}</span><i style="--w:${((b.value / max) * 100).toFixed(1)}%"></i><b>≈ ${fmt(b.value)} кВт·ч</b>
      </li>`).join('');
    $('#res-report').onclick = () => UI.openReport(def.id);
    $('#res-cert').hidden = !UI.allDone();
    UI.updateQuizButtons();
    $('#res-grid').innerHTML = rows.map(([k, v, c]) => `<div class="${c || ''}"><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    const flats = e / 3000;
    let eq = flats >= 1.5
      ? `Столько электроэнергии за год тратят примерно ${fmt(flats)} ${ED.u.plural(Math.round(flats), ['квартира', 'квартиры', 'квартир'])}.`
      : `Столько электроэнергии хватит примерно на ${fmt(e / 0.05)} часов работы ноутбука.`;
    if (def.id === 'apartment') eq += ` Это ${(e / 310).toFixed(1).replace('.', ',')} месяца потребления этой квартиры.`;
    if (def.nextLine) eq += `\nИскра: «${def.nextLine}»`;
    $('#res-eq').textContent = eq;
    $('#res-eq').style.whiteSpace = 'pre-line';
    $('#res-cards').innerHTML = newCards.length
      ? newCards.map((id) => `<li class="chip${ED.facts[id].secret ? ' gold' : ''}">${icon(ED.facts[id].secret ? 'star' : 'archive')}${ED.facts[id].title}</li>`).join('')
      : '<li class="chip">Все карточки этого дела уже были в архиве</li>';
    $('#res-ach-block').hidden = !newAch.length;
    $('#res-ach').innerHTML = newAch.map((a) => `<li class="chip gold">${icon('trophy')}${a.title}</li>`).join('');
    const next = def.next;
    const btn = $('#res-next');
    if (next && !UI.isLocked(next)) {
      btn.hidden = false;
      btn.textContent = `Следующее дело №${ED.cases[next].num}`;
      btn.onclick = () => ED.game.openBriefing(next);
    } else {
      btn.hidden = false;
      btn.textContent = 'Пройти дело заново';
      btn.onclick = () => ED.game.openBriefing(def.id);
    }
  };

  /* время мм:сс */
  UI.time = (ms = 0) => {
    const s = Math.round(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };

  /* кнопки теста знаний */
  UI.updateQuizButtons = () => {
    const q = store().quiz || {};
    const anyDone = Object.values(store().cases).some((c) => c && c.done);
    $('#map-quiz').hidden = !!q.pre || anyDone;
    const rb = $('#res-quiz');
    rb.hidden = !!q.post;
    rb.innerHTML = `${icon('test')}${q.pre ? 'Тест после игры' : 'Тест знаний'}`;
  };

  /* круглая печать агентства — текст по кругу (id уникальный: акт бывает и в окне, и на печати) */
  let sealN = 0;
  UI.seal = (ring = 'АГЕНТСТВО ЭНЕРГОДЕТЕКТИВОВ • ЭНЕРГОГРАД • ') => {
    const id = `seal-ring-${++sealN}`;
    return `<svg viewBox="0 0 120 120" aria-hidden="true">
      <defs><path id="${id}" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0"/></defs>
      <circle cx="60" cy="60" r="57" fill="none" stroke="currentColor" stroke-width="3"/>
      <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" stroke-width="1"/>
      <circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <text font-size="9.2" font-weight="700" fill="currentColor"><textPath href="#${id}" textLength="272" lengthAdjust="spacing">${ring}</textPath></text>
      <path d="M64 37 l-15 25 h11 l-4 22 l18 -29 h-11 z" fill="currentColor"/>
    </svg>`;
  };

  /* эмблема агентства: лупа с молнией */
  const EMBLEM = `<svg viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="20" cy="20" r="14" fill="#e3faf5" stroke="#1a9c5a" stroke-width="4"/>
    <path d="M30.5 30.5 L42 42" stroke="#1a9c5a" stroke-width="6" stroke-linecap="round"/>
    <path d="M22.5 9 l-8 13 h6 l-2.5 10 l9.5 -14 h-6.5 z" fill="#ff9d2e"/>
  </svg>`;

  /* скрепка на листе */
  const CLIP = '<svg class="rep-clip" viewBox="0 0 26 70" aria-hidden="true"><path d="M9 46 V13 a6.5 6.5 0 0 1 13 0 v38 a10 10 0 0 1 -20 0 V20" fill="none" stroke="#97a3b6" stroke-width="3.2" stroke-linecap="round"/></svg>';

  /* акт расследования — «досье» с печатью и штампом */
  UI.reportHtml = (caseId) => {
    const c = ED.cases[caseId];
    const rep = store().cases[caseId].report;
    const name = store().settings.name ? UI.esc(store().settings.name) : '';
    const unit = (s) => (s.type === 'heat' ? 'кВт·ч тепла за сезон' : 'кВт·ч в год');
    const max = Math.max(1, ...rep.rows.map((r) => r.saving.value));
    const e = rep.energy.electric;
    const h = rep.energy.heat;
    const flats = e / 3000;
    const stat = (cls, ico, value, label) => `<div class="rep-stat ${cls}"><span class="rep-ico">${ico}</span><b>${value}</b><span>${label}</span></div>`;
    const tiles = [
      stat('e', icon('bolt'), `≈ <span data-to="${e}">${fmt(e)}</span>`, 'кВт·ч электроэнергии в год'),
      h > 0 ? stat('h', icon('flame'), `≈ <span data-to="${h}">${fmt(h)}</span>`, 'кВт·ч тепла за отопительный сезон') : '',
      !h && flats >= 1.5 ? stat('q', icon('home'), `≈ ${fmt(flats)}`, `${ED.u.plural(Math.round(flats), ['квартира', 'квартиры', 'квартир'])} — столько тратят электроэнергии за год`) : '',
      stat('s', icon('star'), `<span class="rep-stars" role="img" aria-label="${rep.stars} ${ED.u.plural(rep.stars, ['звезда', 'звезды', 'звёзд'])} из 3">${'★'.repeat(rep.stars)}${'☆'.repeat(3 - rep.stars)}</span>`, `оценка · время ${UI.time(rep.elapsed)}`),
    ].join('');
    const rows = rep.rows.map((r, i) => {
      const t = r.saving.type === 'heat' ? 'h' : 'e';
      return `<li class="rep-item ${t}">
        <span class="rep-num">${String(i + 1).padStart(2, '0')}</span>
        <div class="rep-body">
          <h5>${icon(t === 'h' ? 'flame' : 'bolt')}${r.name}</h5>
          <p><b>Вывод</b>${r.cause}</p>
          <p><b>Меры</b>${r.action}</p>
        </div>
        <div class="rep-save"><b>≈ ${fmt(r.saving.value)}</b><span>${unit(r.saving)}</span><i style="--w:${Math.max(4, (r.saving.value / max) * 100).toFixed(1)}%"></i></div>
      </li>`;
    }).join('');
    const decoys = rep.decoys.length
      ? `<h4 class="rep-sec">Ложные сигналы<small>это не нарушения</small></h4>
        <ul class="rep-decoys">${rep.decoys.map((d) => `<li class="${d.ok ? '' : 'miss'}">${icon(d.ok ? 'check' : 'help')}${d.name} — ${d.ok ? 'нормальная работа' : 'не проверен'}</li>`).join('')}</ul>`
      : '';
    const tips = rep.tips.length
      ? `<h4 class="rep-sec">Памятка жильцам<small>отметь, что уже делаешь</small></h4>
        <ul class="rep-tips">${rep.tips.map((t) => `<li>${t}</li>`).join('')}</ul>`
      : '';
    return `
      ${CLIP}
      <div class="rep-stamp" aria-hidden="true"><b>Раскрыто</b><small>${rep.date}</small></div>
      <header class="rep-top">
        <span class="rep-emblem">${EMBLEM}</span>
        <div class="rep-titles">
          <p class="rep-agency">Агентство энергодетективов Энергограда</p>
          <h3 class="rep-h">Акт расследования <span>№${c.num}</span></h3>
          <p class="rep-case">Дело «${c.title}» · ${c.place}</p>
        </div>
      </header>
      <dl class="rep-meta">
        <div><dt>Дата</dt><dd>${rep.date}</dd></div>
        <div><dt>Детектив</dt><dd data-name>${name || '—'}</dd></div>
        <div><dt>Помощник</dt><dd>Искра, энергосканер ЭС-01</dd></div>
        <div><dt>Время расследования</dt><dd>${UI.time(rep.elapsed)}</dd></div>
      </dl>
      <section class="rep-stats" aria-label="Итог расследования">${tiles}</section>
      <h4 class="rep-sec">Улики и принятые меры<small>${rep.rows.length} из ${rep.rows.length} устранено</small></h4>
      <ol class="rep-list">${rows}</ol>
      ${decoys}
      ${tips}
      <footer class="rep-foot">
        <div class="rep-sig"><span class="rep-line"></span><small>Подпись детектива<span data-name-sig>${name ? ` · ${name}` : ''}</span></small></div>
        <div class="rep-seal">${UI.seal()}<small>М. П.</small></div>
        <div class="rep-sig"><span class="rep-line rep-iskra">Искра</span><small>Помощник · энергосканер ЭС-01</small></div>
      </footer>
      <p class="rep-note">Расчёты оценочные, для типичных условий. Подробные допущения — на карточках в архиве открытий.</p>`;
  };

  UI.openReport = (caseId) => {
    const res = store().cases[caseId];
    if (!res || !res.report) { UI.toast('Акт появится, когда дело будет раскрыто.', { ico: 'lock' }); return; }
    $('#rep-title').textContent = `Акт по делу №${ED.cases[caseId].num}`;
    const input = $('#rep-name');
    input.value = store().settings.name || '';
    /* имя меняем точечно, чтобы штамп не «падал» заново на каждую букву */
    input.oninput = () => {
      const v = input.value.trim();
      store().settings.name = v;
      ED.store.save();
      $$('#report [data-name]').forEach((n) => { n.textContent = v || '—'; });
      $$('#report [data-name-sig]').forEach((n) => { n.textContent = v ? ` · ${v}` : ''; });
    };
    $('#report').innerHTML = UI.reportHtml(caseId);
    $$('#report .rep-stat [data-to]').forEach((n) => { n.textContent = '0'; ED.u.countUp(n, Number(n.dataset.to), 900); });
    $('#rep-print').onclick = () => {
      $('#print-sheet').innerHTML = `<article class="report">${UI.reportHtml(caseId)}</article>`;
      window.print();
    };
    UI.open('dlg-report');
    $('#dlg-report').scrollTop = 0;
    clearTimeout(UI.stampTimer);
    UI.stampTimer = setTimeout(() => ED.sound.play('stamp'), 620);
  };

  /* калькулятор «посчитай свой дом» */
  const CALC = { lamps: 3, hours: 4, standby: 3, boils: 3, extra: 0.75, pc: false, fridge: false };
  UI.calcResult = (d) => {
    const parts = [
      { name: 'Замена ламп накаливания на LED', v: d.lamps * (60 - 9) * d.hours * 365 / 1000 },
      { name: 'Приборы без режима ожидания', v: d.standby * 5 * 20 * 365 / 1000 },
      { name: 'Чайник без лишней воды', v: d.boils * d.extra * 0.093 * 365 },
      { name: 'Компьютер на ночь выключен', v: d.pc ? 60 * 9 * 365 / 1000 : 0 },
      { name: 'Холодильник подальше от тепла', v: d.fridge ? 25 : 0 },
    ];
    return { parts, total: parts.reduce((a, p) => a + p.v, 0) };
  };
  UI.renderCalc = () => {
    const d = { ...CALC, ...(store().calc || {}) };
    const f = $('#calc');
    ['lamps', 'hours', 'standby', 'boils', 'extra'].forEach((k) => { f[k].value = d[k]; });
    f.pc.checked = d.pc;
    f.fridge.checked = d.fridge;
    UI.updateCalc();
  };
  UI.updateCalc = () => {
    const f = $('#calc');
    const num = (k, max) => Math.min(max, Math.max(0, Number(f[k].value) || 0));
    const d = { lamps: num('lamps', 30), hours: num('hours', 24), standby: num('standby', 20), boils: num('boils', 15), extra: num('extra', 1.5), pc: f.pc.checked, fridge: f.fridge.checked };
    store().calc = d;
    ED.store.save();
    const r = UI.calcResult(d);
    const max = Math.max(1, ...r.parts.map((p) => p.v));
    $('#calc-out').innerHTML = `
      <p class="calc-total">Можно сберечь <b>≈ ${fmt(r.total)} кВт·ч</b> в год</p>
      <p class="calc-eq">Это примерно ${fmt(r.total / 0.05)} часов работы ноутбука или ${fmt(r.total / 0.8)} дней работы холодильника.</p>
      <ul class="savebars">${r.parts.filter((p) => p.v > 0).map((p) => `<li class="e"><span>${p.name}</span><i style="--w:${((p.v / max) * 100).toFixed(1)}%"></i><b>≈ ${fmt(p.v)}</b></li>`).join('')}</ul>
      <p class="calc-note">Оценка по типичным мощностям: лампа 60 → 9 Вт, ожидание ~5 Вт, нагрев 1 л воды ≈ 0,093 кВт·ч, компьютер ~60 Вт.</p>`;
    return r;
  };

  /* архив */
  /* лавровые ветви вокруг медали: листья по дуге, правая ветвь — зеркало левой */
  const LAUREL = (() => {
    const cx = 100;
    const cy = 64;
    const R = 47;
    const pt = (deg, r) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
    const [x0, y0] = pt(112, R);
    const [x1, y1] = pt(244, R);
    let leaves = '';
    for (let i = 0; i < 10; i++) {
      const deg = 116 + i * 13.5;
      const out = i % 2 === 0;
      const [x, y] = pt(deg, R + (out ? 5 : -4));
      leaves += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="8" ry="3.3" transform="rotate(${(deg + 90 + (out ? 34 : -34)).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
    }
    const branch = `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="currentColor" stroke-width="1.8"/>${leaves}`;
    return `<g fill="currentColor">${branch}</g><g fill="currentColor" transform="translate(200 0) scale(-1 1)">${branch}</g>`;
  })();

  /* медаль: лента, лавр, золотой круг с эмблемой */
  let medalN = 0;
  const medal = () => {
    const g = `medal-gold-${++medalN}`;
    return `<svg class="cert-medal" viewBox="0 0 200 132" aria-hidden="true">
      <defs><radialGradient id="${g}" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#fff4c8"/><stop offset=".55" stop-color="#f2c94c"/><stop offset="1" stop-color="#c08a24"/></radialGradient></defs>
      <path d="M86 92 L74 128 L87 121 L94 131 L101 96 Z" fill="#1a9c5a"/>
      <path d="M114 92 L126 128 L113 121 L106 131 L99 96 Z" fill="#156b45"/>
      <g color="#b98a2a">${LAUREL}</g>
      <circle cx="100" cy="64" r="36" fill="url(#${g})" stroke="#a8781f" stroke-width="2"/>
      <circle cx="100" cy="64" r="29" fill="none" stroke="#fff6d8" stroke-width="1.4" stroke-dasharray="3 3"/>
      <circle cx="96" cy="60" r="13" fill="#fffbe8" stroke="#7a5a1e" stroke-width="3.4"/>
      <path d="M105 69 L114 78" stroke="#7a5a1e" stroke-width="5" stroke-linecap="round"/>
      <path d="M98 50 l-6.5 10.5 h5 l-2 8 l7.6 -11.3 h-5.2 z" fill="#ff8a1e"/>
    </svg>`;
  };

  /* звание по звёздам — повод перепройти дела на три звезды */
  UI.rank = (stars) => (stars >= 9 ? 'Главный энергодетектив' : stars >= 7 ? 'Старший энергодетектив' : 'Энергодетектив');

  /* удостоверение энергодетектива — за все три дела */
  UI.certHtml = () => {
    const raw = store().settings.name || '';
    const name = raw ? UI.esc(raw) : '____________________';
    const sum = { electric: 0, heat: 0 };
    let stars = 0;
    ED.caseOrder.forEach((id) => {
      const r = store().cases[id] || {};
      stars += r.stars || 0;
      if (r.energy) { sum.electric += r.energy.electric; sum.heat += r.energy.heat; }
    });
    const homes = Math.round(sum.electric / 3000);
    /* номер удостоверения — из имени, чтобы у каждого свой */
    const code = String([...raw].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 997, 7)).padStart(3, '0');
    const stat = (cls, ico, value, label) => `<div class="cert-stat ${cls}">${icon(ico)}<b>${value}</b><span>${label}</span></div>`;
    return `
      ${medal()}
      <p class="cert-kicker">Агентство энергодетективов Энергограда</p>
      <h3 class="cert-title">Удостоверение энергодетектива</h3>
      <p class="cert-no">№ ЭД-${new Date().getFullYear()}-${code}</p>
      <p class="cert-given">выдано</p>
      <p class="cert-name">${name}</p>
      <p class="cert-rank">${icon('trophy')}Звание: ${UI.rank(stars)} · ${stars} из 9 ★</p>
      <p class="cert-text">за раскрытие всех трёх дел Энергограда — за поиск скрытых потерь энергии в квартире, колледже и на улицах города и за умение отличать настоящие проблемы от ложных сигналов.</p>
      <ul class="cert-cases">${ED.caseOrder.map((id) => {
        const r = store().cases[id] || {};
        const s = r.stars || 0;
        return `<li>${icon('check')}<span>№${ED.cases[id].num} · ${ED.cases[id].title}</span><b role="img" aria-label="${s} из 3">${'★'.repeat(s)}${'☆'.repeat(3 - s)}</b></li>`;
      }).join('')}</ul>
      <div class="cert-stats">
        ${stat('e', 'bolt', `≈ ${fmt(sum.electric)}`, 'кВт·ч электроэнергии в год')}
        ${sum.heat > 0 ? stat('h', 'flame', `≈ ${fmt(sum.heat)}`, 'кВт·ч тепла за сезон') : ''}
        ${homes > 0 ? stat('q', 'home', `≈ ${homes}`, `${ED.u.plural(homes, ['квартира', 'квартиры', 'квартир'])} — столько тратят за год`) : ''}
      </div>
      <footer class="cert-foot">
        <div class="rep-sig"><span class="rep-line rep-date">${new Date().toLocaleDateString('ru-RU')}</span><small>Дата выдачи</small></div>
        <div class="cert-seal">${UI.seal('ЭНЕРГОДЕТЕКТИВ • ЭНЕРГОГРАД • 2026 • ')}</div>
        <div class="rep-sig"><span class="rep-line rep-iskra">Искра</span><small>Помощник · энергосканер ЭС-01</small></div>
      </footer>`;
  };

  UI.openCert = () => {
    if (!UI.allDone()) { UI.toast('Удостоверение выдают за раскрытие всех трёх дел.', { ico: 'lock' }); return; }
    const input = $('#cert-name');
    input.value = store().settings.name || '';
    input.oninput = () => {
      store().settings.name = input.value.trim();
      ED.store.save();
      $('#cert').innerHTML = UI.certHtml();
    };
    $('#cert').innerHTML = UI.certHtml();
    $('#cert-print').onclick = () => {
      $('#print-sheet').innerHTML = `<div class="cert cert-print">${UI.certHtml()}</div>`;
      window.print();
    };
    ED.sound.play('star');
    UI.open('dlg-cert');
    $('#dlg-cert').scrollTop = 0;
    const stars = ED.caseOrder.reduce((a, id) => a + ((store().cases[id] || {}).stars || 0), 0);
    if (stars < 9) setTimeout(() => UI.toast(`Собери все 9 ★ — и звание станет «Главный энергодетектив». Не хватает: ${9 - stars}.`, { ico: 'star', ms: 4200 }), 700);
  };

  UI.renderArchive = () => {
    $('#arch-cert').hidden = !UI.allDone();
    const open = new Set(store().cards);
    const ids = Object.keys(ED.facts);
    $('#arch-progress').textContent = `Открыто ${ids.filter((id) => open.has(id)).length} из ${ids.length} карточек`;
    $('#archive').innerHTML = ED.categories.map((cat) => {
      const list = ids.filter((id) => ED.facts[id].cat === cat.id);
      const got = list.filter((id) => open.has(id)).length;
      return `<section class="arch-cat">
          <h3>${icon(cat.icon)}${cat.name} <small>${got}/${list.length}</small></h3>
          <ul class="arch-grid">${list.map((id) => {
            const f = ED.facts[id];
            const on = open.has(id);
            return `<li><button type="button" class="arch-card${on ? '' : ' is-locked'}${f.secret ? ' is-secret' : ''}" data-fact="${id}" ${on ? '' : 'disabled'}>
                ${on ? icon(f.secret ? 'star' : 'archive') : icon('lock')}
                <span><b>${on ? f.title : '???'}</b><br><small>${on ? (f.secret ? 'секретная карточка' : cat.name) : 'ещё не открыто'}</small></span>
              </button></li>`;
          }).join('')}</ul>
        </section>`;
    }).join('');
    const got = new Set(store().achievements);
    $('#ach-list').innerHTML = ED.achievements.map((a) => `<li class="ach${got.has(a.id) ? ' on' : ''}">${icon('trophy')}<div><b>${a.title}</b><small>${a.text}</small></div></li>`).join('');
  };

  /* чек-лист «энергодетектив дома» */
  UI.renderChecklist = () => {
    const marks = store().checklist;
    $('#checklist').innerHTML = ED.checklist.map((it) => `<li><label>
        <input type="checkbox" data-chk="${it.id}" ${marks[it.id] ? 'checked' : ''}>
        <span><b>${it.title}</b><small>${it.text}</small></span>
      </label></li>`).join('');
    UI.updateChecklistScore();
  };
  UI.updateChecklistScore = () => {
    const n = ED.checklist.filter((it) => store().checklist[it.id]).length;
    $('#chk-score').textContent = n === ED.checklist.length ? 'Дом проверен полностью! Ты настоящий энергодетектив.' : `Сделано ${n} из ${ED.checklist.length}`;
  };
  UI.printChecklist = () => {
    const r = UI.calcResult({ ...CALC, ...(store().calc || {}) });
    $('#print-sheet').innerHTML = `<h1>Энергодетектив дома</h1>
      <p>Проверь свою квартиру как в игре «Энергодетектив: Тайна невидимой энергии». Отмечай сделанное.</p>
      <ol class="chk">${ED.checklist.map((it) => `<li><b>${it.title}.</b> ${it.text}</li>`).join('')}</ol>
      <p><b>Мой расчёт:</b> моя семья может сберечь ≈ ${fmt(r.total)} кВт·ч электроэнергии в год.</p>
      <p>Имя: ____________________ Класс / группа: __________ Дата: __________</p>`;
    window.print();
  };

  /* настройки */
  UI.fillSettings = () => {
    const s = store().settings;
    const f = $('#settings');
    f.difficulty.value = s.difficulty;
    f.sound.checked = s.sound;
    f.voice.checked = s.voice;
    f.voice.disabled = !UI.canSpeak();
    f.reduceMotion.checked = s.reduceMotion;
    f.demo.checked = s.demo;
  };
  UI.applySettings = () => {
    const s = store().settings;
    document.documentElement.classList.toggle('reduce-motion', !!s.reduceMotion);
    const b = $('#btn-sound');
    const voiceOn = !!s.voice && UI.canSpeak();
    b.disabled = !UI.canSpeak();
    b.classList.toggle('voice-off', !voiceOn);
    b.setAttribute('aria-pressed', String(voiceOn));
    b.setAttribute('aria-label', voiceOn ? 'Выключить голос Искры' : 'Включить голос Искры');
    b.title = voiceOn ? 'Искра говорит вслух (щелчки и музыка — в настройках)' : 'Искра без голоса';
    b.querySelector('use').setAttribute('href', voiceOn ? '#i-sound' : '#i-mute');
  };

  /* общие обработчики */
  UI.bind = () => {
    document.addEventListener('click', (e) => {
      const go = e.target.closest('[data-go]');
      if (go) {
        e.preventDefault();
        const name = go.dataset.go;
        $$('dialog[open]').forEach((d) => d.close());
        if (UI.current === 'game' && name !== 'game') ED.game.pause();
        if (name === 'map') UI.renderMap();
        if (name === 'archive') UI.renderArchive();
        if (name === 'menu') UI.updateMenu();
        UI.show(name);
        if (name === 'map') UI.voiceCue('map', 'Начнём? Включи электросканер!');
        if (name === 'verdict') {
          try { UI.speak('Вынеси вердикт: настоящая потеря или ложная тревога?'); } catch (e) { /* без голоса */ }
        }
        if (name === 'symbiosis') {
          try { UI.speak('Симбиоз тепла: бросовое тепло пекарни и дата-центра — на район.'); } catch (e) { /* без голоса */ }
        }
        return;
      }
      const op = e.target.closest('[data-open]');
      if (op) {
        const id = op.dataset.open;
        if (id === 'dlg-checklist') UI.renderChecklist();
        if (id === 'dlg-settings') UI.fillSettings();
        UI.open(id);
        return;
      }
      const cl = e.target.closest('[data-close]');
      if (cl) cl.closest('dialog').close();
    });

    /* клик по фону модалки закрывает её */
    $$('dialog').forEach((d) => d.addEventListener('click', (e) => {
      if (e.target === d && d.id !== 'dlg-puzzle') d.close();
    }));

    $('#iskra-next').addEventListener('click', () => UI.iskra.click());

    $('#archive-back').addEventListener('click', () => {
      const back = UI.prev && UI.prev !== 'archive' ? UI.prev : 'menu';
      if (back === 'map') UI.renderMap();
      if (back === 'menu') UI.updateMenu();
      UI.show(back);
    });
    $('#archive').addEventListener('click', (e) => {
      const b = e.target.closest('[data-fact]');
      if (b) UI.showCard(b.dataset.fact, { saving: UI.defaultSaving(b.dataset.fact) });
    });

    /* карта: и пины, и список */
    const pick = (e) => {
      const rep = e.target.closest('[data-report]');
      if (rep) { UI.openReport(rep.dataset.report); return; }
      const p = e.target.closest('[data-case]');
      if (p) ED.game.openBriefing(p.dataset.case);
    };
    $('#map').addEventListener('click', pick);
    $('#case-list').addEventListener('click', pick);
    $('#map').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } });

    /* слои карты: сканирование / тепловизор / экология */
    const layers = document.querySelector('.map-layers');
    if (layers) {
      layers.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-layer]');
        if (!btn) return;
        UI.setMapLayer(btn.dataset.layer);
        try { ED.sound.play('click'); } catch (err) { /* */ }
        const layerLine = {
          scan: 'Не верь всему, что показывает сканер. Иногда энергия расходуется вполне оправданно. Сначала найди причину!',
          heat: 'Слева — энергосканер ЭС-01. Электро показывает, что потребляет электричество, Тепло — куда уходит тепло.',
          eco: 'Буфер — это живая инфраструктура: воздух, тень, CO₂-сток.',
        }[btn.dataset.layer];
        if (layerLine) UI.speak(layerLine);
      });
    }

    /* штаб 2.0 снят: кнопки ведут в арсенал на карте */
    document.querySelectorAll('#btn-lab-map, #btn-lab, [data-go="lab"]').forEach((btn) => {
      if (btn.closest('#screen-brief, #screen-play')) return;
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        try { ED.sound.play('click'); } catch (err) { /* */ }
        if (ED.v2 && ED.v2.showLab) ED.v2.showLab();
        else { UI.renderMap(); UI.show('map'); }
      });
    });

    /* поворот экрана: карту перерисовать под новую ширину */
    let mt = null;
    window.addEventListener('resize', () => {
      clearTimeout(mt);
      mt = setTimeout(() => { if (UI.current === 'map') UI.renderMap(); }, 200);
    });

    /* чек-лист */
    $('#checklist').addEventListener('change', (e) => {
      const id = e.target.dataset.chk;
      if (!id) return;
      store().checklist[id] = e.target.checked;
      ED.store.save();
      UI.updateChecklistScore();
      if (e.target.checked) ED.sound.play('click');
    });
    $('#chk-print').addEventListener('click', UI.printChecklist);

    /* вкладки: чек-лист / калькулятор */
    $$('#dlg-checklist .tab').forEach((t) => t.addEventListener('click', () => {
      $$('#dlg-checklist .tab').forEach((x) => x.setAttribute('aria-selected', x === t));
      $('#tab-chk').hidden = t.dataset.tab !== 'chk';
      $('#tab-calc').hidden = t.dataset.tab !== 'calc';
      if (t.dataset.tab === 'calc') UI.renderCalc();
    }));
    $('#calc').addEventListener('input', UI.updateCalc);
    $('#calc').addEventListener('submit', (e) => e.preventDefault());

    /* удостоверение */
    $('#res-cert').addEventListener('click', UI.openCert);
    $('#arch-cert').addEventListener('click', UI.openCert);

    /* профили детективов */
    $('#btn-profile').addEventListener('click', UI.openProfiles);
    $('#pf-list').addEventListener('click', async (e) => {
      const play = e.target.closest('[data-pf-play]');
      const del = e.target.closest('[data-pf-del]');
      if (play) {
        ED.store.profiles.switchTo(play.dataset.pfPlay);
        location.reload();
      } else if (del) {
        const name = del.closest('.pf-item').querySelector('.pf-info b').textContent;
        const ok = await UI.confirm('Удалить профиль?', `Прогресс детектива «${name}» на этом компьютере удалится насовсем.`);
        if (ok && ED.store.profiles.remove(del.dataset.pfDel)) UI.openProfiles();
      }
    });
    $('#pf-new').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#pf-name').value.trim();
      if (!name) return;
      ED.store.profiles.create(name);
      location.reload();
    });

    /* тест знаний */
    $('#btn-quiz').addEventListener('click', () => ED.quiz.open());
    $('#map-quiz-btn').addEventListener('click', () => ED.quiz.open('A'));
    $('#res-quiz').addEventListener('click', () => ED.quiz.open((store().quiz || {}).pre ? 'B' : 'A'));

    /* настройки */
    $('#settings').addEventListener('change', (e) => {
      const s = store().settings;
      const f = e.currentTarget;
      const voiceJustOn = !s.voice && f.voice.checked;
      s.difficulty = f.difficulty.value;
      s.sound = f.sound.checked;
      s.voice = f.voice.checked;
      s.reduceMotion = f.reduceMotion.checked;
      s.demo = f.demo.checked;
      ED.store.save();
      UI.applySettings();
      if (voiceJustOn) {
        UI.speak('Привет! Я Искра. Теперь я буду говорить вслух.');
        UI._voiceOnce = UI._voiceOnce || {};
        UI._voiceOnce.menu = true;
      }
      if (!s.voice) UI.hush();
      if (UI.current === 'map') UI.renderMap();
      if (UI.current === 'game') ED.game.refresh();
    });
    $('#btn-reset').addEventListener('click', async () => {
      const ok = await UI.confirm('Сбросить прогресс?', 'Удалятся звёзды, карточки, достижения и незаконченное дело. Настройки останутся.');
      if (!ok) return;
      ED.store.reset();
      location.reload();
    });

    $('#btn-sound').addEventListener('click', () => {
      if (!UI.canSpeak()) return;
      UI.toggleVoice({ sample: true });
      if (store().settings.sound) ED.sound.play('click');
    });

    if (UI.canSpeak()) {
      UI.refreshVoices();
      window.speechSynthesis.addEventListener('voiceschanged', UI.refreshVoices);
    }
  };

  ED.ui = UI;
})(window.ED);
