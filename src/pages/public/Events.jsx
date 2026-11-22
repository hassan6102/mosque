import { useMemo, useState } from 'react';
import Seo from '../../components/ui/Seo';
import { PageLoader, ErrorState, EmptyState, LoadMore } from '../../components/ui/Feedback';
import { Select } from '../../components/ui/Form';
import { EventCard, PageHeader } from '../../components/public/Cards';
import { usePaged } from '../../hooks/useAsync';
import { listPublished } from '../../services/db';
import { EVENT_TYPES } from '../../lib/constants';
import { todayStr } from '../../lib/utils';

export default function Events() {
  const [tab, setTab] = useState('upcoming');
  const [f, setF] = useState({ sheikh: '', mosque: '', type: '', date: '' });
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v }));
  const today = todayStr();

  const paged = usePaged((after) => (tab === 'upcoming'
    ? listPublished('events', { where: [['date', '>=', today]], order: ['date', 'asc'], size: 50, after })
    : listPublished('events', { where: [['date', '<', today]], order: ['date', 'desc'], size: 20, after })), [tab]);

  const opts = useMemo(() => {
    const sh = new Map(); const mo = new Map();
    paged.items.forEach((e) => {
      (e.sheikhIds || []).forEach((id, i) => sh.set(id, e.sheikhNames?.[i] || id));
      if (e.mosqueId) mo.set(e.mosqueId, e.mosque?.name || e.mosqueId);
    });
    return { sheikhs: [...sh].map(([value, label]) => ({ value, label })), mosques: [...mo].map(([value, label]) => ({ value, label })) };
  }, [paged.items]);

  const shown = paged.items.filter((e) =>
    (!f.sheikh || e.sheikhIds?.includes(f.sheikh)) && (!f.mosque || e.mosqueId === f.mosque)
    && (!f.type || e.type === f.type) && (!f.date || e.date === f.date));

  return (
    <>
      <Seo title="الدروس والفعاليات" description="الدروس والمحاضرات والفعاليات القادمة بالمسجد وأرشيف السابقة." />
      <PageHeader title="الدروس والفعاليات" text="مواعيد الدروس والندوات والدورات مرتبة بالتاريخ، مع موقع كل فعالية على الخريطة." />
      <div className="container-page py-10">
        <div className="mb-6 inline-flex rounded-lg border border-line bg-white p-1" role="tablist">
          {[['upcoming', 'القادمة'], ['archive', 'الأرشيف']].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className={`rounded-md px-5 py-2 text-sm font-semibold ${tab === k ? 'bg-green-800 text-white' : 'text-mute'}`}>{l}</button>
          ))}
        </div>
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select value={f.sheikh} onChange={set('sheikh')} placeholder="كل الشيوخ" options={opts.sheikhs} aria-label="الشيخ" />
          <Select value={f.mosque} onChange={set('mosque')} placeholder="كل المساجد" options={opts.mosques} aria-label="المسجد" />
          <Select value={f.type} onChange={set('type')} placeholder="كل الأنواع" options={Object.entries(EVENT_TYPES).map(([value, label]) => ({ value, label }))} aria-label="النوع" />
          <input type="date" className="input" value={f.date} onChange={(e) => set('date')(e.target.value)} aria-label="التاريخ" />
        </div>
        {paged.loading ? <PageLoader /> : paged.error ? <ErrorState error={paged.error} onRetry={paged.reload} />
          : shown.length === 0 ? <EmptyState title={tab === 'upcoming' ? 'لا توجد فعاليات قادمة مطابقة' : 'لا توجد فعاليات سابقة مطابقة'} />
          : <div className="grid gap-4 lg:grid-cols-2">{shown.map((ev) => <EventCard key={ev.id} ev={ev} />)}</div>}
        <LoadMore hasMore={paged.hasMore} loading={paged.loadingMore} onClick={paged.loadMore} />
      </div>
    </>
  );
}
