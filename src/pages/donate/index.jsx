import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { Container, Row, Col, Alert, Button, Badge, Spinner, Modal } from "react-bootstrap";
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
  FiGithub,
  FiZap,
} from "react-icons/fi";
import { meta, contactConfig } from "../../content_option";
import { authService } from "../../utils/authService";
import { validateEmail, validateName, validateMessageBody } from "../../utils/validation";
import { fetchWithTimeout, safeParseJson, extractApiErrorMessage } from "../../utils/httpClient";
import { TurnstileWidget } from "../../components/TurnstileWidget";
import "./style.css";

const PRESET_AMOUNTS = [1, 50, 100, 500, 1000];
const DEFAULT_GITHUB_SPONSORS_URL = "https://github.com/sponsors/Srikanthy12866";

const STATUS_BADGES = {
  INITIATED: { bg: "secondary", label: "Awaiting Payment" },
  UTR_SUBMITTED: { bg: "warning", label: "Pending Verification" },
  VERIFIED: { bg: "success", label: "Payment Completed & Verified" },
  FAILED: { bg: "danger", label: "Payment Failed" },
  REJECTED: { bg: "danger", label: "Rejected" },
};

function generateIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `sup-${crypto.randomUUID()}`;
  }
  return `sup-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const DonatePage = () => {
  const session = useMemo(() => authService.getSession(), []);
  const [searchParams, setSearchParams] = useSearchParams();
  const [config, setConfig] = useState(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [paymentMode, setPaymentMode] = useState("phonepe"); // "phonepe" | "upi"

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
  const [verifyingPhonePe, setVerifyingPhonePe] = useState(false);
  const [intent, setIntent] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [utrNumber, setUtrNumber] = useState("");
  const [submittingUtr, setSubmittingUtr] = useState(false);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const [showThankYouModal, setShowThankYouModal] = useState(false);

  const [trackCode, setTrackCode] = useState("");
  const [tracking, setTracking] = useState(false);
  const [trackedDonation, setTrackedDonation] = useState(null);

  const [alert, setAlert] = useState({ show: false, variant: "info", message: "" });

  useEffect(() => {
    let cancelled = false;
    const loadConfig = async () => {
      setLoadingConfig(true);
      try {
        const res = await fetchWithTimeout(`${contactConfig.supportEndpoint}/config`, { method: "GET" }, 20000);
        if (!cancelled && res.ok) {
          const data = await safeParseJson(res);
          setConfig(data);
          setPaymentMode(data?.phonePeConfigured ? "phonepe" : "upi");
        }
      } catch {
        // Handled gracefully in UI
      } finally {
        if (!cancelled) setLoadingConfig(false);
      }
    };
    loadConfig();

    const params = new URLSearchParams(window.location.search);
    const returnCode = params.get("code");
    const gateway = params.get("gateway");
    if (returnCode && gateway === "phonepe") {
      setTrackCode(returnCode.trim().toUpperCase());
      fetchWithTimeout(
        `${contactConfig.donationsEndpoint}/phonepe/status/${encodeURIComponent(returnCode.trim().toUpperCase())}`,
        { method: "GET", headers: { Accept: "application/json" } },
        20000
      )
        .then(async (res) => {
          const data = await safeParseJson(res);
          if (!res.ok) {
            throw new Error(extractApiErrorMessage(data, "Unable to verify PhonePe transaction.", res.status));
          }
          if (!cancelled) {
            setIntent(data);
            setTrackedDonation(data);
            if (data.status === "VERIFIED") {
              setShowThankYouModal(true);
              setAlert({
                show: true,
                variant: "success",
                message: `Thank you! PhonePe UPI payment (${data.donationCode}) was automatically verified. A receipt has been sent to your email.`,
              });
            } else if (data.status === "FAILED") {
              setAlert({
                show: true,
                variant: "danger",
                message: `PhonePe UPI payment (${data.donationCode}) failed or was declined.`,
              });
            } else {
              setAlert({
                show: true,
                variant: "info",
                message: `PhonePe transaction (${data.donationCode}) is currently ${data.status}. You can re-check status below.`,
              });
            }
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setAlert({
              show: true,
              variant: "warning",
              message: err.message || "Could not verify PhonePe payment automatically. Check your receipt code below.",
            });
          }
        });
    }

    return () => {
      cancelled = true;
    };
  }, []);

  // Automatically verify PhonePe order status when PhonePe redirects back to /support?phonepe_order=SUP-...
  useEffect(() => {
    const returnedOrder = searchParams.get("phonepe_order");
    if (!returnedOrder) return undefined;

    let cancelled = false;
    const verifyReturnedOrder = async () => {
      setVerifyingPhonePe(true);
      setTrackCode(returnedOrder);
      try {
        const res = await fetchWithTimeout(
          `${contactConfig.supportEndpoint}/phonepe/status/${encodeURIComponent(returnedOrder)}`,
          { method: "GET" },
          25000
        );
        const data = await safeParseJson(res);
        if (cancelled) return;
        if (!res.ok) {
          throw new Error(extractApiErrorMessage(data, "Unable to verify PhonePe payment status.", res.status));
        }
        setIntent(data);
        setTrackedDonation(data);
        if (data.status === "VERIFIED") {
          setAlert({
            show: true,
            variant: "success",
            message: `Payment Completed & Verified via PhonePe! Reference ${data.donationCode}. Receipt dispatched to your email.`,
          });
        } else if (data.status === "FAILED") {
          setAlert({
            show: true,
            variant: "danger",
            message: `PhonePe reported that payment ${data.donationCode} was not completed. You can retry below.`,
          });
        } else {
          setAlert({
            show: true,
            variant: "info",
            message: `Payment ${data.donationCode} is currently ${data.status}. Refresh status below in a few seconds.`,
          });
        }
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete("phonepe_order");
        setSearchParams(nextParams, { replace: true });
      } catch (err) {
        if (!cancelled) {
          setAlert({
            show: true,
            variant: "warning",
            message: err.message || "Could not verify PhonePe payment immediately. Use Track Support Status below.",
          });
        }
      } finally {
        if (!cancelled) setVerifyingPhonePe(false);
      }
    };
    verifyReturnedOrder();
    return () => {
      cancelled = true;
    };
  }, [searchParams, setSearchParams]);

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

  // Live payment confirmation poller: shows loader while waiting for server verification,
  // and automatically displays the Thank You popup once money is received (status === VERIFIED).
  useEffect(() => {
    if (!intent?.donationCode || intent?.status !== "INITIATED") {
      setAwaitingConfirmation(false);
      return undefined;
    }

    let cancelled = false;
    let attempts = 0;
    const maxAttempts = 75; // ~5 minutes at 4s intervals
    setAwaitingConfirmation(true);

    const pollStatus = async () => {
      attempts += 1;
      if (attempts > maxAttempts) {
        if (!cancelled) setAwaitingConfirmation(false);
        return;
      }
      try {
        const isPhonePe = intent.paymentMethod === "PHONEPE_PG";
        const url = isPhonePe
          ? `${contactConfig.donationsEndpoint}/phonepe/status/${encodeURIComponent(intent.donationCode)}`
          : `${contactConfig.donationsEndpoint}/track/${encodeURIComponent(intent.donationCode)}`;
        const res = await fetchWithTimeout(
          url,
          { method: "GET", headers: { Accept: "application/json" } },
          15000
        );
        if (!res.ok) return;
        const updated = await safeParseJson(res);
        if (cancelled || !updated) return;

        if (updated.status === "VERIFIED") {
          setAwaitingConfirmation(false);
          setIntent(updated);
          setTrackedDonation(updated);
          setShowThankYouModal(true);
        } else if (updated.status === "FAILED" || updated.status === "REJECTED") {
          setAwaitingConfirmation(false);
          setIntent(updated);
          setTrackedDonation(updated);
        }
      } catch {
        // Keep polling silently
      }
    };

    const intervalId = setInterval(pollStatus, 4000);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [intent?.donationCode, intent?.status, intent?.paymentMethod]);

  const handleAmountChange = (val) => {
    const raw = String(val ?? "");
    if (raw.includes("-")) {
      setAlert({
        show: true,
        variant: "warning",
        message: "Negative amounts are not allowed. Minimum support contribution is ₹1.",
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
        message: "Amount cannot be negative or zero. Please enter ₹1 or more.",
      });
      return;
    }

    const noteCheck = validateMessageBody(message, "Support note", { required: false, min: 0, max: 400 });
    if (!noteCheck.valid) {
      setAlert({ show: true, variant: "danger", message: noteCheck.error });
      return;
    }

    const usePhonePe = paymentMode === "phonepe" && Boolean(config?.phonePeConfigured);
    const endpoint = usePhonePe
      ? `${contactConfig.supportEndpoint}/phonepe/order`
      : `${contactConfig.supportEndpoint}/intent`;

    setCreatingIntent(true);
    try {
      const usePhonePe = Boolean(config?.phonepeConfigured);
      const endpoint = usePhonePe
        ? `${contactConfig.donationsEndpoint}/phonepe/order`
        : `${contactConfig.donationsEndpoint}/intent`;
      const res = await fetchWithTimeout(
        endpoint,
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
        throw new Error(extractApiErrorMessage(data, "Unable to initialize support payment.", res.status));
      }
      setIntent(data);
      setTrackCode(data.donationCode);
      setUtrNumber("");
      setTurnstileResetKey((k) => k + 1);
      if (usePhonePe && data?.checkoutUrl) {
        window.location.assign(data.checkoutUrl);
        return;
      }
    } catch (err) {
      setAlert({
        show: true,
        variant: "danger",
        message: err.message || "Unable to create payment session.",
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
        `${contactConfig.supportEndpoint}/${encodeURIComponent(intent.donationCode)}/submit-utr`,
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
        message: `Thank you! Reference ${data.donationCode} (UTR: ${data.utrNumber}) has been submitted for verification.`,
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
    if (!/^(SUP|DON)-[A-Z0-9]{4,20}$/.test(clean)) {
      setAlert({ show: true, variant: "warning", message: "Enter a valid support reference (e.g. SUP-XXXXXXXX)." });
      return;
    }
    setTracking(true);
    try {
      const res = await fetchWithTimeout(`${contactConfig.supportEndpoint}/track/${encodeURIComponent(clean)}`, {
        method: "GET",
      });
      const data = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(data, "Support reference not found.", res.status));
      }
      setTrackedDonation(data);
    } catch (err) {
      setTrackedDonation(null);
      setAlert({ show: true, variant: "danger", message: err.message || "Unable to track payment." });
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
    setShowThankYouModal(false);
    setAwaitingConfirmation(false);
    setIdempotencyKey(generateIdempotencyKey());
    setFormLoadedAt(Date.now());
  };

  const githubSponsorsUrl = config?.githubSponsorsUrl || DEFAULT_GITHUB_SPONSORS_URL;

  return (
    <HelmetProvider>
      <Container className="donate-page-container py-4">
        <Helmet>
          <title>{`Sponsor & Support | ${meta.title}`}</title>
          <meta
            name="description"
            content="Support ongoing software maintenance, bug fixes, and open-source engineering by Yepalagunta Srikanth via PhonePe UPI, Direct UPI, or GitHub Sponsors."
          />
        </Helmet>

        <div className="donate-hero mb-4">
          <div className="donate-pill mb-2">
            <FiHeart size={13} /> OPEN-SOURCE &amp; SOFTWARE SUPPORT · COMMERCIAL SPONSORSHIP
          </div>
          <h1 className="h2 fw-bold mb-1">Sponsor My Open-Source &amp; Software Engineering Work</h1>
          <p className="text-muted small mb-0">
            Support ongoing software R&amp;D, hosting, and maintenance via Indian UPI / PhonePe PG or GitHub Sponsors.
          </p>
        </div>

        {verifyingPhonePe && (
          <Alert variant="info" className="d-flex align-items-center gap-2 mb-4">
            <Spinner animation="border" size="sm" />
            <span>Verifying your PhonePe payment status automatically…</span>
          </Alert>
        )}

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
              <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
                <h5 className="fw-bold mb-0">Software Support Checkout (INR)</h5>
                {config?.phonePeConfigured ? (
                  <Badge bg="success">
                    <FiZap className="me-1" /> PhonePe Auto-Verify Active
                  </Badge>
                ) : (
                  <Badge bg="info" text="dark">
                    Direct UPI (0% Fee)
                  </Badge>
                )}
              </div>

              {loadingConfig ? (
                <div className="text-center py-5">
                  <Spinner animation="border" variant="primary" className="mb-2" />
                  <div className="small text-muted">Loading verified payment options…</div>
                </div>
              ) : !config?.configured ? (
                <Alert variant="warning" className="mb-0">
                  Payment options are currently being configured on the server. Please check back shortly.
                </Alert>
              ) : !intent ? (
                <form onSubmit={handleCreateIntent} className="d-flex flex-column gap-3">
                  {/* Payment Method Selector when PhonePe PG is configured */}
                  {config?.phonePeConfigured && (
                    <div className="d-flex gap-2 flex-wrap">
                      <Button
                        type="button"
                        size="sm"
                        variant={paymentMode === "phonepe" ? "primary" : "outline-secondary"}
                        onClick={() => setPaymentMode("phonepe")}
                      >
                        <FiZap className="me-1" /> PhonePe PG (Auto-Verified UPI / Cards)
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={paymentMode === "upi" ? "primary" : "outline-secondary"}
                        onClick={() => setPaymentMode("upi")}
                      >
                        Direct UPI QR (0% Fee)
                      </Button>
                    </div>
                  )}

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
                    <label className="form-label small fw-semibold">Choose Support Amount (INR) *</label>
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
                    <label className="form-label small fw-semibold">Support Note (Optional)</label>
                    <textarea
                      className="form-control"
                      rows={2}
                      maxLength={400}
                      placeholder="Mention Go Seeker or a feature you'd like prioritized..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                    />
                  </div>

                  <TurnstileWidget onVerify={setTurnstileToken} resetKey={turnstileResetKey} />

                  <Button type="submit" variant="primary" className="py-2 fw-semibold" disabled={creatingIntent}>
                    {creatingIntent ? (
                      <>
                        <Spinner animation="border" size="sm" className="me-2" />
                        {paymentMode === "phonepe" && config?.phonePeConfigured
                          ? "Redirecting to PhonePe Checkout…"
                          : "Generating Secure UPI QR…"}
                      </>
                    ) : (
                      <>
                        {paymentMode === "phonepe" && config?.phonePeConfigured
                          ? "Pay Securely via PhonePe (UPI / Cards)"
                          : "Generate Direct UPI QR"}{" "}
                        <FiArrowRight className="ms-2" />
                      </>
                    )}
                  </Button>

                  <div className="small text-muted text-center">
                    By proceeding, you agree to our <Link to="/terms">Terms &amp; Conditions</Link>,{" "}
                    <Link to="/privacy">Privacy Policy</Link>, and <Link to="/refund-policy">Refund Policy</Link>.
                  </div>
                </form>
              ) : (
                <div className="donate-upi-checkout">
                  <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 pb-3 mb-3 border-bottom">
                    <div>
                      <div className="small text-muted">Support Reference Code</div>
                      <strong className="fs-5">{intent.donationCode}</strong>
                    </div>
                    <Badge bg={STATUS_BADGES[intent.status]?.bg || "secondary"} className="px-3 py-2">
                      {STATUS_BADGES[intent.status]?.label || intent.status}
                    </Badge>
                  </div>

                  {intent.status === "VERIFIED" ? (
                    <div className="py-2">
                      <Alert variant="success" className="d-flex align-items-center gap-2 mb-3">
                        <FiCheckCircle size={20} />
                        <div>
                          <strong>Payment Completed &amp; Verified!</strong> Thank you for supporting our engineering work.
                        </div>
                      </Alert>
                      <div className="p-3 rounded-3 border mb-3 small">
                        <div className="d-flex justify-content-between mb-1">
                          <span className="text-muted">Amount</span>
                          <strong className="text-success">
                            {intent.currency === "USD" ? "$" : "₹"}
                            {Number(intent.amountInr).toFixed(2)} {intent.currency || "INR"}
                          </strong>
                        </div>
                        {intent.gatewayPaymentId && (
                          <div className="d-flex justify-content-between mb-1">
                            <span className="text-muted">Transaction Reference</span>
                            <code>{intent.gatewayPaymentId}</code>
                          </div>
                        )}
                        {intent.utrNumber && (
                          <div className="d-flex justify-content-between mb-1">
                            <span className="text-muted">UPI UTR</span>
                            <code>{intent.utrNumber}</code>
                          </div>
                        )}
                        <div className="d-flex justify-content-between">
                          <span className="text-muted">Verified At</span>
                          <span>{intent.verifiedAt ? new Date(intent.verifiedAt).toLocaleString() : "Just now"}</span>
                        </div>
                      </div>
                      <Button variant="outline-primary" size="sm" onClick={startNewDonation}>
                        Make Another Support Contribution
                      </Button>
                    </div>
                  ) : intent.paymentMethod === "PHONEPE" && intent.status === "INITIATED" ? (
                    <div className="py-2">
                      <p className="small text-muted mb-3">
                        Your PhonePe checkout session for <strong>₹{Number(intent.amountInr).toFixed(2)} INR</strong> is
                        ready. Complete payment on PhonePe to receive instant automated verification.
                      </p>
                      <div className="d-flex gap-2 flex-wrap">
                        {intent.checkoutUrl && (
                          <a href={intent.checkoutUrl} className="btn btn-primary btn-sm fw-semibold">
                            Continue to PhonePe Checkout <FiExternalLink className="ms-1" />
                          </a>
                        )}
                        <Button variant="outline-secondary" size="sm" onClick={startNewDonation}>
                          Start Over
                        </Button>
                      </div>
                    </div>
                  ) : intent.status === "INITIATED" ? (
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
                          <div className="small text-muted mt-2">Scan with PhonePe, GPay, Paytm or BHIM</div>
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

                      {awaitingConfirmation && (
                        <Alert variant="info" className="d-flex align-items-center gap-2 mb-3">
                          <Spinner animation="border" size="sm" />
                          <div className="small">
                            <strong>Waiting for payment confirmation…</strong> Keep this window open after scanning &amp; paying; your receipt will appear automatically once verified.
                          </div>
                        </Alert>
                      )}

                      <form onSubmit={handleSubmitUtr} className="p-3 rounded-3 border">
                        <label className="form-label small fw-semibold mb-1">
                          Step 2: Enter 12-Digit UPI Reference / UTR Number *
                        </label>
                        <p className="small text-muted mb-2">
                          After completing payment in your UPI app, paste the UTR / UPI Ref ID below so your receipt can be recorded.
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
                        Your reference <code>{intent.utrNumber || intent.gatewayPaymentId}</code> for{" "}
                        <strong>₹{Number(intent.amountInr).toFixed(2)}</strong> is recorded under{" "}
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
            {/* GitHub Sponsors Card (International & Open Source) */}
            <div className="donate-card p-4 mb-4">
              <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                <h5 className="fw-bold d-flex align-items-center gap-2 mb-0">
                  <FiGithub /> GitHub Sponsors
                </h5>
                <Badge bg="success">0% Fee</Badge>
              </div>
              <p className="small text-muted mb-3">
                Prefer sponsoring via GitHub? Support <strong>@{config?.githubSponsorsUsername || "Srikanthy12866"}</strong>{" "}
                with one-time or monthly tiers and automatic webhook verification.
              </p>
              <a
                href={githubSponsorsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline-primary btn-sm w-100 fw-semibold d-inline-flex align-items-center justify-content-center gap-2"
              >
                <FiHeart /> Sponsor on GitHub <FiExternalLink size={13} />
              </a>
            </div>

            <div className="donate-card p-4 mb-4">
              <h5 className="fw-bold d-flex align-items-center gap-2 mb-3">
                <FiShield className="text-success" /> Payment Security Guarantees
              </h5>
              <ul className="donate-security-list small text-muted mb-0">
                <li>Zero card numbers (PAN) or CVV are ever requested, transmitted, or stored.</li>
                <li>PhonePe PG v2 uses OAuth 2.0 (`O-Bearer`) &amp; signed webhook verification.</li>
                <li>Direct UPI destination ID &amp; amount are server-signed via HMAC-SHA256.</li>
                <li>Idempotency keys prevent accidental duplicate payment orders.</li>
              </ul>
            </div>

            <div className="donate-card p-4">
              <h5 className="fw-bold d-flex align-items-center gap-2 mb-3">
                <FiSearch /> Track Support Payment
              </h5>
              <form onSubmit={handleTrackDonation} className="d-flex gap-2 mb-3">
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="SUP-XXXXXXXX"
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
                    Amount:{" "}
                    <strong>
                      {trackedDonation.currency === "USD" ? "$" : "₹"}
                      {Number(trackedDonation.amountInr).toFixed(2)} {trackedDonation.currency || "INR"}
                    </strong>
                  </div>
                  {trackedDonation.gatewayPaymentId && (
                    <div className="text-muted">
                      Reference: <code>{trackedDonation.gatewayPaymentId}</code>
                    </div>
                  )}
                  {trackedDonation.utrNumber && (
                    <div className="text-muted">
                      UTR: <code>{trackedDonation.utrNumber}</code>
                    </div>
                  )}
                  {trackedDonation.adminNote && (
                    <div className="text-muted mt-1">Note: {trackedDonation.adminNote}</div>
                  )}
                </div>
              )}
            </div>
          </Col>
        </Row>

        <div className="mt-4 pt-3 border-top d-flex flex-wrap justify-content-between align-items-center gap-2 small text-muted">
          <span>Operated by Yepalagunta Srikanth (Software Services &amp; Open-Source Support · Hyderabad, India)</span>
          <div className="d-flex flex-wrap gap-3">
            <Link to="/privacy-policy">Privacy Policy</Link>
            <Link to="/terms">Terms &amp; Conditions</Link>
            <Link to="/refund-policy">Refund &amp; Cancellation Policy</Link>
            <Link to="/contact">Contact</Link>
          </div>
        </div>
      </Container>

      <Modal show={showThankYouModal} onHide={() => setShowThankYouModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="d-flex align-items-center gap-2">
            <FiCheckCircle className="text-success" /> Thank You for Your Support!
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="mb-2">
            Your contribution of{" "}
            <strong>
              {intent?.currency === "USD" ? "$" : "₹"}
              {intent?.amountInr ? Number(intent.amountInr).toFixed(2) : "0.00"} {intent?.currency || "INR"}
            </strong>{" "}
            has been received and verified.
          </p>
          <div className="p-3 rounded-3 border small">
            <div className="d-flex justify-content-between mb-1">
              <span className="text-muted">Receipt Code</span>
              <code>{intent?.donationCode}</code>
            </div>
            {(intent?.gatewayPaymentId || intent?.utrNumber) && (
              <div className="d-flex justify-content-between">
                <span className="text-muted">Payment Ref</span>
                <code>{intent?.gatewayPaymentId || intent?.utrNumber}</code>
              </div>
            )}
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" size="sm" onClick={startNewDonation}>
            Make Another Contribution
          </Button>
          <Button variant="primary" size="sm" onClick={() => setShowThankYouModal(false)}>
            Done
          </Button>
        </Modal.Footer>
      </Modal>
    </HelmetProvider>
  );
};

export default DonatePage;
