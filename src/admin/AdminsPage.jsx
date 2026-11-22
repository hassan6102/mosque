import { useState } from 'react';
import { Plus, Pencil, Trash2, ShieldCheck, Info } from 'lucide-react';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut as signOutSecondary } from 'firebase/auth';
import { doc, setDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { Modal, useConfirm } from '../components/ui/Modal';
import { PageLoader, ErrorState, EmptyState, Badge, Spinner } from '../components/ui/Feedback';
import { Field, Toggle } from '../components/ui/Form';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { useAsync } from '../hooks/useAsync';
import { findWhere } from '../services/db';
import { db, firebaseConfig } from '../lib/firebase';
import { PERMISSIONS } from '../lib/constants';
import { errorMessage } from '../lib/utils';

const CREATE_ERRORS = {
  'auth/email-already-in-use': 'هذا البريد مسجّل مسبقًا في Firebase Authentication. استخدم بريدًا آخر.',
  'auth/weak-password': 'كلمة المرور ضعيفة (6 أحرف على الأقل).',
  'auth/invalid-email': 'صيغة البريد غير صحيحة.',
};

/** إنشاء حساب Auth عبر نسخة Firebase ثانوية حتى لا تنتهي جلسة المدير العام. */
async function createAuthUser(email, password) {
  const sec = initializeApp(firebaseConfig, `secondary-${Date.now()}`);
  try {
    const auth = getAuth(sec);
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await signOutSecondary(auth);
    return cred.user.uid;
  } finally { await deleteApp(sec); }
}

export default function AdminsPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const { user, isSuper } = useAuth();
  const { data, loading, error, reload } = useAsync(() => findWhere('admins', [], 200), []);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  if (!isSuper) return <EmptyState title="هذه الصفحة للمدير العام فقط" />;

  const open = (a = null) => { setErrors({}); setForm(a ? { id: a.id, edit: true, name: a.name, email: a.email, active: a.active, permissions: a.permissions || [], role: a.role } : { edit: false, name: '', email: '', password: '', active: true, permissions: [] }); };
  const set = (k, v) => { setForm((p) => ({ ...p, [k]: v })); setErrors((p) => ({ ...p, [k]: undefined })); };

  const save = async (e) => {
    e.preventDefault();
    const er = {};
    if (form.name.trim().length < 2) er.name = 'الاسم مطلوب.';
    if (!form.edit) {
      if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) er.email = 'أدخل بريدًا إلكترونيًا صحيحًا.';
      if ((form.password || '').length < 8) er.password = 'كلمة المرور 8 أحرف على الأقل.';
    }
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      if (form.edit) {
        await updateDoc(doc(db, 'admins', form.id), { name: form.name.trim(), active: form.active, permissions: form.permissions, updatedAt: serverTimestamp() });
        toast.success('تم تحديث المشرف.');
      } else {
        const uid = await createAuthUser(form.email.trim(), form.password);
        await setDoc(doc(db, 'admins', uid), {
          email: form.email.trim(), name: form.name.trim(), role: 'editor', active: form.active, permissions: form.permissions,
          createdAt: serverTimestamp(), createdBy: user.uid,
        });
        toast.success('تم إنشاء حساب المشرف. سلّمه البريد وكلمة المرور بشكل آمن.');
      }
      setForm(null); reload();
    } catch (err) { toast.error(CREATE_ERRORS[err?.code] || errorMessage(err)); } finally { setBusy(false); }
  };

  const remove = async (a) => {
    if (!(await confirm({ title: 'حذف مشرف', message: `سيفقد «${a.name}» كل صلاحيات الإدارة فورًا. (حساب الدخول نفسه يبقى في Firebase Authentication دون أي صلاحية ويمكنك حذفه من وحدة التحكم).` , confirmText: 'حذف الصلاحيات' }))) return;
    try { await deleteDoc(doc(db, 'admins', a.id)); toast.success('تم حذف المشرف.'); reload(); } catch (err) { toast.error(errorMessage(err)); }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl">حسابات المشرفين والصلاحيات</h1>
          <p className="mt-1 text-sm text-mute">المدير العام فقط ينشئ المشرفين ويحدد الأقسام المتاحة لكل مشرف.</p></div>
        <button className="btn-primary" onClick={() => open()}><Plus size={17} /> إضافة مشرف</button>
      </div>
      <p className="mb-4 flex items-start gap-2 rounded-lg bg-gold-soft p-3 text-sm leading-7"><Info size={16} className="mt-1 shrink-0" /> المشرفون بدور «محرر» فقط. لا يمكن إنشاء مدير عام آخر من الواجهة ولا تغيير دور أي حساب؛ هذا مفروض في قواعد Firestore.</p>

      {loading ? <PageLoader /> : error ? <ErrorState error={error} onRetry={reload} /> : (
        <ul className="grid gap-3">
          {data.map((a) => (
            <li key={a.id} className="card flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-green-900">{a.name}</p>
                  {a.role === 'super_admin' ? <Badge tone="bg-gold-soft text-gold-dark"><ShieldCheck size={12} className="me-1" /> مدير عام</Badge> : <Badge>مشرف</Badge>}
                  {!a.active && <Badge tone="bg-stone-200 text-stone-700">موقوف</Badge>}
                </div>
                <p className="text-sm text-mute" dir="ltr" style={{ textAlign: 'start' }}>{a.email}</p>
                {a.role !== 'super_admin' && <p className="mt-1 text-xs text-mute">{(a.permissions || []).map((p) => PERMISSIONS[p]).filter(Boolean).join('، ') || 'بلا صلاحيات'}</p>}
              </div>
              {a.role !== 'super_admin' && (
                <div className="flex gap-1">
                  <button className="btn-ghost btn-sm" onClick={() => open(a)} aria-label="تعديل"><Pencil size={16} /></button>
                  <button className="btn-ghost btn-sm text-red-700" onClick={() => remove(a)} aria-label="حذف"><Trash2 size={16} /></button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <Modal open={!!form} onClose={() => !busy && setForm(null)} wide title={form?.edit ? 'تعديل مشرف' : 'إضافة مشرف'}
        footer={<><button className="btn-ghost" onClick={() => setForm(null)} disabled={busy}>إلغاء</button><button className="btn-primary" form="admin-form" disabled={busy}>{busy && <Spinner />} حفظ</button></>}>
        {form && (
          <form id="admin-form" onSubmit={save} noValidate className="grid gap-4 sm:grid-cols-2">
            <Field label="الاسم" required error={errors.name}><input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} /></Field>
            <Field label="البريد الإلكتروني" required error={errors.email}><input className="input" dir="ltr" style={{ textAlign: 'start' }} disabled={form.edit} value={form.email} onChange={(e) => set('email', e.target.value)} /></Field>
            {!form.edit && <Field label="كلمة المرور المؤقتة" required error={errors.password} hint="8 أحرف على الأقل."><input className="input" type="password" autoComplete="new-password" dir="ltr" value={form.password} onChange={(e) => set('password', e.target.value)} /></Field>}
            <div className="flex items-end"><Toggle checked={form.active} onChange={(v) => set('active', v)} label={form.active ? 'الحساب مفعّل' : 'الحساب موقوف'} /></div>
            <fieldset className="sm:col-span-2">
              <legend className="label">الأقسام المسموح بها</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {Object.entries(PERMISSIONS).map(([k, l]) => (
                  <label key={k} className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm">
                    <input type="checkbox" checked={form.permissions.includes(k)} onChange={() => set('permissions', form.permissions.includes(k) ? form.permissions.filter((x) => x !== k) : [...form.permissions, k])} /> {l}
                  </label>
                ))}
              </div>
            </fieldset>
          </form>
        )}
      </Modal>
    </div>
  );
}
