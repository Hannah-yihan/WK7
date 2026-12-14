// ---------- Mood scale (matches the 1–5 values the server expects) ----------
const MOODS = {
  1: { emoji: '😞', label: 'Rough', color: '#7f8ba6' },
  2: { emoji: '😕', label: 'Meh', color: '#9a8fa8' },
  3: { emoji: '😐', label: 'Okay', color: '#8b8681' },
  4: { emoji: '🙂', label: 'Good', color: '#5f9c78' },
  5: { emoji: '😄', label: 'Great', color: '#e2725b' },
};

const NOTE_MAX = 200;

const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];
const WEEKDAYS_LONG = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// ---------- DOM ----------
const form = document.getElementById('moodForm');
const picker = document.getElementById('moodPicker');
const noteInput = document.getElementById('note');
const counter = document.getElementById('counter');
const submitBtn = document.getElementById('submitBtn');
const hint = document.getElementById('formHint');
const list = document.getElementById('entryList');
const emptyState = document.getElementById('emptyState');
const statsBox = document.getElementById('stats');
const statWeek = document.getElementById('statWeek');
const statTotal = document.getElementById('statTotal');
const statAvg = document.getElementById('statAvg');
const todayLabel = document.getElementById('todayLabel');

let selectedMood = null;

// ---------- Helpers ----------
function pad(n) {
  return String(n).padStart(2, '0');
}

function formatToday(d) {
  return `${WEEKDAYS_LONG[d.getDay()]}, ${MONTHS_LONG[d.getMonth()]} ${d.getDate()}`;
}

function formatEntryTime(iso) {
  const d = new Date(iso);
  const hours = d.getHours();
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  const meridiem = hours < 12 ? 'AM' : 'PM';
  return `${WEEKDAYS_SHORT[d.getDay()]}, ${MONTHS_SHORT[d.getMonth()]} ${d.getDate()} · ${hour12}:${pad(d.getMinutes())} ${meridiem}`;
}

function dayKey(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function showHint(text, type = '') {
  hint.textContent = text;
  hint.className = `hint ${type}`.trim();
}

// Everything users type is escaped before it touches the DOM
function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

// ---------- Page header date ----------
todayLabel.textContent = formatToday(new Date());

// ---------- Picking a mood ----------
picker.addEventListener('click', (e) => {
  const btn = e.target.closest('.mood');
  if (!btn) return;

  picker.querySelectorAll('.mood').forEach((el) => {
    el.classList.remove('selected');
    el.setAttribute('aria-checked', 'false');
  });

  btn.classList.add('selected');
  btn.setAttribute('aria-checked', 'true');
  selectedMood = Number(btn.dataset.mood);

  showHint('');
});

// ---------- Character counter ----------
noteInput.addEventListener('input', () => {
  counter.textContent = `${noteInput.value.length} / ${NOTE_MAX}`;
});

// ---------- Submit: POST /new-data ----------
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  if (selectedMood === null) {
    showHint('Pick a mood first.', 'err');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving…';
  showHint('');

  try {
    const res = await fetch('/new-data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mood: selectedMood,
        note: noteInput.value.trim(),
      }),
    });

    const data = await res.json();

    if (!res.ok || !data.ok) {
      throw new Error(data.message || 'The server could not save this entry.');
    }

    // Reset the form after a successful save
    form.reset();
    counter.textContent = `0 / ${NOTE_MAX}`;
    picker.querySelectorAll('.mood').forEach((el) => {
      el.classList.remove('selected');
      el.setAttribute('aria-checked', 'false');
    });
    selectedMood = null;

    showHint('Saved — today is on the record ✓', 'ok');

    // Re-fetch the list so the new entry shows up right away
    await loadEntries();
  } catch (err) {
    showHint(err.message || 'Something went wrong. Please try again.', 'err');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Log today';
  }
});

// ---------- Read data: GET /data ----------
async function loadEntries() {
  try {
    const res = await fetch('/data');
    if (!res.ok) throw new Error('Could not load your entries.');

    const data = await res.json();
    renderEntries(data.entries || []);
  } catch (err) {
    showHint(err.message || 'Entries failed to load. Try refreshing.', 'err');
  }
}

// ---------- Render ----------
function renderEntries(entries) {
  if (entries.length === 0) {
    list.innerHTML = '';
    emptyState.hidden = false;
    statsBox.hidden = true;
    return;
  }

  emptyState.hidden = true;
  statsBox.hidden = false;

  list.innerHTML = entries
    .map((entry, i) => {
      const mood = MOODS[entry.mood] || MOODS[3];
      const note = entry.note ? escapeHtml(entry.note) : '';
      return `
        <li class="entry" style="animation-delay:${Math.min(i, 10) * 30}ms">
          <div class="face">${mood.emoji}</div>
          <div class="entry-body">
            <div class="entry-head">
              <span class="entry-time">${formatEntryTime(entry.createdAt)}</span>
              <span class="entry-mood" style="color:${mood.color}">${mood.label}</span>
            </div>
            ${note ? `<p class="entry-note">${note}</p>` : ''}
          </div>
        </li>`;
    })
    .join('');

  renderStats(entries);
}

function renderStats(entries) {
  // Current week, Monday through Sunday
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setHours(0, 0, 0, 0);
  // getDay() treats Sunday as 0, so shift it to a Monday-first week
  startOfWeek.setDate(now.getDate() - ((now.getDay() + 6) % 7));

  const weekDays = new Set();
  entries.forEach((entry) => {
    const d = new Date(entry.createdAt);
    if (d >= startOfWeek) weekDays.add(dayKey(d));
  });

  const total = entries.length;
  const avg = entries.reduce((sum, e) => sum + e.mood, 0) / total;

  statWeek.textContent = weekDays.size;
  statTotal.textContent = total;
  statAvg.textContent = avg.toFixed(1);
}

// ---------- Boot ----------
loadEntries();
