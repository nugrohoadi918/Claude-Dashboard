const PREFIX = 'smc_';

export const storage = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  },
  set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch (e) { console.warn('Storage full', e); }
  },
  remove(key) {
    localStorage.removeItem(PREFIX + key);
  },
  keys() {
    const out = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith(PREFIX)) out.push(k.slice(PREFIX.length));
    }
    return out;
  }
};

export const INSTRUMENTS = ['XAUUSD', 'NASDAQ', 'Silver', 'Crypto'];
export const TIMEFRAMES = ['D1', 'H4', 'H1'];
export const EXEC_TF = { XAUUSD: 'M15', NASDAQ: 'M5/M15', Silver: 'M15', Crypto: 'M5' };

export const SESSIONS = [
  { name: 'Asia (Tokyo)', start: '06:00', end: '15:00', color: '#fbbf24' },
  { name: 'London', start: '14:00', end: '23:00', color: '#60a5fa' },
  { name: 'New York', start: '19:30', end: '04:00', color: '#f472b6' },
];

export function getCurrentSession() {
  const now = new Date();
  const h = now.getHours();
  const m = now.getMinutes();
  const t = h * 60 + m;
  for (const s of SESSIONS) {
    const [sh, sm] = s.start.split(':').map(Number);
    const [eh, em] = s.end.split(':').map(Number);
    const st = sh * 60 + sm;
    const et = eh * 60 + em;
    if (et < st) {
      if (t >= st || t < et) return s;
    } else {
      if (t >= st && t < et) return s;
    }
  }
  return null;
}

export function formatDate(d) {
  if (!d) d = new Date();
  return d.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
