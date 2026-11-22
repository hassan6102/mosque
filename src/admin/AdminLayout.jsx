import { useState } from 'react';
import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, HandHeart, Wallet, Sprout, Users, Building2, Calendar, Video, BookOpen, Inbox, HeartHandshake, FileText, Phone, ShieldCheck, Settings, LogOut, Menu, X, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from '../components/ui/Feedback';

const NAV = [
  { to: '/admin', label: 'لوحة المعلومات', icon: LayoutDashboard, end: true },
  { to: '/admin/cases', label: 'الحالات الإنسانية', icon: HandHeart, perm: 'cases' },
  { to: '/admin/donations', label: 'وسائل التبرع', icon: Wallet, perm: 'donations' },
  { to: '/admin/projects', label: 'المشروعات الخيرية', icon: Sprout, perm: 'projects' },
  { to: '/admin/sheikhs', label: 'الشيوخ', icon: Users, perm: 'sheikhs' },
  { to: '/admin/mosques', label: 'المساجد', icon: Building2, perm: 'mosques' },
  { to: '/admin/events', label: 'الدروس والفعاليات', icon: Calendar, perm: 'events' },
  { to: '/admin/lectures', label: 'المحاضرات المسجلة', icon: Video, perm: 'lectures' },
  { to: '/admin/library', label: 'المكتبة الإسلامية', icon: BookOpen, perm: 'library' },
  { to: '/admin/requests', label: 'طلبات المساعدة', icon: Inbox, perm: 'requests' },
  { to: '/admin/volunteers', label: 'المتطوعون', icon: HeartHandshake, perm: 'volunteers' },
  { to: '/admin/pages', label: 'صفحات الموقع', icon: FileText, perm: 'pages' },
  { to: '/admin/contact', label: 'بيانات التواصل', icon: Phone, perm: 'contact' },
  { to: '/admin/admins', label: 'المشرفون والصلاحيات', icon: ShieldCheck, perm: 'admins' },
  { to: '/admin/settings', label: 'إعدادات الموقع', icon: Settings, perm: 'settings' },
];

export default function AdminLayout() {
  const { loading, profile, can, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  if (loading) return <PageLoader label="جارٍ التحقق من الصلاحيات…" />;
  if (!profile) return <Navigate to="/admin/login" replace />;

  const items = NAV.filter((n) => !n.perm || can(n.perm));
  const current = NAV.find((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to)));
  // حماية الواجهة فقط؛ الحماية الفعلية في قواعد Firestore.
  if (current?.perm && !can(current.perm)) return <Navigate to="/admin" replace />;

  const nav = (
    <nav className="grid gap-1" aria-label="أقسام لوحة التحكم">
      {items.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}
          className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-gold text-white' : 'text-green-100 hover:bg-white/10'}`}>
          <Icon size={18} aria-hidden="true" /> {label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-ivory lg:flex">
      <aside className="hidden w-64 shrink-0 bg-green-950 p-4 lg:block">
        <div className="sticky top-4 grid max-h-[calc(100vh-2rem)] gap-4 overflow-y-auto">
          <p className="flex items-center gap-2 px-2 text-lg font-extrabold text-white"><img src="/logo.svg" alt="" width="30" height="30" className="rounded-md" /> لوحة التحكم</p>
          {nav}
          <div className="grid gap-1 border-t border-white/10 pt-3">
            <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-3 py-2 text-sm text-green-200 hover:text-white"><ExternalLink size={16} /> عرض الموقع</a>
            <button onClick={signOut} className="flex items-center gap-3 px-3 py-2 text-sm text-green-200 hover:text-white"><LogOut size={16} /> تسجيل الخروج</button>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white px-4 py-3 lg:hidden">
          <span className="font-extrabold text-green-900">لوحة التحكم</span>
          <button className="btn-ghost" onClick={() => setOpen(true)} aria-label="القائمة"><Menu /></button>
        </header>
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setOpen(false)}>
            <div className="absolute inset-0 bg-black/50" />
            <aside className="absolute inset-y-0 start-0 w-72 overflow-y-auto bg-green-950 p-4" onClick={(e) => e.stopPropagation()}>
              <button className="mb-3 text-white" onClick={() => setOpen(false)} aria-label="إغلاق"><X /></button>
              {nav}
              <button onClick={signOut} className="mt-4 flex items-center gap-3 px-3 py-2 text-sm text-green-200"><LogOut size={16} /> تسجيل الخروج</button>
            </aside>
          </div>
        )}
        <main className="mx-auto max-w-5xl p-4 sm:p-8"><Outlet /></main>
      </div>
    </div>
  );
}
