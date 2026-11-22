import { Link, useParams } from 'react-router-dom';
import Seo from '../../components/ui/Seo';
import { PageLoader, ErrorState, Badge } from '../../components/ui/Feedback';
import { ShareButton, PrintButton } from '../../components/ui/Actions';
import { MethodRow, ProgressBar, activeMethods } from '../../components/public/Cards';
import NotFound from './NotFound';
import { useDoc } from '../../hooks/useAsync';
import { CASE_STATUS } from '../../lib/constants';
import { formatMoney, formatTimestamp } from '../../lib/utils';

export default function CaseDetail() {
  const { id } = useParams();
  const { data: c, loading, error, reload } = useDoc('cases', id);
  if (loading) return <PageLoader />;
  if (error) return <div className="container-page py-10"><ErrorState error={error} onRetry={reload} /></div>;
  if (!c) return <NotFound />;
  const st = CASE_STATUS[c.status] || CASE_STATUS.active;
  const methods = activeMethods(c);

  return (
    <article className="container-page max-w-3xl py-10">
      <Seo title={c.title} description={c.summary || c.description} />
      <Link to="/cases" className="no-print text-sm text-mute hover:text-green-900">← كل الحالات</Link>
      <div className="mb-3 mt-4 flex flex-wrap items-center gap-2">
        <Badge tone={st.tone}>{st.label}</Badge>
        {c.type && <Badge tone="bg-ivory text-mute border border-line">{c.type}</Badge>}
        <span className="text-xs text-mute">رقم الحالة: <span dir="ltr">{c.code}</span></span>
        <span className="text-xs text-mute">أضيفت في {formatTimestamp(c.createdAt)}</span>
      </div>
      <h1 className="text-3xl">{c.title}</h1>
      <div className="mt-4 flex gap-2"><ShareButton title={c.title} text={c.summary} /><PrintButton /></div>

      <div className="prose-ar mt-8"><p className="whitespace-pre-line">{c.description}</p></div>

      {c.needs && (
        <section className="card mt-6 p-5">
          <h2 className="mb-2 text-lg">الاحتياجات المطلوبة</h2>
          <p className="whitespace-pre-line leading-8">{c.needs}</p>
        </section>
      )}

      {c.targetAmount ? (
        <section className="card mt-6 p-5">
          <h2 className="mb-3 text-lg">المبلغ المطلوب: {formatMoney(c.targetAmount)}</h2>
          <ProgressBar target={c.targetAmount} collected={c.collectedAmount} />
        </section>
      ) : null}

      <section className="mt-8">
        <h2 className="mb-3 text-lg">طرق التبرع لهذه الحالة</h2>
        {methods.length > 0 ? (
          <div className="grid gap-3">{methods.map((m) => <MethodRow key={m.id || m.value} m={m} />)}</div>
        ) : c.status !== 'active' ? (
          <p className="rounded-lg bg-ivory p-4 text-sm text-mute">التبرع لهذه الحالة غير متاح حاليًا ({st.label}).</p>
        ) : (
          <p className="rounded-lg bg-ivory p-4 text-sm text-mute">لا توجد بيانات تبرع خاصة بهذه الحالة. يمكنك التبرع عبر <Link className="font-semibold text-green-800 underline" to="/donate">وسائل التبرع العامة للمسجد</Link>.</p>
        )}
        <p className="mt-3 text-xs text-mute">التبرع يتم يدويًا بالتحويل على البيانات المعروضة.</p>
      </section>
    </article>
  );
}
