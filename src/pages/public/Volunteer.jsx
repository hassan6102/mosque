import Seo from '../../components/ui/Seo';
import { PageHeader } from '../../components/public/Cards';
import IntakeForm from '../../components/public/IntakeForm';
import { useSettings } from '../../context/SettingsContext';
import { GOVERNORATES } from '../../lib/constants';

export default function Volunteer() {
  const { list } = useSettings();
  const fields = [
    { name: 'name', label: 'الاسم', required: true, min: 2, max: 100 },
    { name: 'phone', label: 'رقم الهاتف', type: 'tel', required: true, min: 8, max: 20 },
    { name: 'field', label: 'مجال التطوع', type: 'select', options: list('volunteerFields'), required: true },
    { name: 'governorate', label: 'المحافظة', type: 'select', options: GOVERNORATES, required: true },
    { name: 'area', label: 'المنطقة', required: true, min: 2, max: 100 },
    { name: 'bio', label: 'نبذة مختصرة (اختياري)', type: 'textarea', max: 1000 },
  ];
  return (
    <>
      <Seo title="التطوع" description="سجّل كمتطوع في أنشطة المسجد." />
      <PageHeader title="سجّل كمتطوع" text="شارك بوقتك وخبرتك في أنشطة المسجد وخدمة المجتمع." />
      <div className="container-page max-w-3xl py-10">
        <IntakeForm collection="volunteers" fields={fields} submitLabel="تسجيل كمتطوع"
          privacyNote="بياناتك تصل إلى إدارة المسجد فقط ولا تُعرض للزوار."
          successTitle="شكرًا لك على رغبتك في التطوع" successText="سيتواصل معك المسؤولون عند الحاجة." />
      </div>
    </>
  );
}
