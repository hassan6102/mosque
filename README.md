# منصة المسجد — Mosque Management Platform

React + Vite + Tailwind CSS + Firebase (Authentication + Firestore فقط). بدون Firebase Storage، بدون Cloud Functions، بدون رفع ملفات.

## المتطلبات
- Node.js 18 أو أحدث
- حساب Firebase (خطة Spark المجانية تكفي)
- Firebase CLI: `npm i -g firebase-tools`

## 1) إعداد مشروع Firebase (يدوي)
1. من [Firebase Console](https://console.firebase.google.com) أنشئ مشروعًا جديدًا.
2. **Authentication** ← Sign-in method ← فعّل **Email/Password**.
3. **Firestore Database** ← Create database (Production mode) ← اختر أقرب منطقة (مثل `eur3` أو `europe-west`).
4. **Project settings** ← Your apps ← أضف **Web app** ← انسخ قيم الإعداد.
5. انسخ `.env.example` إلى `.env.local` واملأ القيم الأربع. (هذه القيم ليست أسرارًا؛ الحماية من قواعد Firestore.)
6. انسخ `.firebaserc.example` إلى `.firebaserc` وضع معرّف مشروعك.

## 2) التثبيت والتشغيل المحلي
```bash
npm install
npm run dev
```

## 3) نشر قواعد الأمان والفهارس (ضروري قبل أي استخدام)
```bash
firebase login
firebase deploy --only firestore
```
- `firestore.rules` قواعد الأمان الفعلية (ليست مفتوحة).
- `firestore.indexes.json` الفهارس المركبة. إنشاؤها يستغرق بضع دقائق. إن ظهر خطأ «يحتاج إلى فهرس» في المتصفح فافتح الرابط الظاهر في Console لإنشائه.

## 4) إنشاء أول مدير عام (آمن ويدوي)
القواعد تمنع أي عميل من إنشاء مدير عام، فيتم ذلك مرة واحدة من وحدة التحكم:
1. **Authentication ← Users ← Add user** (بريد وكلمة مرور) وانسخ الـ **User UID**.
2. **Firestore ← Start collection** باسم `admins` ← معرّف المستند = الـ UID ← الحقول:
   | الحقل | النوع | القيمة |
   |---|---|---|
   | name | string | اسمك |
   | email | string | بريدك |
   | role | string | `super_admin` |
   | active | boolean | `true` |
   | permissions | array | (فارغ) |
3. ادخل على `/admin/login`.

بعدها ينشئ المدير العام بقية المشرفين من «المشرفون والصلاحيات» ويحدد أقسام كل مشرف.

## 5) إدخال البيانات (لا توجد بيانات تجريبية)
ابدأ من لوحة التحكم بهذا الترتيب: **إعدادات الموقع** (اسم المسجد والتعريف) ← **بيانات التواصل** ← **وسائل التبرع** ← **الشيوخ** ← **المساجد** ← الدروس والمحاضرات والحالات والمكتبة.

## 6) البناء والنشر
```bash
npm run build
firebase deploy            # hosting + rules + indexes
```
أضف نطاق موقعك في **Authentication ← Settings ← Authorized domains** إن استخدمت نطاقًا مخصصًا.

## هيكل المشروع
```
src/
  lib/          firebase.js, utils.js, constants.js, cache.js
  services/     db.js (عمليات Firestore), public.js (قراءات الواجهة العامة مع تخزين مؤقت)
  context/      Auth / Toast / Settings
  hooks/        useAsync, usePaged, useDoc
  components/   ui/ (Modal, Form, Feedback...), public/ (Cards, IntakeForm), layout/
  pages/public/ صفحات الزوار
  admin/        لوحة التحكم (CrudPage عام + أقسام + الفعاليات + المشرفون)
firestore.rules · firestore.indexes.json · firebase.json
```

## نموذج البيانات (Collections)
`admins` · `mosques` · `sheikhs` · `events` · `lectures` · `cases` (وسائل التبرع الخاصة داخل المستند) · `donation_methods` (العامة) · `charity_projects` · `islamic_library` · `pages` · `site_settings` (`main` و`contact`) · `assistance_requests` · `volunteers`.

- **الفعاليات** تحمل `mosqueId` مع نسخة `mosque` من بيانات المسجد وقت الاختيار؛ تعديل مسجد في «إدارة المساجد» لا يغيّر الدروس إلا إن اخترت «طبّق على الدروس القادمة».
- **الدروس المتكررة**: مواعيد مستقلة بنفس `seriesId`. التعديل والحذف بنطاق: هذا الدرس / كل السلسلة / هذا والقادمة.
- أسماء الشيوخ مكرّرة داخل الدروس والمحاضرات لتقليل القراءات، وتُحدَّث تلقائيًا عند تغيير اسم الشيخ (خيار قابل للإلغاء).

## الصلاحيات والأمان
- الدور `super_admin` لا يُنشأ إلا يدويًا. الواجهة تنشئ `editor` فقط، والقواعد تمنع تغيير الدور أو تعديل حساب المدير العام أو منح صلاحيات خارج القائمة.
- المشرف يصل فقط للأقسام الممنوحة له (يُتحقق منها في القواعد وليس في الواجهة فقط).
- الزوار يقرؤون المنشور فقط، ويُنشئون طلبات المساعدة والتطوع فقط (بتحقق صارم للحقول)، ولا يقرؤونها.
- حذف مشرف يحذف صلاحياته فورًا لكن حساب الدخول يبقى في Authentication دون أي صلاحية؛ احذفه من Console إن أردت.
- للحد من الرسائل المزعجة على نماذج الزوار يُنصح بتفعيل **Firebase App Check** (reCAPTCHA v3 مجاني) من Console بعد النشر؛ لم يُفعَّل هنا لأنه يحتاج مفتاحًا خاصًا بموقعك.

## ملاحظات الأداء والحدود المجانية
- الواجهة العامة بلا Listeners لحظية. الإعدادات والصفحة الرئيسية تُخزَّن مؤقتًا في الذاكرة 5–10 دقائق.
- القوائم تُحمّل بصفحات (12–50 عنصرًا) مع «تحميل المزيد».
- **البحث بالنص** يعمل على العناصر المحمّلة فقط (Firestore لا يدعم بحثًا نصيًا كاملًا). الفلترة حسب الشيخ/الموضوع/النوع/الحالة تتم في الخادم حيث ورد.
- إحصائيات الداشبورد باستعلامات `count()` المجمّعة.

## قيود معروفة
- تطبيق SPA: الفهرسة في محركات البحث أضعف من الصفحات المولّدة من الخادم. أُضيفت عناوين ووصف وروابط واضحة، لكن لا يوجد sitemap تلقائي.
- الخط Cairo يُحمّل من Google Fonts. للاستضافة الذاتية استخدم `@fontsource/cairo`.
- لا يوجد نموذج مراسلة في «تواصل معنا» (لم يُطلب)؛ لذلك لم تُنشأ مجموعة `contact_messages`.
