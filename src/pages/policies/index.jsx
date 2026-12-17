import React from "react";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { Container, Row, Col, Badge } from "react-bootstrap";
import { Link } from "react-router-dom";
import { FiShield, FiFileText, FiRefreshCw, FiMail, FiMapPin, FiArrowLeft } from "react-icons/fi";
import { meta, contactConfig } from "../../content_option";

export const PoliciesPage = () => {
  return (
    <HelmetProvider>
      <Container className="py-5" style={{ maxWidth: "960px" }}>
        <Helmet>
          <title>{`Privacy, Terms & Refund Policy | ${meta.title}`}</title>
          <meta
            name="description"
            content="Privacy Policy, Terms & Conditions, Refund & Cancellation Policy, and Merchant Contact Details for Yepalagunta Srikanth."
          />
        </Helmet>

        <div className="mb-3">
          <Link to="/sponsor" className="text-decoration-none small d-inline-flex align-items-center gap-1">
            <FiArrowLeft /> Back to Developer Sponsorship &amp; Support
          </Link>
        </div>

        <div className="mb-4">
          <Badge bg="primary" className="mb-2">COMMERCIAL &amp; PAYMENT GATEWAY COMPLIANCE</Badge>
          <h1 className="h2 fw-bold mb-1">Legal Policies &amp; Merchant Disclosures</h1>
          <p className="text-muted small mb-0">
            Operated by <strong>Yepalagunta Srikanth</strong> (Individual / Software Engineering &amp; Open-Source Support Services) · Last Updated: December 2026
          </p>
        </div>

        <Row className="g-4">
          <Col xs={12} id="business-contact">
            <div className="p-4 rounded-3 border">
              <h2 className="h5 fw-bold d-flex align-items-center gap-2 mb-3">
                <FiMail className="text-primary" /> Merchant &amp; Contact Information
              </h2>
              <Row className="g-2 small">
                <Col sm={6}>
                  <div className="text-muted">Legal / Proprietor Name</div>
                  <strong>Yepalagunta Srikanth</strong>
                </Col>
                <Col sm={6}>
                  <div className="text-muted">Service Category</div>
                  <strong>IT, Software Development &amp; Open-Source Support</strong>
                </Col>
                <Col sm={6}>
                  <div className="text-muted">Support Email</div>
                  <a href={`mailto:${contactConfig.YOUR_EMAIL}`}>{contactConfig.YOUR_EMAIL}</a>
                </Col>
                <Col sm={6}>
                  <div className="text-muted">Location</div>
                  <span className="d-inline-flex align-items-center gap-1">
                    <FiMapPin size={13} /> Hyderabad, Telangana, India
                  </span>
                </Col>
              </Row>
            </div>
          </Col>

          <Col xs={12} id="privacy-policy">
            <div className="p-4 rounded-3 border">
              <h2 className="h5 fw-bold d-flex align-items-center gap-2 mb-3">
                <FiShield className="text-success" /> Privacy Policy
              </h2>
              <ul className="small text-muted mb-0 d-flex flex-column gap-2">
                <li>
                  <strong>Information Collected:</strong> When you submit a support request, ticket, or sponsorship, we collect only your name, email address (for receipt/ticket delivery), optional message, and payment reference metadata.
                </li>
                <li>
                  <strong>Zero Card / Banking Storage:</strong> Card numbers (PAN), CVV, UPI PINs, and bank credentials are never collected, processed, or stored on our servers. All regulated payment inputs are handled directly by the payment gateway (e.g., PhonePe PG) or your UPI app.
                </li>
                <li>
                  <strong>Use of Data:</strong> Your details are used solely to issue transaction receipts, respond to support tickets, and maintain financial/audit records. We never sell or rent user data to third parties.
                </li>
                <li>
                  <strong>Data Deletion:</strong> You may request deletion of your account or personal records anytime via your profile settings or by emailing <a href={`mailto:${contactConfig.YOUR_EMAIL}`}>{contactConfig.YOUR_EMAIL}</a>.
                </li>
              </ul>
            </div>
          </Col>

          <Col xs={12} id="terms">
            <div className="p-4 rounded-3 border">
              <h2 className="h5 fw-bold d-flex align-items-center gap-2 mb-3">
                <FiFileText className="text-info" /> Terms &amp; Conditions
              </h2>
              <ul className="small text-muted mb-0 d-flex flex-column gap-2">
                <li>
                  <strong>Scope of Services:</strong> Contributions and sponsorships made through this portal support ongoing software engineering, open-source maintenance (including Go-Seek and companion microservices), and technical advisory services.
                </li>
                <li>
                  <strong>Pricing &amp; Currency:</strong> Support amounts are displayed clearly in Indian Rupees (INR, minimum ₹1.00) prior to checkout confirmation, with no hidden fees added by this website.
                </li>
                <li>
                  <strong>Receipt Verification:</strong> Every transaction receives a unique tracking reference (<code>DON-XXXXXXXX</code>) and automated verification upon gateway confirmation.
                </li>
                <li>
                  <strong>Governing Law:</strong> These terms are governed by the laws of India, with jurisdiction in Hyderabad, Telangana.
                </li>
              </ul>
            </div>
          </Col>

          <Col xs={12} id="refund-policy">
            <div className="p-4 rounded-3 border">
              <h2 className="h5 fw-bold d-flex align-items-center gap-2 mb-3">
                <FiRefreshCw className="text-warning" /> Refund &amp; Cancellation Policy
              </h2>
              <ul className="small text-muted mb-0 d-flex flex-column gap-2">
                <li>
                  <strong>Sponsorships &amp; Digital Support:</strong> Voluntary developer sponsorships and fulfilled digital software support contributions are generally non-cancellable and non-refundable once processed.
                </li>
                <li>
                  <strong>Failed or Duplicate Debits:</strong> If your bank/UPI account was debited for a failed transaction or a duplicate payment occurred, please email <a href={`mailto:${contactConfig.YOUR_EMAIL}`}>{contactConfig.YOUR_EMAIL}</a> within 7 days with your reference code (<code>DON-XXXXXXXX</code>) or UTR.
                </li>
                <li>
                  <strong>Refund Timeline:</strong> Approved refunds for duplicate or failed-debit transactions are initiated to the original payment source within <strong>5–7 business days</strong>.
                </li>
              </ul>
            </div>
          </Col>
        </Row>
      </Container>
    </HelmetProvider>
  );
};

export default PoliciesPage;
