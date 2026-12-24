import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { PublicLayout } from './layouts/PublicLayout';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { PublicServicesPage } from './pages/PublicServicesPage';

const AdminRoutes = lazy(() => import('./routes/AdminRoutes'));

export function App() {
  return (
    <Routes>
      {/* El panel se descarga aparte: el visitante del sitio público no lo carga. */}
      <Route
        path="/admin/*"
        element={
          <Suspense
            fallback={
              <p role="status" className="p-4">
                Cargando…
              </p>
            }
          >
            <AdminRoutes />
          </Suspense>
        }
      />
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="proyectos" element={<PortfolioPage />} />
        <Route path="proyectos/:slug" element={<ProjectDetailPage />} />
        <Route path="servicios" element={<PublicServicesPage />} />
        <Route path="contacto" element={<ContactPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
