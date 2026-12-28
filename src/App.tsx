import { Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import PublicLayout from '@/components/layout/PublicLayout';
import AdminLayout from '@/components/layout/AdminLayout';
import HomePage from '@/pages/Home/HomePage';
import ServicesPage from '@/pages/Services/ServicesPage';
import ModuleIntroPage from '@/pages/Shared/ModuleIntroPage';
import PvcStudioPage from '@/pages/PvcStudio/PvcStudioPage';
import AboutPage from '@/pages/About/AboutPage';
import ContactPage from '@/pages/Contact/ContactPage';
import PrivacyPage from '@/pages/Privacy/PrivacyPage';
import TermsPage from '@/pages/Terms/TermsPage';
import NotFoundPage from '@/pages/NotFound/NotFoundPage';
import AdminLoginPage from '@/pages/Admin/AdminLoginPage';
import RequireAdmin from '@/routes/RequireAdmin';
import AdminDashboardPage from '@/pages/Admin/AdminDashboardPage';
import AdminModulesPage from '@/pages/Admin/AdminModulesPage';
import AdminCardPresetsPage from '@/pages/Admin/AdminCardPresetsPage';
import AdminPhotoPresetsPage from '@/pages/Admin/AdminPhotoPresetsPage';
import AdminPaperPresetsPage from '@/pages/Admin/AdminPaperPresetsPage';
import AdminSettingsPage from '@/pages/Admin/AdminSettingsPage';
import { services } from '@/utils/services';

function RouteFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center" role="status" aria-label="Loading page">
      <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-navy-200 border-t-sky-accent" />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* Public */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/pvc-studio" element={<PvcStudioPage />} />
            {services
              .filter((s) => s.id !== 'pvc-studio')
              .map((s) => (
                <Route
                  key={s.id}
                  path={s.path}
                  element={<ModuleIntroPage serviceId={s.id} />}
                />
              ))}
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Admin (locked until Firebase Authentication is integrated in a later phase) */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin"
            element={
              <RequireAdmin>
                <AdminLayout />
              </RequireAdmin>
            }
          >
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="modules" element={<AdminModulesPage />} />
            <Route path="card-presets" element={<AdminCardPresetsPage />} />
            <Route path="photo-presets" element={<AdminPhotoPresetsPage />} />
            <Route path="paper-presets" element={<AdminPaperPresetsPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
