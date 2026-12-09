/* Энергодетектив API + раздача статики */
const path = require('path');
const express = require('express');
const cors = require('cors');
const store = require('./store');

const app = express();
const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.PORT) || 3000;

app.disable('x-powered-by');
app.use(cors({ origin: true }));
app.use(express.json({ limit: '256kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'energodetektiv', ts: Date.now() });
});

app.post('/api/class', (req, res) => {
  const db = store.load();
  let code = store.normalizeCode(req.body && req.body.code);
  if (!code) {
    do { code = store.makeCode(); } while (db.classes[code]);
  }
  const cls = store.getClass(db, code);
  store.save(db);
  res.json({
    code: cls.code,
    students: store.leaderboard(cls, 50),
    count: Object.keys(cls.students).length,
  });
});

app.get('/api/class/:code', (req, res) => {
  const db = store.load();
  const code = store.normalizeCode(req.params.code);
  const cls = db.classes[code];
  if (!cls) {
    res.status(404).json({ error: 'class_not_found', code });
    return;
  }
  res.json({
    code: cls.code,
    students: store.leaderboard(cls, 80),
    count: Object.keys(cls.students).length,
    createdAt: cls.createdAt,
  });
});

app.post('/api/class/:code/progress', (req, res) => {
  const db = store.load();
  const code = store.normalizeCode(req.params.code);
  if (!code) {
    res.status(400).json({ error: 'bad_code' });
    return;
  }
  const body = req.body || {};
  const name = String(body.name || '').trim();
  if (!name || name === 'Без имени') {
    res.status(400).json({ error: 'empty_name' });
    return;
  }
  const cls = store.getClass(db, code);
  const student = store.upsertStudent(cls, body);
  store.save(db);
  res.json({
    ok: true,
    code: cls.code,
    student,
    leaderboard: store.leaderboard(cls, 30),
  });
});

app.get('/api/class/:code/leaderboard', (req, res) => {
  const db = store.load();
  const code = store.normalizeCode(req.params.code);
  const cls = db.classes[code];
  if (!cls) {
    res.status(404).json({ error: 'class_not_found', code });
    return;
  }
  res.json({ code: cls.code, students: store.leaderboard(cls, 50) });
});

/* статика игры */
app.use(express.static(ROOT, {
  extensions: ['html'],
  setHeaders(res, filePath) {
    if (/\.(js|css|json|svg|wav|mp3)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=120');
    }
  },
}));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(ROOT, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`energodetektiv on :${PORT}`);
});
