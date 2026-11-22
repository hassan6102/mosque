import { Component, lazy, Suspense, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { SettingsProvider } from './context/SettingsContext';
import { ConfirmProvider } from './components/ui/Modal';
import { PageLoader } from './components/ui/Feedback';
import PublicLayout from './components/layout/PublicLayout';
import { isConfigured } from './lib/firebase';

import Home from './pages/public/Home';
import Cases from './pages/public/Cases';
import CaseDetail from './pages/public/CaseDetail';
import Donate from './pages/public/Donate';
import Sheikhs from './pages/public/Sheikhs';
import SheikhDetail from './pages/public/SheikhDetail';
import Events from './pages/public/Events';
import EventDetail from './pages/public/EventDetail';
import Lectures from './pages/public/Lectures';
import LectureDetail from './pages/public/LectureDetail';
import Library from './pages/public/Library';
import LibraryDetail from './pages/public/LibraryDetail';
import Projects from './pages/public/Projects';
import HelpRequest from './pages/public/HelpRequest';
import Volunteer from './pages/public/Volunteer';
import Contact from './pages/public/Contact';
import CmsPage from './pages/public/CmsPage';
import NotFound from './pages/public/NotFound';

const AdminApp = lazy(() => import('./admin/AdminApp'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <h1 className="text-2xl">حدث خطأ غير متوقع</h1>
          <p className="mt-2 text-mute">حدّث الصفحة وحاول مرة أخرى.</p>
          <button className="btn-primary mt-5" onClick={() => window.location.reload()}>تحديث الصفحة</button>
        </div>
      </div>
    );
  }
}

function SetupNotice() {
  return (
    <div className="grid min-h-screen place-items-center p-6">
      <div className="card max-w-xl p-8">
        <h1 className="text-2xl">المشروع يحتاج إلى إعداد Firebase</h1>
        <p className="mt-3 leading-8">لم يتم العثور على إعدادات Firebase. انسخ الملف <code dir="ltr">.env.example</code> إلى <code dir="ltr">.env.local</code> واملأ القيم الأربع من وحدة تحكم Firebase، ثم أعد تشغيل الأمر <code dir="ltr">npm run dev</code>.</p>
        <p className="mt-3 text-sm text-mute">التفاصيل الكاملة في ملف README.md.</p>
      </div>
    </div>
  );
}

export default function App() {
  if (!isConfigured) return <SetupNotice />;
  return (
    <ErrorBoundary>
      <ToastProvider>
        <ConfirmProvider>
          <ScrollToTop />
          <Routes>
            <Route path="/admin/*" element={<Suspense fallback={<PageLoader />}><AdminApp /></Suspense>} />
            <Route element={<SettingsProvider><PublicLayout /></SettingsProvider>}>
              <Route index element={<Home />} />
              <Route path="cases" element={<Cases />} />
              <Route path="cases/:id/:slug?" element={<CaseDetail />} />
              <Route path="donate" element={<Donate />} />
              <Route path="sheikhs" element={<Sheikhs />} />
              <Route path="sheikhs/:id/:slug?" element={<SheikhDetail />} />
              <Route path="events" element={<Events />} />
              <Route path="events/:id/:slug?" element={<EventDetail />} />
              <Route path="lectures" element={<Lectures />} />
              <Route path="lectures/:id/:slug?" element={<LectureDetail />} />
              <Route path="library" element={<Library />} />
              <Route path="library/:id" element={<LibraryDetail />} />
              <Route path="projects" element={<Projects />} />
              <Route path="help-request" element={<HelpRequest />} />
              <Route path="volunteer" element={<Volunteer />} />
              <Route path="contact" element={<Contact />} />
              <Route path="p/:slug" element={<CmsPage />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </ConfirmProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
