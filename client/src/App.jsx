import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { AppLayout } from './layouts/AppLayout.jsx';
import { AuthLayout } from './layouts/AuthLayout.jsx';
import { ActivityPage } from './pages/ActivityPage.jsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.jsx';
import { DeploymentsPage } from './pages/DeploymentsPage.jsx';
import { IncidentsPage } from './pages/IncidentsPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { ServicesPage } from './pages/ServicesPage.jsx';

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage.jsx').then((module) => ({ default: module.DashboardPage })),
);
const ServiceDetailPage = lazy(() =>
  import('./pages/ServiceDetailPage.jsx').then((module) => ({ default: module.ServiceDetailPage })),
);

export function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>
          <Route element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/services/:id" element={<ServiceDetailPage />} />
            <Route path="/incidents" element={<IncidentsPage />} />
            <Route path="/deployments" element={<DeploymentsPage />} />
            <Route path="/activity" element={<ActivityPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </ToastProvider>
    </AuthProvider>
  );
}
