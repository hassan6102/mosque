import { Loader2, Inbox, AlertTriangle } from 'lucide-react';
import { errorMessage } from '../../lib/utils';

export function Spinner({ className = '' }) {
  return <Loader2 className={`animate-spin ${className}`} size={20} aria-hidden="true" />;
}

export function PageLoader({ label = 'جارٍ التحميل…' }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-mute" role="status">
      <Spinner className="text-green-800" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function EmptyState({ title = 'لا توجد بيانات حاليًا', text, action }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line bg-white/60 px-6 py-12 text-center">
      <Inbox className="mb-3 text-gold" size={34} aria-hidden="true" />
      <p className="font-semibold text-green-900">{title}</p>
      {text && <p className="mt-1 max-w-md text-sm text-mute">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-red-200 bg-red-50 px-6 py-10 text-center" role="alert">
      <AlertTriangle className="mb-3 text-red-700" size={30} aria-hidden="true" />
      <p className="font-semibold text-red-800">تعذر تحميل البيانات</p>
      <p className="mt-1 max-w-md text-sm text-red-700">{errorMessage(error)}</p>
      {onRetry && <button onClick={onRetry} className="btn-outline btn-sm mt-4">إعادة المحاولة</button>}
    </div>
  );
}

export function Badge({ tone = 'bg-green-100 text-green-800', children }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function LoadMore({ hasMore, loading, onClick }) {
  if (!hasMore) return null;
  return (
    <div className="mt-8 text-center">
      <button onClick={onClick} disabled={loading} className="btn-outline">
        {loading && <Spinner />} تحميل المزيد
      </button>
    </div>
  );
}
