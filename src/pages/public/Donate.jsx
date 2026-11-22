import { Link } from 'react-router-dom';
import Seo from '../../components/ui/Seo';
import { PageLoader, ErrorState, EmptyState } from '../../components/ui/Feedback';
import { MethodRow, PageHeader } from '../../components/public/Cards';
import { useAsync } from '../../hooks/useAsync';
import { getGeneralMethods } from '../../services/public';
import { useSettings } from '../../context/SettingsContext';

export default function Donate() {
  const { main } = useSettings();
  const { data, loading, error, reload } = useAsync(getGeneralMethods, []);
  return (
    <>
      <Seo title="الصدقات والتبرعات" description="وسائل التبرع العامة للمسجد." />
      <PageHeader title="الصدقات والتبرعات" text={main.donateNote || 'التبرع يتم يدويًا عبر التحويل على الأرقام والحسابات التالية.'} />
      <div className="container-page max-w-3xl py-10">
        <h2 className="mb-4 text-xl">وسائل التبرع العامة للمسجد</h2>
        {loading ? <PageLoader /> : error ? <ErrorState error={error} onRetry={reload} />
          : data.length === 0 ? <EmptyState title="لم تُضف وسائل تبرع بعد" />
          : <div className="grid gap-3">{data.map((m) => <MethodRow key={m.id} m={m} />)}</div>}
        <p className="mt-8 rounded-lg bg-gold-soft p-4 text-sm leading-7">
          تريد التبرع لحالة بعينها؟ لكل حالة إنسانية بيانات تبرع خاصة بها في صفحتها. <Link to="/cases" className="font-semibold text-green-800 underline">استعرض الحالات</Link>
        </p>
      </div>
    </>
  );
}
