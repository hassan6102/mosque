import { Link } from 'react-router-dom';
import { HandHeart, Calendar, Video, Users, BookOpen, HeartHandshake, Phone, MapPin, ArrowLeft, Sprout } from 'lucide-react';
import Seo from '../../components/ui/Seo';
import { PageLoader, ErrorState, EmptyState } from '../../components/ui/Feedback';
import { CaseCard, EventCard, LectureCard, SheikhRow, MethodRow } from '../../components/public/Cards';
import { useAsync } from '../../hooks/useAsync';
import { getHomeData, getGeneralMethods } from '../../services/public';
import { useSettings } from '../../context/SettingsContext';
import { safeUrl, itemPath, truncate } from '../../lib/utils';

function SectionHead({ title, to, linkText = 'عرض الكل' }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <h2 className="text-2xl sm:text-3xl">{title}</h2>
      {to && <Link to={to} className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-green-800 hover:text-gold-dark">{linkText} <ArrowLeft size={15} /></Link>}
    </div>
  );
}

const QUICK = [
  { to: '/cases', label: 'الحالات الإنسانية', icon: HandHeart },
  { to: '/events', label: 'الدروس والفعاليات', icon: Calendar },
  { to: '/lectures', label: 'المحاضرات المسجلة', icon: Video },
  { to: '/sheikhs', label: 'الشيوخ', icon: Users },
  { to: '/library', label: 'المكتبة الإسلامية', icon: BookOpen },
  { to: '/volunteer', label: 'التطوع', icon: HeartHandshake },
];

export default function Home() {
  const { main, contact, siteName } = useSettings();
  const { data, loading, error, reload } = useAsync(async () => {
    const [home, methods] = await Promise.all([getHomeData(), getGeneralMethods()]);
    return { ...home, methods };
  }, []);
  const show = (k) => main.showSections?.[k] !== false;
  const maps = safeUrl(contact.mapsUrl);

  return (
    <>
      <Seo title="" description={main.tagline || main.about} />
      <section className="pattern-bg relative overflow-hidden bg-green-950 text-white">
        <div className="absolute inset-0 bg-gradient-to-l from-green-950 via-green-950/85 to-green-950/40" />
        <div className="container-page relative py-20 sm:py-28">
          <div className="max-w-2xl animate-rise">
            <h1 className="text-4xl leading-tight text-white sm:text-5xl">{main.heroTitle || siteName}</h1>
            {(main.heroText || main.tagline) && <p className="mt-5 text-lg leading-9 text-green-100">{main.heroText || main.tagline}</p>}
            <div className="mt-8 flex flex-wrap gap-3">
              {show('donations') && <Link to="/donate" className="btn-gold px-6 py-3">تبرّع الآن</Link>}
              <Link to="/help-request" className="btn border border-white/40 px-6 py-3 text-white hover:bg-white/10">طلب مساعدة</Link>
            </div>
          </div>
        </div>
      </section>

      {(main.about || main.mission) && (
        <section className="section container-page grid gap-10 md:grid-cols-5">
          <div className="md:col-span-3">
            <h2 className="mb-4 text-2xl sm:text-3xl">عن المسجد</h2>
            <p className="whitespace-pre-line leading-9 text-ink/90">{main.about}</p>
          </div>
          {main.mission && (
            <aside className="rounded-xl border-s-4 border-gold bg-gold-soft p-6 md:col-span-2">
              <h3 className="mb-2 text-lg">رسالتنا</h3>
              <p className="whitespace-pre-line leading-8">{main.mission}</p>
            </aside>
          )}
        </section>
      )}

      {loading && <PageLoader />}
      {error && <div className="container-page py-10"><ErrorState error={error} onRetry={reload} /></div>}

      {data && (
        <>
          {show('donations') && data.methods.length > 0 && (
            <section className="bg-gold-soft/60 py-12">
              <div className="container-page">
                <SectionHead title="الصدقات والتبرعات" to="/donate" linkText="تفاصيل التبرع" />
                <div className="grid gap-3 md:grid-cols-2">{data.methods.slice(0, 4).map((m) => <MethodRow key={m.id} m={m} />)}</div>
                <p className="mt-4 text-sm text-mute">{main.donateNote || 'التبرع يتم بالتحويل اليدوي على البيانات المعروضة.'}</p>
              </div>
            </section>
          )}

          {show('cases') && (
            <section className="section container-page">
              <SectionHead title="أحدث الحالات الإنسانية" to="/cases" />
              {data.cases.length ? <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{data.cases.slice(0, 3).map((c) => <CaseCard key={c.id} c={c} />)}</div>
                : <EmptyState title="لا توجد حالات نشطة حاليًا" />}
            </section>
          )}

          {show('events') && (
            <section className="bg-white py-14 sm:py-20">
              <div className="container-page">
                <SectionHead title="الدروس والفعاليات القادمة" to="/events" />
                {data.events.length ? <div className="grid gap-4 md:grid-cols-2">{data.events.map((ev) => <EventCard key={ev.id} ev={ev} />)}</div>
                  : <EmptyState title="لا توجد فعاليات قادمة حاليًا" />}
              </div>
            </section>
          )}

          {show('sheikhs') && data.sheikhs.length > 0 && (
            <section className="section container-page">
              <SectionHead title="الشيوخ" to="/sheikhs" />
              <div className="grid gap-x-10 md:grid-cols-2">{data.sheikhs.slice(0, 6).map((s) => <SheikhRow key={s.id} s={s} />)}</div>
            </section>
          )}

          {show('lectures') && data.lectures.length > 0 && (
            <section className="bg-white py-14 sm:py-20">
              <div className="container-page">
                <SectionHead title="أحدث المحاضرات المسجلة" to="/lectures" />
                <div className="grid gap-5 md:grid-cols-3">{data.lectures.map((l) => <LectureCard key={l.id} l={l} />)}</div>
              </div>
            </section>
          )}

          {show('projects') && data.projects.length > 0 && (
            <section className="section container-page">
              <SectionHead title="الأنشطة الخيرية" to="/projects" />
              <div className="grid gap-5 md:grid-cols-3">
                {data.projects.map((p) => (
                  <article key={p.id} className="card p-5">
                    <Sprout className="mb-3 text-gold" size={22} aria-hidden="true" />
                    <h3 className="text-base">{p.title}</h3>
                    <p className="mt-2 text-sm leading-7 text-mute">{truncate(p.summary || p.description, 130)}</p>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <section className="border-y border-line bg-white py-12">
        <div className="container-page">
          <h2 className="mb-6 text-xl">روابط سريعة</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {QUICK.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className="flex flex-col items-center gap-2 rounded-xl border border-line bg-ivory p-4 text-center text-sm font-semibold text-green-900 transition hover:border-gold">
                <Icon size={22} className="text-gold-dark" aria-hidden="true" /> {label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {(contact.address || (contact.phones || []).length > 0) && (
        <section className="section container-page">
          <div className="card flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2 text-sm">
              <h2 className="mb-2 text-xl">بيانات التواصل والعنوان</h2>
              {contact.address && <p className="flex items-start gap-2"><MapPin size={16} className="mt-1 text-gold-dark" /> {contact.address}</p>}
              {(contact.phones || []).map((p) => <p key={p} className="flex items-center gap-2"><Phone size={16} className="text-gold-dark" /> <a dir="ltr" href={`tel:${p}`}>{p}</a></p>)}
            </div>
            <div className="flex flex-wrap gap-3">
              {maps && <a href={maps} target="_blank" rel="noopener noreferrer" className="btn-primary"><MapPin size={16} /> الموقع على الخريطة</a>}
              <Link to="/contact" className="btn-outline">صفحة التواصل</Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
