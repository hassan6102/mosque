import CrudPage from '../components/CrudPage';
import { listLoader, loadSheikhOptions, uniqueOf } from './shared';
import { findWhere, getById, updateItem, runBatches, docRef } from '../../services/db';
import { CASE_STATUS, REQUEST_STATUS, VOLUNTEER_STATUS, DONATION_TYPES, LIBRARY_TYPES, GOVERNORATES } from '../../lib/constants';
import { extractYouTubeId, todayStr, slugify, formatMoney } from '../../lib/utils';

const statusOptions = (map) => Object.entries(map).map(([value, v]) => ({ value, label: v.label }));
const statusBadge = (map, key) => (map[key] ? [{ label: map[key].label, tone: map[key].tone }] : []);

/* ---------------- الحالات الإنسانية ---------------- */
const casesCfg = {
  title: 'إدارة الحالات الإنسانية', singular: 'حالة', addLabel: 'إضافة حالة إنسانية', collection: 'cases',
  description: 'وسائل التبرع هنا خاصة بكل حالة وتُدار منفصلة عن وسائل التبرع العامة للمسجد.',
  searchKeys: ['title', 'code', 'type'],
  filters: [{ name: 'status', label: 'حالة الملف', options: statusOptions(CASE_STATUS) }, { name: 'type', label: 'النوع', options: (items) => uniqueOf(items, 'type') }],
  defaults: () => ({ code: `C-${Date.now().toString().slice(-6)}` }),
  fields: [
    { name: 'title', label: 'عنوان الحالة', required: true, min: 3, max: 150 },
    { name: 'code', label: 'كود / رقم الحالة', required: true, max: 30, hint: 'يجب أن يكون فريدًا.' },
    { name: 'type', label: 'نوع الحالة', type: 'select', required: true, optionsLoader: listLoader('caseTypes') },
    { name: 'status', label: 'حالة الملف', type: 'select', required: true, options: statusOptions(CASE_STATUS), defaultValue: 'active', hint: 'التبرع يظهر للزوار فقط عندما تكون الحالة «نشطة».' },
    { name: 'summary', label: 'وصف مختصر (يظهر في الكارت)', type: 'textarea', required: true, min: 10, max: 200 },
    { name: 'description', label: 'الوصف التفصيلي', type: 'textarea', required: true, min: 20, max: 5000 },
    { name: 'needs', label: 'الاحتياجات المطلوبة', type: 'textarea', max: 1000 },
    { name: 'targetAmount', label: 'المبلغ المطلوب (جنيه) إن وجد', type: 'number' },
    { name: 'collectedAmount', label: 'المبلغ الذي تم جمعه (جنيه)', type: 'number', hint: 'تسجّله الإدارة يدويًا.' },
    { name: 'methods', label: 'وسائل التبرع الخاصة بهذه الحالة', type: 'methods' },
    { name: 'published', label: 'النشر', type: 'checkbox', defaultValue: true, toggleLabel: (v) => (v ? 'منشورة للزوار' : 'مخفية'), format: (it) => (it.published ? 'منشورة' : 'مخفية') },
  ],
  row: (c) => ({
    title: c.title,
    meta: [`رقم ${c.code}`, c.type, c.targetAmount ? `المطلوب ${formatMoney(c.targetAmount)}` : ''],
    badges: statusBadge(CASE_STATUS, c.status),
  }),
  beforeSave: async (data, { original }) => {
    const same = (await findWhere('cases', [['code', '==', data.code]], 3)).filter((x) => x.id !== original?.id);
    if (same.length) throw new Error('كود الحالة مستخدم بالفعل. اختر كودًا آخر.');
    return data;
  },
};
export const CasesAdmin = () => <CrudPage cfg={casesCfg} />;

/* ---------------- وسائل التبرع العامة ---------------- */
const donationsCfg = {
  title: 'وسائل التبرع العامة للمسجد', singular: 'وسيلة تبرع', addLabel: 'إضافة وسيلة تبرع', collection: 'donation_methods',
  description: 'هذه الوسائل عامة للمسجد. وسائل كل حالة تُدار من داخل الحالة.',
  publishField: 'active', pubLabels: ['مفعّلة', 'مخفية'], searchKeys: ['label', 'value'],
  filters: [{ name: 'type', label: 'النوع', options: Object.entries(DONATION_TYPES).map(([value, label]) => ({ value, label })) }],
  fields: [
    { name: 'type', label: 'نوع الوسيلة', type: 'select', required: true, options: Object.entries(DONATION_TYPES).map(([value, label]) => ({ value, label })), defaultValue: 'vodafone_cash' },
    { name: 'label', label: 'الاسم المعروض (اختياري)', max: 60 },
    { name: 'value', label: 'الرقم أو الحساب', required: true, max: 100, dir: 'ltr' },
    { name: 'description', label: 'وصف مختصر', type: 'textarea', max: 200 },
    { name: 'isMain', label: 'الوسيلة الرئيسية', type: 'checkbox', toggleLabel: () => 'وسيلة التبرع الرئيسية للمسجد', hint: 'يمكن تحديد وسيلة رئيسية واحدة فقط.', format: (it) => (it.isMain ? 'نعم' : 'لا') },
    { name: 'active', label: 'التفعيل', type: 'checkbox', defaultValue: true, toggleLabel: (v) => (v ? 'مفعّلة (ظاهرة للزوار)' : 'مخفية'), format: (it) => (it.active ? 'مفعّلة' : 'مخفية') },
  ],
  row: (m) => ({ title: m.label || DONATION_TYPES[m.type], meta: [DONATION_TYPES[m.type], m.value], badges: m.isMain ? [{ label: 'رئيسية', tone: 'bg-gold-soft text-gold-dark' }] : [] }),
  afterSave: async ({ id, data, reload }) => {
    if (!data.isMain) return;
    const others = (await findWhere('donation_methods', [['isMain', '==', true]], 20)).filter((x) => x.id !== id);
    await Promise.all(others.map((o) => updateItem('donation_methods', o.id, { isMain: false })));
    if (others.length) reload();
  },
};
export const DonationsAdmin = () => <CrudPage cfg={donationsCfg} />;

/* ---------------- المشروعات الخيرية ---------------- */
const projectsCfg = {
  title: 'إدارة المشروعات الخيرية', singular: 'مشروع', addLabel: 'إضافة مشروع', collection: 'charity_projects',
  searchKeys: ['title', 'summary'],
  filters: [{ name: 'status', label: 'الحالة', options: [{ value: 'ongoing', label: 'جارٍ' }, { value: 'completed', label: 'منتهٍ' }] }],
  fields: [
    { name: 'title', label: 'اسم المشروع', required: true, min: 3, max: 120 },
    { name: 'status', label: 'الحالة', type: 'select', required: true, options: [{ value: 'ongoing', label: 'جارٍ' }, { value: 'completed', label: 'منتهٍ' }], defaultValue: 'ongoing' },
    { name: 'summary', label: 'وصف مختصر', type: 'textarea', max: 200 },
    { name: 'description', label: 'الوصف التفصيلي', type: 'textarea', max: 3000 },
    { name: 'published', label: 'النشر', type: 'checkbox', defaultValue: true, toggleLabel: (v) => (v ? 'منشور' : 'مخفي'), format: (it) => (it.published ? 'منشور' : 'مخفي') },
  ],
  row: (p) => ({ title: p.title, meta: [p.status === 'completed' ? 'منتهٍ' : 'جارٍ', p.summary] }),
};
export const ProjectsAdmin = () => <CrudPage cfg={projectsCfg} />;

/* ---------------- الشيوخ ---------------- */
const sheikhsCfg = {
  title: 'إدارة الشيوخ', singular: 'شيخ', addLabel: 'إضافة شيخ', collection: 'sheikhs', searchKeys: ['name', 'specialty'],
  fields: [
    { name: 'name', label: 'الاسم', required: true, min: 3, max: 100 },
    { name: 'specialty', label: 'التخصص أو مجال التدريس', max: 120 },
    { name: 'bio', label: 'نبذة تعريفية', type: 'textarea', max: 3000 },
    { name: 'extra', label: 'معلومات إضافية (اختياري)', type: 'textarea', max: 1500 },
    { name: 'published', label: 'الظهور بالموقع', type: 'checkbox', defaultValue: true, toggleLabel: (v) => (v ? 'ظاهر للزوار' : 'مخفي'), format: (it) => (it.published ? 'ظاهر' : 'مخفي') },
    { name: '_propagate', label: '', type: 'checkbox', virtual: true, editOnly: true, defaultValue: true, toggleLabel: () => 'عند تغيير الاسم: حدّثه في الدروس والمحاضرات المرتبطة' },
  ],
  row: (s) => ({ title: s.name, meta: [s.specialty] }),
  beforeDelete: async (s) => {
    const [ev, lec] = await Promise.all([
      findWhere('events', [['sheikhIds', 'array-contains', s.id]], 1),
      findWhere('lectures', [['sheikhId', '==', s.id]], 1),
    ]);
    if (ev.length || lec.length) throw new Error('لا يمكن حذف شيخ مرتبط بدروس أو محاضرات. احذفها أو انقلها أولًا، أو أخفِ الشيخ بدلًا من حذفه.');
  },
  afterSave: async ({ id, data, original, isEdit, values }) => {
    if (!isEdit || !values._propagate || original.name === data.name) return;
    const [evs, lecs] = await Promise.all([findWhere('events', [['sheikhIds', 'array-contains', id]], 500), findWhere('lectures', [['sheikhId', '==', id]], 500)]);
    await runBatches(evs, (b, ev) => b.update(docRef('events', ev.id), { sheikhNames: ev.sheikhIds.map((sid, i) => (sid === id ? data.name : ev.sheikhNames?.[i] || '')) }));
    await runBatches(lecs, (b, l) => b.update(docRef('lectures', l.id), { sheikhName: data.name }));
  },
};
export const SheikhsAdmin = () => <CrudPage cfg={sheikhsCfg} />;

/* ---------------- المساجد ---------------- */
export const mosquesCfg = {
  title: 'إدارة المساجد', singular: 'مسجد', addLabel: 'إضافة مسجد', collection: 'mosques', publishField: null, searchKeys: ['name', 'area', 'governorate', 'address'],
  description: 'سجل المساجد الأصلي. تعديل مسجد هنا لا يغيّر الدروس القديمة إلا إذا اخترت تطبيقه على الدروس القادمة.',
  filters: [{ name: 'governorate', label: 'المحافظة', options: (items) => uniqueOf(items, 'governorate') }],
  fields: [
    { name: 'name', label: 'اسم المسجد', required: true, min: 2, max: 120 },
    { name: 'governorate', label: 'المحافظة', type: 'select', required: true, options: GOVERNORATES },
    { name: 'area', label: 'المنطقة', required: true, max: 100 },
    { name: 'address', label: 'العنوان بالتفصيل', type: 'textarea', required: true, max: 300 },
    { name: 'mapsUrl', label: 'رابط Google Maps', type: 'url', max: 500, hint: 'افتح المسجد في Google Maps ثم انسخ رابط المشاركة.' },
    { name: 'latitude', label: 'خط العرض (اختياري)', type: 'number', allowNegative: true, validate: (v) => (Math.abs(Number(v)) > 90 ? 'خط العرض بين -90 و 90.' : '') },
    { name: 'longitude', label: 'خط الطول (اختياري)', type: 'number', allowNegative: true, validate: (v) => (Math.abs(Number(v)) > 180 ? 'خط الطول بين -180 و 180.' : '') },
    { name: '_propagate', label: '', type: 'checkbox', virtual: true, editOnly: true, defaultValue: false, wide: true, toggleLabel: () => 'طبّق التعديلات على الدروس القادمة المرتبطة بهذا المسجد' },
  ],
  row: (m) => ({ title: m.name, meta: [m.governorate, m.area] }),
  beforeDelete: async (m) => {
    if ((await findWhere('events', [['mosqueId', '==', m.id]], 1)).length) throw new Error('لا يمكن حذف مسجد مرتبط بدروس أو فعاليات. احذف أو انقل الدروس أولًا.');
  },
  afterSave: async ({ id, data, isEdit, values }) => {
    if (!isEdit || !values._propagate) return;
    const snap = { name: data.name, governorate: data.governorate, area: data.area, address: data.address, mapsUrl: data.mapsUrl || '' };
    const today = todayStr();
    const evs = (await findWhere('events', [['mosqueId', '==', id]], 500)).filter((e) => e.date >= today);
    await runBatches(evs, (b, ev) => b.update(docRef('events', ev.id), { mosque: snap }));
  },
};
export const MosquesAdmin = () => <CrudPage cfg={mosquesCfg} />;

/* ---------------- المحاضرات المسجلة ---------------- */
const lecturesCfg = {
  title: 'إدارة المحاضرات المسجلة', singular: 'محاضرة', addLabel: 'إضافة محاضرة', collection: 'lectures', searchKeys: ['title', 'sheikhName', 'category'],
  description: 'الفيديوهات تُضمَّن من YouTube فقط، ولا يتم رفع أي ملفات.',
  filters: [{ name: 'category', label: 'التصنيف', options: (items) => uniqueOf(items, 'category') }, { name: 'sheikhId', label: 'الشيخ', options: (items) => [...new Map(items.map((i) => [i.sheikhId, i.sheikhName])).entries()].filter(([v]) => v).map(([value, label]) => ({ value, label })) }],
  fields: [
    { name: 'title', label: 'عنوان المحاضرة', required: true, min: 3, max: 150 },
    { name: 'sheikhId', label: 'الشيخ', type: 'select', required: true, optionsLoader: loadSheikhOptions, format: (it) => it.sheikhName || '—' },
    { name: 'category', label: 'التصنيف (الموضوع)', type: 'select', required: true, optionsLoader: listLoader('lectureCategories') },
    { name: 'youtubeUrl', label: 'رابط فيديو YouTube', type: 'url', required: true, max: 300, wide: true, validate: (v) => (extractYouTubeId(v) ? '' : 'الرابط ليس رابط فيديو YouTube صالحًا.') },
    { name: 'description', label: 'وصف المحاضرة', type: 'textarea', max: 2000 },
    { name: 'published', label: 'النشر', type: 'checkbox', defaultValue: true, toggleLabel: (v) => (v ? 'منشورة' : 'مخفية'), format: (it) => (it.published ? 'منشورة' : 'مخفية') },
  ],
  row: (l) => ({ title: l.title, meta: [l.sheikhName, l.category] }),
  beforeSave: async (data) => {
    const sheikh = await getById('sheikhs', data.sheikhId);
    if (!sheikh) throw new Error('الشيخ المحدد غير موجود.');
    return { ...data, sheikhName: sheikh.name, videoId: extractYouTubeId(data.youtubeUrl) };
  },
};
export const LecturesAdmin = () => <CrudPage cfg={lecturesCfg} />;

/* ---------------- المكتبة الإسلامية ---------------- */
const libraryCfg = {
  title: 'إدارة المكتبة الإسلامية', singular: 'محتوى', addLabel: 'إضافة محتوى', collection: 'islamic_library', searchKeys: ['title', 'content', 'source'],
  description: 'لا تُدخل أي نص قرآني أو حديث أو ذكر إلا بعد التأكد من صحته ومصدره من مرجع موثوق.',
  filters: [{ name: 'type', label: 'النوع', options: Object.entries(LIBRARY_TYPES).map(([value, label]) => ({ value, label })) }],
  fields: [
    { name: 'type', label: 'النوع', type: 'select', required: true, options: Object.entries(LIBRARY_TYPES).map(([value, label]) => ({ value, label })), defaultValue: 'article', format: (it) => LIBRARY_TYPES[it.type] },
    { name: 'title', label: 'العنوان', required: true, min: 2, max: 150 },
    { name: 'content', label: 'النص', type: 'textarea', required: true, min: 3, max: 10000 },
    { name: 'source', label: 'المصدر', required: (v) => v.type !== 'article', max: 300, wide: true, hint: 'مطلوب لغير المقالات: اسم الكتاب ورقم الحديث، أو السورة ورقم الآية.' },
    { name: 'grade', label: 'درجة الحديث (اختياري)', max: 100, showIf: (v) => v.type === 'hadith' },
    { name: 'published', label: 'النشر', type: 'checkbox', defaultValue: true, toggleLabel: (v) => (v ? 'منشور' : 'مخفي'), format: (it) => (it.published ? 'منشور' : 'مخفي') },
  ],
  row: (i) => ({ title: i.title, meta: [LIBRARY_TYPES[i.type], i.source] }),
};
export const LibraryAdmin = () => <CrudPage cfg={libraryCfg} />;

/* ---------------- طلبات المساعدة ---------------- */
const requestsCfg = {
  title: 'طلبات المساعدة', singular: 'طلب', collection: 'assistance_requests', allowCreate: false, publishField: null, statusField: 'status',
  description: 'بيانات مقدّمي الطلبات سرية وتظهر للإدارة فقط.',
  searchKeys: ['name', 'phone', 'area', 'helpType'],
  filters: [{ name: 'status', label: 'الحالة', options: statusOptions(REQUEST_STATUS) }],
  quickStatus: [{ value: 'reviewing', label: 'قيد المراجعة' }, { value: 'accepted', label: 'قبول' }, { value: 'rejected', label: 'رفض' }, { value: 'done', label: 'مكتمل' }],
  fields: [
    { name: 'name', label: 'الاسم', readOnly: true },
    { name: 'phone', label: 'الهاتف', readOnly: true, dir: 'ltr' },
    { name: 'governorate', label: 'المحافظة', readOnly: true },
    { name: 'area', label: 'المنطقة', readOnly: true },
    { name: 'helpType', label: 'نوع المساعدة', readOnly: true },
    { name: 'description', label: 'وصف الحالة', type: 'textarea', readOnly: true },
    { name: 'details', label: 'تفاصيل إضافية', type: 'textarea', readOnly: true },
    { name: 'status', label: 'حالة الطلب', type: 'select', required: true, options: statusOptions(REQUEST_STATUS) },
    { name: 'adminNotes', label: 'ملاحظات إدارية (خاصة)', type: 'textarea', max: 2000 },
  ],
  row: (r) => ({ title: r.name, meta: [r.phone, r.helpType, `${r.governorate || ''} ${r.area || ''}`.trim()], badges: statusBadge(REQUEST_STATUS, r.status) }),
};
export const RequestsAdmin = () => <CrudPage cfg={requestsCfg} />;

/* ---------------- المتطوعون ---------------- */
const volunteersCfg = {
  title: 'المتطوعون', singular: 'متطوع', collection: 'volunteers', allowCreate: false, publishField: null, statusField: 'status',
  description: 'بيانات المتطوعين سرية وتظهر للإدارة فقط.',
  searchKeys: ['name', 'phone', 'field', 'area'],
  filters: [{ name: 'status', label: 'الحالة', options: statusOptions(VOLUNTEER_STATUS) }, { name: 'field', label: 'المجال', options: (items) => uniqueOf(items, 'field') }],
  quickStatus: [{ value: 'contacted', label: 'تم التواصل' }, { value: 'accepted', label: 'قبول' }, { value: 'rejected', label: 'رفض' }],
  fields: [
    { name: 'name', label: 'الاسم', readOnly: true },
    { name: 'phone', label: 'الهاتف', readOnly: true, dir: 'ltr' },
    { name: 'field', label: 'مجال التطوع', readOnly: true },
    { name: 'governorate', label: 'المحافظة', readOnly: true },
    { name: 'area', label: 'المنطقة', readOnly: true },
    { name: 'bio', label: 'نبذة', type: 'textarea', readOnly: true },
    { name: 'status', label: 'الحالة', type: 'select', required: true, options: statusOptions(VOLUNTEER_STATUS) },
    { name: 'adminNotes', label: 'ملاحظات إدارية (خاصة)', type: 'textarea', max: 2000 },
  ],
  row: (v) => ({ title: v.name, meta: [v.phone, v.field, `${v.governorate || ''} ${v.area || ''}`.trim()], badges: statusBadge(VOLUNTEER_STATUS, v.status) }),
};
export const VolunteersAdmin = () => <CrudPage cfg={volunteersCfg} />;

/* ---------------- صفحات الموقع ---------------- */
const pagesCfg = {
  title: 'إدارة صفحات الموقع', singular: 'صفحة', addLabel: 'إضافة صفحة', collection: 'pages', searchKeys: ['title', 'slug'],
  description: 'صفحات نصية مثل «عن المسجد» أو «سياسة الخصوصية». تظهر على الرابط /p/اسم-الصفحة.',
  fields: [
    { name: 'title', label: 'عنوان الصفحة', required: true, min: 2, max: 120 },
    { name: 'slug', label: 'الرابط المختصر', required: true, max: 60, dir: 'ltr', hint: 'حروف وأرقام وشرطات فقط، مثل: about', validate: (v) => (/^[\p{L}\p{N}-]+$/u.test(v) ? '' : 'استخدم حروفًا وأرقامًا وشرطات فقط بدون مسافات.') },
    { name: 'content', label: 'المحتوى', type: 'textarea', required: true, max: 20000, hint: 'افصل الفقرات بسطر فارغ. ابدأ الفقرة بـ ## لتصبح عنوانًا فرعيًا.' },
    { name: 'showInMenu', label: 'الظهور في أسفل الموقع', type: 'checkbox', toggleLabel: () => 'إظهار رابط الصفحة في تذييل الموقع' },
    { name: 'published', label: 'النشر', type: 'checkbox', defaultValue: true, toggleLabel: (v) => (v ? 'منشورة' : 'مخفية'), format: (it) => (it.published ? 'منشورة' : 'مخفية') },
  ],
  row: (p) => ({ title: p.title, meta: [`/p/${p.slug}`] }),
  beforeSave: async (data, { original }) => {
    const slug = slugify(data.slug) || data.slug;
    const same = (await findWhere('pages', [['slug', '==', slug]], 3)).filter((x) => x.id !== original?.id);
    if (same.length) throw new Error('هذا الرابط المختصر مستخدم في صفحة أخرى.');
    return { ...data, slug };
  },
};
export const PagesAdmin = () => <CrudPage cfg={pagesCfg} />;
