import { useParams } from 'react-router-dom';
import Seo from '../../components/ui/Seo';
import { PageLoader, ErrorState } from '../../components/ui/Feedback';
import { PageHeader } from '../../components/public/Cards';
import NotFound from './NotFound';
import { useAsync } from '../../hooks/useAsync';
import { findWhere } from '../../services/db';

// الفقرات تُفصل بسطر فارغ، والسطر الذي يبدأ بـ ## عنوان فرعي.
function Body({ text }) {
  return text.split(/\n{2,}/).map((blk, i) => (blk.startsWith('## ')
    ? <h3 key={i}>{blk.slice(3)}</h3>
    : <p key={i} className="whitespace-pre-line">{blk}</p>));
}

export default function CmsPage() {
  const { slug } = useParams();
  const { data, loading, error, reload } = useAsync(async () => (await findWhere('pages', [['slug', '==', slug], ['published', '==', true]], 1))[0] || null, [slug]);
  if (loading) return <PageLoader />;
  if (error) return <div className="container-page py-10"><ErrorState error={error} onRetry={reload} /></div>;
  if (!data) return <NotFound />;
  return (
    <>
      <Seo title={data.title} description={data.content} />
      <PageHeader title={data.title} />
      <article className="container-page prose-ar max-w-3xl py-10"><Body text={data.content || ''} /></article>
    </>
  );
}
