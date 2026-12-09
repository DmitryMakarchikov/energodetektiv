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
    /* лаборатория 2.0: опыт, прогресс модулей, апгрейды сканера */
    v2: { xp: 0, modules: {}, upgrades: {}, devices: {} },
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
      const v2s = (saved.v2 && typeof saved.v2 === 'object' && !Array.isArray(saved.v2)) ? saved.v2 : {};
      return {
        ...base,
        ...saved,
        settings: { ...base.settings, ...(saved.settings || {}) },
        v2: {
          ...v2s,
          xp: Number.isFinite(Number(v2s.xp)) ? Number(v2s.xp) : 0,
          modules: { ...(v2s.modules && typeof v2s.modules === 'object' ? v2s.modules : {}) },
          upgrades: { ...(v2s.upgrades && typeof v2s.upgrades === 'object' ? v2s.upgrades : {}) },
          devices: { ...(v2s.devices && typeof v2s.devices === 'object' ? v2s.devices : {}) },
        },
      };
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

  /* объект v2 всегда на месте: xp, modules, upgrades (+ devices и прочие поля модулей) */
  function v2bag(obj, key) {
    if (!obj[key] || typeof obj[key] !== 'object' || Array.isArray(obj[key])) obj[key] = {};
  }

  function ensureV2() {
    if (!data.v2 || typeof data.v2 !== 'object' || Array.isArray(data.v2)) {
      data.v2 = { xp: 0, modules: {}, upgrades: {}, devices: {} };
    }
    const v = data.v2;
    const n = Number(v.xp);
    v.xp = Number.isFinite(n) ? n : 0;
    v2bag(v, 'modules');
    v2bag(v, 'upgrades');
    v2bag(v, 'devices');
    return v;
  }

  ED.store = {
    get data() { return data; },
    save,
    /* помощники лаборатории 2.0 — тот же объект, что ED.store.data.v2 */
    v2: {
      ensure: ensureV2,
      xp() { return ensureV2().xp; },
      addXp(n) {
        const v = ensureV2();
        v.xp = Math.max(0, (Number(v.xp) || 0) + (Number(n) || 0));
        save();
        return v.xp;
      },
      module(id) {
        const cur = ensureV2().modules[id];
        return (cur && typeof cur === 'object' && !Array.isArray(cur)) ? cur : {};
      },
      patchModule(id, patch) {
        const v = ensureV2();
        const cur = (v.modules[id] && typeof v.modules[id] === 'object' && !Array.isArray(v.modules[id])) ? v.modules[id] : {};
        v.modules[id] = { ...cur, ...(patch || {}) };
        save();
        return v.modules[id];
      },
      upgrade(id) {
        const val = ensureV2().upgrades[id];
        return val == null ? 0 : val;
      },
      setUpgrade(id, value) {
        ensureV2().upgrades[id] = value;
        save();
        return value;
      },
    },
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
