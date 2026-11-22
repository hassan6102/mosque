import { Link, useParams } from 'react-router-dom';
import Seo from '../../components/ui/Seo';
import { PageLoader, ErrorState, EmptyState } from '../../components/ui/Feedback';
import { ShareButton } from '../../components/ui/Actions';
import { EventCard, LectureCard } from '../../components/public/Cards';
import NotFound from './NotFound';
import { useAsync } from '../../hooks/useAsync';
import { getById, listPublished } from '../../services/db';
import { todayStr } from '../../lib/utils';

export default function SheikhDetail() {
  const { id } = useParams();
  const { data, loading, error, reload } = useAsync(async () => {
    let sheikh = null;
    try { sheikh = await getById('sheikhs', id); } catch (e) { if (e.code !== 'permission-denied') throw e; }
    if (!sheikh || sheikh.published === false) return null;
    const [events, lectures] = await Promise.all([
      listPublished('events', { where: [['sheikhIds', 'array-contains', id], ['date', '>=', todayStr()]], order: ['date', 'asc'], size: 20 }),
      listPublished('lectures', { where: [['sheikhId', '==', id]], size: 12 }),
    ]);
    return { sheikh, events: events.items, lectures: lectures.items, moreLectures: lectures.hasMore };
  }, [id]);

  if (loading) return <PageLoader />;
  if (error) return <div className="container-page py-10"><ErrorState error={error} onRetry={reload} /></div>;
  if (!data) return <NotFound />;
  const { sheikh: s, events, lectures, moreLectures } = data;

  return (
    <div className="container-page py-10">
      <Seo title={s.name} description={s.bio || s.specialty} />
      <Link to="/sheikhs" className="text-sm text-mute hover:text-green-900">← كل الشيوخ</Link>
      <header className="mt-4 max-w-3xl">
        <h1 className="text-3xl">{s.name}</h1>
        {s.specialty && <p className="mt-1 font-semibold text-gold-dark">{s.specialty}</p>}
        {s.bio && <p className="mt-4 whitespace-pre-line leading-9">{s.bio}</p>}
        {s.extra && <p className="mt-3 whitespace-pre-line rounded-lg bg-gold-soft p-4 text-sm leading-8">{s.extra}</p>}
        <div className="mt-4"><ShareButton title={s.name} text={s.specialty} /></div>
      </header>

      <section className="mt-12">
        <h2 className="mb-5 text-2xl">الدروس القادمة</h2>
        {events.length ? <div className="grid gap-4 md:grid-cols-2">{events.map((ev) => <EventCard key={ev.id} ev={ev} />)}</div>
          : <EmptyState title="لا توجد دروس قادمة لهذا الشيخ حاليًا" />}
      </section>

      <section className="mt-12">
        <h2 className="mb-5 text-2xl">المحاضرات المسجلة</h2>
        {lectures.length ? <div className="grid gap-5 md:grid-cols-3">{lectures.map((l) => <LectureCard key={l.id} l={l} />)}</div>
          : <EmptyState title="لا توجد محاضرات مسجلة لهذا الشيخ بعد" />}
        {moreLectures && <p className="mt-4 text-center"><Link className="font-semibold text-green-800 underline" to="/lectures">عرض كل المحاضرات</Link></p>}
      </section>
    </div>
  );
}
