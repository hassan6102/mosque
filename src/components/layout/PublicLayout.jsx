import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X, Phone, MapPin, Mail } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { whatsappLink, safeUrl } from '../../lib/utils';

const NAV = [
  { to: '/', label: 'الرئيسية', end: true },
  { to: '/cases', label: 'الحالات الإنسانية' },
  { to: '/donate', label: 'التبرع' },
  { to: '/events', label: 'الدروس والفعاليات' },
  { to: '/lectures', label: 'المحاضرات' },
  { to: '/sheikhs', label: 'الشيوخ' },
  { to: '/library', label: 'المكتبة' },
];
const MORE = [
  { to: '/projects', label: 'المشروعات الخيرية' },
  { to: '/help-request', label: 'طلب مساعدة' },
  { to: '/volunteer', label: 'التطوع' },
  { to: '/contact', label: 'تواصل معنا' },
];

const linkCls = ({ isActive }) =>
  `rounded-md px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-green-50 text-green-900' : 'text-mute hover:text-green-900'}`;

function Brand({ light = false }) {
  const { siteName } = useSettings();
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label={siteName}>
      <img src="/logo.svg" alt="" width="36" height="36" className="rounded-lg" />
      <span className={`text-lg font-extrabold ${light ? 'text-white' : 'text-green-900'}`}>{siteName}</span>
    </Link>
  );
}

export default function PublicLayout() {
  const [open, setOpen] = useState(false);
  const { contact, footerPages, main } = useSettings();
  const wa = whatsappLink(contact.whatsapp);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="no-print sticky top-0 z-40 border-b border-line bg-ivory/95 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between">
          <Brand />
          <nav className="hidden items-center gap-0.5 xl:flex" aria-label="التنقل الرئيسي">
            {NAV.map((n) => <NavLink key={n.to} {...n} className={linkCls}>{n.label}</NavLink>)}
            <NavLink to="/help-request" className="btn-gold btn-sm ms-2">طلب مساعدة</NavLink>
          </nav>
          <button className="btn-ghost xl:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="القائمة">
            {open ? <X /> : <Menu />}
          </button>
        </div>
        {open && (
          <nav className="container-page animate-pop grid gap-1 border-t border-line py-3 xl:hidden" aria-label="القائمة">
            {[...NAV, ...MORE].map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={linkCls} onClick={() => setOpen(false)}>{n.label}</NavLink>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1"><Outlet /></main>

      <footer className="no-print bg-green-950 text-green-100">
        <div className="pattern-bg border-t-4 border-gold/70 bg-green-950/95">
          <div className="container-page grid gap-10 py-12 md:grid-cols-3">
            <div>
              <Brand light />
              {main.tagline && <p className="mt-4 text-sm leading-7 text-green-200">{main.tagline}</p>}
            </div>
            <div>
              <h3 className="mb-3 text-base text-gold-light">روابط سريعة</h3>
              <ul className="grid grid-cols-2 gap-2 text-sm">
                {[...NAV.slice(1), ...MORE].map((n) => (
                  <li key={n.to}><Link className="text-green-200 hover:text-white" to={n.to}>{n.label}</Link></li>
                ))}
                {footerPages.map((p) => (
                  <li key={p.id}><Link className="text-green-200 hover:text-white" to={`/p/${encodeURIComponent(p.slug)}`}>{p.title}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-3 text-base text-gold-light">تواصل معنا</h3>
              <ul className="space-y-2 text-sm text-green-200">
                {(contact.phones || []).map((p) => (
                  <li key={p} className="flex items-center gap-2"><Phone size={15} /> <a href={`tel:${p}`} dir="ltr" className="hover:text-white">{p}</a></li>
                ))}
                {wa && <li><a href={wa} target="_blank" rel="noopener noreferrer" className="hover:text-white">واتساب</a></li>}
                {contact.email && <li className="flex items-center gap-2"><Mail size={15} /> <a href={`mailto:${contact.email}`} dir="ltr" className="hover:text-white">{contact.email}</a></li>}
                {contact.address && <li className="flex items-start gap-2"><MapPin size={15} className="mt-1 shrink-0" /> {contact.address}</li>}
                {safeUrl(contact.mapsUrl) && <li><a href={contact.mapsUrl} target="_blank" rel="noopener noreferrer" className="text-gold-light hover:text-white">الموقع على Google Maps</a></li>}
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
