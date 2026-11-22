import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Field } from '../components/ui/Form';
import { PageLoader, ErrorState, Spinner } from '../components/ui/Feedback';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { getById, saveSettingsDoc } from '../services/db';
import { isPhone, safeUrl, errorMessage } from '../lib/utils';

function Form({ initial }) {
  const toast = useToast();
  const [v, setV] = useState({ phones: initial.phones?.length ? initial.phones : [''], whatsapp: initial.whatsapp || '', email: initial.email || '', address: initial.address || '', mapsUrl: initial.mapsUrl || '', socials: initial.socials || [] });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    const phones = v.phones.map((p) => p.trim()).filter(Boolean);
    if (phones.some((p) => !isPhone(p))) er.phones = 'أحد أرقام الهاتف غير صحيح.';
    if (v.whatsapp.trim() && !isPhone(v.whatsapp)) er.whatsapp = 'رقم واتساب غير صحيح.';
    if (v.email.trim() && !/^\S+@\S+\.\S+$/.test(v.email.trim())) er.email = 'البريد الإلكتروني غير صحيح.';
    if (v.mapsUrl.trim() && !safeUrl(v.mapsUrl)) er.mapsUrl = 'الرابط يجب أن يبدأ بـ http:// أو https://';
    const socials = v.socials.filter((s) => s.label.trim() || s.url.trim());
    if (socials.some((s) => !s.label.trim() || !safeUrl(s.url))) er.socials = 'أكمل اسم ورابط (يبدأ بـ https://) لكل رابط اجتماعي.';
    setErrors(er);
    if (Object.keys(er).length) { toast.error('راجع الحقول المعلّمة.'); return; }
    setBusy(true);
    try {
      await saveSettingsDoc('contact', { phones, whatsapp: v.whatsapp.trim(), email: v.email.trim(), address: v.address.trim(), mapsUrl: v.mapsUrl.trim(), socials: socials.map((s) => ({ label: s.label.trim(), url: s.url.trim() })) });
      toast.success('تم حفظ بيانات التواصل.');
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} noValidate className="card grid max-w-3xl gap-5 p-6">
      <Field label="أرقام الهاتف" error={errors.phones}>
        <div className="grid gap-2">
          {v.phones.map((p, i) => (
            <div key={i} className="flex gap-2">
              <input className="input" dir="ltr" style={{ textAlign: 'start' }} value={p} onChange={(e) => setV((s) => ({ ...s, phones: s.phones.map((x, j) => (j === i ? e.target.value : x)) }))} />
              <button type="button" className="btn-ghost text-red-700" aria-label="حذف الرقم" onClick={() => setV((s) => ({ ...s, phones: s.phones.filter((_, j) => j !== i) }))}><Trash2 size={16} /></button>
            </div>
          ))}
          <button type="button" className="btn-outline btn-sm w-fit" onClick={() => setV((s) => ({ ...s, phones: [...s.phones, ''] }))}><Plus size={15} /> إضافة رقم</button>
        </div>
      </Field>
      <Field label="رقم واتساب" error={errors.whatsapp}><input className="input" dir="ltr" style={{ textAlign: 'start' }} value={v.whatsapp} onChange={(e) => setV((s) => ({ ...s, whatsapp: e.target.value }))} /></Field>
      <Field label="البريد الإلكتروني (اختياري)" error={errors.email}><input className="input" dir="ltr" style={{ textAlign: 'start' }} value={v.email} onChange={(e) => setV((s) => ({ ...s, email: e.target.value }))} /></Field>
      <Field label="العنوان"><textarea className="input" maxLength={300} value={v.address} onChange={(e) => setV((s) => ({ ...s, address: e.target.value }))} /></Field>
      <Field label="رابط الموقع على Google Maps" error={errors.mapsUrl}><input className="input" dir="ltr" style={{ textAlign: 'start' }} value={v.mapsUrl} onChange={(e) => setV((s) => ({ ...s, mapsUrl: e.target.value }))} /></Field>
      <Field label="روابط التواصل الاجتماعي" error={errors.socials}>
        <div className="grid gap-2">
          {v.socials.map((s, i) => (
            <div key={i} className="flex gap-2">
              <input className="input w-40" placeholder="الاسم" value={s.label} onChange={(e) => setV((x) => ({ ...x, socials: x.socials.map((y, j) => (j === i ? { ...y, label: e.target.value } : y)) }))} />
              <input className="input flex-1" dir="ltr" placeholder="https://" style={{ textAlign: 'start' }} value={s.url} onChange={(e) => setV((x) => ({ ...x, socials: x.socials.map((y, j) => (j === i ? { ...y, url: e.target.value } : y)) }))} />
              <button type="button" className="btn-ghost text-red-700" aria-label="حذف الرابط" onClick={() => setV((x) => ({ ...x, socials: x.socials.filter((_, j) => j !== i) }))}><Trash2 size={16} /></button>
            </div>
          ))}
          <button type="button" className="btn-outline btn-sm w-fit" onClick={() => setV((x) => ({ ...x, socials: [...x.socials, { label: '', url: '' }] }))}><Plus size={15} /> إضافة رابط</button>
        </div>
      </Field>
      <div><button className="btn-primary" disabled={busy}>{busy && <Spinner />} حفظ</button></div>
    </form>
  );
}

export default function ContactAdmin() {
  const { data, loading, error, reload } = useAsync(async () => (await getById('site_settings', 'contact')) || {}, []);
  return (
    <div>
      <h1 className="mb-6 text-2xl">إدارة بيانات التواصل</h1>
      {loading ? <PageLoader /> : error ? <ErrorState error={error} onRetry={reload} /> : <Form initial={data} />}
    </div>
  );
}
