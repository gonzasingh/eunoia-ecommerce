export const money = (n) =>
  '$' + Number(n || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const money0 = (n) => '$' + Math.round(Number(n || 0)).toLocaleString('es-AR');

export const signed0 = (n) => (n < 0 ? '−' : '') + money0(Math.abs(n));

const pad = (n) => String(n).padStart(2, '0');
const fmt = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;

export function weekStart(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

export function weekRange(date = new Date()) {
  const a = weekStart(date);
  const b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 6);
  return `${fmt(a)} a ${fmt(b)}`;
}

export function weekKey(date = new Date()) {
  const a = weekStart(date);
  return a.getFullYear() * 10000 + (a.getMonth() + 1) * 100 + a.getDate();
}

export const formatDate = (ts) => new Date(ts).toLocaleDateString('es-AR');
export const formatTime = (ts) =>
  new Date(ts).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });

export const toInputDate = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const fromInputDate = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12).getTime();
};
