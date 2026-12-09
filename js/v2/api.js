/* клиент API: класс / прогресс / рейтинг. Без сети — тихо падает на localStorage. */
(function (ED) {
  const KEY_CODE = 'energodetektiv-class-code-v1';
  const KEY_CID = 'energodetektiv-client-id-v1';

  function base() {
    try {
      if (typeof location !== 'undefined' && /^https?:/i.test(location.origin)) return location.origin;
    } catch (e) { /* file:// */ }
    return '';
  }

  function clientId() {
    try {
      let id = localStorage.getItem(KEY_CID);
      if (!id) {
        id = `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
        localStorage.setItem(KEY_CID, id);
      }
      return id;
    } catch (e) {
      return `c-${Date.now()}`;
    }
  }

  function classCode() {
    try { return (localStorage.getItem(KEY_CODE) || '').trim(); } catch (e) { return ''; }
  }

  function setClassCode(code) {
    try { localStorage.setItem(KEY_CODE, String(code || '').trim()); } catch (e) { /* */ }
  }

  async function req(method, path, body) {
    const root = base();
    if (!root || root.startsWith('file:')) return null;
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = setTimeout(() => { try { if (ctrl) ctrl.abort(); } catch (e) { /* */ } }, 4500);
    try {
      const res = await fetch(`${root}${path}`, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
        signal: ctrl ? ctrl.signal : undefined,
      });
      clearTimeout(t);
      if (!res.ok) return null;
      return await res.json();
    } catch (e) {
      clearTimeout(t);
      return null;
    }
  }

  function snapshot() {
    const d = (ED.store && ED.store.data) || {};
    const settings = d.settings || {};
    const cases = d.cases || {};
    const events = d.events || {};
    const v2 = d.v2 || {};
    const caseIds = ['apartment', 'college', 'city'];
    const eventIds = ['water', 'earth', 'car'];
    const caseDone = caseIds.filter((id) => cases[id] && cases[id].done).length;
    const stars = caseIds.reduce((a, id) => a + ((cases[id] && cases[id].stars) || 0), 0);
    const evDone = eventIds.filter((id) => events[id] && events[id].done).length;
    const answers = (v2.verdict && v2.verdict.answers) || {};
    return {
      clientId: clientId(),
      name: (settings.name || '').trim() || 'Без имени',
      xp: Math.max(0, Math.round(Number(v2.xp) || 0)),
      stars,
      caseDone,
      events: evDone,
      verdictN: Object.keys(answers).length,
      links: Array.isArray(v2.links) ? v2.links.length : 0,
      modules: v2.modules || {},
    };
  }

  const api = {
    online: false,
    lastBoard: [],

    async health() {
      const h = await req('GET', '/api/health');
      api.online = !!(h && h.ok);
      return api.online;
    },

    async ensureClass(preferred) {
      const code = preferred || classCode();
      const data = await req('POST', '/api/class', code ? { code } : {});
      if (data && data.code) {
        setClassCode(data.code);
        api.lastBoard = data.students || [];
        api.online = true;
        return data;
      }
      return null;
    },

    async loadClass(code) {
      const c = code || classCode();
      if (!c) return null;
      const data = await req('GET', `/api/class/${encodeURIComponent(c)}`);
      if (data && data.code) {
        setClassCode(data.code);
        api.lastBoard = data.students || [];
        api.online = true;
      }
      return data;
    },

    async pushProgress() {
      const c = classCode();
      if (!c) return null;
      const snap = snapshot();
      const named = snap.name && snap.name !== 'Без имени';
      const live = named || snap.xp || snap.stars || snap.caseDone || snap.events || snap.verdictN || snap.links;
      if (!live) return null;
      const data = await req('POST', `/api/class/${encodeURIComponent(c)}/progress`, snap);
      if (data && data.leaderboard) {
        api.lastBoard = data.leaderboard;
        api.online = true;
      }
      return data;
    },

    async leaderboard(code) {
      const c = code || classCode();
      if (!c) return [];
      const data = await req('GET', `/api/class/${encodeURIComponent(c)}/leaderboard`);
      if (data && data.students) {
        api.lastBoard = data.students;
        api.online = true;
        return data.students;
      }
      return api.lastBoard || [];
    },

    classCode,
    setClassCode,
    clientId,
  };

  ED.api = api;

  /* после XP / смены профиля — тихий sync */
  const boot = async () => {
    await api.health();
    if (!api.online) return;
    const code = classCode();
    if (!code) await api.ensureClass();
    else {
      const loaded = await api.loadClass(code);
      if (!loaded) await api.ensureClass(code);
    }
    if (ED.store && ED.store.data) await api.pushProgress();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { setTimeout(boot, 400); });
  else setTimeout(boot, 400);
})(window.ED = window.ED || {});
