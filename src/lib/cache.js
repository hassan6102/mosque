// تخزين مؤقت في الذاكرة لتقليل قراءات Firestore أثناء التنقل داخل الجلسة.
const mem = new Map();

export async function memo(key, fn, ttlMs = 5 * 60 * 1000) {
  const hit = mem.get(key);
  if (hit && Date.now() - hit.t < ttlMs) return hit.v;
  const v = await fn();
  mem.set(key, { v, t: Date.now() });
  return v;
}
export const clearCache = () => mem.clear();
