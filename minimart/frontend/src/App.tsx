import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { Toaster } from 'react-hot-toast';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import StaffLoginPage from './pages/StaffLoginPage';
import SignupPage from './pages/SignupPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import AdminLayout from './pages/AdminLayout';
import StaffLayout from './pages/StaffLayout';
import { BlurOverlay } from './components/ui/BlurOverlay';
import { AuthProvider, useAuth } from './context/AuthContext';

// Lazy load page components for code splitting
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const StaffDashboardPage = lazy(() => import('./pages/StaffDashboardPage'));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage'));
const ItemsPage = lazy(() => import('./pages/ItemsPage'));
const POSPage = lazy(() => import('./pos/POSPage'));
const ReportsPage = lazy(() => import('./reports/ReportsPage'));
const BillsPage = lazy(() => import('./pages/BillsPage'));

// Hotel pages
const CustomersPage = lazy(() => import('./pages/hotel/CustomersPage'));
const RoomsPage = lazy(() => import('./pages/hotel/RoomsPage'));
const CheckInPage = lazy(() => import('./pages/hotel/CheckInPage'));
const CheckOutPage = lazy(() => import('./pages/hotel/CheckOutPage'));
const BookingsPage = lazy(() => import('./pages/hotel/BookingsPage'));
const HotelReportsPage = lazy(() => import('./pages/hotel/HotelReportsPage'));
// NotificationsPage is used in routes below
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const StayReportsPage = lazy(() => import('./pages/hotel/StayReportsPage'));
const AnalyticsV2Page = lazy(() => import('./pages/hotel/AnalyticsV2Page'));
const CustomerDetailPage = lazy(() => import('./pages/hotel/CustomerDetailPage'));
const SilentCheckinFormPage = lazy(() => import('./pages/silent-checkin/SilentCheckinFormPage'));
const SilentCheckinRequestsPage = lazy(() => import('./pages/hotel/SilentCheckinRequestsPage'));
const InvoicesPage = lazy(() => import('./pages/InvoicesPage'));
const PurchasesPage = lazy(() => import('./pages/minimart/PurchasesPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const ManageProfilePage = lazy(() => import('./pages/ManageProfilePage'));
const PasswordSecurityPage = lazy(() => import('./pages/PasswordSecurityPage'));
const AccountInfoPage = lazy(() => import('./pages/AccountInfoPage'));
const StaffManagementPage = lazy(() => import('./pages/StaffManagementPage'));
const AuditTrailPage = lazy(() => import('./pages/AuditTrailPage'));

// Blur overlay for Suspense fallbacks
function PageLoader() {
  return <BlurOverlay />;
}

// Component to handle root redirect based on role
function RootRedirect() {
  const { role, isLoading, user } = useAuth();

  if (isLoading) {
    return <PageLoader />;
  }

  // If no user/token, redirect to login
  if (!user || !role) {
    return <Navigate to="/login" replace />;
  }

  // Redirect based on role
  if (role === 'staff') {
    return <Navigate to="/staff" replace />;
  }

  // Default to admin
  return <Navigate to="/admin" replace />;
}

function App() {
  return (
    <AuthProvider>
      {/* Global Toast Provider */}
      <Toaster
        position="top-right"
        gutter={12}
        containerStyle={{
          top: 20,
          right: 20,
        }}
        toastOptions={{
          duration: 3000,
          style: {
            background: '#1e293b',
            color: '#e2e8f0',
            border: '1px solid #475569',
            borderRadius: '12px',
            padding: '12px 16px',
            fontSize: '14px',
            maxWidth: '400px',
          },
        }}
      />

      <BrowserRouter>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/staff/login" element={<StaffLoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          
          {/* Public Silent Check-In Form */}
          <Route
            path="/silent-checkin/form"
            element={
              <Suspense fallback={<PageLoader />}>
                <SilentCheckinFormPage />
              </Suspense>
            }
          />

          {/* Redirect root to login or dashboard based on auth and role */}
          <Route path="/" element={<RootRedirect />} />

          {/* Protected Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route
              index
              element={
                <Suspense fallback={<PageLoader />}>
                  <DashboardPage />
                </Suspense>
              }
            />
            <Route
              path="categories"
              element={
                <Suspense fallback={<PageLoader />}>
                  <CategoriesPage />
                </Suspense>
              }
            />
            <Route
              path="items"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ItemsPage />
                </Suspense>
              }
            />
            <Route
              path="pos"
              element={
                <Suspense fallback={<PageLoader />}>
                  <POSPage />
                </Suspense>
              }
            />
            <Route
              path="bills"
              element={
                <Suspense fallback={<PageLoader />}>
                  <BillsPage />
                </Suspense>
              }
            />
            <Route
              path="reports"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ReportsPage />
                </Suspense>
              }
            />
            <Route
              path="invoices"
              element={
                <Suspense fallback={<PageLoader />}>
                  <InvoicesPage />
                </Suspense>
              }
            />
            <Route
              path="minimart/purchases"
              element={
                <Suspense fallback={<PageLoader />}>
                  <PurchasesPage />
                </Suspense>
              }
            />
            <Route
              path="notifications"
              element={
                <Suspense fallback={<PageLoader />}>
                  <NotificationsPage />
                </Suspense>
              }
            />
            {/* Hotel Routes */}
            <Route
              path="hotel/customers"
              element={
                <Suspense fallback={<PageLoader />}>
                  <CustomersPage />
                </Suspense>
              }
            />
            <Route
              path="hotel/customers/:id"
              element={
                <Suspense fallback={<PageLoader />}>
                  <CustomerDetailPage />
                </Suspense>
              }
            />
            <Route
              path="hotel/rooms"
              element={
                <Suspense fallback={<PageLoader />}>
                  <RoomsPage />
                </Suspense>
              }
            />
            <Route
              path="hotel/checkin"
              element={
                <Suspense fallback={<PageLoader />}>
                  <CheckInPage />
                </Suspense>
              }
            />
            <Route
              path="hotel/checkout"
              element={
                <Suspense fallback={<PageLoader />}>
                  <CheckOutPage />
                </Suspense>
              }
            />
            <Route
              path="hotel/bookings"
              element={
                <Suspense fallback={<PageLoader />}>
                  <BookingsPage />
                </Suspense>
              }
            />
            <Route
              path="hotel/reports/stays"
              element={
                <Suspense fallback={<PageLoader />}>
                  <StayReportsPage />
                </Suspense>
              }
            />
            <Route
              path="hotel/reports"
              element={
                <Suspense fallback={<PageLoader />}>
                  <HotelReportsPage />
                </Suspense>
              }
            />
            <Route
              path="hotel/analytics-v2"
              element={
                <Suspense fallback={<PageLoader />}>
                  <AnalyticsV2Page />
                </Suspense>
              }
            />
            <Route
              path="hotel/silent-checkin/requests"
              element={
                <Suspense fallback={<PageLoader />}>
                  <SilentCheckinRequestsPage />
                </Suspense>
              }
            />
            <Route
              path="settings"
              element={
                <Suspense fallback={<PageLoader />}>
                  <SettingsPage />
                </Suspense>
              }
            />
            <Route
              path="profile"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProfilePage />
                </Suspense>
              }
            />
            <Route
              path="manage-profile"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ManageProfilePage />
                </Suspense>
              }
            />
            <Route
              path="password-security"
              element={
                <Suspense fallback={<PageLoader />}>
                  <PasswordSecurityPage />
                </Suspense>
              }
            />
            <Route
              path="account-info"
              element={
                <Suspense fallback={<PageLoader />}>
                  <AccountInfoPage />
                </Suspense>
              }
            />
            <Route
              path="audit-trail"
              element={
                <Suspense fallback={<PageLoader />}>
                  <AuditTrailPage />
                </Suspense>
              }
            />
            <Route
              path="staff"
              element={
                <Suspense fallback={<PageLoader />}>
                  <StaffManagementPage />
                </Suspense>
              }
            />
          </Route>

          {/* Protected Staff Routes */}
          <Route
            path="/staff"
            element={
              <ProtectedRoute requiredRole="staff">
                <StaffLayout />
              </ProtectedRoute>
            }
          >
            <Route
              index
              element={
                <Suspense fallback={<PageLoader />}>
                  <StaffDashboardPage />
                </Suspense>
              }
            />
            <Route
              path="pos"
              element={
                <Suspense fallback={<PageLoader />}>
                  <POSPage />
                </Suspense>
              }
            />
            {/* Hotel Routes for Staff */}
            <Route
              path="hotel/checkin"
              element={
                <Suspense fallback={<PageLoader />}>
                  <CheckInPage />
                </Suspense>
              }
            />
            <Route
              path="hotel/checkout"
              element={
                <Suspense fallback={<PageLoader />}>
                  <CheckOutPage />
                </Suspense>
              }
            />
            <Route
              path="hotel/bookings"
              element={
                <Suspense fallback={<PageLoader />}>
                  <BookingsPage />
                </Suspense>
              }
            />
            <Route
              path="hotel/customers"
              element={
                <Suspense fallback={<PageLoader />}>
                  <CustomersPage />
                </Suspense>
              }
            />
            <Route
              path="hotel/customers/:id"
              element={
                <Suspense fallback={<PageLoader />}>
                  <CustomerDetailPage />
                </Suspense>
              }
            />
            <Route
              path="hotel/rooms"
              element={
                <Suspense fallback={<PageLoader />}>
                  <RoomsPage />
                </Suspense>
              }
            />
          </Route>

          {/* Standalone POS Route - Protected */}
          <Route
            path="/pos"
            element={
              <ProtectedRoute>
                <Navigate to="/admin/pos" replace />
              </ProtectedRoute>
            }
          />

          {/* 404 Fallback */}
          <Route
            path="*"
            element={
              <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <div className="text-center">
                  <h1 className="text-6xl font-bold text-white mb-4">404</h1>
                  <p className="text-slate-400 mb-6">Page not found</p>
                  <a
                    href="/admin"
                    className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors"
                  >
                    Go to Dashboard
                  </a>
                </div>
              </div>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
