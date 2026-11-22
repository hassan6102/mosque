import { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Eye, EyeOff, Ban, RotateCcw, Search, Repeat, MapPin } from 'lucide-react';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import { Modal, useConfirm } from '../components/ui/Modal';
import { PageLoader, ErrorState, EmptyState, LoadMore, Badge, Spinner } from '../components/ui/Feedback';
import { Field, Select } from '../components/ui/Form';
import { FormFields, validateFields, buildData } from './components/CrudPage';
import { mosquesCfg } from './sections/Sections';
import { loadSheikhOptions } from './sections/shared';
import { useToast } from '../context/ToastContext';
import { usePaged } from '../hooks/useAsync';
import { listPage, updateItem, createItem, removeItem, findWhere, runBatches, docRef, newDocRef, serverTimestamp, db } from '../services/db';
import { EVENT_TYPES } from '../lib/constants';
import { todayStr, addDays, diffDays, formatDate, formatTime, errorMessage, safeUrl } from '../lib/utils';

const VIS = { published: 'منشورة', cancelled: 'ملغاة (تظهر بعلامة «ملغاة»)', hidden: 'مخفية عن الزوار' };
const visOf = (e) => (!e.published ? 'hidden' : e.cancelled ? 'cancelled' : 'published');
const snapOf = (m) => ({ name: m.name, governorate: m.governorate, area: m.area, address: m.address, mapsUrl: m.mapsUrl || '' });
const SCOPES = [['one', 'هذا الدرس فقط'], ['all', 'جميع دروس السلسلة'], ['upcoming', 'هذا الدرس والدروس القادمة فقط']];

function ScopePicker({ value, onChange }) {
  return (
    <fieldset className="rounded-lg border border-gold-light bg-gold-soft/60 p-4 sm:col-span-2">
      <legend className="px-2 text-sm font-bold text-gold-dark">هذا الدرس ضمن سلسلة أسبوعية، على أيٍّ منها تطبّق العملية؟</legend>
      <div className="grid gap-2">
        {SCOPES.map(([k, l]) => (
          <label key={k} className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="radio" name="scope" checked={value === k} onChange={() => onChange(k)} /> {l}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const blank = () => ({ title: '', type: 'lesson', sheikhIds: [], mosqueId: '', date: '', startTime: '', endTime: '', description: '', vis: 'published', recurring: false, weeks: '8', scope: 'one' });

export default function EventsAdmin() {
  const toast = useToast();
  const confirm = useConfirm();
  const [tab, setTab] = useState('upcoming');
  const [q, setQ] = useState('');
  const [flt, setFlt] = useState({ vis: '', type: '', mosque: '' });
  const today = todayStr();

  const paged = usePaged((after) => (tab === 'upcoming'
    ? listPage('events', { order: ['date', 'asc'], where: [['date', '>=', today]], size: 25, after })
    : listPage('events', { order: ['date', 'desc'], where: [['date', '<', today]], size: 25, after })), [tab]);

  const [sheikhs, setSheikhs] = useState([]);
  const [mosques, setMosques] = useState([]);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [newMosque, setNewMosque] = useState(null);
  const [del, setDel] = useState(null);

  const loadMosques = async () => {
    const snap = await getDocs(query(collection(db, 'mosques'), limit(500)));
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    setMosques(list);
    return list;
  };
  useEffect(() => {
    loadSheikhOptions().then(setSheikhs).catch(() => toast.error('تعذر تحميل قائمة الشيوخ.'));
    loadMosques().catch(() => toast.error('تعذر تحميل قائمة المساجد.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shown = useMemo(() => paged.items.filter((e) => {
    if (q.trim() && !`${e.title} ${(e.sheikhNames || []).join(' ')} ${e.mosque?.name || ''}`.includes(q.trim())) return false;
    if (flt.vis && visOf(e) !== flt.vis) return false;
    if (flt.type && e.type !== flt.type) return false;
    if (flt.mosque && e.mosqueId !== flt.mosque) return false;
    return true;
  }), [paged.items, q, flt]);

  const openForm = (ev = null) => {
    setErrors({});
    setForm(ev ? {
      id: ev.id, orig: ev, title: ev.title, type: ev.type, sheikhIds: ev.sheikhIds || [], mosqueId: ev.mosqueId || '', date: ev.date, startTime: ev.startTime,
      endTime: ev.endTime || '', description: ev.description || '', vis: visOf(ev), recurring: false, weeks: '8', scope: 'one',
    } : blank());
  };
  const set = (k, v) => { setForm((p) => ({ ...p, [k]: v })); setErrors((p) => ({ ...p, [k]: undefined })); };

  const validate = () => {
    const e = {};
    if (form.title.trim().length < 3) e.title = 'أدخل عنوانًا من 3 أحرف على الأقل.';
    if (!form.mosqueId) e.mosqueId = 'اختر المسجد أو أضف مسجدًا جديدًا.';
    if (!form.date) e.date = 'التاريخ مطلوب.';
    if (!form.startTime) e.startTime = 'وقت البداية مطلوب.';
    if (form.endTime && form.startTime && form.endTime <= form.startTime) e.endTime = 'وقت النهاية يجب أن يكون بعد البداية.';
    if (form.recurring && !(Number(form.weeks) >= 2 && Number(form.weeks) <= 52)) e.weeks = 'عدد الأسابيع من 2 إلى 52.';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const save = async (ev) => {
    ev.preventDefault();
    if (!validate()) { toast.error('راجع الحقول المعلّمة.'); return; }
    setBusy(true);
    try {
      const isEdit = !!form.id;
      const mosque = mosques.find((m) => m.id === form.mosqueId);
      const unchangedMosque = isEdit && form.orig.mosqueId === form.mosqueId;
      // بيانات المسجد الأصلية في سجل المساجد لا تتغير هنا؛ الدرس يحتفظ بنسخة من بياناته وقت الاختيار.
      const snapshot = unchangedMosque ? form.orig.mosque : snapOf(mosque);
      const chosen = sheikhs.filter((s) => form.sheikhIds.includes(s.value));
      const common = {
        title: form.title.trim(), type: form.type, sheikhIds: chosen.map((s) => s.value), sheikhNames: chosen.map((s) => s.name),
        mosqueId: form.mosqueId, mosque: snapshot, startTime: form.startTime, endTime: form.endTime || '', description: form.description.trim(),
        published: form.vis !== 'hidden', cancelled: form.vis === 'cancelled',
      };

      if (!isEdit) {
        const count = form.recurring ? Number(form.weeks) : 1;
        const seriesId = form.recurring ? newDocRef('events').id : null;
        await runBatches(Array.from({ length: count }, (_, i) => i), (b, i) => b.set(newDocRef('events'), {
          ...common, date: addDays(form.date, 7 * i),
          ...(form.recurring ? { seriesId, seriesIndex: i + 1, seriesTotal: count } : {}),
          createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        }));
        toast.success(count > 1 ? `تمت إضافة ${count} موعدًا ضمن سلسلة أسبوعية.` : 'تمت إضافة الفعالية.');
      } else if (!form.orig.seriesId || form.scope === 'one') {
        await updateItem('events', form.id, { ...common, date: form.date });
        toast.success('تم حفظ التعديلات.');
      } else {
        const all = await findWhere('events', [['seriesId', '==', form.orig.seriesId]], 500);
        const targets = form.scope === 'all' ? all : all.filter((e) => e.date >= form.orig.date);
        const delta = diffDays(form.date, form.orig.date);
        const patch = { ...common };
        if (unchangedMosque) { delete patch.mosque; delete patch.mosqueId; }
        await runBatches(targets, (b, e) => b.update(docRef('events', e.id), { ...patch, date: addDays(e.date, delta), updatedAt: serverTimestamp() }));
        toast.success(`تم تعديل ${targets.length} موعدًا.`);
      }
      setForm(null);
      paged.reload();
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  const toggle = async (e, patch) => {
    try {
      await updateItem('events', e.id, patch);
      paged.setItems((l) => l.map((x) => (x.id === e.id ? { ...x, ...patch } : x)));
      toast.success('تم التحديث.');
    } catch (err) { toast.error(errorMessage(err)); }
  };

  const startDelete = async (e) => {
    if (e.seriesId) { setDel({ ev: e, scope: 'one' }); return; }
    if (await confirm({ title: 'تأكيد الحذف', message: `هل تريد حذف «${e.title}» نهائيًا؟`, confirmText: 'حذف' })) {
      try { await removeItem('events', e.id); toast.success('تم الحذف.'); paged.reload(); } catch (err) { toast.error(errorMessage(err)); }
    }
  };
  const runDelete = async () => {
    setBusy(true);
    try {
      const { ev, scope } = del;
      if (scope === 'one') await removeItem('events', ev.id);
      else {
        const all = await findWhere('events', [['seriesId', '==', ev.seriesId]], 500);
        const targets = scope === 'all' ? all : all.filter((x) => x.date >= ev.date);
        await runBatches(targets, (b, x) => b.delete(docRef('events', x.id)));
      }
      toast.success('تم الحذف.'); setDel(null); paged.reload();
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  const saveMosque = async (e) => {
    e.preventDefault();
    const errs = validateFields(mosquesCfg.fields, newMosque.values);
    if (Object.keys(errs).length) { setNewMosque((p) => ({ ...p, errors: errs })); return; }
    try {
      const id = await createItem('mosques', buildData(mosquesCfg.fields, newMosque.values));
      await loadMosques();
      set('mosqueId', id);
      setNewMosque(null);
      toast.success('تمت إضافة المسجد واختياره.');
    } catch (err) { toast.error(errorMessage(err)); }
  };

  const chosenMosque = form && (mosques.find((m) => m.id === form.mosqueId) || (form.orig?.mosqueId === form.mosqueId ? form.orig.mosque : null));
  const mosqueMoved = form?.orig && form.orig.mosqueId === form.mosqueId && !mosques.find((m) => m.id === form.mosqueId);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl">إدارة الدروس والفعاليات</h1>
          <p className="mt-1 text-sm text-mute">كل فعالية مرتبطة بمسجد من سجل المساجد، والدروس المتكررة تُنشأ كمواعيد مستقلة يمكن تعديل كل منها.</p>
        </div>
        <button className="btn-primary" onClick={() => openForm()}><Plus size={17} /> إضافة فعالية</button>
      </div>

      <div className="mb-4 inline-flex rounded-lg border border-line bg-white p-1" role="tablist">
        {[['upcoming', 'القادمة'], ['past', 'السابقة (الأرشيف)']].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-md px-4 py-1.5 text-sm font-semibold ${tab === k ? 'bg-green-800 text-white' : 'text-mute'}`}>{l}</button>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-[200px] flex-1"><Search size={16} className="pointer-events-none absolute start-3 top-3.5 text-mute" />
          <input className="input ps-9" placeholder="بحث بالعنوان أو الشيخ أو المسجد" value={q} onChange={(e) => setQ(e.target.value)} aria-label="بحث" /></div>
        <div className="w-40"><Select value={flt.vis} onChange={(v) => setFlt((p) => ({ ...p, vis: v }))} placeholder="كل الحالات" options={Object.entries(VIS).map(([value, label]) => ({ value, label: label.split(' ')[0] }))} aria-label="الحالة" /></div>
        <div className="w-40"><Select value={flt.type} onChange={(v) => setFlt((p) => ({ ...p, type: v }))} placeholder="كل الأنواع" options={Object.entries(EVENT_TYPES).map(([value, label]) => ({ value, label }))} aria-label="النوع" /></div>
        <div className="w-48"><Select value={flt.mosque} onChange={(v) => setFlt((p) => ({ ...p, mosque: v }))} placeholder="كل المساجد" options={mosques.map((m) => ({ value: m.id, label: m.name }))} aria-label="المسجد" /></div>
      </div>

      {paged.loading ? <PageLoader /> : paged.error ? <ErrorState error={paged.error} onRetry={paged.reload} />
        : shown.length === 0 ? <EmptyState title={paged.items.length ? 'لا نتائج مطابقة' : 'لا توجد فعاليات'} />
        : (
          <ul className="grid gap-3">
            {shown.map((e) => {
              const v = visOf(e);
              return (
                <li key={e.id} className={`card flex flex-wrap items-center gap-3 p-4 ${v === 'hidden' ? 'bg-stone-50 opacity-80' : ''}`}>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-green-900">{e.title}</p>
                      <Badge tone="bg-gold-soft text-gold-dark">{EVENT_TYPES[e.type]}</Badge>
                      {v === 'cancelled' && <Badge tone="bg-red-100 text-red-800">ملغاة</Badge>}
                      {v === 'hidden' && <Badge tone="bg-stone-200 text-stone-700">مخفية</Badge>}
                      {e.seriesId && <Badge tone="bg-green-100 text-green-800"><Repeat size={11} className="me-1" /> سلسلة {e.seriesIndex}/{e.seriesTotal}</Badge>}
                    </div>
                    <p className="mt-1 text-sm text-mute">
                      {[formatDate(e.date), [formatTime(e.startTime), e.endTime && formatTime(e.endTime)].filter(Boolean).join(' – '), e.mosque?.name, (e.sheikhNames || []).join('، ')].filter(Boolean).join(' — ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button className="btn-ghost btn-sm" title={e.cancelled ? 'إعادة تفعيل الموعد' : 'إلغاء الموعد'} aria-label={e.cancelled ? 'إعادة تفعيل' : 'إلغاء'} onClick={() => toggle(e, { cancelled: !e.cancelled })}>{e.cancelled ? <RotateCcw size={16} /> : <Ban size={16} />}</button>
                    <button className="btn-ghost btn-sm" title={e.published ? 'إخفاء' : 'نشر'} aria-label={e.published ? 'إخفاء' : 'نشر'} onClick={() => toggle(e, { published: !e.published })}>{e.published ? <EyeOff size={16} /> : <Eye size={16} className="text-green-700" />}</button>
                    <button className="btn-ghost btn-sm" title="تعديل" aria-label="تعديل" onClick={() => openForm(e)}><Pencil size={16} /></button>
                    <button className="btn-ghost btn-sm text-red-700" title="حذف" aria-label="حذف" onClick={() => startDelete(e)}><Trash2 size={16} /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      <LoadMore hasMore={paged.hasMore} loading={paged.loadingMore} onClick={paged.loadMore} />

      <Modal open={!!form} onClose={() => !busy && setForm(null)} wide title={form?.id ? 'تعديل فعالية' : 'إضافة فعالية'}
        footer={<><button className="btn-ghost" onClick={() => setForm(null)} disabled={busy}>إلغاء</button><button className="btn-primary" form="event-form" disabled={busy}>{busy && <Spinner />} حفظ</button></>}>
        {form && (
          <form id="event-form" onSubmit={save} noValidate className="grid gap-4 sm:grid-cols-2">
            {form.orig?.seriesId && <ScopePicker value={form.scope} onChange={(v) => set('scope', v)} />}
            <Field label="عنوان الفعالية" required error={errors.title} className="sm:col-span-2"><input className="input" value={form.title} maxLength={150} onChange={(e) => set('title', e.target.value)} /></Field>
            <Field label="نوع الفعالية" required><Select value={form.type} onChange={(v) => set('type', v)} options={Object.entries(EVENT_TYPES).map(([value, label]) => ({ value, label }))} /></Field>
            <Field label="الحالة"><Select value={form.vis} onChange={(v) => set('vis', v)} options={Object.entries(VIS).map(([value, label]) => ({ value, label }))} /></Field>

            <Field label="الشيخ أو الشيوخ المشاركون" className="sm:col-span-2" hint={sheikhs.length ? '' : 'لا يوجد شيوخ مسجلون. أضفهم من «إدارة الشيوخ».'}>
              <div className="flex flex-wrap gap-2">
                {sheikhs.map((s) => {
                  const on = form.sheikhIds.includes(s.value);
                  return (
                    <label key={s.value} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm font-semibold ${on ? 'border-green-800 bg-green-800 text-white' : 'border-line bg-white text-mute'}`}>
                      <input type="checkbox" className="sr-only" checked={on} onChange={() => set('sheikhIds', on ? form.sheikhIds.filter((x) => x !== s.value) : [...form.sheikhIds, s.value])} /> {s.label}
                    </label>
                  );
                })}
              </div>
            </Field>

            <Field label="المسجد" required error={errors.mosqueId} className="sm:col-span-2">
              <div className="flex gap-2">
                <div className="flex-1"><Select value={form.mosqueId} onChange={(v) => set('mosqueId', v)} placeholder="اختر من المساجد المسجلة…" options={[...mosques.map((m) => ({ value: m.id, label: `${m.name} — ${m.area}` })), ...(mosqueMoved ? [{ value: form.mosqueId, label: `${form.orig.mosque?.name} (محذوف من السجل)` }] : [])]} /></div>
                <button type="button" className="btn-outline" onClick={() => setNewMosque({ values: { governorate: '', name: '', area: '', address: '', mapsUrl: '', latitude: '', longitude: '' }, errors: {} })}><Plus size={16} /> مسجد جديد</button>
              </div>
              {chosenMosque && (
                <div className="mt-2 rounded-lg bg-ivory p-3 text-sm leading-7 text-mute">
                  <p className="flex items-start gap-1.5"><MapPin size={14} className="mt-1.5 shrink-0" /> {[chosenMosque.governorate, chosenMosque.area, chosenMosque.address].filter(Boolean).join(' — ')}</p>
                  <p className="text-xs">{safeUrl(chosenMosque.mapsUrl) ? 'رابط الخريطة متوفر.' : 'لا يوجد رابط خريطة لهذا المسجد.'} بيانات المسجد تُعدَّل من «إدارة المساجد» فقط.</p>
                </div>
              )}
            </Field>

            <Field label="التاريخ" required error={errors.date}><input type="date" className="input" value={form.date} onChange={(e) => set('date', e.target.value)} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="البداية" required error={errors.startTime}><input type="time" className="input" value={form.startTime} onChange={(e) => set('startTime', e.target.value)} /></Field>
              <Field label="النهاية (اختياري)" error={errors.endTime}><input type="time" className="input" value={form.endTime} onChange={(e) => set('endTime', e.target.value)} /></Field>
            </div>
            <Field label="وصف الفعالية" className="sm:col-span-2"><textarea className="input min-h-[100px]" maxLength={3000} value={form.description} onChange={(e) => set('description', e.target.value)} /></Field>

            {!form.id && (
              <div className="rounded-lg border border-line bg-ivory p-4 sm:col-span-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.recurring} onChange={(e) => set('recurring', e.target.checked)} /> درس متكرر أسبوعيًا</label>
                {form.recurring && (
                  <Field label="عدد الأسابيع (يشمل الموعد الأول)" error={errors.weeks} hint="يُنشأ موعد مستقل لكل أسبوع، ويمكن تعديل أو إلغاء أي موعد وحده لاحقًا." className="mt-3 max-w-xs">
                    <input type="number" min="2" max="52" className="input" value={form.weeks} onChange={(e) => set('weeks', e.target.value)} />
                  </Field>
                )}
              </div>
            )}
          </form>
        )}
      </Modal>

      <Modal open={!!newMosque} onClose={() => setNewMosque(null)} wide title="إضافة مسجد جديد إلى السجل"
        footer={<><button className="btn-ghost" onClick={() => setNewMosque(null)}>إلغاء</button><button className="btn-primary" form="mosque-form">حفظ واختيار</button></>}>
        {newMosque && (
          <form id="mosque-form" onSubmit={saveMosque} noValidate>
            <FormFields fields={mosquesCfg.fields} values={newMosque.values} errors={newMosque.errors} editing={false}
              setValue={(k, v) => setNewMosque((p) => ({ ...p, values: { ...p.values, [k]: v }, errors: { ...p.errors, [k]: undefined } }))} />
          </form>
        )}
      </Modal>

      <Modal open={!!del} onClose={() => !busy && setDel(null)} title="حذف فعالية من سلسلة"
        footer={<><button className="btn-ghost" onClick={() => setDel(null)}>إلغاء</button><button className="btn-danger" onClick={runDelete} disabled={busy}>{busy && <Spinner />} حذف نهائي</button></>}>
        {del && <><p className="mb-4 leading-7">«{del.ev.title}» — {formatDate(del.ev.date)}. اختر ما تريد حذفه. لا يمكن التراجع.</p><ScopePicker value={del.scope} onChange={(v) => setDel((p) => ({ ...p, scope: v }))} /></>}
      </Modal>
    </div>
  );
}
