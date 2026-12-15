import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { PortalLayout } from '@/components/layout/PortalLayout';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { PageLoader } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import { GuestOnlyRoute, ProtectedRoute } from '@/routes/ProtectedRoute';

const AdminAuditLogsPage = lazy(() =>
  import('@/pages/admin/AdminAuditLogsPage').then((m) => ({ default: m.AdminAuditLogsPage }))
);
const AdminCategoriesPage = lazy(() =>
  import('@/pages/admin/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage }))
);
const AdminCouponsPage = lazy(() =>
  import('@/pages/admin/AdminCouponsPage').then((m) => ({ default: m.AdminCouponsPage }))
);
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminDeliveriesPage = lazy(() =>
  import('@/pages/admin/AdminDeliveriesPage').then((m) => ({ default: m.AdminDeliveriesPage }))
);
const AdminMedicinesPage = lazy(() =>
  import('@/pages/admin/AdminMedicinesPage').then((m) => ({ default: m.AdminMedicinesPage }))
);
const AdminOrdersPage = lazy(() =>
  import('@/pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminPaymentsPage = lazy(() =>
  import('@/pages/admin/AdminPaymentsPage').then((m) => ({ default: m.AdminPaymentsPage }))
);
const AdminPayoutsPage = lazy(() =>
  import('@/pages/admin/AdminPayoutsPage').then((m) => ({ default: m.AdminPayoutsPage }))
);
const AdminPharmaciesPage = lazy(() =>
  import('@/pages/admin/AdminPharmaciesPage').then((m) => ({ default: m.AdminPharmaciesPage }))
);
const AdminReportsPage = lazy(() =>
  import('@/pages/admin/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage }))
);
const AdminReviewsPage = lazy(() =>
  import('@/pages/admin/AdminReviewsPage').then((m) => ({ default: m.AdminReviewsPage }))
);
const AdminRidersPage = lazy(() =>
  import('@/pages/admin/AdminRidersPage').then((m) => ({ default: m.AdminRidersPage }))
);
const AdminSettingsPage = lazy(() =>
  import('@/pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);
const AdminUsersPage = lazy(() =>
  import('@/pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminLoginPage = lazy(() =>
  import('@/pages/auth/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const CustomerLoginPage = lazy(() =>
  import('@/pages/auth/CustomerLoginPage').then((m) => ({ default: m.CustomerLoginPage }))
);
const CustomerRegisterPage = lazy(() =>
  import('@/pages/auth/CustomerRegisterPage').then((m) => ({ default: m.CustomerRegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const PendingApprovalPage = lazy(() =>
  import('@/pages/auth/PendingApprovalPage').then((m) => ({ default: m.PendingApprovalPage }))
);
const PharmacyRegisterPage = lazy(() =>
  import('@/pages/auth/PharmacyRegisterPage').then((m) => ({ default: m.PharmacyRegisterPage }))
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);
const RiderRegisterPage = lazy(() =>
  import('@/pages/auth/RiderRegisterPage').then((m) => ({ default: m.RiderRegisterPage }))
);
const VerifyEmailPage = lazy(() =>
  import('@/pages/auth/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage }))
);
const NotFoundPage = lazy(() =>
  import('@/pages/errors/ErrorPages').then((m) => ({ default: m.NotFoundPage }))
);
const UnauthorizedPage = lazy(() =>
  import('@/pages/errors/ErrorPages').then((m) => ({ default: m.UnauthorizedPage }))
);
const CustomerAddressesPage = lazy(() =>
  import('@/pages/customer/CustomerAddressesPage').then((m) => ({ default: m.CustomerAddressesPage }))
);
const CustomerCartPage = lazy(() =>
  import('@/pages/customer/CustomerCartPage').then((m) => ({ default: m.CustomerCartPage }))
);
const CustomerCheckoutPage = lazy(() =>
  import('@/pages/customer/CustomerCheckoutPage').then((m) => ({ default: m.CustomerCheckoutPage }))
);
const CustomerDashboardPage = lazy(() =>
  import('@/pages/customer/CustomerDashboardPage').then((m) => ({ default: m.CustomerDashboardPage }))
);
const CustomerOrderDetailPage = lazy(() =>
  import('@/pages/customer/CustomerOrderDetailPage').then((m) => ({ default: m.CustomerOrderDetailPage }))
);
const CustomerOrdersPage = lazy(() =>
  import('@/pages/customer/CustomerOrdersPage').then((m) => ({ default: m.CustomerOrdersPage }))
);
const CustomerPaymentsPage = lazy(() =>
  import('@/pages/customer/CustomerPaymentsPage').then((m) => ({ default: m.CustomerPaymentsPage }))
);
const CustomerPrescriptionsPage = lazy(() =>
  import('@/pages/customer/CustomerPrescriptionsPage').then((m) => ({ default: m.CustomerPrescriptionsPage }))
);
const CustomerProfilePage = lazy(() =>
  import('@/pages/customer/CustomerProfilePage').then((m) => ({ default: m.CustomerProfilePage }))
);
const CustomerReviewsPage = lazy(() =>
  import('@/pages/customer/CustomerReviewsPage').then((m) => ({ default: m.CustomerReviewsPage }))
);
const CustomerWishlistPage = lazy(() =>
  import('@/pages/customer/CustomerWishlistPage').then((m) => ({ default: m.CustomerWishlistPage }))
);
const CheckoutPaymentStatusPage = lazy(() =>
  import('@/pages/customer/CheckoutPaymentStatusPage').then((m) => ({ default: m.CheckoutPaymentStatusPage }))
);
const OrderConfirmationPage = lazy(() =>
  import('@/pages/customer/OrderConfirmationPage').then((m) => ({ default: m.OrderConfirmationPage }))
);
const PharmacyDashboardPage = lazy(() =>
  import('@/pages/pharmacy/PharmacyDashboardPage').then((m) => ({ default: m.PharmacyDashboardPage }))
);
const PharmacyInventoryPage = lazy(() =>
  import('@/pages/pharmacy/PharmacyInventoryPage').then((m) => ({ default: m.PharmacyInventoryPage }))
);
const PharmacyMedicinesPage = lazy(() =>
  import('@/pages/pharmacy/PharmacyMedicinesPage').then((m) => ({ default: m.PharmacyMedicinesPage }))
);
const PharmacyOrdersPage = lazy(() =>
  import('@/pages/pharmacy/PharmacyOrdersPage').then((m) => ({ default: m.PharmacyOrdersPage }))
);
const PharmacyPayoutsPage = lazy(() =>
  import('@/pages/pharmacy/PharmacyPayoutsPage').then((m) => ({ default: m.PharmacyPayoutsPage }))
);
const PharmacyPrescriptionsPage = lazy(() =>
  import('@/pages/pharmacy/PharmacyPrescriptionsPage').then((m) => ({ default: m.PharmacyPrescriptionsPage }))
);
const PharmacyProfilePage = lazy(() =>
  import('@/pages/pharmacy/PharmacyProfilePage').then((m) => ({ default: m.PharmacyProfilePage }))
);
const RiderAssignmentsPage = lazy(() =>
  import('@/pages/rider/RiderAssignmentsPage').then((m) => ({ default: m.RiderAssignmentsPage }))
);
const RiderDashboardPage = lazy(() =>
  import('@/pages/rider/RiderDashboardPage').then((m) => ({ default: m.RiderDashboardPage }))
);
const RiderDeliveryDetailPage = lazy(() =>
  import('@/pages/rider/RiderDeliveryDetailPage').then((m) => ({ default: m.RiderDeliveryDetailPage }))
);
const RiderEarningsPage = lazy(() =>
  import('@/pages/rider/RiderEarningsPage').then((m) => ({ default: m.RiderEarningsPage }))
);
const RiderProfilePage = lazy(() =>
  import('@/pages/rider/RiderProfilePage').then((m) => ({ default: m.RiderProfilePage }))
);
const AboutPage = lazy(() =>
  import('@/pages/public/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('@/pages/public/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const HelpFaqPage = lazy(() =>
  import('@/pages/public/HelpFaqPage').then((m) => ({ default: m.HelpFaqPage }))
);
const HomePage = lazy(() =>
  import('@/pages/public/HomePage').then((m) => ({ default: m.HomePage }))
);
const HowItWorksPage = lazy(() =>
  import('@/pages/public/HowItWorksPage').then((m) => ({ default: m.HowItWorksPage }))
);
const MedicineDetailPage = lazy(() =>
  import('@/pages/public/MedicineDetailPage').then((m) => ({ default: m.MedicineDetailPage }))
);
const MedicinesPage = lazy(() =>
  import('@/pages/public/MedicinesPage').then((m) => ({ default: m.MedicinesPage }))
);
const PharmaciesPage = lazy(() =>
  import('@/pages/public/PharmaciesPage').then((m) => ({ default: m.PharmaciesPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('@/pages/public/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsPage = lazy(() =>
  import('@/pages/public/TermsPage').then((m) => ({ default: m.TermsPage }))
);

export function AppRouter() {
  return (
    <Suspense fallback={<PageLoader message="Loading Medexa..." />}>
      <Routes>
      {/* 1. Public & Authentication Route Group */}
      <Route element={<PublicLayout />}>
        <Route path={ROUTES.HOME} element={<HomePage />} />
        <Route path={ROUTES.MEDICINES} element={<MedicinesPage />} />
        <Route path={ROUTES.MEDICINE_DETAIL} element={<MedicineDetailPage />} />
        <Route path={ROUTES.PHARMACIES} element={<PharmaciesPage />} />
        <Route path={ROUTES.HOW_IT_WORKS} element={<HowItWorksPage />} />
        <Route path={ROUTES.ABOUT} element={<AboutPage />} />
        <Route path={ROUTES.CONTACT} element={<ContactPage />} />
        <Route path={ROUTES.HELP} element={<HelpFaqPage />} />
        <Route path={ROUTES.PRIVACY} element={<PrivacyPolicyPage />} />
        <Route path={ROUTES.TERMS} element={<TermsPage />} />
        <Route path={ROUTES.UNAUTHORIZED} element={<UnauthorizedPage />} />

        <Route element={<GuestOnlyRoute />}>
          <Route path={ROUTES.LOGIN} element={<CustomerLoginPage />} />
          <Route path={ROUTES.REGISTER} element={<CustomerRegisterPage />} />
          <Route path={ROUTES.REGISTER_PHARMACY} element={<PharmacyRegisterPage />} />
          <Route path={ROUTES.REGISTER_RIDER} element={<RiderRegisterPage />} />
          <Route path={ROUTES.ADMIN_LOGIN} element={<AdminLoginPage />} />
        </Route>

        <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
        <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />
        <Route path={ROUTES.VERIFY_EMAIL} element={<VerifyEmailPage />} />
        <Route path={ROUTES.PENDING_APPROVAL} element={<PendingApprovalPage />} />
      </Route>

      {/* 2. Customer Protected Route Group */}
      <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} />}>
        <Route path={ROUTES.CUSTOMER_ROOT} element={<PortalLayout role="CUSTOMER" />}>
          <Route index element={<Navigate to={ROUTES.CUSTOMER_DASHBOARD} replace />} />
          <Route path="dashboard" element={<CustomerDashboardPage />} />
          <Route path="cart" element={<CustomerCartPage />} />
          <Route path="checkout" element={<CustomerCheckoutPage />} />
          <Route
            path="checkout/status/:checkoutReference"
            element={<CheckoutPaymentStatusPage />}
          />
          <Route
            path="checkout/confirmation/:checkoutReference"
            element={<OrderConfirmationPage />}
          />
          <Route path="payments" element={<CustomerPaymentsPage />} />
          <Route path="wishlist" element={<CustomerWishlistPage />} />
          <Route path="prescriptions" element={<CustomerPrescriptionsPage />} />
          <Route path="orders" element={<CustomerOrdersPage />} />
          <Route path="orders/:orderId" element={<CustomerOrderDetailPage />} />
          <Route path="reviews" element={<CustomerReviewsPage />} />
          <Route path="addresses" element={<CustomerAddressesPage />} />
          <Route path="profile" element={<CustomerProfilePage />} />
        </Route>
      </Route>

      {/* 3. Pharmacy Protected Route Group */}
      <Route element={<ProtectedRoute allowedRoles={['PHARMACY']} />}>
        <Route path={ROUTES.PHARMACY_ROOT} element={<PortalLayout role="PHARMACY" />}>
          <Route index element={<Navigate to={ROUTES.PHARMACY_DASHBOARD} replace />} />
          <Route path="dashboard" element={<PharmacyDashboardPage />} />
          <Route path="profile" element={<PharmacyProfilePage />} />
          <Route path="medicines" element={<PharmacyMedicinesPage />} />
          <Route path="inventory" element={<PharmacyInventoryPage />} />
          <Route path="prescriptions" element={<PharmacyPrescriptionsPage />} />
          <Route path="orders" element={<PharmacyOrdersPage />} />
          <Route path="payouts" element={<PharmacyPayoutsPage />} />
        </Route>
      </Route>

      {/* 4. Rider Protected Route Group */}
      <Route element={<ProtectedRoute allowedRoles={['RIDER']} />}>
        <Route path={ROUTES.RIDER_ROOT} element={<PortalLayout role="RIDER" />}>
          <Route index element={<Navigate to={ROUTES.RIDER_DASHBOARD} replace />} />
          <Route path="dashboard" element={<RiderDashboardPage />} />
          <Route path="assignments" element={<RiderAssignmentsPage />} />
          <Route path="deliveries/:deliveryId" element={<RiderDeliveryDetailPage />} />
          <Route path="active-delivery" element={<Navigate to={ROUTES.RIDER_DASHBOARD} replace />} />
          <Route path="earnings" element={<RiderEarningsPage />} />
          <Route path="profile" element={<RiderProfilePage />} />
        </Route>
      </Route>

      {/* 5. Admin Protected Route Group */}
      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} loginPath={ROUTES.ADMIN_LOGIN} />}>
        <Route path={ROUTES.ADMIN_ROOT} element={<PortalLayout role="ADMIN" />}>
          <Route index element={<Navigate to={ROUTES.ADMIN_DASHBOARD} replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="pharmacies" element={<AdminPharmaciesPage />} />
          <Route path="riders" element={<AdminRidersPage />} />
          <Route path="deliveries" element={<AdminDeliveriesPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="medicines" element={<AdminMedicinesPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="payments" element={<AdminPaymentsPage />} />
          <Route path="payouts" element={<AdminPayoutsPage />} />
          <Route path="coupons" element={<AdminCouponsPage />} />
          <Route path="reviews" element={<AdminReviewsPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
          <Route path="audit-logs" element={<AdminAuditLogsPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
    </Suspense>
  );
}
