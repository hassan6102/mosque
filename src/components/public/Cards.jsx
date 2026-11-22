import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Smartphone, Landmark, Wallet, MapPin, Clock, User, Play, ArrowLeft, Ban } from 'lucide-react';
import { Badge } from '../ui/Feedback';
import { CopyButton } from '../ui/Actions';
import { CASE_STATUS, DONATION_TYPES, EVENT_TYPES } from '../../lib/constants';
import { itemPath, formatMoney, truncate, formatTime, dayNumber, monthName, weekdayName, extractYouTubeId, safeUrl, formatTimestamp } from '../../lib/utils';

const METHOD_ICON = { vodafone_cash: Smartphone, instapay: Landmark, other: Wallet };

export function MethodRow({ m, compact = false }) {
  const Icon = METHOD_ICON[m.type] || Wallet;
  const name = m.label || DONATION_TYPES[m.type] || 'وسيلة تبرع';
  return (
    <div className={`flex flex-wrap items-center gap-3 rounded-lg border border-line bg-ivory ${compact ? 'p-2.5' : 'p-4'}`}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-green-800 text-gold-light"><Icon size={17} aria-hidden="true" /></span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-mute">{name}{m.isMain ? ' — الحساب الرئيسي للمسجد' : ''}</p>
        <p className="break-all text-base font-bold text-green-900" dir="ltr" style={{ textAlign: 'start' }}>{m.value}</p>
        {m.description && <p className="mt-0.5 text-xs leading-6 text-mute">{m.description}</p>}
      </div>
      <CopyButton text={m.value} label="نسخ" />
    </div>
  );
}

export function ProgressBar({ target, collected }) {
  if (!target || Number(target) <= 0) return null;
  const pct = Math.min(100, Math.round(((Number(collected) || 0) / Number(target)) * 100));
  return (
    <div>
      <div className="h-2 overflow-hidden rounded-full bg-green-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1.5 flex justify-between text-xs text-mute">
        <span>تم جمع {formatMoney(collected || 0)}</span><span>من {formatMoney(target)}</span>
      </p>
    </div>
  );
}

export function activeMethods(c) {
  return c.status === 'active' ? (c.methods || []).filter((m) => m.active !== false && m.value) : [];
}

export function CaseCard({ c }) {
  const st = CASE_STATUS[c.status] || CASE_STATUS.active;
  const methods = activeMethods(c);
  return (
    <article className="card flex flex-col p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Badge tone={st.tone}>{st.label}</Badge>
        {c.type && <Badge tone="bg-ivory text-mute border border-line">{c.type}</Badge>}
        <span className="ms-auto text-xs text-mute" dir="ltr">{c.code}</span>
      </div>
      <h3 className="text-lg"><Link to={itemPath('cases', c)} className="hover:text-gold-dark">{c.title}</Link></h3>
      <p className="mt-2 text-sm leading-7 text-mute">{truncate(c.summary || c.description, 150)}</p>
      {c.needs && <p className="mt-3 text-sm"><span className="font-semibold text-green-900">الاحتياجات: </span>{truncate(c.needs, 110)}</p>}
      {c.targetAmount ? <div className="mt-4"><ProgressBar target={c.targetAmount} collected={c.collectedAmount} /></div> : null}
      {methods.length > 0 && <div className="mt-4 grid gap-2">{methods.map((m) => <MethodRow key={m.id || m.value} m={m} compact />)}</div>}
      <Link to={itemPath('cases', c)} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-green-800 hover:text-gold-dark">
        التفاصيل الكاملة <ArrowLeft size={15} />
      </Link>
    </article>
  );
}

export function EventCard({ ev }) {
  const maps = safeUrl(ev.mosque?.mapsUrl);
  const time = [formatTime(ev.startTime), ev.endTime && formatTime(ev.endTime)].filter(Boolean).join(' – ');
  return (
    <article className={`card flex gap-4 p-4 ${ev.cancelled ? 'opacity-80' : ''}`}>
      <div className="flex h-20 w-16 shrink-0 flex-col items-center justify-center rounded-lg bg-green-900 text-white">
        <span className="text-2xl font-extrabold leading-none">{dayNumber(ev.date)}</span>
        <span className="mt-1 text-xs text-gold-light">{monthName(ev.date)}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <Badge tone="bg-gold-soft text-gold-dark">{EVENT_TYPES[ev.type] || 'فعالية'}</Badge>
          {ev.cancelled && <Badge tone="bg-red-100 text-red-800"><Ban size={12} className="me-1" /> ملغاة</Badge>}
        </div>
        <h3 className="text-base"><Link to={itemPath('events', ev)} className="hover:text-gold-dark">{ev.title}</Link></h3>
        <ul className="mt-2 space-y-1 text-sm text-mute">
          {ev.sheikhNames?.length > 0 && <li className="flex items-center gap-1.5"><User size={14} /> {ev.sheikhNames.join('، ')}</li>}
          <li className="flex items-center gap-1.5"><Clock size={14} /> {weekdayName(ev.date)} — {time}</li>
          {ev.mosque?.name && (
            <li className="flex items-start gap-1.5"><MapPin size={14} className="mt-1 shrink-0" />
              <span>{ev.mosque.name}{[ev.mosque.area, ev.mosque.governorate].filter(Boolean).length ? `، ${[ev.mosque.area, ev.mosque.governorate].filter(Boolean).join('، ')}` : ''}{ev.mosque.address ? ` — ${ev.mosque.address}` : ''}</span>
            </li>
          )}
        </ul>
        {maps && <a href={maps} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm mt-3"><MapPin size={14} /> عرض الموقع على الخريطة</a>}
      </div>
    </article>
  );
}

export function YouTubePlayer({ videoId, title, autoStart = false }) {
  const [on, setOn] = useState(autoStart);
  if (!videoId) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">رابط الفيديو غير صالح.</p>;
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-green-950">
      {on ? (
        <iframe className="absolute inset-0 h-full w-full" title={title} loading="lazy" allowFullScreen
          src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0${autoStart ? '' : '&autoplay=1'}`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" />
      ) : (
        <button onClick={() => setOn(true)} className="pattern-bg absolute inset-0 grid place-items-center" aria-label={`تشغيل: ${title}`}>
          <span className="grid h-16 w-16 place-items-center rounded-full bg-gold text-white shadow-lg transition hover:scale-105"><Play size={26} className="ms-[-3px] rotate-180" /></span>
        </button>
      )}
    </div>
  );
}

export function LectureCard({ l }) {
  return (
    <article className="card overflow-hidden">
      <YouTubePlayer videoId={l.videoId || extractYouTubeId(l.youtubeUrl)} title={l.title} />
      <div className="p-5">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {l.category && <Badge tone="bg-green-100 text-green-800">{l.category}</Badge>}
          <span className="text-xs text-mute">{formatTimestamp(l.createdAt)}</span>
        </div>
        <h3 className="text-base"><Link to={itemPath('lectures', l)} className="hover:text-gold-dark">{l.title}</Link></h3>
        {l.sheikhName && (
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-mute"><User size={14} />
            {l.sheikhId ? <Link className="hover:text-gold-dark" to={itemPath('sheikhs', { id: l.sheikhId, name: l.sheikhName }, 'name')}>{l.sheikhName}</Link> : l.sheikhName}
          </p>
        )}
        {l.description && <p className="mt-2 text-sm leading-7 text-mute">{truncate(l.description, 110)}</p>}
      </div>
    </article>
  );
}

export function SheikhRow({ s }) {
  return (
    <Link to={itemPath('sheikhs', s, 'name')} className="group flex items-start gap-4 border-b border-line py-4 transition hover:border-gold">
      <svg width="26" height="26" viewBox="0 0 96 96" className="mt-1 shrink-0 text-gold" fill="none" stroke="currentColor" strokeWidth="5" aria-hidden="true">
        <path d="M48 6 62 20 82 14 76 34 90 48 76 62 82 82 62 76 48 90 34 76 14 82 20 62 6 48 20 34 14 14 34 20Z" />
      </svg>
      <div>
        <h3 className="text-lg group-hover:text-gold-dark">{s.name}</h3>
        {s.specialty && <p className="text-sm font-semibold text-gold-dark">{s.specialty}</p>}
        {s.bio && <p className="mt-1 text-sm leading-7 text-mute">{truncate(s.bio, 120)}</p>}
      </div>
    </Link>
  );
}

export function PageHeader({ title, text, children }) {
  return (
    <div className="pattern-bg bg-green-900">
      <div className="bg-green-900/90">
        <div className="container-page py-10 sm:py-14">
          <h1 className="text-3xl text-white sm:text-4xl">{title}</h1>
          {text && <p className="mt-3 max-w-2xl leading-8 text-green-100">{text}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}
