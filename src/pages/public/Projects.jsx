import { Sprout } from 'lucide-react';
import Seo from '../../components/ui/Seo';
import { PageLoader, ErrorState, EmptyState, LoadMore, Badge } from '../../components/ui/Feedback';
import { PageHeader } from '../../components/public/Cards';
import { usePaged } from '../../hooks/useAsync';
import { listPublished } from '../../services/db';

export default function Projects() {
  const paged = usePaged((after) => listPublished('charity_projects', { size: 12, after }), []);
  return (
    <>
      <Seo title="المشروعات الخيرية" description="الأنشطة والمشروعات الخيرية للمسجد." />
      <PageHeader title="المشروعات الخيرية" text="الأنشطة والمبادرات التي ينفذها المسجد لخدمة المجتمع." />
      <div className="container-page py-10">
        {paged.loading ? <PageLoader /> : paged.error ? <ErrorState error={paged.error} onRetry={paged.reload} />
          : paged.items.length === 0 ? <EmptyState title="لم تُضف مشروعات بعد" />
          : (
            <div className="grid gap-5 md:grid-cols-2">
              {paged.items.map((p) => (
                <article key={p.id} className="card p-6">
                  <div className="mb-3 flex items-center gap-2"><Sprout className="text-gold" size={20} />
                    <Badge tone={p.status === 'completed' ? 'bg-gold-soft text-gold-dark' : 'bg-green-100 text-green-800'}>{p.status === 'completed' ? 'منتهٍ' : 'جارٍ'}</Badge></div>
                  <h2 className="text-lg">{p.title}</h2>
                  {p.summary && <p className="mt-2 text-sm font-semibold text-mute">{p.summary}</p>}
                  {p.description && <p className="mt-2 whitespace-pre-line text-sm leading-8">{p.description}</p>}
                </article>
              ))}
            </div>
          )}
        <LoadMore hasMore={paged.hasMore} loading={paged.loadingMore} onClick={paged.loadMore} />
      </div>
    </>
  );
}
