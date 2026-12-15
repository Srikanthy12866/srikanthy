import React, { useEffect, useMemo, useState } from "react";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { Container, Row, Col, Alert, Button, Badge, Spinner } from "react-bootstrap";
import QRCode from "qrcode";
import {
  FiHeart,
  FiShield,
  FiCheckCircle,
  FiCopy,
  FiExternalLink,
  FiSearch,
  FiAlertCircle,
  FiArrowRight,
} from "react-icons/fi";
import { meta, contactConfig } from "../../content_option";
import { authService } from "../../utils/authService";
import { validateEmail, validateName, validateMessageBody } from "../../utils/validation";
import { fetchWithTimeout, safeParseJson, extractApiErrorMessage } from "../../utils/httpClient";
import { TurnstileWidget } from "../../components/TurnstileWidget";
import "./style.css";

const PRESET_AMOUNTS = [1, 50, 100, 500, 1000];

const STATUS_BADGES = {
  INITIATED: { bg: "secondary", label: "Awaiting UPI Payment" },
  UTR_SUBMITTED: { bg: "warning", label: "Pending Verification" },
  VERIFIED: { bg: "success", label: "Verified" },
  REJECTED: { bg: "danger", label: "Rejected" },
};

function generateIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `don-${crypto.randomUUID()}`;
  }
  return `don-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const DonatePage = () => {
  const session = useMemo(() => authService.getSession(), []);
  const [config, setConfig] = useState(null);
  const [loadingConfig, setLoadingConfig] = useState(true);

  const [donorName, setDonorName] = useState(session.user?.name || "");
  const [donorEmail, setDonorEmail] = useState(session.user?.email || "");
  const [amountInr, setAmountInr] = useState("250");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // Anti-bot honeypot
  const [formLoadedAt, setFormLoadedAt] = useState(() => Date.now());
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [idempotencyKey, setIdempotencyKey] = useState(() => generateIdempotencyKey());

  const [creatingIntent, setCreatingIntent] = useState(false);
  const [intent, setIntent] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [utrNumber, setUtrNumber] = useState("");
  const [submittingUtr, setSubmittingUtr] = useState(false);

  const [trackCode, setTrackCode] = useState("");
  const [tracking, setTracking] = useState(false);
  const [trackedDonation, setTrackedDonation] = useState(null);

  const [alert, setAlert] = useState({ show: false, variant: "info", message: "" });

  useEffect(() => {
    let cancelled = false;
    const loadConfig = async () => {
      setLoadingConfig(true);
      try {
        const res = await fetchWithTimeout(`${contactConfig.donationsEndpoint}/config`, { method: "GET" }, 20000);
        if (!cancelled && res.ok) {
          const data = await safeParseJson(res);
          setConfig(data);
        }
      } catch {
        // Handled gracefully in UI
      } finally {
        if (!cancelled) setLoadingConfig(false);
      }
    };
    loadConfig();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!intent?.upiUri) {
      setQrDataUrl("");
      return undefined;
    }
    let cancelled = false;
    QRCode.toDataURL(intent.upiUri, {
      width: 240,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [intent?.upiUri]);

  const handleAmountChange = (val) => {
    const raw = String(val ?? "");
    // Block negative sign or non-numeric characters
    if (raw.includes("-")) {
      setAlert({
        show: true,
        variant: "warning",
        message: "Negative donation amounts are not allowed. Minimum donation is ₹1.",
      });
      return;
    }
    setAmountInr(raw);
    setIdempotencyKey(generateIdempotencyKey());
  };

  const handleCreateIntent = async (e) => {
    e.preventDefault();
    setAlert({ show: false, variant: "info", message: "" });

    if (website.trim() !== "") {
      setAlert({ show: true, variant: "danger", message: "Automated request rejected." });
      return;
    }

    const nameCheck = validateName(donorName, "Your name");
    if (!nameCheck.valid) {
      setAlert({ show: true, variant: "danger", message: nameCheck.error });
      return;
    }

    const emailCheck = validateEmail(donorEmail, "Your email");
    if (!emailCheck.valid) {
      setAlert({ show: true, variant: "danger", message: emailCheck.error });
      return;
    }

    const rawAmtStr = String(amountInr ?? "").trim();
    const parsedAmount = Number(rawAmtStr);
    if (
      !rawAmtStr ||
      rawAmtStr.startsWith("-") ||
      !Number.isFinite(parsedAmount) ||
      parsedAmount <= 0 ||
      parsedAmount < 1
    ) {
      setAlert({
        show: true,
        variant: "danger",
        message: "Donation amount cannot be negative or zero. Please enter ₹1 or more.",
      });
      return;
    }

    const noteCheck = validateMessageBody(message, "Support note", { required: false, min: 0, max: 400 });
    if (!noteCheck.valid) {
      setAlert({ show: true, variant: "danger", message: noteCheck.error });
      return;
    }

    setCreatingIntent(true);
    try {
      const res = await fetchWithTimeout(
        `${contactConfig.donationsEndpoint}/intent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            "Idempotency-Key": idempotencyKey,
          },
          body: JSON.stringify({
            donorName: nameCheck.value,
            donorEmail: emailCheck.value,
            amountInr: parsedAmount.toFixed(2),
            message: noteCheck.value,
            website: "",
            formLoadedAt,
            turnstileToken,
          }),
        },
        30000
      );
      const data = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(data, "Unable to initiate UPI donation.", res.status));
      }
      setIntent(data);
      setUtrNumber("");
      setTurnstileResetKey((k) => k + 1);
    } catch (err) {
      setAlert({
        show: true,
        variant: "danger",
        message: err.message || "Unable to create donation intent.",
      });
    } finally {
      setCreatingIntent(false);
    }
  };

  const handleSubmitUtr = async (e) => {
    e.preventDefault();
    if (!intent?.donationCode) return;
    setAlert({ show: false, variant: "info", message: "" });

    const cleanUtr = utrNumber.trim().toUpperCase();
    if (!/^[A-Z0-9]{10,22}$/.test(cleanUtr)) {
      setAlert({
        show: true,
        variant: "danger",
        message: "Please enter a valid 10–22 character UPI Reference / UTR number from your payment app.",
      });
      return;
    }

    setSubmittingUtr(true);
    try {
      const res = await fetchWithTimeout(
        `${contactConfig.donationsEndpoint}/${encodeURIComponent(intent.donationCode)}/submit-utr`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            utrNumber: cleanUtr,
            integritySignature: intent.integritySignature,
          }),
        },
        25000
      );
      const data = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(data, "Unable to submit UTR reference.", res.status));
      }
      setIntent(data);
      setTrackCode(data.donationCode);
      setTrackedDonation(data);
      setAlert({
        show: true,
        variant: "success",
        message: `Thank you! Reference ${data.donationCode} (UTR: ${data.utrNumber}) is submitted for verification. You will receive an email receipt once verified.`,
      });
    } catch (err) {
      setAlert({
        show: true,
        variant: "danger",
        message: err.message || "Failed to submit UTR reference.",
      });
    } finally {
      setSubmittingUtr(false);
    }
  };

  const handleTrackDonation = async (e) => {
    e.preventDefault();
    const clean = trackCode.trim().toUpperCase();
    if (!/^DON-[A-Z0-9]{4,20}$/.test(clean)) {
      setAlert({ show: true, variant: "warning", message: "Enter a valid donation reference (e.g. DON-XXXXXXXX)." });
      return;
    }
    setTracking(true);
    try {
      const res = await fetchWithTimeout(`${contactConfig.donationsEndpoint}/track/${encodeURIComponent(clean)}`, {
        method: "GET",
      });
      const data = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(data, "Donation reference not found.", res.status));
      }
      setTrackedDonation(data);
    } catch (err) {
      setTrackedDonation(null);
      setAlert({ show: true, variant: "danger", message: err.message || "Unable to track donation." });
    } finally {
      setTracking(false);
    }
  };

  const copyUpiId = async () => {
    if (!intent?.upiId) return;
    try {
      await navigator.clipboard.writeText(intent.upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2500);
    } catch {
      // Clipboard blocked
    }
  };

  const startNewDonation = () => {
    setIntent(null);
    setUtrNumber("");
    setIdempotencyKey(generateIdempotencyKey());
    setFormLoadedAt(Date.now());
  };

  return (
    <HelmetProvider>
      <Container className="donate-page-container py-4">
        <Helmet>
          <title>{`Support Developer | ${meta.title}`}</title>
          <meta name="description" content="Support open-source software and developer projects via direct verified UPI." />
        </Helmet>

        <div className="donate-hero mb-4">
          <div className="donate-pill mb-2">
            <FiHeart size={13} /> DEVELOPER SUPPORT · DIRECT UPI
          </div>
          <h1 className="h2 fw-bold mb-1">Support My Open-Source &amp; Engineering Work</h1>
          <p className="text-muted small mb-0">
            100% of your contribution goes directly to my bank account via UPI with zero intermediary fees.
          </p>
        </div>

        {alert.show && (
          <Alert
            variant={alert.variant}
            dismissible
            onClose={() => setAlert({ show: false, variant: "info", message: "" })}
            className="mb-4"
          >
            <div className="d-flex align-items-center gap-2">
              {alert.variant === "success" ? <FiCheckCircle size={18} /> : <FiAlertCircle size={18} />}
              <span>{alert.message}</span>
            </div>
          </Alert>
        )}

        <Row className="g-4">
          <Col lg={7}>
            <div className="donate-card p-4 h-100">
              {loadingConfig ? (
                <div className="text-center py-5">
                  <Spinner animation="border" variant="primary" className="mb-2" />
                  <div className="small text-muted">Loading verified UPI payment configuration…</div>
                </div>
              ) : !config?.configured ? (
                <Alert variant="warning" className="mb-0">
                  Direct UPI donations are currently being configured on the server. Please check back shortly.
                </Alert>
              ) : !intent ? (
                <form onSubmit={handleCreateIntent} className="d-flex flex-column gap-3">
                  {/* Hidden anti-bot honeypot */}
                  <div style={{ position: "absolute", left: "-9999px", opacity: 0 }} aria-hidden="true">
                    <input
                      type="text"
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="form-label small fw-semibold">Choose Amount (INR) *</label>
                    <div className="d-flex flex-wrap gap-2 mb-2">
                      {PRESET_AMOUNTS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          className={`donate-amount-chip ${Number(amountInr) === amt ? "is-selected" : ""}`}
                          onClick={() => handleAmountChange(String(amt))}
                        >
                          ₹{amt.toLocaleString("en-IN")}
                        </button>
                      ))}
                    </div>
                    <input
                      type="number"
                      min={1}
                      step="1"
                      className="form-control"
                      placeholder="Custom amount in ₹ (minimum ₹1)"
                      value={amountInr}
                      onKeyDown={(e) => {
                        if (e.key === "-" || e.key === "+" || e.key === "e" || e.key === "E") {
                          e.preventDefault();
                        }
                      }}
                      onChange={(e) => handleAmountChange(e.target.value)}
                      required
                    />
                  </div>

                  <Row className="g-3">
                    <Col sm={6}>
                      <label className="form-label small fw-semibold">Your Name *</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Full name"
                        maxLength={120}
                        value={donorName}
                        onChange={(e) => setDonorName(e.target.value)}
                        required
                      />
                    </Col>
                    <Col sm={6}>
                      <label className="form-label small fw-semibold">Email for Receipt *</label>
                      <input
                        type="email"
                        className="form-control"
                        placeholder="you@example.com"
                        maxLength={190}
                        value={donorEmail}
                        onChange={(e) => setDonorEmail(e.target.value)}
                        required
                      />
                    </Col>
                  </Row>

                  <div>
                    <label className="form-label small fw-semibold">Message for Developer (Optional)</label>
                    <textarea
                      className="form-control"
                      rows={2}
                      maxLength={400}
                      placeholder="Say hello or mention a project you liked..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                    />
                  </div>

                  <TurnstileWidget onVerify={setTurnstileToken} resetKey={turnstileResetKey} />

                  <Button type="submit" variant="primary" className="py-2 fw-semibold" disabled={creatingIntent}>
                    {creatingIntent ? (
                      <>
                        <Spinner animation="border" size="sm" className="me-2" />
                        Generating Secure UPI QR…
                      </>
                    ) : (
                      <>
                        Proceed to UPI Payment <FiArrowRight className="ms-2" />
                      </>
                    )}
                  </Button>
                </form>
              ) : (
                <div className="donate-upi-checkout">
                  <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 pb-3 mb-3 border-bottom">
                    <div>
                      <div className="small text-muted">Reference Code</div>
                      <strong className="fs-5">{intent.donationCode}</strong>
                    </div>
                    <Badge bg={STATUS_BADGES[intent.status]?.bg || "secondary"} className="px-3 py-2">
                      {STATUS_BADGES[intent.status]?.label || intent.status}
                    </Badge>
                  </div>

                  {intent.status === "INITIATED" ? (
                    <>
                      <Row className="g-3 align-items-center mb-4">
                        <Col sm={5} className="text-center">
                          {qrDataUrl ? (
                            <div className="donate-qr-frame mx-auto">
                              <img src={qrDataUrl} alt={`UPI QR for ${intent.donationCode}`} className="img-fluid rounded-3" />
                            </div>
                          ) : (
                            <Spinner animation="border" variant="primary" />
                          )}
                          <div className="small text-muted mt-2">Scan with GPay, PhonePe, Paytm or BHIM</div>
                        </Col>
                        <Col sm={7}>
                          <div className="mb-2">
                            <div className="small text-muted">Payee Name</div>
                            <strong>{intent.payeeName}</strong>
                          </div>
                          <div className="mb-2">
                            <div className="small text-muted">Amount</div>
                            <strong className="fs-4 text-primary">₹{Number(intent.amountInr).toFixed(2)} INR</strong>
                          </div>
                          <div className="mb-3">
                            <div className="small text-muted">Verified UPI ID</div>
                            <div className="d-flex align-items-center gap-2 flex-wrap">
                              <code>{intent.upiId}</code>
                              <Button size="sm" variant="outline-secondary" className="py-0 px-2" onClick={copyUpiId}>
                                <FiCopy size={12} className="me-1" />
                                {copiedUpi ? "Copied" : "Copy"}
                              </Button>
                            </div>
                          </div>
                          <a href={intent.upiUri} className="btn btn-success btn-sm w-100 fw-semibold">
                            <FiExternalLink className="me-1" /> Open UPI App on Mobile
                          </a>
                        </Col>
                      </Row>

                      <form onSubmit={handleSubmitUtr} className="p-3 rounded-3 border">
                        <label className="form-label small fw-semibold mb-1">
                          Step 2: Enter 12-Digit UPI Reference / UTR Number *
                        </label>
                        <p className="small text-muted mb-2">
                          After completing payment in your UPI app, paste the UTR / UPI Ref ID below so your receipt can be verified.
                        </p>
                        <div className="d-flex gap-2 flex-wrap">
                          <input
                            type="text"
                            className="form-control flex-grow-1"
                            placeholder="e.g. 434912345678"
                            maxLength={22}
                            value={utrNumber}
                            onChange={(e) => setUtrNumber(e.target.value.replace(/[^a-zA-Z0-9]/g, ""))}
                            disabled={submittingUtr}
                            required
                          />
                          <Button type="submit" variant="primary" disabled={submittingUtr}>
                            {submittingUtr && <Spinner animation="border" size="sm" className="me-2" />}
                            {submittingUtr ? "Submitting…" : "Submit UTR"}
                          </Button>
                        </div>
                      </form>
                    </>
                  ) : (
                    <div className="py-3">
                      <p className="mb-3">
                        Your UPI reference <code>{intent.utrNumber}</code> for{" "}
                        <strong>₹{Number(intent.amountInr).toFixed(2)}</strong> has been recorded under{" "}
                        <strong>{intent.donationCode}</strong>.
                      </p>
                      <Button variant="outline-primary" size="sm" onClick={startNewDonation}>
                        Make Another Support Contribution
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </Col>

          <Col lg={5}>
            <div className="donate-card p-4 mb-4">
              <h5 className="fw-bold d-flex align-items-center gap-2 mb-3">
                <FiShield className="text-success" /> Payment Security Guarantees
              </h5>
              <ul className="donate-security-list small text-muted mb-0">
                <li>Zero card numbers (PAN) or CVV are ever requested, transmitted, or stored.</li>
                <li>Destination UPI ID &amp; amount are server-signed to prevent tampering.</li>
                <li>Idempotency keys prevent accidental duplicate donation orders.</li>
                <li>Unique UTR checks and verification prevent replay or spoofed receipts.</li>
              </ul>
            </div>

            <div className="donate-card p-4">
              <h5 className="fw-bold d-flex align-items-center gap-2 mb-3">
                <FiSearch /> Track Donation Status
              </h5>
              <form onSubmit={handleTrackDonation} className="d-flex gap-2 mb-3">
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="DON-XXXXXXXX"
                  maxLength={32}
                  value={trackCode}
                  onChange={(e) => setTrackCode(e.target.value)}
                />
                <Button type="submit" size="sm" variant="outline-primary" disabled={tracking}>
                  {tracking ? <Spinner animation="border" size="sm" /> : "Check"}
                </Button>
              </form>
              {trackedDonation && (
                <div className="p-3 rounded-3 border small">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <strong>{trackedDonation.donationCode}</strong>
                    <Badge bg={STATUS_BADGES[trackedDonation.status]?.bg || "secondary"}>
                      {STATUS_BADGES[trackedDonation.status]?.label || trackedDonation.status}
                    </Badge>
                  </div>
                  <div className="text-muted">
                    Amount: <strong>₹{Number(trackedDonation.amountInr).toFixed(2)}</strong>
                  </div>
                  {trackedDonation.utrNumber && (
                    <div className="text-muted">UTR: <code>{trackedDonation.utrNumber}</code></div>
                  )}
                  {trackedDonation.adminNote && (
                    <div className="text-muted mt-1">Note: {trackedDonation.adminNote}</div>
                  )}
                </div>
              )}
            </div>
          </Col>
        </Row>
      </Container>
    </HelmetProvider>
  );
};

export default DonatePage;
