/* нейро-озвучка Искры: голос куратора (2 записи: 1–12 и с 13), Web Speech — только если нет файла */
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
    hasNeural: () => Object.keys(manifest.files || {}).length > 0,

    urlFor(text) {
      const plain = normalize(text);
      if (!plain) return null;
      const tid = this._plainToId[plain];
      if (!tid) return null;
      const file = manifest.files[tid];
      return file ? `${BASE}${file}?v=${cacheVer}` : null;
    },

    stop() {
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
            /* автоплей запрещён / файл битый — снимем флаг, чтобы UI ушёл в Web Speech */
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