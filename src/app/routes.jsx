import React, { Suspense, lazy } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Spinner } from "react-bootstrap";
import { Home } from "../pages/home";

const Products = lazy(() => import("../pages/products").then((m) => ({ default: m.Products })));
const ContactUs = lazy(() => import("../pages/contact").then((m) => ({ default: m.ContactUs })));
const About = lazy(() => import("../pages/about").then((m) => ({ default: m.About })));
const Suggestion = lazy(() => import("../pages/suggestion").then((m) => ({ default: m.Suggestion })));
const AdminDashboard = lazy(() => import("../pages/admin").then((m) => ({ default: m.AdminDashboard })));
const ChatPage = lazy(() => import("../pages/chat").then((m) => ({ default: m.ChatPage })));
const ProfilePage = lazy(() => import("../pages/profile").then((m) => ({ default: m.ProfilePage })));
const DonatePage = lazy(() => import("../pages/donate").then((m) => ({ default: m.DonatePage })));
const TermsPage = lazy(() => import("../pages/legal").then((m) => ({ default: m.TermsPage })));
const PrivacyPolicyPage = lazy(() => import("../pages/legal").then((m) => ({ default: m.PrivacyPolicyPage })));
const RefundPolicyPage = lazy(() => import("../pages/legal").then((m) => ({ default: m.RefundPolicyPage })));

function RouteFallback() {
  return (
    <div
      className="d-flex flex-column align-items-center justify-content-center py-5 mt-5"
      style={{ minHeight: "55vh" }}
      role="status"
      aria-live="polite"
    >
      <Spinner animation="border" variant="primary" className="mb-2" />
      <span className="small text-muted">Loading page…</span>
    </div>
  );
}

function AppRoutes() {
  const location = useLocation();

  return (
    <div className="s_c">
      <Suspense fallback={<RouteFallback />}>
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/portfolio" element={<Navigate to="/products" replace />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<ContactUs />} />
          <Route path="/suggestion" element={<Suggestion />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/:section" element={<AdminDashboard />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/support/goseek" element={<DonatePage />} />
          <Route path="/support" element={<Navigate to="/support/goseek" replace />} />
          <Route path="/donate" element={<Navigate to="/support/goseek" replace />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/refund-policy" element={<RefundPolicyPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </div>
  );
}

export default AppRoutes;
