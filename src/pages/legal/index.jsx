import React from "react";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { Container } from "react-bootstrap";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiShield, FiFileText, FiRefreshCw } from "react-icons/fi";
import { meta, contactConfig } from "../../content_option";

const LAST_UPDATED = "December 17, 2026";
const OPERATOR_NAME = "Yepalagunta Srikanth";
const SUPPORT_EMAIL = contactConfig.YOUR_EMAIL || "srikanthy12866@gmail.com";

function PolicyShell({ title, description, icon, children }) {
  return (
    <HelmetProvider>
      <Container className="py-4" style={{ maxWidth: "860px" }}>
        <Helmet>
          <title>{`${title} | ${meta.title}`}</title>
          <meta name="description" content={description} />
        </Helmet>

        <div className="mb-3">
          <Link to="/" className="d-inline-flex align-items-center gap-2 text-decoration-none small">
            <FiArrowLeft /> Back to Home
          </Link>
        </div>

        <div
          className="p-4 p-md-5 rounded-4"
          style={{
            background: "var(--card-bg)",
            border: "1px solid var(--card-border)",
            color: "var(--text-color)",
          }}
        >
          <div className="d-flex align-items-center gap-2 mb-2" style={{ color: "var(--accent-color)" }}>
            {icon}
            <span className="small fw-semibold text-uppercase">Official Policy</span>
          </div>
          <h1 className="h2 fw-bold mb-1">{title}</h1>
          <p className="small text-muted mb-4">
            Effective Date: {LAST_UPDATED} · Operated by {OPERATOR_NAME}
          </p>

          <div className="d-flex flex-column gap-3 small" style={{ lineHeight: 1.7 }}>
            {children}
          </div>

          <hr className="my-4" />
          <div className="d-flex flex-wrap gap-3 small">
            <Link to="/terms">Terms &amp; Conditions</Link>
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/refund-policy">Cancellation &amp; Refund Policy</Link>
            <Link to="/contact">Contact Us</Link>
            <Link to="/support/goseek">Software Support &amp; Tips</Link>
          </div>
        </div>
      </Container>
    </HelmetProvider>
  );
}

export function TermsPage() {
  return (
    <PolicyShell
      title="Terms & Conditions"
      description="Terms and Conditions governing software tools, digital services, and software support contributions operated by Yepalagunta Srikanth."
      icon={<FiFileText size={18} />}
    >
      <section>
        <h2 className="h6 fw-bold">1. Acceptance of Terms</h2>
        <p className="mb-0 text-muted">
          By accessing this website, downloading software products (including Go Seeker / Go-Seek), submitting support
          tickets, or making a Software Support &amp; Developer Tip payment, you agree to these Terms &amp; Conditions.
          This platform is operated independently by {OPERATOR_NAME} for software engineering, open-source tooling,
          technical support, and digital consultation services.
        </p>
      </section>

      <section>
        <h2 className="h6 fw-bold">2. Scope of Services &amp; Software Products</h2>
        <p className="mb-0 text-muted">
          Software tools and documentation published on this portal are provided for engineering diagnostics,
          productivity, and educational/commercial software evaluation. Optional Software Support &amp; Developer Tips
          help fund ongoing software maintenance, bug fixes, server hosting, and feature development.
        </p>
      </section>

      <section>
        <h2 className="h6 fw-bold">3. Payments &amp; Pricing</h2>
        <p className="mb-0 text-muted">
          All Software Support &amp; Developer Tip payments are voluntary and user-selected (starting from ₹1.00 INR
          for UPI / PhonePe PG). Payments are processed securely through authorized payment partners (PhonePe Payment
          Gateway, GitHub Sponsors, or Direct UPI). No card numbers (PAN) or CVV are collected or stored on our
          servers.
        </p>
      </section>

      <section>
        <h2 className="h6 fw-bold">4. Acceptable Use</h2>
        <p className="mb-0 text-muted">
          Users agree not to misuse APIs, attempt unauthorized access, automate spam submissions, or interfere with
          platform security controls. Accounts violating these terms may be suspended without notice.
        </p>
      </section>

      <section>
        <h2 className="h6 fw-bold">5. Contact &amp; Governing Law</h2>
        <p className="mb-0 text-muted">
          These terms are governed by the laws of India. For questions regarding these Terms &amp; Conditions, contact{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> or use the <Link to="/contact">Contact Us</Link> page.
        </p>
      </section>
    </PolicyShell>
  );
}

export function PrivacyPolicyPage() {
  return (
    <PolicyShell
      title="Privacy Policy"
      description="Privacy Policy detailing how Yepalagunta Srikanth collects, uses, and protects user data."
      icon={<FiShield size={18} />}
    >
      <section>
        <h2 className="h6 fw-bold">1. Information We Collect</h2>
        <p className="mb-0 text-muted">
          We collect only the minimum information you voluntarily submit: your name, email address, support ticket or
          inquiry details, and payment transaction references (such as gateway order IDs or UPI UTR numbers) required
          to issue payment receipts and provide technical support.
        </p>
      </section>

      <section>
        <h2 className="h6 fw-bold">2. Payment Information Security</h2>
        <p className="mb-0 text-muted">
          We never collect, view, or store sensitive payment card numbers, CVV codes, or banking passwords. Online
          checkout transactions are handled directly by certified payment providers (PhonePe Payment Gateway and GitHub
          Sponsors) over encrypted HTTPS connections.
        </p>
      </section>

      <section>
        <h2 className="h6 fw-bold">3. How We Use Information</h2>
        <p className="mb-0 text-muted">
          Your contact and transaction details are used exclusively to authenticate your account, respond to support
          tickets or collaboration inquiries, verify support payments, and send transactional receipts. We never sell or
          rent personal data to third parties.
        </p>
      </section>

      <section>
        <h2 className="h6 fw-bold">4. Data Retention &amp; Deletion Rights</h2>
        <p className="mb-0 text-muted">
          Registered users may permanently delete their account and associated data at any time from the portal, or
          request data deletion/export by emailing <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
      </section>
    </PolicyShell>
  );
}

export function RefundPolicyPage() {
  return (
    <PolicyShell
      title="Cancellation & Refund Policy"
      description="Cancellation and Refund Policy for Software Support & Developer Tips payments."
      icon={<FiRefreshCw size={18} />}
    >
      <section>
        <h2 className="h6 fw-bold">1. Voluntary Software Support &amp; Developer Tips</h2>
        <p className="mb-0 text-muted">
          Payments made through the Software Support &amp; Developer Tips page are voluntary digital support
          contributions toward ongoing open-source maintenance, hosting, and software engineering work. Because digital
          support services are delivered immediately and without physical goods, completed payments are generally
          non-refundable and non-cancellable.
        </p>
      </section>

      <section>
        <h2 className="h6 fw-bold">2. Duplicate Charges or Technical Payment Errors</h2>
        <p className="mb-0 text-muted">
          If you were accidentally charged twice for the same order, or if your bank/UPI account was debited for a
          failed transaction that did not reflect as completed, please contact us within <strong>7 days</strong> of the
          transaction date at <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> with your Support Reference Code
          (<code>SUP-XXXXXXXX</code>) and Payment/UTR Reference ID.
        </p>
      </section>

      <section>
        <h2 className="h6 fw-bold">3. Refund Verification &amp; Processing Timeline</h2>
        <p className="mb-0 text-muted">
          Upon verifying a duplicate charge or erroneous debit with the payment gateway (PhonePe PG / issuing bank),
          eligible refunds are initiated to the original payment method within <strong>5–7 business days</strong>.
        </p>
      </section>

      <section>
        <h2 className="h6 fw-bold">4. Billing Support Contact</h2>
        <p className="mb-0 text-muted">
          For any payment, receipt, or refund queries, email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> or submit an inquiry via the{" "}
          <Link to="/contact">Contact Us</Link> page.
        </p>
      </section>
    </PolicyShell>
  );
}
