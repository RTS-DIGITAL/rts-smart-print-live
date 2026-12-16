import { Navigate, Route, Routes } from 'react-router-dom';
import AdminPage from '@/pages/AdminPage';
import KioskPage from '@/pages/KioskPage';
import OrderStatusPage from '@/pages/OrderStatusPage';
import PartnerRegisterPage from '@/pages/PartnerRegisterPage';
import VendorPolicyPage from '@/pages/VendorPolicyPage';
import { BusinessLandingPage } from '@/pages/BusinessLandingPage';
import { SuperAdminPage } from '@/pages/SuperAdminPage';

export default function App() {
  return (
    <Routes>
      {/* 1. Super Admin Master Panel (Handles both with and without hyphen) */}
      <Route path="/super-admin" element={<SuperAdminPage />} />
      <Route path="/superadmin" element={<SuperAdminPage />} />

      {/* 2. Root domain (https://www.rtsprint.online), Trust Pages & Vendor Policy */}
      <Route path="/" element={<BusinessLandingPage />} />
      <Route path="/for-business" element={<BusinessLandingPage />} />
      <Route path="/privacy" element={<BusinessLandingPage initialModal="privacy" />} />
      <Route path="/terms" element={<BusinessLandingPage initialModal="terms" />} />
      <Route path="/refund" element={<BusinessLandingPage initialModal="refund" />} />
      <Route path="/about" element={<BusinessLandingPage initialModal="about" />} />
      <Route path="/contact" element={<BusinessLandingPage initialModal="contact" />} />
      <Route path="/vendor-policy" element={<VendorPolicyPage />} />
      <Route path="/vendor-terms" element={<VendorPolicyPage />} />

      {/* 3. Public Customer Kiosks */}
      <Route path="/shop/:shopSlug" element={<KioskPage />} />

      {/* 4. Order Status Confirmation */}
      <Route path="/shop/:shopSlug/order/:orderId" element={<OrderStatusPage />} />
      <Route path="/order/:orderId" element={<OrderStatusPage />} />

      {/* 5. Shop-Specific Counter Admin Dashboards */}
      <Route path="/shop/:shopSlug/admin" element={<AdminPage />} />

      {/* 6. Partner Registration */}
      <Route path="/partner-register" element={<PartnerRegisterPage />} />

      {/* 7. Catch-all Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
 
