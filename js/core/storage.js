/* сохранение прогресса в localStorage + профили детективов (несколько учеников на одном компьютере) */
(function (ED) {
  const KEY = 'energodetektiv-save-v1';
  const PKEY = 'energodetektiv-profiles-v1';

  const defaults = () => ({
    settings: { sound: true, voice: false, difficulty: 'trainee', reduceMotion: false, demo: false, name: '' },
    cards: [],          /* открытые карточки знаний */
    achievements: [],   /* полученные достижения */
    cases: {},          /* итоги дел: { apartment: { done, stars, report, ... } } */
    events: {},         /* городские акции: { earth: { done, mistakes, pledge } } */
    checklist: {},      /* отметки "энергодетектив дома" */
    calc: null,         /* данные калькулятора */
    quiz: {},           /* тест до/после: { pre, post } */
    ghosts: {},         /* пойманные энергофантомы */
    lights: {},         /* загадки про свет (для достижения) */
    tutorial: {},       /* какие обучения уже показаны */
    run: null,          /* незаконченное дело */
  });

  /* ключ сохранения профиля: первый профиль живёт по старому ключу — прежний прогресс не теряется */
  const keyOf = (id) => (id === 'main' ? KEY : `${KEY}:${id}`);

  function readProfiles() {
    try {
      const p = JSON.parse(localStorage.getItem(PKEY) || 'null');
      if (p && Array.isArray(p.list) && p.list.length && p.list.some((x) => x.id === p.current)) return p;
    } catch (e) { /* нет списка — создадим */ }
    return { current: 'main', list: [{ id: 'main', name: '' }] };
  }

  function readData(id) {
    try {
      const raw = localStorage.getItem(keyOf(id));
      if (!raw) return defaults();
      const saved = JSON.parse(raw);
      const base = defaults();
      return { ...base, ...saved, settings: { ...base.settings, ...(saved.settings || {}) } };
    } catch (e) {
      /* битое сохранение или запрет на хранилище — начинаем с нуля */
      return defaults();
    }
  }

  let profiles = readProfiles();
  let data = readData(profiles.current);

  function saveProfiles() {
    try { localStorage.setItem(PKEY, JSON.stringify(profiles)); } catch (e) { /* без хранилища — один профиль */ }
  }

  function save() {
    try {
      localStorage.setItem(keyOf(profiles.current), JSON.stringify(data));
    } catch (e) {
      /* приватный режим и тд — играем без сохранения */
    }
    /* имя детектива = имя профиля */
    const me = profiles.list.find((p) => p.id === profiles.current);
    if (me && me.name !== data.settings.name) { me.name = data.settings.name; saveProfiles(); }
  }

  ED.store = {
    get data() { return data; },
    save,
    reset() {
      const keepSettings = data.settings;
      data = defaults();
      data.settings = keepSettings;
      save();
    },

    /* локальная база детективов этого компьютера */
    profiles: {
      current: () => profiles.current,
      list: () => profiles.list.map((p) => ({ id: p.id, name: p.name, current: p.id === profiles.current, data: p.id === profiles.current ? data : readData(p.id) })),
      create(name) {
        const id = `p${Date.now().toString(36)}${Math.floor(Math.random() * 1e3)}`;
        const fresh = defaults();
        fresh.settings = { ...data.settings, name: name.trim() };
        profiles.list.push({ id, name: name.trim() });
        try { localStorage.setItem(keyOf(id), JSON.stringify(fresh)); } catch (e) { /* ничего */ }
        save();
        profiles.current = id;
        saveProfiles();
        data = readData(id);
        return id;
      },
      switchTo(id) {
        if (!profiles.list.some((p) => p.id === id)) return false;
        save();
        profiles.current = id;
        saveProfiles();
        data = readData(id);
        return true;
      },
      remove(id) {
        if (id === profiles.current || !profiles.list.some((p) => p.id === id)) return false;
        try { localStorage.removeItem(keyOf(id)); } catch (e) { /* ничего */ }
        profiles.list = profiles.list.filter((p) => p.id !== id);
        saveProfiles();
        return true;
      },
    },
  };
})(window.ED);
