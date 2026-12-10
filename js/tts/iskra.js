/* озвучка Искры: Silero TTS (c3 WAV). Без Web Speech / Piper / других движков. */
(function (ED) {
  const BASE = 'audio/iskra/';
  const manifest = window.ISKRA_TTS_MANIFEST || { files: {} };
  const cacheVer = manifest.version || '1';

  const normalize = (text) => String(text).replace(/[«»"„"]/g, '').trim();

  const tts = {
    manifest,
    _audio: null,
    _plainToId: manifest.plainToId || {},

    normalize,
    hasNeural: () => manifest.engine === 'curator' && Object.keys(manifest.files || {}).length > 0,

    urlFor(text) {
      if (manifest.engine !== 'curator') return null;
      const plain = normalize(text);
      if (!plain) return null;
      const tid = this._plainToId[plain];
      if (!tid || !/^[0-9a-f]{12}$/.test(tid)) return null;
      const file = manifest.files[tid];
      /* только точный файл куратора c3_<id>.wav; иначе молчим */
      if (file !== `c3_${tid}.wav`) return null;
      return `${BASE}${file}?v=${cacheVer}`;
    },

    stop() {
      try { window.speechSynthesis?.cancel(); } catch (e) { /* веб-речи нет */ }
      if (this._audio) {
        try { this._audio.pause(); this._audio.currentTime = 0; } catch (e) { /* ничего */ }
        this._audio = null;
      }
    },

    play(text) {
      const url = this.urlFor(text);
      if (!url) return false;
      this.stop();
      try {
        const a = new Audio(url);
        a.volume = 1;
        this._audio = a;
        const p = a.play();
        if (p && typeof p.then === 'function') {
          p.catch(() => {
            if (this._audio === a) this._audio = null;
          });
        }
        return true;
      } catch (e) {
        return false;
      }
    },
  };

  ED.iskraTts = tts;
})(window.ED);