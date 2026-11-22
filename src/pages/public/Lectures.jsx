import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import Seo from '../../components/ui/Seo';
import { PageLoader, ErrorState, EmptyState, LoadMore } from '../../components/ui/Feedback';
import { Select } from '../../components/ui/Form';
import { LectureCard, PageHeader } from '../../components/public/Cards';
import { usePaged, useAsync } from '../../hooks/useAsync';
import { listPublished } from '../../services/db';
import { getSheikhsList } from '../../services/public';
import { useSettings } from '../../context/SettingsContext';

export default function Lectures() {
  const { list } = useSettings();
  const [sheikh, setSheikh] = useState('');
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const sheikhs = useAsync(getSheikhsList, []);

  const paged = usePaged((after) => listPublished('lectures', {
    where: [...(sheikh ? [['sheikhId', '==', sheikh]] : []), ...(category ? [['category', '==', category]] : [])],
    size: 12, after,
  }), [sheikh, category]);

  const shown = useMemo(() => (q.trim() ? paged.items.filter((l) => l.title.includes(q.trim())) : paged.items), [paged.items, q]);

  return (
    <>
      <Seo title="المحاضرات المسجلة" description="مكتبة المحاضرات المسجلة مصنفة حسب الشيخ والموضوع." />
      <PageHeader title="المحاضرات المسجلة" text="شاهد المحاضرات مباشرة من هنا، وصنّفها حسب الشيخ أو الموضوع." />
      <div className="container-page py-10">
        <div className="mb-6 flex flex-wrap gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search size={16} className="pointer-events-none absolute start-3 top-3.5 text-mute" />
            <input className="input ps-9" placeholder="ابحث باسم المحاضرة (في النتائج المعروضة)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="بحث" />
          </div>
          <div className="w-48"><Select value={sheikh} onChange={setSheikh} placeholder="كل الشيوخ" options={(sheikhs.data || []).map((s) => ({ value: s.id, label: s.name }))} aria-label="الشيخ" /></div>
          <div className="w-48"><Select value={category} onChange={setCategory} placeholder="كل المواضيع" options={list('lectureCategories')} aria-label="الموضوع" /></div>
        </div>
        {paged.loading ? <PageLoader /> : paged.error ? <ErrorState error={paged.error} onRetry={paged.reload} />
          : shown.length === 0 ? <EmptyState title="لا توجد محاضرات مطابقة" />
          : <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{shown.map((l) => <LectureCard key={l.id} l={l} />)}</div>}
        <LoadMore hasMore={paged.hasMore} loading={paged.loadingMore} onClick={paged.loadMore} />
      </div>
    </>
  );
}
