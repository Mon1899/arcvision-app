export function uid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2);
}

export function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function fmtDate(d) {
  if (!d) return '—';
  const dt = new Date(d + 'T00:00:00');
  if (isNaN(dt)) return d;
  return dt.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function makeShareCode() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const values = new Uint32Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(values);
  } else {
    for (let i = 0; i < values.length; i++) values[i] = Math.floor(Math.random() * 0xffffffff);
  }
  const code = Array.from(values, value => chars[value % chars.length]).join('');
  return code.slice(0, 3) + '-' + code.slice(3);
}

export const DEFAULT_CATEGORIES = [
  'Demolition & Construction', 'Plastering', 'Marble', 'Ceramic', 'Electrical',
  'Water Heaters', 'Plumbing', 'AC', 'Gypsum Board', 'Wood Workshop',
  'Glass & Vitrolite', 'Tempered Glass', 'Painting', 'Ironwork', 'Aluminum',
  'General Expenses', 'Design'
];
