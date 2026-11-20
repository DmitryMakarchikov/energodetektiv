/* окно головоломки + перетаскивание */
(function (ED) {
  const { $ } = ED.u;
  ED.puzzles = {};

  /* перетаскивание: мышь, палец и клавиатура (выбрал предмет → нажал на зону) */
  ED.dnd = function (root, { item = '.dnd-item', zone = '.dnd-zone', onDrop }) {
    let selected = null;
    let drag = null;

    const select = (node) => {
      root.querySelectorAll(item).forEach((n) => n.classList.toggle('is-selected', n === node));
      selected = node;
      root.classList.toggle('has-selection', !!node);
    };

    const zoneAt = (x, y) => {
      const n = document.elementFromPoint(x, y);
      const z = n && n.closest(zone);
      return z && root.contains(z) ? z : null;
    };

    /* «призрак» лежит внутри окна. После анимации появления (transform) и при прокрутке окна
       position: fixed отсчитывается уже от окна, а не от экрана — из-за этого предмет «улетал» от курсора.
       Поэтому начало координат и масштаб меряем невидимым пробником прямо в момент движения. */
    const originOf = (host) => {
      const p = document.createElement('div');
      p.style.cssText = 'position:fixed;left:0;top:0;width:100px;height:100px;margin:0;padding:0;border:0;visibility:hidden;pointer-events:none';
      host.append(p);
      const r = p.getBoundingClientRect();
      p.remove();
      return { x: r.left, y: r.top, s: r.width / 100 || 1 };
    };
    const place = (d, x, y) => {
      const o = originOf(d.host);
      d.ghost.style.left = `${(x - d.ox - o.x) / o.s}px`;
      d.ghost.style.top = `${(y - d.oy - o.y) / o.s}px`;
    };

    root.addEventListener('pointerdown', (e) => {
      const it = e.target.closest(item);
      if (!it || !root.contains(it) || it.classList.contains('is-locked')) return;
      e.preventDefault();
      drag = { it, x: e.clientX, y: e.clientY, ghost: null, id: e.pointerId };
      try { it.setPointerCapture(e.pointerId); } catch (err) { /* ничего */ }
    });

    root.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) {
        const r = drag.it.getBoundingClientRect();
        const g = drag.it.cloneNode(true);
        g.classList.add('dnd-ghost');
        g.classList.remove('is-selected');
        g.removeAttribute('id');
        /* призрак кладём внутрь модалки, иначе он окажется под ней */
        drag.host = root.closest('dialog') || document.body;
        const o = originOf(drag.host);
        g.style.width = `${r.width / o.s}px`;
        g.style.height = `${r.height / o.s}px`;
        g.style.margin = '0'; /* у прямых детей окна есть боковые поля — призраку они не нужны */
        drag.ox = drag.x - r.left;
        drag.oy = drag.y - r.top;
        drag.host.append(g);
        drag.ghost = g;
        drag.it.classList.add('is-dragging');
      }
      if (drag.ghost) {
        place(drag, e.clientX, e.clientY);
        const z = zoneAt(e.clientX, e.clientY);
        root.querySelectorAll(zone).forEach((n) => n.classList.toggle('is-over', n === z));
      }
    });

    const finish = (e, cancel) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { it, ghost } = drag;
      drag = null;
      if (ghost) {
        ghost.remove();
        it.classList.remove('is-dragging');
        root.querySelectorAll(zone).forEach((n) => n.classList.remove('is-over'));
        const z = cancel ? null : zoneAt(e.clientX, e.clientY);
        if (z) { onDrop(it, z); select(null); }
      } else if (!cancel) {
        select(selected === it ? null : it);
        ED.sound.play('click');
      }
    };
    root.addEventListener('pointerup', (e) => finish(e, false));
    root.addEventListener('pointercancel', (e) => finish(e, true));

    /* выбранный предмет + клик по зоне */
    root.addEventListener('click', (e) => {
      const z = e.target.closest(zone);
      if (z && selected && root.contains(z) && !e.target.closest(item)) {
        onDrop(selected, z);
        select(null);
      }
    });

    root.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const it = e.target.closest(item);
      const z = e.target.closest(zone);
      if (it) { e.preventDefault(); select(selected === it ? null : it); }
      else if (z && selected) { e.preventDefault(); onDrop(selected, z); select(null); }
    });

    return { select, get selected() { return selected; } };
  };

  /* сообщение под головоломкой */
  function feedback(msg, type = 'info') {
    const box = $('#pz-feedback');
    if (!msg) { box.hidden = true; return; }
    box.className = `pz-feedback ${type}`;
    box.innerHTML = `<span class="fb-face">${ED.art.iskra(type === 'bad' ? 'worried' : 'happy')}</span><span></span>`;
    box.lastChild.textContent = msg;
    box.hidden = false;
    ED.ui.speak(msg);
  }

  function shake(node) {
    node.classList.remove('shake');
    void node.offsetWidth;
    node.classList.add('shake');
  }

  ED.puzzle = {
    feedback,
    shake,
    open(obj, run, onSolved) {
      const def = ED.puzzles[obj.puzzle];
      const dlg = $('#dlg-puzzle');
      $('#pz-kicker').textContent = `Устранение · ${obj.name}`;
      $('#pz-title').textContent = def.title;
      $('#pz-intro').textContent = typeof def.intro === 'function' ? def.intro(run) : def.intro;
      /* каждой головоломке — свежий контейнер, чтобы обработчики прошлой не мешали */
      const body = document.createElement('div');
      body.className = 'pz-inner';
      $('#pz-body').replaceChildren(body);
      feedback(null);
      $('#pz-success').hidden = true;

      let hintIdx = 0;
      let finished = false;
      const api = {
        run,
        say: (msg, type = 'info') => feedback(msg, type),
        mistake: (msg) => {
          ED.game.addMistake();
          ED.sound.play('bad');
          feedback(msg, 'bad');
          shake(body);
        },
        done: (extra = {}) => {
          if (finished) return;
          finished = true;
          ED.sound.play('good');
          $('#pz-success').hidden = false;
          setTimeout(() => {
            $('#pz-success').hidden = true;
            dlg.close();
            onSolved(extra);
          }, 1200);
        },
      };

      const inst = def.mount(body, api) || {};
      $('#pz-check').hidden = !inst.check;
      $('#pz-reset').hidden = !inst.reset;
      $('#pz-check').onclick = () => { if (!finished && inst.check) inst.check(); };
      $('#pz-reset').onclick = () => { if (finished || !inst.reset) return; inst.reset(); feedback(null); ED.sound.play('whoosh'); };
      $('#pz-hint').onclick = () => {
        if (finished) return;
        if (!ED.game.canHint()) { feedback('Подсказки в этом деле закончились (режим «Эксперт»). Ты справишься!', 'warn'); return; }
        const text = def.hints[Math.min(hintIdx, def.hints.length - 1)];
        hintIdx++;
        ED.game.useHint();
        feedback(text, 'warn');
        ED.sound.play('click');
      };
      dlg.showModal();
    },
  };
})(window.ED);
