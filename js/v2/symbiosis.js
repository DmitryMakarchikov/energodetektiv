/* энергосимбиоз: источники тепла ↔ потребители, трубы и экономия */
(function (ED) {
  let built = false;

  function kwText(n) {
    const r = Math.round(n * 10) / 10;
    if (Number.isInteger(r)) return String(r);
    return r.toLocaleString('ru-RU', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  }

  function fmtCo2(kg) {
    if (kg >= 1000) {
      return `${(kg / 1000).toLocaleString('ru-RU', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} т`;
    }
    return `${ED.v2.fmt(kg)} кг`;
  }

  function evaluate(links) {
    const { sources, sinks, match, model } = ED.v2data;
    const clean = [];
    const seen = new Set();
    const list = Array.isArray(links) ? links : [];
    list.forEach((l) => {
      if (!l || !match[l.from] || match[l.from][l.to] == null) return;
      const key = `${l.from}>${l.to}`;
      if (seen.has(key)) return;
      seen.add(key);
      clean.push({ from: l.from, to: l.to });
    });
    const routes = [];
    sources.forEach((src) => {
      const tos = clean.filter((l) => l.from === src.id);
      const n = tos.length;
      tos.forEach((l) => {
        const sink = sinks.find((s) => s.id === l.to);
        const share = src.kw / n;
        const take = Math.min(share, sink.need);
        const eff = match[src.id][sink.id];
        const hours = Math.min(src.hours, sink.hours);
        const days = Math.min(src.days, sink.days);
        const delivered = take * hours * days;
        const useful = delivered * eff;
        routes.push({
          from: src.id,
          to: sink.id,
          fromTitle: src.title,
          toTitle: sink.title,
          tone: src.tone,
          kw: take,
          eff,
          useful,
          delivered,
        });
      });
    });
    const useful = routes.reduce((a, r) => a + r.useful, 0);
    const delivered = routes.reduce((a, r) => a + r.delivered, 0);
    const demand = sinks.reduce((a, s) => a + s.need * s.hours * s.days, 0);
    const gasM3 = useful / model.boiler / model.kwhPerM3;
    const used = {};
    sources.forEach((src) => {
      used[src.id] = routes.filter((r) => r.from === src.id).reduce((a, r) => a + r.kw, 0);
    });
    const got = {};
    sinks.forEach((s) => {
      got[s.id] = routes.filter((r) => r.to === s.id).reduce((a, r) => a + r.kw * r.eff, 0);
    });
    return {
      routes,
      useful,
      delivered,
      demand,
      eff: delivered > 0 ? useful / delivered : null,
      fuel: demand > 0 ? useful / demand : 0,
      rub: gasM3 * model.rubPerM3,
      co2: gasM3 * model.kgPerM3,
      gasM3,
      used,
      got,
    };
  }

  function award() {
    const s = ED.v2.state();
    if (s.symAwarded || !s.links.length) return false;
    s.symAwarded = true;
    s.xp += 15;
    return true;
  }

  function cardSource(src) {
    return `<article class="sym-node is-${src.tone}" data-node="${src.id}">
      <span class="sym-port" data-port="${src.id}"></span>
      <p class="sym-kind">${src.tone === 'hot' ? 'Источник · жар' : 'Источник · тёплый воздух'}</p>
      <h3>${ED.v2.esc(src.title)}</h3>
      <p class="sym-temp">${ED.v2.esc(src.temp)}</p>
      <p>${ED.v2.esc(src.text)}</p>
      <p class="sym-meter"><b data-src-used="${src.id}">0</b> <span>из ${src.kw} кВт в трубах</span></p>
      <div class="sym-bar" aria-hidden="true"><i data-src-bar="${src.id}"></i></div>
    </article>`;
  }

  function cardSink(sink) {
    const shortName = { bakery: 'Пекарня', dc: 'Дата-центр' };
    const switches = ED.v2data.sources.map((src) => {
      const eff = Math.round(ED.v2data.match[src.id][sink.id] * 100);
      const tone = src.tone === 'hot' ? 'is-hot' : 'is-cool';
      return `<label class="sym-sw ${tone}">
        <input type="checkbox" data-from="${src.id}" data-to="${sink.id}">
        <span><b>${shortName[src.id] || ED.v2.esc(src.title)}</b><small>пара ${eff}%</small></span>
      </label>`;
    }).join('');
    return `<article class="sym-node is-sink" data-node="${sink.id}">
      <span class="sym-port" data-port="${sink.id}"></span>
      <p class="sym-kind">Потребитель · до ${sink.need} кВт</p>
      <h3>${ED.v2.esc(sink.title)}</h3>
      <p>${ED.v2.esc(sink.text)}</p>
      <div class="sym-switches">${switches}</div>
      <p class="sym-got" data-sink-got="${sink.id}">ждёт тепло</p>
    </article>`;
  }

  function build() {
    const sources = document.getElementById('sym-sources');
    const sinks = document.getElementById('sym-sinks');
    if (!sources || !sinks) return;
    sources.innerHTML = ED.v2data.sources.map(cardSource).join('');
    sinks.innerHTML = ED.v2data.sinks.map(cardSink).join('');
    const note = document.getElementById('sym-note');
    if (note) {
      const m = ED.v2data.model;
      const rub = m.rubPerM3.toLocaleString('ru-RU');
      const kwh = m.kwhPerM3.toLocaleString('ru-RU');
      const kg = m.kgPerM3.toLocaleString('ru-RU');
      note.textContent = `Учебная котельная: КПД ${Math.round(m.boiler * 100)}%, ${kwh} кВт·ч в кубометре газа, ${rub} ₽/м³, ${kg} кг CO₂/м³. Мощность источника делится поровну между включёнными ветками — лишняя слабая пара забирает жар у удачной.`;
    }
    built = true;
  }

  function sync() {
    const s = ED.v2.state();
    if (!Array.isArray(s.links)) s.links = [];
    document.querySelectorAll('#sym-sinks input[data-from]').forEach((input) => {
      input.checked = s.links.some((l) => l.from === input.dataset.from && l.to === input.dataset.to);
    });
    const ev = evaluate(s.links);
    ED.v2data.sources.forEach((src) => {
      const used = ev.used[src.id] || 0;
      const num = document.querySelector(`[data-src-used="${src.id}"]`);
      const bar = document.querySelector(`[data-src-bar="${src.id}"]`);
      if (num) num.textContent = kwText(used);
      if (bar) bar.style.width = `${Math.min(100, (used / src.kw) * 100)}%`;
    });
    ED.v2data.sinks.forEach((sink) => {
      const node = document.querySelector(`.sym-node[data-node="${sink.id}"]`);
      const got = ev.got[sink.id] || 0;
      const line = document.querySelector(`[data-sink-got="${sink.id}"]`);
      const on = s.links.some((l) => l.to === sink.id);
      if (node) node.classList.toggle('is-on', on);
      if (line) {
        line.textContent = got > 0.05 ? `приходит около ${kwText(got)} кВт полезных` : (on ? 'ветка есть, тепла почти нет' : 'ждёт тепло');
      }
    });
    const box = document.getElementById('sym-metrics');
    if (box) {
      const eff = ev.eff == null ? '—' : `${Math.round(ev.eff * 100)}%`;
      const fuel = ev.routes.length ? `−${Math.round(ev.fuel * 100)}%` : '—';
      box.innerHTML = `
        <article class="sym-metric"><span>КПД схемы</span><b>${eff}</b><small>полезное / поданное</small></article>
        <article class="sym-metric is-heat"><span>Топливо</span><b>${fuel}</b><small>к потребности котельной</small></article>
        <article class="sym-metric"><span>Экономия</span><b>${ev.routes.length ? `${ED.v2.fmt(ev.rub)} ₽` : '—'}</b><small>в год, учебный тариф</small></article>
        <article class="sym-metric"><span>CO₂</span><b>${ev.routes.length ? fmtCo2(ev.co2) : '—'}</b><small>не сожжённый газ</small></article>`;
    }
    const cap = document.getElementById('sym-cap');
    if (cap) {
      cap.textContent = ev.routes.length
        ? `Полезное тепло ≈ ${ED.v2.fmt(ev.useful)} кВт·ч в год · газ, который не сжигаем, ≈ ${ED.v2.fmt(ev.gasM3)} м³.`
        : 'Включи хотя бы одну пару — схема посчитает КПД, топливо, рубли и CO₂.';
    }
    const list = document.getElementById('sym-routes');
    if (list) {
      if (!ev.routes.length) {
        list.innerHTML = '<li class="sym-empty">Веток нет. На карточке потребителя включи пекарню или дата-центр.</li>';
      } else {
        list.innerHTML = ev.routes.map((r) => `<li class="is-${r.tone}">
          <b>${ED.v2.esc(r.fromTitle)}</b>
          <span>→</span>
          <b>${ED.v2.esc(r.toTitle)}</b>
          <em>${kwText(r.kw)} кВт · КПД ${Math.round(r.eff * 100)}%</em>
        </li>`).join('');
      }
    }
    const meta = document.getElementById('v-meta-sym');
    if (meta) {
      meta.textContent = ev.routes.length
        ? `КПД ${Math.round((ev.eff || 0) * 100)}% · ${ED.v2.fmt(ev.rub)} ₽`
        : 'Соедини жар и тех, кому тепло нужно';
    }
  }

  function draw() {
    const board = document.getElementById('sym-board');
    const svg = document.getElementById('sym-svg');
    if (!board || !svg) return;
    const stacked = window.matchMedia('(max-width: 860px)').matches;
    board.classList.toggle('is-stacked', stacked);
    if (stacked) {
      svg.innerHTML = '';
      return;
    }
    const box = board.getBoundingClientRect();
    if (box.width < 40 || box.height < 40) return;
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    const pt = (port) => {
      const el = board.querySelector(`[data-port="${port}"]`);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
    };
    const lanes = {
      'bakery>pool': -28,
      'bakery>greenhouse': 0,
      'bakery>housing': 26,
      'dc>pool': -18,
      'dc>greenhouse': 10,
      'dc>housing': 34,
    };
    const active = new Set(ED.v2.state().links.map((l) => `${l.from}>${l.to}`));
    const pairs = [];
    ED.v2data.sources.forEach((src) => {
      ED.v2data.sinks.forEach((sink) => pairs.push(`${src.id}>${sink.id}`));
    });
    const paths = pairs.map((key) => {
      const [from, to] = key.split('>');
      const a = pt(from);
      const b = pt(to);
      if (!a || !b) return '';
      const lane = lanes[key] || 0;
      const d = `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} C ${(a.x + 90).toFixed(1)} ${(a.y + lane).toFixed(1)}, ${(b.x - 90).toFixed(1)} ${(b.y + lane).toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      const on = active.has(key);
      const hot = from === 'bakery';
      const stroke = hot ? '#FF9F43' : '#3ee0c3';
      if (!on) {
        return `<path class="sym-pipe-ghost" d="${d}" />`;
      }
      return `<path class="sym-pipe-glow" d="${d}" stroke="${stroke}" />
        <path class="sym-flow ${hot ? 'is-hot' : 'is-cool'}" d="${d}" stroke="${stroke}" />`;
    }).join('');
    svg.innerHTML = `<title>Теплотрасса</title>${paths}`;
  }

  function commit(links, toast) {
    const s = ED.v2.state();
    s.links = links.map((l) => ({ from: l.from, to: l.to }));
    const bonus = award();
    ED.v2.save();
    sync();
    draw();
    requestAnimationFrame(draw);
    if (bonus && toast && ED.ui && ED.ui.toast) {
      ED.ui.toast('Первая схема засчитана: +15 XP', { ico: 'bolt' });
      try { ED.ui.speak('Симбиоз запущен. Бросовое тепло работает на район.'); } catch (e) { /* без голоса */ }
    }
  }

  function linksFromUI() {
    return [...document.querySelectorAll('#sym-sinks input[data-from]:checked')].map((el) => ({
      from: el.dataset.from,
      to: el.dataset.to,
    }));
  }

  function bind() {
    const root = document.getElementById('screen-symbiosis');
    if (!root || root.dataset.bound) return;
    root.dataset.bound = '1';
    build();
    root.addEventListener('change', (e) => {
      if (!e.target.matches('#sym-sinks input[data-from]')) return;
      try { ED.sound.play('click'); } catch (err) { /* тишина */ }
      commit(linksFromUI(), true);
    });
    const example = document.getElementById('sym-example');
    const clear = document.getElementById('sym-clear');
    if (example) {
      example.addEventListener('click', () => {
        try { ED.sound.play('click'); } catch (e) { /* тишина */ }
        commit(ED.v2data.exampleLinks, true);
      });
    }
    if (clear) {
      clear.addEventListener('click', () => {
        try { ED.sound.play('click'); } catch (e) { /* тишина */ }
        commit([], false);
      });
    }
    window.addEventListener('resize', () => {
      if (root.classList.contains('is-active')) draw();
    });
    sync();
  }

  function refresh() {
    if (!built) build();
    sync();
    const screen = document.getElementById('screen-symbiosis');
    if (!screen || !screen.classList.contains('is-active')) return;
    draw();
    requestAnimationFrame(draw);
  }

  ED.v2sym = { bind, refresh, evaluate };

  if (document.getElementById('screen-symbiosis')) bind();
  if (ED.v2 && ED.v2.register) {
    ED.v2.register('symbiosis', {
      open() {
        const dlg = document.getElementById('dlg-v2');
        if (dlg && dlg.open) { try { dlg.close(); } catch (e) { /* уже закрыт */ } }
        ED.ui.show('symbiosis');
        try { ED.ui.speak('Симбиоз тепла: бросовое тепло пекарни и дата-центра — на район.'); } catch (e) { /* без голоса */ }
      },
    });
  }
})(window.ED = window.ED || {});
