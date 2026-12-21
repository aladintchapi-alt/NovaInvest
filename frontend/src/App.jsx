import { lazy, Suspense } from 'react';
import { Toaster } from 'react-hot-toast';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import {
  AdminRoute,
  GuestRoute,
  ProtectedRoute,
} from './components/guards/RouteGuards.jsx';
import { Skeleton } from './components/ui/Feedback.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { SiteSettingsProvider } from './context/SiteSettingsContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import ClientLayout from './layouts/ClientLayout.jsx';
import DashboardPage from './pages/client/DashboardPage.jsx';
import PacksPage from './pages/client/PacksPage.jsx';
import ReferralsPage from './pages/client/ReferralsPage.jsx';
import TasksPage from './pages/client/TasksPage.jsx';
import WithdrawalsPage from './pages/client/WithdrawalsPage.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LegalPage from './pages/LegalPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';

const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage.jsx'));
const AdminFinancePage = lazy(() => import('./pages/admin/AdminFinancePage.jsx'));
const AdminSubscriptionsPage = lazy(() => import('./pages/admin/AdminSubscriptionsPage.jsx'));
const AdminPacksPage = lazy(() => import('./pages/admin/AdminPacksPage.jsx'));
const AdminWithdrawalsPage = lazy(() => import('./pages/admin/AdminWithdrawalsPage.jsx'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage.jsx'));
const AdminReferralsPage = lazy(() => import('./pages/admin/AdminReferralsPage.jsx'));
const AdminTransactionsPage = lazy(() => import('./pages/admin/AdminTransactionsPage.jsx'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage.jsx'));

function AdminLoader() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-12 w-64" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <SiteSettingsProvider>
          <AuthProvider>
            <BrowserRouter>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)',
                boxShadow: 'var(--shadow-card)',
                borderRadius: '14px',
                fontSize: '13px',
                fontWeight: 500,
              },
            }}
          />

          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/legal/terms" element={<LegalPage docKey="terms" />} />
            <Route path="/legal/privacy" element={<LegalPage docKey="privacy" />} />
            <Route path="/legal/risk" element={<LegalPage docKey="risk" />} />

            <Route element={<GuestRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route element={<ClientLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/packs" element={<PacksPage />} />
                <Route path="/tasks" element={<TasksPage />} />
                <Route path="/referrals" element={<ReferralsPage />} />
                <Route path="/withdrawals" element={<WithdrawalsPage />} />
              </Route>
            </Route>

            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route
                  path="dashboard"
                  element={
                    <Suspense fallback={<AdminLoader />}>
                      <AdminDashboardPage />
                    </Suspense>
                  }
                />
                <Route
                  path="finance"
                  element={
                    <Suspense fallback={<AdminLoader />}>
                      <AdminFinancePage />
                    </Suspense>
                  }
                />
                <Route
                  path="subscriptions"
                  element={
                    <Suspense fallback={<AdminLoader />}>
                      <AdminSubscriptionsPage />
                    </Suspense>
                  }
                />
                <Route
                  path="packs"
                  element={
                    <Suspense fallback={<AdminLoader />}>
                      <AdminPacksPage />
                    </Suspense>
                  }
                />
                <Route
                  path="withdrawals"
                  element={
                    <Suspense fallback={<AdminLoader />}>
                      <AdminWithdrawalsPage />
                    </Suspense>
                  }
                />
                <Route
                  path="users"
                  element={
                    <Suspense fallback={<AdminLoader />}>
                      <AdminUsersPage />
                    </Suspense>
                  }
                />
                <Route
                  path="referrals"
                  element={
                    <Suspense fallback={<AdminLoader />}>
                      <AdminReferralsPage />
                    </Suspense>
                  }
                />
                <Route
                  path="transactions"
                  element={
                    <Suspense fallback={<AdminLoader />}>
                      <AdminTransactionsPage />
                    </Suspense>
                  }
                />
                <Route
                  path="settings"
                  element={
                    <Suspense fallback={<AdminLoader />}>
                      <AdminSettingsPage />
                    </Suspense>
                  }
                />
                <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </BrowserRouter>
          </AuthProvider>
        </SiteSettingsProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
