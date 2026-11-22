import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import Seo from '../../components/ui/Seo';
import { PageLoader, ErrorState, EmptyState, LoadMore } from '../../components/ui/Feedback';
import { Select } from '../../components/ui/Form';
import { CaseCard, PageHeader } from '../../components/public/Cards';
import { usePaged } from '../../hooks/useAsync';
import { listPublished } from '../../services/db';
import { useSettings } from '../../context/SettingsContext';
import { CASE_STATUS } from '../../lib/constants';

export default function Cases() {
  const { list } = useSettings();
  const [status, setStatus] = useState('active');
  const [type, setType] = useState('');
  const [q, setQ] = useState('');

  const paged = usePaged((after) => listPublished('cases', {
    where: [...(status ? [['status', '==', status]] : []), ...(type ? [['type', '==', type]] : [])],
    size: 12, after,
  }), [status, type]);

  const shown = useMemo(() => {
    const s = q.trim();
    return s ? paged.items.filter((c) => `${c.title} ${c.code} ${c.summary || ''}`.includes(s)) : paged.items;
  }, [paged.items, q]);

  return (
    <>
      <Seo title="الحالات الإنسانية" description="الحالات الإنسانية التي يتبناها المسجد وطرق التبرع لها." />
      <PageHeader title="الحالات الإنسانية" text="تعرّف على الحالات المحتاجة وساهم بما تيسّر عبر بيانات التحويل المعروضة لكل حالة." />
      <div className="container-page py-10">
        <div className="mb-6 flex flex-wrap items-end gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search size={16} className="pointer-events-none absolute start-3 top-3.5 text-mute" />
            <input className="input ps-9" placeholder="ابحث باسم الحالة أو رقمها (في النتائج المعروضة)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="بحث" />
          </div>
          <div className="w-40"><Select value={status} onChange={setStatus} placeholder="كل الحالات" options={Object.entries(CASE_STATUS).map(([value, v]) => ({ value, label: v.label }))} aria-label="حالة الملف" /></div>
          <div className="w-44"><Select value={type} onChange={setType} placeholder="كل الأنواع" options={list('caseTypes')} aria-label="نوع الحالة" /></div>
        </div>

        {paged.loading ? <PageLoader /> : paged.error ? <ErrorState error={paged.error} onRetry={paged.reload} />
          : shown.length === 0 ? <EmptyState title="لا توجد حالات مطابقة" text="جرّب تغيير الفلاتر أو البحث." />
          : <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{shown.map((c) => <CaseCard key={c.id} c={c} />)}</div>}
        <LoadMore hasMore={paged.hasMore} loading={paged.loadingMore} onClick={paged.loadMore} />
      </div>
    </>
  );
}
