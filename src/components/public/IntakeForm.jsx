import { useState } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { Field, Select } from '../ui/Form';
import { Spinner } from '../ui/Feedback';
import { useToast } from '../../context/ToastContext';
import { submitPublic } from '../../services/db';
import { GOVERNORATES } from '../../lib/constants';
import { isPhone, errorMessage } from '../../lib/utils';

/** نموذج زائر عام (طلب مساعدة / تطوع). fields: [{name,label,type,options,required,min,max,hint}] */
export default function IntakeForm({ collection, fields, successTitle, successText, privacyNote, submitLabel }) {
  const toast = useToast();
  const [v, setV] = useState({});
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k, val) => { setV((p) => ({ ...p, [k]: val })); setErrors((p) => ({ ...p, [k]: undefined })); };

  const validate = () => {
    const e = {};
    fields.forEach((f) => {
      const val = String(v[f.name] ?? '').trim();
      if (f.required && !val) e[f.name] = 'هذا الحقل مطلوب.';
      else if (val && f.type === 'tel' && !isPhone(val)) e[f.name] = 'أدخل رقم هاتف صحيحًا (أرقام فقط).';
      else if (val && f.min && val.length < f.min) e[f.name] = `يجب ألا يقل عن ${f.min} أحرف.`;
      else if (val && f.max && val.length > f.max) e[f.name] = `يجب ألا يزيد عن ${f.max} حرف.`;
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (v._hp) { setDone(true); return; } // حقل فخ للروبوتات
    if (!validate()) { toast.error('راجع الحقول المطلوبة.'); return; }
    const last = Number(localStorage.getItem(`sent:${collection}`) || 0);
    if (Date.now() - last < 60000) { toast.error('تم الإرسال للتو. انتظر دقيقة قبل إرسال طلب آخر.'); return; }
    setBusy(true);
    try {
      const data = {};
      fields.forEach((f) => { const val = String(v[f.name] ?? '').trim(); if (val) data[f.name] = val; });
      await submitPublic(collection, data);
      localStorage.setItem(`sent:${collection}`, String(Date.now()));
      setDone(true);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally { setBusy(false); }
  };

  if (done) {
    return (
      <div className="card flex flex-col items-center p-10 text-center" role="status">
        <CheckCircle2 size={44} className="mb-3 text-green-700" />
        <h2 className="text-xl">{successTitle}</h2>
        <p className="mt-2 max-w-md leading-8 text-mute">{successText}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="card grid gap-5 p-6 sm:grid-cols-2">
      {fields.map((f) => {
        const full = f.type === 'textarea';
        const id = `f-${f.name}`;
        return (
          <Field key={f.name} label={f.label} required={f.required} error={errors[f.name]} hint={f.hint} htmlFor={id} className={full ? 'sm:col-span-2' : ''}>
            {f.type === 'select' ? (
              <Select id={id} value={v[f.name]} onChange={(x) => set(f.name, x)} options={f.options} placeholder="اختر…" />
            ) : f.type === 'textarea' ? (
              <textarea id={id} className="input min-h-[110px]" value={v[f.name] || ''} onChange={(e) => set(f.name, e.target.value)} maxLength={f.max} />
            ) : (
              <input id={id} className="input" type={f.type === 'tel' ? 'tel' : 'text'} inputMode={f.type === 'tel' ? 'tel' : undefined}
                dir={f.type === 'tel' ? 'ltr' : undefined} style={f.type === 'tel' ? { textAlign: 'start' } : undefined}
                value={v[f.name] || ''} onChange={(e) => set(f.name, e.target.value)} maxLength={f.max} />
            )}
          </Field>
        );
      })}
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={v._hp || ''} onChange={(e) => set('_hp', e.target.value)} />
      <div className="sm:col-span-2">
        <button className="btn-primary w-full sm:w-auto" disabled={busy}>{busy && <Spinner />} {submitLabel}</button>
        {privacyNote && <p className="mt-3 flex items-start gap-2 text-xs leading-6 text-mute"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-green-700" /> {privacyNote}</p>}
      </div>
    </form>
  );
}

export const GOV_OPTIONS = GOVERNORATES;
