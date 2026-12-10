import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { Container, Row, Col, Badge, Button } from "react-bootstrap";
import {
  FiUser,
  FiMail,
  FiShield,
  FiCalendar,
  FiClock,
  FiHash,
  FiLock,
  FiCheckCircle,
  FiArrowLeft,
  FiLogOut,
  FiRefreshCw,
} from "react-icons/fi";
import { meta } from "../../content_option";
import { authService, formatLastSeen } from "../../utils/authService";
import "./style.css";

const formatDateTime = (val) => {
  if (!val) return "—";
  try {
    return new Date(val).toLocaleString();
  } catch {
    return String(val);
  }
};

export const ProfilePage = () => {
  const navigate = useNavigate();
  const [session, setSession] = useState(() => authService.getSession());
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const unsub = authService.subscribe(setSession);
    if (authService.getSession().isAuthenticated) {
      setSyncing(true);
      authService.verifySession().finally(() => setSyncing(false));
    }
    return unsub;
  }, []);

  const handleRefresh = async () => {
    setSyncing(true);
    try {
      await authService.verifySession();
    } finally {
      setSyncing(false);
    }
  };

  const handleLogout = async () => {
    await authService.logout();
    navigate("/");
  };

  if (!session.isAuthenticated || !session.user) {
    return (
      <HelmetProvider>
        <Container className="profile-page-container py-5 mt-5">
          <Helmet>
            <title>My Profile | {meta.title}</title>
          </Helmet>
          <div className="profile-card text-center py-5">
            <FiLock size={34} className="text-primary mb-3" />
            <h2 className="h4 fw-bold mb-2">Sign In to View Your Profile</h2>
            <p className="text-muted small mb-4 mx-auto" style={{ maxWidth: "440px" }}>
              Your read-only account profile is available once you sign in to the application.
            </p>
            <div className="d-flex justify-content-center gap-2 flex-wrap">
              <Link to="/contact?tab=registry" className="btn btn-primary btn-sm px-4">
                Sign In
              </Link>
              <Link to="/" className="btn btn-outline-secondary btn-sm px-4">
                Back to Home
              </Link>
            </div>
          </div>
        </Container>
      </HelmetProvider>
    );
  }

  const user = session.user;
  const initials = (user.name || user.email || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
  const presenceLabel = formatLastSeen(user.lastActiveAt, user.online || true);

  return (
    <HelmetProvider>
      <Container className="profile-page-container py-5 mt-4">
        <Helmet>
          <title>My Profile | {meta.title}</title>
        </Helmet>

        <div className="mb-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
          <Link to="/" className="back-to-home-link d-inline-flex align-items-center text-decoration-none">
            <FiArrowLeft className="me-2" />
            <span>Back to Portfolio Overview</span>
          </Link>
          <div className="d-flex gap-2">
            <Button size="sm" variant="outline-primary" onClick={handleRefresh} disabled={syncing}>
              <FiRefreshCw className={syncing ? "spin-icon me-1" : "me-1"} />
              {syncing ? "Syncing…" : "Refresh"}
            </Button>
            <Button size="sm" variant="outline-danger" onClick={handleLogout}>
              <FiLogOut className="me-1" /> Sign Out
            </Button>
          </div>
        </div>

        <div className="profile-card">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 pb-4 mb-4 border-bottom">
            <div className="d-flex align-items-center gap-3">
              <div className="profile-avatar-circle" aria-hidden="true">
                {initials || "U"}
              </div>
              <div>
                <div className="profile-readonly-badge mb-2">
                  <FiLock size={12} /> READ-ONLY ACCOUNT PROFILE
                </div>
                <h1 className="h3 fw-bold mb-1">{user.name || "Registered User"}</h1>
                <div className="d-flex align-items-center gap-2 flex-wrap small text-muted">
                  <span>{user.email}</span>
                  <Badge bg="success">{presenceLabel}</Badge>
                </div>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2">
              {(session.roles || [session.role]).map((r) => (
                <Badge key={r} bg={r === "ADMIN" ? "success" : "primary"} className="px-3 py-2">
                  {r}
                </Badge>
              ))}
            </div>
          </div>

          <Row className="g-3 mb-4">
            <Col md={6}>
              <div className="profile-field-box">
                <div className="profile-field-label">
                  <FiUser size={13} /> Full Name
                </div>
                <div className="profile-field-value">{user.name || "—"}</div>
              </div>
            </Col>

            <Col md={6}>
              <div className="profile-field-box">
                <div className="profile-field-label">
                  <FiMail size={13} /> Email Address
                </div>
                <div className="profile-field-value">{user.email || "—"}</div>
              </div>
            </Col>

            <Col md={6}>
              <div className="profile-field-box">
                <div className="profile-field-label">
                  <FiHash size={13} /> User ID
                </div>
                <div className="profile-field-value">
                  <code>{user.id != null ? `#${user.id}` : "—"}</code>
                </div>
              </div>
            </Col>

            <Col md={6}>
              <div className="profile-field-box">
                <div className="profile-field-label">
                  <FiShield size={13} /> Primary Role
                </div>
                <div className="profile-field-value">{session.role || "CLIENT"}</div>
              </div>
            </Col>

            <Col md={6}>
              <div className="profile-field-box">
                <div className="profile-field-label">
                  <FiCalendar size={13} /> Account Created
                </div>
                <div className="profile-field-value">{formatDateTime(user.createdAt)}</div>
              </div>
            </Col>

            <Col md={6}>
              <div className="profile-field-box">
                <div className="profile-field-label">
                  <FiClock size={13} /> Last Active
                </div>
                <div className="profile-field-value">
                  {user.lastActiveAt ? formatDateTime(user.lastActiveAt) : "Active now"}
                </div>
              </div>
            </Col>
          </Row>

          <div className="pt-3 border-top">
            <div className="profile-field-label mb-2">
              <FiCheckCircle size={13} /> Granted API Access ({(session.assetAccess || []).length})
            </div>
            <div className="d-flex flex-wrap gap-2">
              {(session.assetAccess || []).length === 0 ? (
                <span className="small text-muted">Standard account access</span>
              ) : (
                session.assetAccess.map((asset) => (
                  <span key={asset} className="profile-perm-chip">
                    <FiCheckCircle size={11} /> {asset}
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-top small text-muted">
            Profile details are managed by <code>auth-service</code> and displayed in read-only mode.
          </div>
        </div>
      </Container>
    </HelmetProvider>
  );
};

export default ProfilePage;
