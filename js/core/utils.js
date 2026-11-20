/* утилиты */
window.ED = window.ED || {};

(function (ED) {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* создать html-элемент: el('button', { class: 'btn', text: 'Ок' }, [дети]) */
  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    setAttrs(node, attrs);
    [].concat(children).forEach((ch) => {
      if (ch == null || ch === false) return;
      node.append(ch instanceof Node ? ch : document.createTextNode(String(ch)));
    });
    return node;
  }

  /* то же самое, но для svg */
  function svgEl(tag, attrs = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    setAttrs(node, attrs);
    return node;
  }

  function setAttrs(node, attrs) {
    Object.entries(attrs).forEach(([key, val]) => {
      if (val == null || val === false) return;
      if (key === 'text') node.textContent = val;
      else if (key === 'html') node.innerHTML = val;
      else if (key.startsWith('on') && typeof val === 'function') node.addEventListener(key.slice(2), val);
      else node.setAttribute(key, val === true ? '' : val);
    });
  }

  /* иконка из спрайта */
  const icon = (name, cls = 'ico') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* число по-русски: 1 500 */
  const fmt = (n) => Math.round(n).toLocaleString('ru-RU');
  const fmt1 = (n) => n.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /* склонение: plural(5, ['улика', 'улики', 'улик']) */
  function plural(n, forms) {
    const a = Math.abs(n) % 100;
    const b = a % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b > 1 && b < 5) return forms[1];
    if (b === 1) return forms[0];
    return forms[2];
  }

  /* генератор случайных чисел с зерном — чтобы окна в домах не прыгали */
  function seeded(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }

  /* плавно анимировать число */
  function countUp(node, to, ms = 700) {
    const from = Number(node.dataset.value || 0);
    node.dataset.value = to;
    if (from === to) { node.textContent = fmt(to); return; }
    const start = performance.now();
    const step = (now) => {
      const k = clamp((now - start) / ms, 0, 1);
      const eased = 1 - Math.pow(1 - k, 3);
      node.textContent = fmt(from + (to - from) * eased);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    node.classList.remove('bump');
    void node.offsetWidth;
    node.classList.add('bump');
  }

  /* плавно сдвинуть svg-группу (через атрибут transform, чтобы getCTM видел сдвиг) */
  function tweenTranslate(node, toX, toY, ms = 900) {
    return new Promise((res) => {
      const m = /translate\(\s*(-?[\d.]+)[ ,]+(-?[\d.]+)\s*\)/.exec(node.getAttribute('transform') || '');
      const fromX = m ? Number(m[1]) : 0;
      const fromY = m ? Number(m[2]) : 0;
      const start = performance.now();
      const reduce = document.documentElement.classList.contains('reduce-motion');
      const step = (now) => {
        const k = reduce ? 1 : clamp((now - start) / ms, 0, 1);
        const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        node.setAttribute('transform', `translate(${fromX + (toX - fromX) * e} ${fromY + (toY - fromY) * e})`);
        if (k < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  }

  ED.u = { $, $$, el, svgEl, icon, clamp, rand, pick, sleep, shuffle, fmt, fmt1, plural, seeded, countUp, tweenTranslate, SVG_NS };
})(window.ED);
