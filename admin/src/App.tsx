import { MotionConfig } from 'motion/react';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LoadingPanel } from './components/ui/StateFeedback';
import { adminConfig } from './config/admin';
import { useAdminAuth } from './hooks/useAdminAuth';
import { AdminLayout } from './layouts/AdminLayout';
import { LoginPage } from './pages/LoginPage';

const OverviewPage = lazy(() => import('./pages/OverviewPage'));
const ProductsPage = lazy(() => import('./pages/ProductsPage'));
const InventoryPage = lazy(() => import('./pages/InventoryPage'));
const CollectionsPage = lazy(() => import('./pages/CollectionsPage'));
const OrdersPage = lazy(() => import('./pages/OrdersPage'));
const ParcelsPage = lazy(() => import('./pages/ParcelsPage'));
const CustomersPage = lazy(() => import('./pages/CustomersPage'));
const PromotionsPage = lazy(() => import('./pages/PromotionsPage'));
const RecommendationsPage = lazy(() => import('./pages/RecommendationsPage'));
const CmsPage = lazy(() => import('./pages/CmsPage'));
const ReviewsPage = lazy(() => import('./pages/ReviewsPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const AdminUsersPage = lazy(() => import('./pages/AdminUsersPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

export function App() {
  const { admin, loading, isDevPreview, login, logout, enterDevPreview } = useAdminAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-charcoal p-6">
        <div className="w-full max-w-sm">
          <LoadingPanel label="Verifying owner session..." />
        </div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter basename={adminConfig.basePath}>
        {!admin ? (
          <Routes>
            <Route
              path="/login"
              element={<LoginPage onLogin={login} onDevPreview={enterDevPreview} />}
            />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        ) : (
          <Suspense fallback={<LoadingPanel />}>
            <Routes>
              <Route
                element={
                  <AdminLayout admin={admin} isDevPreview={isDevPreview} onLogout={logout} />
                }
              >
                <Route path="/" element={<OverviewPage />} />
                <Route path="/products" element={<ProductsPage />} />
                <Route path="/inventory" element={<InventoryPage />} />
                <Route path="/collections" element={<CollectionsPage />} />
                <Route path="/orders" element={<OrdersPage />} />
                <Route path="/parcels" element={<ParcelsPage />} />
                <Route path="/customers" element={<CustomersPage />} />
                <Route path="/promotions" element={<PromotionsPage />} />
                <Route path="/recommendations" element={<RecommendationsPage />} />
                <Route path="/cms" element={<CmsPage />} />
                <Route path="/reviews" element={<ReviewsPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/users" element={<AdminUsersPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </Suspense>
        )}
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
