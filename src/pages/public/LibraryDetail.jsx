import { Link, useParams } from 'react-router-dom';
import Seo from '../../components/ui/Seo';
import { PageLoader, ErrorState, Badge } from '../../components/ui/Feedback';
import { ShareButton, PrintButton, CopyButton } from '../../components/ui/Actions';
import NotFound from './NotFound';
import { useDoc } from '../../hooks/useAsync';
import { LIBRARY_TYPES } from '../../lib/constants';

export default function LibraryDetail() {
  const { id } = useParams();
  const { data: i, loading, error, reload } = useDoc('islamic_library', id);
  if (loading) return <PageLoader />;
  if (error) return <div className="container-page py-10"><ErrorState error={error} onRetry={reload} /></div>;
  if (!i) return <NotFound />;
  return (
    <article className="container-page max-w-3xl py-10">
      <Seo title={i.title} description={i.content} />
      <Link to="/library" className="no-print text-sm text-mute hover:text-green-900">← المكتبة</Link>
      <div className="mt-4"><Badge tone="bg-gold-soft text-gold-dark">{LIBRARY_TYPES[i.type]}</Badge></div>
      <h1 className="mt-3 text-3xl">{i.title}</h1>
      <div className="mt-4 flex gap-2"><ShareButton title={i.title} /><PrintButton /><span className="no-print"><CopyButton text={i.content} label="نسخ النص" /></span></div>
      <div className="prose-ar mt-8 text-lg"><p className="whitespace-pre-line leading-10">{i.content}</p></div>
      <dl className="card mt-6 grid gap-2 p-5 text-sm">
        {i.source && <div><dt className="inline font-semibold">المصدر: </dt><dd className="inline">{i.source}</dd></div>}
        {i.grade && <div><dt className="inline font-semibold">درجة الحديث: </dt><dd className="inline">{i.grade}</dd></div>}
      </dl>
    </article>
  );
}
