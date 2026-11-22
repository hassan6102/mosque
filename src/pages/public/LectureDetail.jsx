import { Link, useParams } from 'react-router-dom';
import { User } from 'lucide-react';
import Seo from '../../components/ui/Seo';
import { PageLoader, ErrorState, Badge } from '../../components/ui/Feedback';
import { ShareButton } from '../../components/ui/Actions';
import { YouTubePlayer } from '../../components/public/Cards';
import NotFound from './NotFound';
import { useDoc } from '../../hooks/useAsync';
import { extractYouTubeId, itemPath, formatTimestamp } from '../../lib/utils';

export default function LectureDetail() {
  const { id } = useParams();
  const { data: l, loading, error, reload } = useDoc('lectures', id);
  if (loading) return <PageLoader />;
  if (error) return <div className="container-page py-10"><ErrorState error={error} onRetry={reload} /></div>;
  if (!l) return <NotFound />;
  return (
    <article className="container-page max-w-3xl py-10">
      <Seo title={l.title} description={l.description} />
      <Link to="/lectures" className="text-sm text-mute hover:text-green-900">← كل المحاضرات</Link>
      <h1 className="mb-3 mt-4 text-3xl">{l.title}</h1>
      <div className="mb-5 flex flex-wrap items-center gap-3 text-sm text-mute">
        {l.sheikhName && <span className="flex items-center gap-1.5"><User size={15} /> <Link className="font-semibold text-green-800 hover:text-gold-dark" to={itemPath('sheikhs', { id: l.sheikhId, name: l.sheikhName }, 'name')}>{l.sheikhName}</Link></span>}
        {l.category && <Badge>{l.category}</Badge>}
        <span>{formatTimestamp(l.createdAt)}</span>
        <ShareButton title={l.title} text={l.description} />
      </div>
      <YouTubePlayer videoId={l.videoId || extractYouTubeId(l.youtubeUrl)} title={l.title} />
      {l.description && <div className="prose-ar mt-8"><p className="whitespace-pre-line">{l.description}</p></div>}
    </article>
  );
}
