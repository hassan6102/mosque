import {
  collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, query, where, orderBy, limit,
  startAfter, serverTimestamp, getCountFromServer, writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { clearCache } from '../lib/cache';

const toObj = (s) => ({ id: s.id, ...s.data() });

// يحذف القيم undefined لأن Firestore يرفضها.
export function clean(v) {
  if (Array.isArray(v)) return v.map(clean);
  if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
    return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, clean(x)]));
  }
  return v;
}

export async function getById(col, id) {
  const s = await getDoc(doc(db, col, id));
  return s.exists() ? toObj(s) : null;
}

/** صفحة من المستندات. where: [[field, op, value]] — order: [field, 'asc'|'desc'] */
export async function listPage(col, { where: w = [], order = ['createdAt', 'desc'], size = 12, after = null } = {}) {
  const c = w.map(([f, o, v]) => where(f, o, v));
  if (order) c.push(orderBy(order[0], order[1]));
  if (after) c.push(startAfter(after));
  c.push(limit(size));
  const snap = await getDocs(query(collection(db, col), ...c));
  return { items: snap.docs.map(toObj), cursor: snap.docs[snap.docs.length - 1] || null, hasMore: snap.docs.length === size };
}

export const listPublished = (col, opts = {}) => listPage(col, { ...opts, where: [['published', '==', true], ...(opts.where || [])] });

export async function findWhere(col, w, max = 500) {
  const snap = await getDocs(query(collection(db, col), ...w.map(([f, o, v]) => where(f, o, v)), limit(max)));
  return snap.docs.map(toObj);
}

export async function createItem(col, data) {
  const ref = await addDoc(collection(db, col), clean({ ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  clearCache();
  return ref.id;
}
export async function updateItem(col, id, data) {
  await updateDoc(doc(db, col, id), clean({ ...data, updatedAt: serverTimestamp() }));
  clearCache();
}
export async function removeItem(col, id) {
  await deleteDoc(doc(db, col, id));
  clearCache();
}

export async function countOf(col, w = []) {
  const s = await getCountFromServer(query(collection(db, col), ...w.map(([f, o, v]) => where(f, o, v))));
  return s.data().count;
}

/** ينفذ عمليات دفعية مقسمة (حد Firestore: 500 عملية لكل دفعة). */
export async function runBatches(items, apply) {
  for (let i = 0; i < items.length; i += 400) {
    const batch = writeBatch(db);
    items.slice(i, i + 400).forEach((it) => apply(batch, it));
    await batch.commit();
  }
  clearCache();
}
export const newDocRef = (col) => doc(collection(db, col));
export const docRef = (col, id) => doc(db, col, id);
export { serverTimestamp, writeBatch, db };

/** إرسال نموذج من الزائر (إنشاء فقط). الحقول يجب أن تطابق قواعد Firestore تمامًا (بدون updatedAt). */
export async function submitPublic(col, data) {
  await addDoc(collection(db, col), clean({ ...data, status: 'new', createdAt: serverTimestamp() }));
}

import { setDoc } from 'firebase/firestore';
/** حفظ مستند إعدادات (دمج) في site_settings. */
export async function saveSettingsDoc(id, data) {
  await setDoc(docRef('site_settings', id), clean({ ...data, updatedAt: serverTimestamp() }), { merge: true });
  clearCache();
}
