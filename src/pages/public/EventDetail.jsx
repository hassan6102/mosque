import { Link, useParams } from 'react-router-dom';
import { MapPin, Clock, User, Ban } from 'lucide-react';
import Seo from '../../components/ui/Seo';
import { PageLoader, ErrorState, Badge } from '../../components/ui/Feedback';
import { ShareButton, PrintButton } from '../../components/ui/Actions';
import NotFound from './NotFound';
import { useDoc } from '../../hooks/useAsync';
import { EVENT_TYPES } from '../../lib/constants';
import { formatDate, formatTime, safeUrl, itemPath } from '../../lib/utils';

export default function EventDetail() {
  const { id } = useParams();
  const { data: ev, loading, error, reload } = useDoc('events', id);
  if (loading) return <PageLoader />;
  if (error) return <div className="container-page py-10"><ErrorState error={error} onRetry={reload} /></div>;
  if (!ev) return <NotFound />;
  const maps = safeUrl(ev.mosque?.mapsUrl);
  const time = [formatTime(ev.startTime), ev.endTime && formatTime(ev.endTime)].filter(Boolean).join(' – ');
  const place = [ev.mosque?.name, ev.mosque?.area, ev.mosque?.governorate].filter(Boolean).join('، ');

  return (
    <article className="container-page max-w-3xl py-10">
      <Seo title={ev.title} description={`${formatDate(ev.date)} — ${ev.description || ''}`} />
      <Link to="/events" className="no-print text-sm text-mute hover:text-green-900">← كل الفعاليات</Link>
      <div className="mb-3 mt-4 flex flex-wrap items-center gap-2">
        <Badge tone="bg-gold-soft text-gold-dark">{EVENT_TYPES[ev.type] || 'فعالية'}</Badge>
        {ev.cancelled && <Badge tone="bg-red-100 text-red-800"><Ban size={12} className="me-1" /> هذه الفعالية ملغاة</Badge>}
      </div>
      <h1 className="text-3xl">{ev.title}</h1>
      <div className="mt-4 flex gap-2"><ShareButton title={ev.title} text={formatDate(ev.date)} /><PrintButton /></div>

      <ul className="card mt-6 space-y-3 p-5 text-sm">
        <li className="flex items-center gap-2"><Clock size={17} className="text-gold-dark" /> {formatDate(ev.date)} — {time}</li>
        {ev.sheikhNames?.length > 0 && (
          <li className="flex items-center gap-2"><User size={17} className="text-gold-dark" />
            {ev.sheikhIds.map((sid, i) => (
              <span key={sid}>{i > 0 && '، '}<Link className="font-semibold text-green-800 hover:text-gold-dark" to={itemPath('sheikhs', { id: sid, name: ev.sheikhNames[i] }, 'name')}>{ev.sheikhNames[i]}</Link></span>
            ))}
          </li>
        )}
        <li className="flex items-start gap-2"><MapPin size={17} className="mt-0.5 text-gold-dark" /> <span>{place}{ev.mosque?.address ? ` — ${ev.mosque.address}` : ''}</span></li>
      </ul>
      {maps && <a href={maps} target="_blank" rel="noopener noreferrer" className="btn-primary no-print mt-4"><MapPin size={16} /> عرض الموقع على الخريطة</a>}
      {ev.description && <div className="prose-ar mt-8"><p className="whitespace-pre-line">{ev.description}</p></div>}
    </article>
  );
}
