import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import Seo from '../../components/ui/Seo';
import { PageLoader, ErrorState, EmptyState } from '../../components/ui/Feedback';
import { SheikhRow, PageHeader } from '../../components/public/Cards';
import { useAsync } from '../../hooks/useAsync';
import { getSheikhsList } from '../../services/public';

export default function Sheikhs() {
  const { data, loading, error, reload } = useAsync(getSheikhsList, []);
  const [q, setQ] = useState('');
  const shown = useMemo(() => (data || []).filter((s) => `${s.name} ${s.specialty || ''}`.includes(q.trim())), [data, q]);
  return (
    <>
      <Seo title="الشيوخ" description="الشيوخ والعلماء الذين يدرّسون بالمسجد." />
      <PageHeader title="الشيوخ" text="الشيوخ الموجودون بالمسجد ومجالات تدريسهم." />
      <div className="container-page py-10">
        <div className="relative mb-6 max-w-md">
          <Search size={16} className="pointer-events-none absolute start-3 top-3.5 text-mute" />
          <input className="input ps-9" placeholder="ابحث بالاسم أو التخصص" value={q} onChange={(e) => setQ(e.target.value)} aria-label="بحث" />
        </div>
        {loading ? <PageLoader /> : error ? <ErrorState error={error} onRetry={reload} />
          : shown.length === 0 ? <EmptyState title="لا يوجد شيوخ لعرضهم" />
          : <div className="grid gap-x-12 md:grid-cols-2">{shown.map((s) => <SheikhRow key={s.id} s={s} />)}</div>}
      </div>
    </>
  );
}
