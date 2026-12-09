/* простой JSON-store для классов и детективов (файл на диске Render) */
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.ED_DATA_DIR || path.join(__dirname, '..', 'data');
const FILE = path.join(DATA_DIR, 'ed-store.json');

function empty() {
  return { classes: {}, updatedAt: Date.now() };
}

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function load() {
  ensureDir();
  try {
    if (!fs.existsSync(FILE)) return empty();
    const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    if (!raw || typeof raw !== 'object') return empty();
    if (!raw.classes || typeof raw.classes !== 'object') raw.classes = {};
    return raw;
  } catch (e) {
    return empty();
  }
}

function save(db) {
  ensureDir();
  db.updatedAt = Date.now();
  const tmp = `${FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 0));
  fs.renameSync(tmp, FILE);
}

function makeCode() {
  const letters = 'АБВГДЕЖЗИКЛМНПРСТУФХЧШ';
  const n = 5 + Math.floor(Math.random() * 6);
  const L = letters[Math.floor(Math.random() * letters.length)];
  const num = Math.floor(1000 + Math.random() * 9000);
  return `ЭГ-${n}${L}-${num}`;
}

function normalizeCode(code) {
  return String(code || '').trim().toUpperCase().replace(/\s+/g, '');
}

function getClass(db, code) {
  const id = normalizeCode(code);
  if (!id) return null;
  if (!db.classes[id]) {
    db.classes[id] = {
      code: id,
      createdAt: Date.now(),
      students: {},
    };
  }
  return db.classes[id];
}

function upsertStudent(cls, body) {
  const name = String(body.name || 'Без имени').trim().slice(0, 48) || 'Без имени';
  const key = String(body.clientId || name).trim().slice(0, 64) || name;
  const prev = cls.students[key] || {};
  const next = {
    name,
    clientId: key,
    xp: Math.max(0, Math.round(Number(body.xp) || 0)),
    stars: Math.max(0, Math.round(Number(body.stars) || 0)),
    caseDone: Math.max(0, Math.min(3, Math.round(Number(body.caseDone) || 0))),
    events: Math.max(0, Math.min(3, Math.round(Number(body.events) || 0))),
    verdictN: Math.max(0, Math.round(Number(body.verdictN) || 0)),
    links: Math.max(0, Math.round(Number(body.links) || 0)),
    modules: body.modules && typeof body.modules === 'object' ? body.modules : (prev.modules || {}),
    updatedAt: Date.now(),
  };
  /* не понижаем XP/звёзды при устаревшем клиенте */
  next.xp = Math.max(prev.xp || 0, next.xp);
  next.stars = Math.max(prev.stars || 0, next.stars);
  next.caseDone = Math.max(prev.caseDone || 0, next.caseDone);
  next.events = Math.max(prev.events || 0, next.events);
  next.verdictN = Math.max(prev.verdictN || 0, next.verdictN);
  next.links = Math.max(prev.links || 0, next.links);
  cls.students[key] = next;
  return next;
}

function leaderboard(cls, limit = 30) {
  return Object.values(cls.students || {})
    .sort((a, b) => (b.xp - a.xp) || (b.stars - a.stars) || String(a.name).localeCompare(b.name, 'ru'))
    .slice(0, limit);
}

module.exports = {
  load,
  save,
  makeCode,
  normalizeCode,
  getClass,
  upsertStudent,
  leaderboard,
};
