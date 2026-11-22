import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

const AUTH_ERRORS = {
  'auth/invalid-credential': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  'auth/invalid-email': 'صيغة البريد الإلكتروني غير صحيحة.',
  'auth/user-disabled': 'هذا الحساب موقوف.',
  'auth/too-many-requests': 'محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.',
  'auth/network-request-failed': 'تعذر الاتصال بالإنترنت.',
};
export const authError = (e) => AUTH_ERRORS[e?.code] || 'تعذر تسجيل الدخول. حاول مرة أخرى.';

export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, profile: null, loading: true, denied: false });

  useEffect(() => {
    let off = false;
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return !off && setState({ user: null, profile: null, loading: false, denied: false });
      try {
        // الصلاحية تُقرأ من admins/{uid}. قواعد Firestore في الخادم هي الحماية الفعلية.
        const snap = await getDoc(doc(db, 'admins', user.uid));
        const ok = snap.exists() && snap.data().active === true;
        if (!off) setState({ user, profile: ok ? { id: user.uid, ...snap.data() } : null, loading: false, denied: !ok });
      } catch {
        if (!off) setState({ user, profile: null, loading: false, denied: true });
      }
    });
    return () => { off = true; unsub(); };
  }, []);

  const can = (section) => {
    const p = state.profile;
    if (!p) return false;
    if (p.role === 'super_admin') return true;
    if (section === 'admins') return false;
    return Array.isArray(p.permissions) && p.permissions.includes(section);
  };

  const value = {
    ...state,
    isSuper: state.profile?.role === 'super_admin',
    can,
    signIn: (email, pw) => signInWithEmailAndPassword(auth, email, pw),
    signOut: () => signOut(auth),
    resetPassword: (email) => sendPasswordResetEmail(auth, email),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
