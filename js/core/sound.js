/* звуки — синтезируются прямо в браузере, файлов нет */
(function (ED) {
  let ctx = null;

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /* один тон: частота, длительность, тип волны, громкость, задержка, куда скользить */
  function tone(freq, dur = 0.12, type = 'sine', vol = 0.06, delay = 0, slideTo = null) {
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  /* короткий шум — для удара печати */
  function noise(dur = 0.12, vol = 0.2, freq = 800) {
    const ac = audio();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = ac.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
  }

  const bank = {
    click: () => tone(720, 0.05, 'triangle', 0.035),
    scan: () => { tone(260, 0.45, 'sawtooth', 0.025, 0, 1400); tone(1400, 0.12, 'sine', 0.03, 0.42); },
    found: () => { tone(880, 0.09, 'sine', 0.05); tone(1320, 0.14, 'sine', 0.04, 0.08); },
    good: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.05, i * 0.08)),
    bad: () => { tone(230, 0.16, 'square', 0.03); tone(170, 0.22, 'square', 0.028, 0.12); },
    card: () => { tone(988, 0.1, 'sine', 0.05); tone(1480, 0.25, 'sine', 0.04, 0.1); },
    clue: () => { tone(600, 0.08, 'triangle', 0.04); tone(900, 0.12, 'triangle', 0.035, 0.07); },
    whoosh: () => tone(520, 0.28, 'sine', 0.025, 0, 160),
    star: () => tone(1200, 0.18, 'sine', 0.05, 0, 1800),
    type: () => tone(1100 + Math.random() * 300, 0.02, 'square', 0.008),
    stamp: () => { noise(0.16, 0.32, 650); tone(120, 0.18, 'sine', 0.09, 0, 55); },
  };

  ED.sound = {
    play(name) {
      if (!ED.store.data.settings.sound) return;
      try { bank[name] && bank[name](); } catch (e) { /* без звука так без звука */ }
    },
  };
})(window.ED);
