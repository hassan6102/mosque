import Seo from '../../components/ui/Seo';
import { PageHeader } from '../../components/public/Cards';
import IntakeForm from '../../components/public/IntakeForm';
import { useSettings } from '../../context/SettingsContext';
import { GOVERNORATES } from '../../lib/constants';

export default function HelpRequest() {
  const { list } = useSettings();
  const fields = [
    { name: 'name', label: 'الاسم', required: true, min: 2, max: 100 },
    { name: 'phone', label: 'رقم الهاتف', type: 'tel', required: true, min: 8, max: 20 },
    { name: 'governorate', label: 'المحافظة', type: 'select', options: GOVERNORATES, required: true },
    { name: 'area', label: 'المنطقة', required: true, min: 2, max: 100 },
    { name: 'helpType', label: 'نوع المساعدة', type: 'select', options: list('helpTypes'), required: true },
    { name: 'description', label: 'وصف الحالة', type: 'textarea', required: true, min: 10, max: 2000, hint: 'اشرح حالتك باختصار ووضوح (10 أحرف على الأقل).' },
    { name: 'details', label: 'تفاصيل إضافية (اختياري)', type: 'textarea', max: 2000 },
  ];
  return (
    <>
      <Seo title="طلب مساعدة" description="نموذج تقديم طلب مساعدة لإدارة المسجد." />
      <PageHeader title="طلب مساعدة" text="إن كنت محتاجًا فاكتب حالتك وسيراجعها المسؤولون ويتواصلون معك." />
      <div className="container-page max-w-3xl py-10">
        <IntakeForm collection="assistance_requests" fields={fields} submitLabel="إرسال الطلب"
          privacyNote="بياناتك تصل إلى إدارة المسجد فقط ولا تُعرض للزوار."
          successTitle="تم استلام طلبك" successText="سيراجع المسؤولون طلبك ويتواصلون معك على رقم الهاتف الذي كتبته إن لزم الأمر." />
      </div>
    </>
  );
}
