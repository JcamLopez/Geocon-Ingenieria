import { Navigate, Route, Routes } from 'react-router';
import { AuthProvider } from './context/AuthContext';
import { AdminLayout } from './layouts/AdminLayout';
import { CategoriesPage } from './pages/CategoriesPage';
import { DashboardPage } from './pages/DashboardPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MessageDetailPage } from './pages/MessageDetailPage';
import { MessagesPage } from './pages/MessagesPage';
import { ProjectEditPage } from './pages/ProjectEditPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ServicesPage } from './pages/ServicesPage';
import { SiteConfigPage } from './pages/SiteConfigPage';
import { UsersPage } from './pages/UsersPage';
import { ProtectedRoute } from './routes/ProtectedRoute';

export function App() {
  return (
    <Routes>
      {/* La sesión solo se consulta en el panel, no en el sitio público. */}
      <Route
        path="/admin/*"
        element={
          <AuthProvider>
            <Routes>
              <Route path="login" element={<LoginPage />} />
              <Route element={<ProtectedRoute />}>
                <Route element={<AdminLayout />}>
                  <Route index element={<DashboardPage />} />
                  <Route path="categorias" element={<CategoriesPage />} />
                  <Route path="proyectos" element={<ProjectsPage />} />
                  <Route path="proyectos/nuevo" element={<ProjectEditPage />} />
                  <Route path="proyectos/:id" element={<ProjectEditPage />} />
                  <Route path="servicios" element={<ServicesPage />} />
                  <Route path="usuarios" element={<UsersPage />} />
                  <Route path="configuracion" element={<SiteConfigPage />} />
                  <Route path="mensajes" element={<MessagesPage />} />
                  <Route path="mensajes/:id" element={<MessageDetailPage />} />
                  <Route path="*" element={<Navigate to="/admin" replace />} />
                </Route>
              </Route>
            </Routes>
          </AuthProvider>
        }
      />
      <Route path="*" element={<HomePage />} />
    </Routes>
  );
}
