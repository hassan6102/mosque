import { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Eye, EyeOff, Search, Info } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';
import { Modal, useConfirm } from '../../components/ui/Modal';
import { PageLoader, ErrorState, EmptyState, LoadMore, Badge, Spinner } from '../../components/ui/Feedback';
import { Field, Select, Toggle } from '../../components/ui/Form';
import MethodsEditor from './MethodsEditor';
import { useToast } from '../../context/ToastContext';
import { usePaged } from '../../hooks/useAsync';
import { listPage, createItem, updateItem, removeItem } from '../../services/db';
import { safeUrl, errorMessage, formatTimestamp } from '../../lib/utils';

const isEmpty = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0);
const defaultFor = (f) => (f.defaultValue !== undefined ? (typeof f.defaultValue === 'function' ? f.defaultValue() : f.defaultValue)
  : f.type === 'checkbox' ? false : f.type === 'methods' ? [] : '');

export function validateFields(fields, values) {
  const errors = {};
  fields.forEach((f) => {
    if (f.readOnly || (f.showIf && !f.showIf(values))) return;
    const v = values[f.name];
    const required = typeof f.required === 'function' ? f.required(values) : f.required;
    if (required && isEmpty(v)) { errors[f.name] = 'هذا الحقل مطلوب.'; return; }
    if (isEmpty(v)) return;
    if (f.type === 'url' && !safeUrl(v)) errors[f.name] = 'أدخل رابطًا صحيحًا يبدأ بـ http:// أو https://';
    else if (f.type === 'number' && (!Number.isFinite(Number(v)) || (Number(v) < 0 && !f.allowNegative))) errors[f.name] = 'أدخل رقمًا صحيحًا لا يقل عن صفر.';
    else if (typeof v === 'string' && f.min && v.trim().length < f.min) errors[f.name] = `يجب ألا يقل عن ${f.min} أحرف.`;
    else if (typeof v === 'string' && f.max && v.trim().length > f.max) errors[f.name] = `يجب ألا يزيد عن ${f.max} حرف.`;
    else if (f.type === 'methods' && v.some((m) => !String(m.value || '').trim())) errors[f.name] = 'أكمل الرقم أو الحساب لكل وسيلة أو احذفها.';
    else if (f.validate) { const msg = f.validate(v, values); if (msg) errors[f.name] = msg; }
  });
  return errors;
}

export function buildData(fields, values) {
  const out = {};
  fields.forEach((f) => {
    if (f.virtual || f.readOnly) return;
    if (f.showIf && !f.showIf(values)) { out[f.name] = f.type === 'checkbox' ? false : ''; return; }
    const v = values[f.name];
    if (f.type === 'number') out[f.name] = isEmpty(v) ? null : Number(v);
    else if (f.type === 'checkbox') out[f.name] = !!v;
    else if (f.type === 'methods') out[f.name] = (v || []).map((m) => ({ ...m, value: String(m.value).trim(), label: (m.label || '').trim(), description: (m.description || '').trim() }));
    else out[f.name] = typeof v === 'string' ? v.trim() : v;
  });
  return out;
}

export function FormFields({ fields, values, errors, setValue, dyn = {}, editing }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.filter((f) => !f.hideInForm && (!f.showIf || f.showIf(values)) && !(f.createOnly && editing) && !(f.editOnly && !editing)).map((f) => {
        const id = `fld-${f.name}`;
        const wide = ['textarea', 'methods'].includes(f.type) || f.wide;
        const opts = f.options || dyn[f.name] || [];
        const required = typeof f.required === 'function' ? f.required(values) : f.required;
        let input;
        if (f.readOnly) {
          input = <div className="input whitespace-pre-line bg-ivory" dir={f.dir}>{values[f.name] || '—'}</div>;
        } else if (f.type === 'textarea') {
          input = <textarea id={id} className="input min-h-[120px]" value={values[f.name] ?? ''} maxLength={f.max} onChange={(e) => setValue(f.name, e.target.value)} />;
        } else if (f.type === 'select') {
          input = <Select id={id} value={values[f.name]} onChange={(v) => setValue(f.name, v)} options={opts} placeholder="اختر…" />;
        } else if (f.type === 'checkbox') {
          input = <Toggle checked={values[f.name]} onChange={(v) => setValue(f.name, v)} label={f.toggleLabel ? f.toggleLabel(values[f.name]) : f.label} />;
        } else if (f.type === 'methods') {
          input = <MethodsEditor value={values[f.name]} onChange={(v) => setValue(f.name, v)} />;
        } else {
          input = <input id={id} className="input" type={f.type || 'text'} value={values[f.name] ?? ''} maxLength={f.max}
            min={f.type === 'number' && !f.allowNegative ? 0 : undefined} step={f.type === 'number' ? 'any' : undefined}
            dir={['url', 'tel', 'email'].includes(f.type) ? 'ltr' : undefined} style={['url', 'tel', 'email'].includes(f.type) ? { textAlign: 'start' } : undefined}
            onChange={(e) => setValue(f.name, e.target.value)} />;
        }
        return (
          <Field key={f.name} label={f.type === 'checkbox' ? '' : f.label} required={required} error={errors[f.name]} hint={f.hint} htmlFor={id} className={wide ? 'sm:col-span-2' : ''}>
            {input}
          </Field>
        );
      })}
    </div>
  );
}

function showValue(f, v) {
  if (isEmpty(v) && v !== false) return '—';
  if (f.type === 'checkbox') return v ? 'نعم' : 'لا';
  if (f.type === 'select') {
    const o = (f.options || []).find((x) => (typeof x === 'object' ? x.value : x) === v);
    return typeof o === 'object' ? o.label : v;
  }
  if (f.type === 'methods') return v.map((m) => `${m.label || m.type}: ${m.value}${m.active === false ? ' (مخفية)' : ''}`).join(' | ');
  return String(v);
}

/** صفحة إدارة عامة: قائمة + بحث + فلاتر + إضافة/تعديل/عرض/حذف + تبديل النشر. */
export default function CrudPage({ cfg }) {
  const toast = useToast();
  const confirm = useConfirm();
  const pubField = cfg.publishField === undefined ? 'published' : cfg.publishField;
  const order = cfg.order || ['createdAt', 'desc'];
  const paged = usePaged((after) => listPage(cfg.collection, { order, size: 25, after }), []);

  const [q, setQ] = useState('');
  const [flt, setFlt] = useState({});
  const [form, setForm] = useState(null); // {item|null, values, errors}
  const [view, setView] = useState(null);
  const [busy, setBusy] = useState(false);
  const [dyn, setDyn] = useState({});

  const fields = cfg.fields;

  const shown = useMemo(() => {
    const s = q.trim();
    return paged.items.filter((it) => {
      if (s && !(cfg.searchKeys || ['title']).some((k) => String(it[k] ?? '').includes(s))) return false;
      for (const [k, v] of Object.entries(flt)) {
        if (!v) continue;
        if (k === '_pub') { if ((v === 'on') !== !!it[pubField]) return false; } else if (it[k] !== v) return false;
      }
      return true;
    });
  }, [paged.items, q, flt, cfg, pubField]);

  useEffect(() => {
    if (!form) return;
    fields.filter((f) => f.optionsLoader && !dyn[f.name]).forEach((f) => {
      f.optionsLoader().then((o) => setDyn((p) => ({ ...p, [f.name]: o }))).catch(() => toast.error('تعذر تحميل قائمة الخيارات.'));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form?.item?.id, !!form]);

  const openForm = (item = null) => {
    const values = {};
    fields.forEach((f) => { values[f.name] = item && item[f.name] !== undefined && item[f.name] !== null ? (f.type === 'number' ? String(item[f.name]) : item[f.name]) : defaultFor(f); });
    if (!item && cfg.defaults) Object.assign(values, cfg.defaults());
    setForm({ item, values, errors: {} });
  };
  const setValue = (k, v) => setForm((p) => ({ ...p, values: { ...p.values, [k]: v }, errors: { ...p.errors, [k]: undefined } }));

  const save = async (e) => {
    e.preventDefault();
    const errors = validateFields(fields, form.values);
    if (Object.keys(errors).length) { setForm((p) => ({ ...p, errors })); toast.error('راجع الحقول المعلّمة.'); return; }
    setBusy(true);
    try {
      const isEdit = !!form.item;
      let data = buildData(fields, form.values);
      if (cfg.beforeSave) data = (await cfg.beforeSave(data, { isEdit, original: form.item, values: form.values })) || data;
      let id = form.item?.id;
      if (isEdit) {
        await updateItem(cfg.collection, id, data);
        paged.setItems((l) => l.map((x) => (x.id === id ? { ...x, ...data } : x)));
      } else {
        id = await createItem(cfg.collection, data);
        paged.setItems((l) => [{ id, ...data, createdAt: Timestamp.now() }, ...l]);
      }
      if (cfg.afterSave) await cfg.afterSave({ id, data, original: form.item, isEdit, values: form.values, reload: paged.reload });
      toast.success(isEdit ? 'تم حفظ التعديلات.' : 'تمت الإضافة بنجاح.');
      setForm(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally { setBusy(false); }
  };

  const togglePub = async (it) => {
    try {
      await updateItem(cfg.collection, it.id, { [pubField]: !it[pubField] });
      paged.setItems((l) => l.map((x) => (x.id === it.id ? { ...x, [pubField]: !it[pubField] } : x)));
      toast.success(!it[pubField] ? 'تم النشر.' : 'تم الإخفاء.');
    } catch (err) { toast.error(errorMessage(err)); }
  };

  const quick = async (it, value) => {
    try {
      await updateItem(cfg.collection, it.id, { [cfg.statusField]: value });
      paged.setItems((l) => l.map((x) => (x.id === it.id ? { ...x, [cfg.statusField]: value } : x)));
      toast.success('تم تحديث الحالة.');
    } catch (err) { toast.error(errorMessage(err)); }
  };

  const remove = async (it) => {
    const title = cfg.row(it).title;
    if (!(await confirm({ title: 'تأكيد الحذف', message: `هل تريد حذف «${title}» نهائيًا؟ لا يمكن التراجع عن هذه العملية.`, confirmText: 'حذف' }))) return;
    try {
      if (cfg.beforeDelete) await cfg.beforeDelete(it);
      await removeItem(cfg.collection, it.id);
      paged.setItems((l) => l.filter((x) => x.id !== it.id));
      toast.success('تم الحذف.');
    } catch (err) { toast.error(errorMessage(err)); }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl">{cfg.title}</h1>
          {cfg.description && <p className="mt-1 text-sm text-mute">{cfg.description}</p>}
        </div>
        {cfg.allowCreate !== false && <button className="btn-primary" onClick={() => openForm()}><Plus size={17} /> {cfg.addLabel || 'إضافة'}</button>}
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search size={16} className="pointer-events-none absolute start-3 top-3.5 text-mute" />
          <input className="input ps-9" placeholder="بحث" value={q} onChange={(e) => setQ(e.target.value)} aria-label="بحث" />
        </div>
        {(cfg.filters || []).map((f) => (
          <div key={f.name} className="w-44"><Select value={flt[f.name]} onChange={(v) => setFlt((p) => ({ ...p, [f.name]: v }))} placeholder={f.label} options={typeof f.options === 'function' ? f.options(paged.items) : f.options} aria-label={f.label} /></div>
        ))}
        {pubField && <div className="w-36"><Select value={flt._pub} onChange={(v) => setFlt((p) => ({ ...p, _pub: v }))} placeholder="النشر" options={[{ value: 'on', label: cfg.pubLabels?.[0] || 'منشور' }, { value: 'off', label: cfg.pubLabels?.[1] || 'مخفي' }]} aria-label="حالة النشر" /></div>}
      </div>
      <p className="mb-3 flex items-center gap-1.5 text-xs text-mute"><Info size={13} /> البحث والفلترة تعملان على العناصر المحمّلة ({paged.items.length}). استخدم «تحميل المزيد» لعرض الباقي.</p>

      {paged.loading ? <PageLoader /> : paged.error ? <ErrorState error={paged.error} onRetry={paged.reload} />
        : shown.length === 0 ? <EmptyState title={paged.items.length ? 'لا نتائج مطابقة' : (cfg.emptyText || 'لا توجد عناصر بعد')} action={cfg.allowCreate !== false && !paged.items.length ? <button className="btn-primary" onClick={() => openForm()}><Plus size={16} /> {cfg.addLabel || 'إضافة'}</button> : null} />
        : (
          <ul className="grid gap-3">
            {shown.map((it) => {
              const r = cfg.row(it);
              const pub = pubField ? !!it[pubField] : true;
              return (
                <li key={it.id} className={`card flex flex-wrap items-center gap-3 p-4 ${pub ? '' : 'bg-stone-50 opacity-80'}`}>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-green-900">{r.title}</p>
                      {(r.badges || []).map((b, i) => <Badge key={i} tone={b.tone}>{b.label}</Badge>)}
                      {pubField && !pub && <Badge tone="bg-stone-200 text-stone-700">{cfg.pubLabels?.[1] || 'مخفي'}</Badge>}
                    </div>
                    {r.meta?.filter(Boolean).length > 0 && <p className="mt-1 text-sm text-mute">{r.meta.filter(Boolean).join(' — ')}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {(cfg.quickStatus || []).filter((s) => s.value !== it[cfg.statusField]).map((s) => (
                      <button key={s.value} className="btn-outline btn-sm" onClick={() => quick(it, s.value)}>{s.label}</button>
                    ))}
                    <button className="btn-ghost btn-sm" onClick={() => setView(it)} aria-label="عرض التفاصيل" title="عرض التفاصيل"><Eye size={16} /></button>
                    {pubField && <button className="btn-ghost btn-sm" onClick={() => togglePub(it)} aria-label={pub ? 'إخفاء' : 'نشر'} title={pub ? 'إخفاء' : 'نشر'}>{pub ? <EyeOff size={16} /> : <Eye size={16} className="text-green-700" />}</button>}
                    <button className="btn-ghost btn-sm" onClick={() => openForm(it)} aria-label="تعديل" title="تعديل"><Pencil size={16} /></button>
                    {cfg.allowDelete !== false && <button className="btn-ghost btn-sm text-red-700" onClick={() => remove(it)} aria-label="حذف" title="حذف"><Trash2 size={16} /></button>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      <LoadMore hasMore={paged.hasMore} loading={paged.loadingMore} onClick={paged.loadMore} />

      <Modal open={!!form} onClose={() => !busy && setForm(null)} wide title={form?.item ? `تعديل: ${cfg.singular || ''}` : `${cfg.addLabel || 'إضافة'}`}
        footer={<><button className="btn-ghost" onClick={() => setForm(null)} disabled={busy}>إلغاء</button><button className="btn-primary" form="crud-form" disabled={busy}>{busy && <Spinner />} حفظ</button></>}>
        {form && <form id="crud-form" onSubmit={save} noValidate><FormFields fields={fields} values={form.values} errors={form.errors} setValue={setValue} dyn={dyn} editing={!!form.item} /></form>}
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} wide title={view ? cfg.row(view).title : ''}
        footer={<><button className="btn-ghost" onClick={() => setView(null)}>إغلاق</button><button className="btn-primary" onClick={() => { const it = view; setView(null); openForm(it); }}>تعديل</button></>}>
        {view && (
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            {fields.filter((f) => !f.virtual && !(f.showIf && !f.showIf(view))).map((f) => (
              <div key={f.name} className={['textarea', 'methods'].includes(f.type) ? 'sm:col-span-2' : ''}>
                <dt className="mb-1 font-semibold text-mute">{f.label}</dt>
                <dd className="whitespace-pre-line break-words text-ink">{f.format ? f.format(view) : showValue(f, view[f.name])}</dd>
              </div>
            ))}
            <div><dt className="mb-1 font-semibold text-mute">تاريخ الإضافة</dt><dd>{formatTimestamp(view.createdAt) || '—'}</dd></div>
          </dl>
        )}
      </Modal>
    </div>
  );
}
