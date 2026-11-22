import { useState } from 'react';
import { Field, Toggle } from '../components/ui/Form';
import { PageLoader, ErrorState, Spinner } from '../components/ui/Feedback';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { getById, saveSettingsDoc } from '../services/db';
import { DEFAULT_LISTS } from '../lib/constants';
import { errorMessage } from '../lib/utils';

const SECTIONS = { donations: 'الصدقات والتبرعات', cases: 'الحالات الإنسانية', events: 'الدروس والفعاليات', sheikhs: 'الشيوخ', lectures: 'المحاضرات', projects: 'الأنشطة الخيرية' };
const LISTS = { caseTypes: 'أنواع الحالات', helpTypes: 'أنواع المساعدة (نموذج الطلب)', volunteerFields: 'مجالات التطوع', lectureCategories: 'تصنيفات المحاضرات (المواضيع)' };

function Form({ initial }) {
  const toast = useToast();
  const [v, setV] = useState({
    mosqueName: initial.mosqueName || '', tagline: initial.tagline || '', heroTitle: initial.heroTitle || '', heroText: initial.heroText || '',
    about: initial.about || '', mission: initial.mission || '', donateNote: initial.donateNote || '',
    showSections: { ...Object.fromEntries(Object.keys(SECTIONS).map((k) => [k, true])), ...(initial.showSections || {}) },
    lists: Object.fromEntries(Object.keys(LISTS).map((k) => [k, (initial.lists?.[k]?.length ? initial.lists[k] : DEFAULT_LISTS[k]).join('\n')])),
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k, val) => setV((p) => ({ ...p, [k]: val }));

  const submit = async (e) => {
    e.preventDefault();
    if (!v.mosqueName.trim()) { setErrors({ mosqueName: 'اسم المسجد مطلوب.' }); toast.error('اسم المسجد مطلوب.'); return; }
    setErrors({});
    setBusy(true);
    try {
      const lists = Object.fromEntries(Object.keys(LISTS).map((k) => [k, [...new Set(v.lists[k].split('\n').map((x) => x.trim()).filter(Boolean))]]));
      await saveSettingsDoc('main', { ...v, mosqueName: v.mosqueName.trim(), lists });
      toast.success('تم حفظ الإعدادات.');
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} noValidate className="grid max-w-3xl gap-6">
      <section className="card grid gap-4 p-6">
        <h2 className="text-lg">هوية المسجد ومحتوى الصفحة الرئيسية</h2>
        <Field label="اسم المسجد" required error={errors.mosqueName}><input className="input" maxLength={100} value={v.mosqueName} onChange={(e) => set('mosqueName', e.target.value)} /></Field>
        <Field label="عبارة تعريفية قصيرة"><input className="input" maxLength={200} value={v.tagline} onChange={(e) => set('tagline', e.target.value)} /></Field>
        <Field label="عنوان الواجهة الرئيسية (اختياري)" hint="إن تُرك فارغًا يظهر اسم المسجد."><input className="input" maxLength={120} value={v.heroTitle} onChange={(e) => set('heroTitle', e.target.value)} /></Field>
        <Field label="نص الواجهة الرئيسية (اختياري)"><textarea className="input" maxLength={400} value={v.heroText} onChange={(e) => set('heroText', e.target.value)} /></Field>
        <Field label="تعريف مختصر بالمسجد"><textarea className="input min-h-[120px]" maxLength={3000} value={v.about} onChange={(e) => set('about', e.target.value)} /></Field>
        <Field label="رسالة المسجد"><textarea className="input min-h-[90px]" maxLength={1500} value={v.mission} onChange={(e) => set('mission', e.target.value)} /></Field>
        <Field label="نص توضيحي لصفحة التبرع" hint="مثال: خطوات التحويل اليدوي."><textarea className="input" maxLength={500} value={v.donateNote} onChange={(e) => set('donateNote', e.target.value)} /></Field>
      </section>
      <section className="card grid gap-3 p-6">
        <h2 className="text-lg">أقسام الصفحة الرئيسية</h2>
        {Object.entries(SECTIONS).map(([k, l]) => <Toggle key={k} checked={v.showSections[k]} onChange={(x) => set('showSections', { ...v.showSections, [k]: x })} label={l} />)}
      </section>
      <section className="card grid gap-4 p-6">
        <h2 className="text-lg">القوائم القابلة للتعديل</h2>
        <p className="text-sm text-mute">اكتب كل عنصر في سطر مستقل.</p>
        {Object.entries(LISTS).map(([k, l]) => (
          <Field key={k} label={l}><textarea className="input min-h-[110px]" value={v.lists[k]} onChange={(e) => set('lists', { ...v.lists, [k]: e.target.value })} /></Field>
        ))}
      </section>
      <div><button className="btn-primary" disabled={busy}>{busy && <Spinner />} حفظ الإعدادات</button></div>
    </form>
  );
}

export default function SettingsAdmin() {
  const { data, loading, error, reload } = useAsync(async () => (await getById('site_settings', 'main')) || {}, []);
  return (
    <div>
      <h1 className="mb-6 text-2xl">إعدادات الموقع</h1>
      {loading ? <PageLoader /> : error ? <ErrorState error={error} onRetry={reload} /> : <Form initial={data} />}
    </div>
  );
}
