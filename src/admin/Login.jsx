import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth, authError } from '../context/AuthContext';
import { Field } from '../components/ui/Form';
import { Spinner } from '../components/ui/Feedback';
import { useToast } from '../context/ToastContext';

export default function Login() {
  const { user, profile, denied, loading, signIn, signOut, resetPassword } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  if (!loading && profile) return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !pw) { setErr('أدخل البريد الإلكتروني وكلمة المرور.'); return; }
    setErr(''); setBusy(true);
    try { await signIn(email.trim(), pw); } catch (x) { setErr(authError(x)); } finally { setBusy(false); }
  };
  const reset = async () => {
    if (!email.trim()) { setErr('اكتب بريدك الإلكتروني أولًا ثم اضغط «نسيت كلمة المرور».'); return; }
    try { await resetPassword(email.trim()); toast.success('إن كان البريد مسجلًا فستصلك رسالة لإعادة التعيين.'); } catch { toast.error('تعذر إرسال الرسالة.'); }
  };

  return (
    <div className="pattern-bg grid min-h-screen place-items-center bg-green-950 p-4">
      <div className="card w-full max-w-sm p-7">
        <img src="/logo.svg" alt="" width="48" height="48" className="mb-4 rounded-xl" />
        <h1 className="mb-1 text-2xl">لوحة التحكم</h1>
        <p className="mb-6 text-sm text-mute">سجّل الدخول للمتابعة.</p>
        {user && denied && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm leading-7 text-red-800" role="alert">
            هذا الحساب لا يملك صلاحية الإدارة. <button className="font-bold underline" onClick={signOut}>تسجيل الخروج</button>
          </div>
        )}
        <form onSubmit={submit} noValidate className="grid gap-4">
          <Field label="البريد الإلكتروني" htmlFor="em"><input id="em" type="email" autoComplete="username" dir="ltr" className="input" style={{ textAlign: 'start' }} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="كلمة المرور" htmlFor="pw"><input id="pw" type="password" autoComplete="current-password" dir="ltr" className="input" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          {err && <p className="text-sm font-semibold text-red-700" role="alert">{err}</p>}
          <button className="btn-primary" disabled={busy || loading}>{busy && <Spinner />} دخول</button>
          <button type="button" className="text-sm text-mute underline" onClick={reset}>نسيت كلمة المرور</button>
        </form>
      </div>
    </div>
  );
}
