import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import Seo from '../../components/ui/Seo';
import { PageLoader, ErrorState, EmptyState, LoadMore, Badge } from '../../components/ui/Feedback';
import { PageHeader } from '../../components/public/Cards';
import { usePaged } from '../../hooks/useAsync';
import { listPublished } from '../../services/db';
import { LIBRARY_TYPES } from '../../lib/constants';
import { truncate } from '../../lib/utils';

export default function Library() {
  const [type, setType] = useState('');
  const [q, setQ] = useState('');
  const paged = usePaged((after) => listPublished('islamic_library', { where: type ? [['type', '==', type]] : [], size: 12, after }), [type]);
  const shown = useMemo(() => (q.trim() ? paged.items.filter((i) => `${i.title} ${i.content}`.includes(q.trim())) : paged.items), [paged.items, q]);

  return (
    <>
      <Seo title="المكتبة الإسلامية" description="أذكار وأحاديث ونصوص قرآنية ومقالات ومعلومات دينية موثقة المصدر." />
      <PageHeader title="المكتبة الإسلامية" text="أذكار وأحاديث ونصوص قرآنية ومقالات، مع ذكر المصدر لكل نص." />
      <div className="container-page py-10">
        <div className="mb-6 flex flex-wrap gap-2" role="tablist">
          {[['', 'الكل'], ...Object.entries(LIBRARY_TYPES)].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={type === k} onClick={() => setType(k)}
              className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${type === k ? 'border-green-800 bg-green-800 text-white' : 'border-line bg-white text-mute hover:border-gold'}`}>{l}</button>
          ))}
        </div>
        <div className="relative mb-6 max-w-md">
          <Search size={16} className="pointer-events-none absolute start-3 top-3.5 text-mute" />
          <input className="input ps-9" placeholder="ابحث في النتائج المعروضة" value={q} onChange={(e) => setQ(e.target.value)} aria-label="بحث" />
        </div>
        {paged.loading ? <PageLoader /> : paged.error ? <ErrorState error={paged.error} onRetry={paged.reload} />
          : shown.length === 0 ? <EmptyState title="لا يوجد محتوى مطابق" />
          : (
            <div className="grid gap-5 md:grid-cols-2">
              {shown.map((i) => (
                <article key={i.id} className="card p-5">
                  <Badge tone="bg-gold-soft text-gold-dark">{LIBRARY_TYPES[i.type]}</Badge>
                  <h3 className="mt-3 text-lg"><Link to={`/library/${i.id}`} className="hover:text-gold-dark">{i.title}</Link></h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-8">{truncate(i.content, 220)}</p>
                  {i.source && <p className="mt-3 text-xs font-semibold text-mute">المصدر: {i.source}</p>}
                </article>
              ))}
            </div>
          )}
        <LoadMore hasMore={paged.hasMore} loading={paged.loadingMore} onClick={paged.loadMore} />
      </div>
    </>
  );
}
