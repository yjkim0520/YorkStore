const moneyFmt = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' });
export const money = v => moneyFmt.format(Number(v || 0));

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const CARD_RE = /^[0-9 -]{12,23}$/;

// Jackson may send LocalDateTime as an ISO string or as [y, m, d, h, mi, s]; handle both.
export function toDate(v) {
  if (Array.isArray(v)) {
    const [y, m, d, h = 0, mi = 0, s = 0] = v;
    return new Date(y, m - 1, d, h, mi, s);
  }
  return new Date(v);
}

export function fmtDate(v) {
  if (!v) return '';
  const d = toDate(v);
  return isNaN(d) ? String(v) : d.toLocaleString('en-CA', { dateStyle: 'medium', timeStyle: 'short' });
}

export function dayKey(v) {
  const d = toDate(v);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function maskCard(c) {
  const digits = String(c || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.length >= 4 ? '•••• ' + digits.slice(-4) : '••••';
}
