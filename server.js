import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSONFilePreset } from 'lowdb/node';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_FILE = path.join(__dirname, 'db.json');
const MOOD_MIN = 1;
const MOOD_MAX = 5;
const NOTE_MAX = 200;

const app = express();
const PORT = process.env.PORT || 3000;

// ---------- Database ----------
// Creates the file if it does not exist, seeded with { moods: [] }
const db = await JSONFilePreset(DB_FILE, { moods: [] });

// ---------- Middleware ----------
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Route 1: serve the static page ----------
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ---------- Route 2: receive a POST and store it in lowdb ----------
app.post('/new-data', async (req, res) => {
  const mood = Number(req.body?.mood);
  const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';

  if (!Number.isInteger(mood) || mood < MOOD_MIN || mood > MOOD_MAX) {
    return res.status(400).json({ ok: false, message: 'Mood must be a whole number between 1 and 5.' });
  }
  if (note.length > NOTE_MAX) {
    return res.status(400).json({ ok: false, message: `Keep the note under ${NOTE_MAX} characters.` });
  }

  const entry = {
    id: crypto.randomUUID(),
    mood,
    note,
    createdAt: new Date().toISOString(),
  };

  db.data.moods.push(entry);
  await db.write();

  res.status(201).json({ ok: true, message: 'Saved to the database.', entry });
});

// ---------- Route 3: send the stored data back to the client ----------
app.get('/data', (req, res) => {
  const entries = [...db.data.moods].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  res.json({ ok: true, count: entries.length, entries });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Mood journal running at http://localhost:${PORT}`);
});
