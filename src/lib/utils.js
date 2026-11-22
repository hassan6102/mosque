const TZ = 'Africa/Cairo';

export const todayStr = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());

export function parseDate(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function addDays(s, n) {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}
export const diffDays = (a, b) => Math.round((parseDate(a) - parseDate(b)) / 86400000);

export const formatDate = (s) =>
  s ? new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(parseDate(s)) : '';
export const weekdayName = (s) => new Intl.DateTimeFormat('ar-EG', { weekday: 'long' }).format(parseDate(s));
export const monthName = (s) => new Intl.DateTimeFormat('ar-EG', { month: 'long' }).format(parseDate(s));
export const dayNumber = (s) => new Intl.NumberFormat('ar-EG').format(parseDate(s).getDate());

export function formatTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  return new Intl.DateTimeFormat('ar-EG', { hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(2000, 0, 1, h, m));
}
export const formatTimestamp = (ts) =>
  ts && typeof ts.toDate === 'function' ? new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium' }).format(ts.toDate()) : '';

export const formatMoney = (n) =>
  n === null || n === undefined || n === '' ? '' : `${new Intl.NumberFormat('ar-EG').format(Number(n))} جنيه`;

export function slugify(t = '') {
  return String(t).trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60);
}
export const itemPath = (base, item, titleKey = 'title') =>
  `/${base}/${item.id}/${encodeURIComponent(slugify(item[titleKey] || item.name || ''))}`;

export function extractYouTubeId(url = '') {
  try {
    const u = new URL(String(url).trim());
    const h = u.hostname.replace(/^(www|m|music)\./, '');
    let id = null;
    if (h === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
    else if (h === 'youtube.com' || h === 'youtube-nocookie.com') {
      if (u.pathname === '/watch') id = u.searchParams.get('v');
      else {
        const m = u.pathname.match(/^\/(embed|shorts|live|v)\/([^/?]+)/);
        if (m) id = m[2];
      }
    }
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export const safeUrl = (u) => (/^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : null);

export const isPhone = (v) => /^\+?[0-9\s-]{8,16}$/.test(String(v || '').trim());

export function whatsappLink(num) {
  let d = String(num || '').replace(/\D/g, '');
  if (!d) return null;
  if (d.startsWith('00')) d = d.slice(2);
  else if (d.startsWith('0')) d = `20${d.slice(1)}`;
  return `https://wa.me/${d}`;
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

export const truncate = (s = '', n = 140) => (s.length > n ? `${s.slice(0, n).trim()}…` : s);

export function errorMessage(e) {
  const code = e?.code || '';
  if (code === 'permission-denied') return 'ليست لديك صلاحية لتنفيذ هذه العملية.';
  if (code === 'unavailable' || code === 'auth/network-request-failed') return 'تعذر الاتصال بالإنترنت. تحقق من اتصالك وحاول مرة أخرى.';
  if (code === 'failed-precondition') return 'الاستعلام يحتاج إلى فهرس في Firestore. انشر ملف firestore.indexes.json أو افتح الرابط الظاهر في وحدة تحكم المتصفح.';
  if (code === 'resource-exhausted') return 'تم تجاوز الحد المسموح به مؤقتًا. حاول لاحقًا.';
  return e?.message && /[\u0600-\u06FF]/.test(e.message) ? e.message : 'حدث خطأ غير متوقع. حاول مرة أخرى.';
}
