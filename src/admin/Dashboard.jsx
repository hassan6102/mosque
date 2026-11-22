import { HandHeart, Activity, Users, Building2, Calendar, Video, Inbox, HeartHandshake, RefreshCw } from 'lucide-react';
import { PageLoader, ErrorState } from '../components/ui/Feedback';
import { useAuth } from '../context/AuthContext';
import { useAsync } from '../hooks/useAsync';
import { countOf } from '../services/db';
import { todayStr } from '../lib/utils';

export default function Dashboard() {
  const { can, profile } = useAuth();
  const { data, loading, error, reload } = useAsync(async () => {
    const today = todayStr();
    // استعلامات count() المجمّعة: أرخص بكثير من قراءة المستندات.
    const defs = [
      ['cases', 'الحالات الإنسانية', HandHeart, () => countOf('cases')],
      ['active', 'الحالات النشطة', Activity, () => countOf('cases', [['status', '==', 'active']]), 'cases'],
      ['sheikhs', 'الشيوخ', Users, () => countOf('sheikhs')],
      ['mosques', 'المساجد', Building2, () => countOf('mosques')],
      ['events', 'الدروس القادمة', Calendar, () => countOf('events', [['date', '>=', today]])],
      ['lectures', 'المحاضرات المسجلة', Video, () => countOf('lectures')],
      ['requests', 'طلبات مساعدة جديدة', Inbox, () => countOf('assistance_requests', [['status', '==', 'new']])],
      ['volunteers', 'المتطوعون', HeartHandshake, () => countOf('volunteers')],
    ];
    const allowed = defs.filter((d) => can(d[4] || d[0]));
    const vals = await Promise.all(allowed.map((d) => d[3]()));
    return allowed.map((d, i) => ({ key: d[0], label: d[1], Icon: d[2], value: vals[i] }));
  }, []);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div><h1 className="text-2xl">مرحبًا {profile?.name}</h1><p className="mt-1 text-sm text-mute">الأرقام التالية حقيقية من قاعدة البيانات وقت التحميل.</p></div>
        <button className="btn-outline btn-sm" onClick={reload}><RefreshCw size={15} /> تحديث</button>
      </div>
      {loading ? <PageLoader /> : error ? <ErrorState error={error} onRetry={reload} /> : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {data.map(({ key, label, Icon, value }) => (
            <div key={key} className="card p-5">
              <Icon size={22} className="mb-3 text-gold-dark" aria-hidden="true" />
              <p className="text-3xl font-extrabold text-green-900">{new Intl.NumberFormat('ar-EG').format(value)}</p>
              <p className="mt-1 text-sm text-mute">{label}</p>
            </div>
          ))}
          {data.length === 0 && <p className="col-span-full text-mute">لا توجد أقسام مفعّلة لحسابك بعد. اطلب من المدير العام منحك الصلاحيات.</p>}
        </div>
      )}
    </div>
  );
}
