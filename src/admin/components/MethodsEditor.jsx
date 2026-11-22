import { Plus, Trash2 } from 'lucide-react';
import { Field, Select, Toggle } from '../../components/ui/Form';
import { DONATION_TYPES } from '../../lib/constants';

const newMethod = () => ({ id: Math.random().toString(36).slice(2, 10), type: 'vodafone_cash', label: '', value: '', description: '', active: true });

/** محرر وسائل التبرع الخاصة بالحالة (مخزنة داخل مستند الحالة). */
export default function MethodsEditor({ value = [], onChange }) {
  const list = Array.isArray(value) ? value : [];
  const upd = (i, patch) => onChange(list.map((m, idx) => (idx === i ? { ...m, ...patch } : m)));
  return (
    <div className="grid gap-3">
      {list.length === 0 && <p className="rounded-lg bg-ivory p-3 text-sm text-mute">لا توجد وسائل تبرع خاصة بهذه الحالة. ستُعرض الحالة بدون بيانات تبرع.</p>}
      {list.map((m, i) => (
        <div key={m.id} className="grid gap-3 rounded-lg border border-line bg-ivory p-3 sm:grid-cols-2">
          <Field label="النوع"><Select value={m.type} onChange={(v) => upd(i, { type: v })} options={Object.entries(DONATION_TYPES).map(([value, label]) => ({ value, label }))} /></Field>
          <Field label="الاسم المعروض (اختياري)"><input className="input" value={m.label} onChange={(e) => upd(i, { label: e.target.value })} maxLength={60} /></Field>
          <Field label="الرقم أو الحساب" required className="sm:col-span-2">
            <input className="input" dir="ltr" style={{ textAlign: 'start' }} value={m.value} onChange={(e) => upd(i, { value: e.target.value })} maxLength={100} />
          </Field>
          <Field label="وصف مختصر (اختياري)" className="sm:col-span-2"><input className="input" value={m.description} onChange={(e) => upd(i, { description: e.target.value })} maxLength={160} /></Field>
          <div className="flex items-center justify-between sm:col-span-2">
            <Toggle checked={m.active} onChange={(v) => upd(i, { active: v })} label={m.active ? 'مفعّلة (ظاهرة للزوار)' : 'مخفية'} />
            <button type="button" className="btn-ghost btn-sm text-red-700" onClick={() => onChange(list.filter((_, idx) => idx !== i))}><Trash2 size={15} /> حذف الوسيلة</button>
          </div>
        </div>
      ))}
      <button type="button" className="btn-outline btn-sm w-fit" onClick={() => onChange([...list, newMethod()])}><Plus size={15} /> إضافة وسيلة تبرع</button>
    </div>
  );
}
