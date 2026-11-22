import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import Login from './Login';
import AdminLayout from './AdminLayout';
import Dashboard from './Dashboard';
import EventsAdmin from './EventsAdmin';
import ContactAdmin from './ContactAdmin';
import SettingsAdmin from './SettingsAdmin';
import AdminsPage from './AdminsPage';
import NotFound from '../pages/public/NotFound';
import {
  CasesAdmin, DonationsAdmin, ProjectsAdmin, SheikhsAdmin, MosquesAdmin, LecturesAdmin, LibraryAdmin,
  RequestsAdmin, VolunteersAdmin, PagesAdmin,
} from './sections/Sections';

export default function AdminApp() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={<Login />} />
        <Route element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="cases" element={<CasesAdmin />} />
          <Route path="donations" element={<DonationsAdmin />} />
          <Route path="projects" element={<ProjectsAdmin />} />
          <Route path="sheikhs" element={<SheikhsAdmin />} />
          <Route path="mosques" element={<MosquesAdmin />} />
          <Route path="events" element={<EventsAdmin />} />
          <Route path="lectures" element={<LecturesAdmin />} />
          <Route path="library" element={<LibraryAdmin />} />
          <Route path="requests" element={<RequestsAdmin />} />
          <Route path="volunteers" element={<VolunteersAdmin />} />
          <Route path="pages" element={<PagesAdmin />} />
          <Route path="contact" element={<ContactAdmin />} />
          <Route path="admins" element={<AdminsPage />} />
          <Route path="settings" element={<SettingsAdmin />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
