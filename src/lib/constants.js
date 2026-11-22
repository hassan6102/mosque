export const GOVERNORATES = [
  'القاهرة', 'الجيزة', 'الإسكندرية', 'القليوبية', 'الشرقية', 'الدقهلية', 'الغربية', 'المنوفية', 'البحيرة', 'كفر الشيخ',
  'دمياط', 'بورسعيد', 'الإسماعيلية', 'السويس', 'شمال سيناء', 'جنوب سيناء', 'الفيوم', 'بني سويف', 'المنيا', 'أسيوط',
  'سوهاج', 'قنا', 'الأقصر', 'أسوان', 'البحر الأحمر', 'الوادي الجديد', 'مطروح',
];

export const EVENT_TYPES = {
  lesson: 'درس ديني',
  lecture: 'محاضرة',
  seminar: 'ندوة',
  meeting: 'لقاء ديني',
  quran_course: 'دورة لتحفيظ القرآن',
  other: 'فعالية أخرى',
};

export const CASE_STATUS = {
  active: { label: 'نشطة', tone: 'bg-green-100 text-green-800' },
  completed: { label: 'مكتملة', tone: 'bg-gold-soft text-gold-dark' },
  paused: { label: 'متوقفة مؤقتًا', tone: 'bg-amber-100 text-amber-800' },
  closed: { label: 'مغلقة', tone: 'bg-stone-200 text-stone-700' },
};

export const REQUEST_STATUS = {
  new: { label: 'جديد', tone: 'bg-blue-100 text-blue-800' },
  reviewing: { label: 'قيد المراجعة', tone: 'bg-amber-100 text-amber-800' },
  accepted: { label: 'مقبول', tone: 'bg-green-100 text-green-800' },
  rejected: { label: 'مرفوض', tone: 'bg-red-100 text-red-800' },
  done: { label: 'مكتمل', tone: 'bg-gold-soft text-gold-dark' },
};

export const VOLUNTEER_STATUS = {
  new: { label: 'جديد', tone: 'bg-blue-100 text-blue-800' },
  contacted: { label: 'تم التواصل', tone: 'bg-amber-100 text-amber-800' },
  accepted: { label: 'مقبول', tone: 'bg-green-100 text-green-800' },
  rejected: { label: 'مرفوض', tone: 'bg-red-100 text-red-800' },
};

export const DONATION_TYPES = {
  vodafone_cash: 'فودافون كاش',
  instapay: 'إنستاباي',
  other: 'وسيلة أخرى',
};

export const LIBRARY_TYPES = {
  dhikr: 'الأذكار',
  hadith: 'الأحاديث النبوية',
  quran: 'نصوص قرآنية',
  article: 'مقالات إسلامية',
  info: 'معلومات دينية',
};

// قوائم افتراضية قابلة للتعديل من إعدادات الموقع (هذه تصنيفات للواجهة وليست بيانات).
export const DEFAULT_LISTS = {
  caseTypes: ['علاج', 'مساعدة معيشية', 'تعليم', 'سكن', 'غارمون', 'أخرى'],
  helpTypes: ['مساعدة مالية', 'علاج', 'غذاء', 'سكن', 'تعليم', 'أخرى'],
  volunteerFields: ['تنظيم الفعاليات', 'العمل الخيري', 'التعليم والتحفيظ', 'الإعلام', 'الصيانة والنظافة', 'أخرى'],
  lectureCategories: ['العقيدة', 'الفقه', 'السيرة', 'التفسير', 'الحديث', 'الأخلاق والتزكية', 'الأسرة'],
};

// مفاتيح الصلاحيات الممنوحة للمشرفين. إدارة الحسابات للمدير العام فقط ولا تُمنح.
export const PERMISSIONS = {
  cases: 'الحالات الإنسانية',
  donations: 'وسائل التبرع العامة',
  projects: 'المشروعات الخيرية',
  sheikhs: 'الشيوخ',
  mosques: 'المساجد',
  events: 'الدروس والفعاليات',
  lectures: 'المحاضرات المسجلة',
  library: 'المكتبة الإسلامية',
  requests: 'طلبات المساعدة',
  volunteers: 'المتطوعون',
  pages: 'صفحات الموقع',
  contact: 'بيانات التواصل',
  settings: 'إعدادات الموقع',
};
