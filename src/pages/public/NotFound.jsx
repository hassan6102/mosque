import { Link } from 'react-router-dom';
import Seo from '../../components/ui/Seo';

export default function NotFound() {
  return (
    <div className="pattern-bg">
      <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
        <Seo title="الصفحة غير موجودة" />
        <p className="text-7xl font-extrabold text-gold" aria-hidden="true">٤٠٤</p>
        <h1 className="mt-4 text-2xl">الصفحة التي تبحث عنها غير موجودة</h1>
        <p className="mt-2 max-w-md text-mute">ربما نُقلت الصفحة أو أُخفيت أو أن الرابط غير صحيح.</p>
        <div className="mt-6 flex gap-3">
          <Link to="/" className="btn-primary">الصفحة الرئيسية</Link>
          <Link to="/cases" className="btn-outline">الحالات الإنسانية</Link>
        </div>
      </div>
    </div>
  );
}
