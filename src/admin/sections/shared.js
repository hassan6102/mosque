import { getSettings } from '../../services/public';
import { DEFAULT_LISTS } from '../../lib/constants';
import { findWhere } from '../../services/db';

/** يجلب قائمة قابلة للتعديل من إعدادات الموقع، مع قائمة افتراضية إن لم تُضبط. */
export const listLoader = (name) => async () => {
  const s = await getSettings();
  return s.lists?.[name]?.length ? s.lists[name] : DEFAULT_LISTS[name];
};

/** قائمة الشيوخ للاختيار. المشرف بلا صلاحية «الشيوخ» يرى المنشورين فقط (حسب القواعد). */
export async function loadSheikhOptions() {
  let items;
  try { items = await findWhere('sheikhs', [], 300); } catch { items = await findWhere('sheikhs', [['published', '==', true]], 300); }
  return items.sort((a, b) => a.name.localeCompare(b.name, 'ar')).map((s) => ({ value: s.id, label: s.name + (s.published ? '' : ' (مخفي)'), name: s.name }));
}

export const uniqueOf = (items, key) => [...new Set(items.map((i) => i[key]).filter(Boolean))].map((v) => ({ value: v, label: v }));
