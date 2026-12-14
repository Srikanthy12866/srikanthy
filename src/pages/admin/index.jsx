import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { Container, Row, Col, Alert, Button, Badge, Spinner, Modal } from "react-bootstrap";
import {
  FiShield,
  FiLock,
  FiLogOut,
  FiRefreshCw,
  FiBarChart2,
  FiLayers,
  FiUsers,
  FiMail,
  FiKey,
  FiCheckCircle,
  FiAlertTriangle,
  FiBookmark,
  FiStar,
  FiActivity,
  FiClock,
  FiSend,
  FiServer,
  FiMessageCircle,
  FiCheck,
  FiTrash2,
  FiFileText,
} from "react-icons/fi";
import { contactConfig, meta } from "../../content_option";
import { authService, formatLastSeen, ADMIN_ASSET_CATALOG, CLIENT_ASSET_CATALOG } from "../../utils/authService";
import {
  validateEmail,
  validatePassword,
  validateMessageBody,
  validateSingleLineField,
} from "../../utils/validation";
import { safeParseJson, extractApiErrorMessage } from "../../utils/httpClient";
import { EncryptedChatPanel } from "../chat";
import "./style.css";

const formatTimestamp = (val) => {
  if (!val) return "—";
  try {
    return new Date(val).toLocaleString();
  } catch {
    return String(val);
  }
};

export const AdminDashboard = () => {
  const [session, setSession] = useState(() => authService.getSession());
  const [activeTab, setActiveTab] = useState("overview"); // overview | tickets | users | contacts | access

  // Admin Login Form (with anti-bot honeypot)
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginHoneypot, setLoginHoneypot] = useState("");
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Dashboard Data
  const [dashboard, setDashboard] = useState(null);
  const [authOverview, setAuthOverview] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [grievances, setGrievances] = useState([]);
  const [grievanceReplyDrafts, setGrievanceReplyDrafts] = useState({});
  const [busyGrievanceId, setBusyGrievanceId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState({ show: false, variant: "info", message: "" });

  // Ticket Filters & Mutation States
  const [filterSource, setFilterSource] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterHighlightedOnly, setFilterHighlightedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusDrafts, setStatusDrafts] = useState({});
  const [highlightLabelDrafts, setHighlightLabelDrafts] = useState({});
  const [versionDrafts, setVersionDrafts] = useState({});
  const [busyTicketId, setBusyTicketId] = useState(null);
  const [busyContactId, setBusyContactId] = useState(null);
  const [busyUserId, setBusyUserId] = useState(null);
  const [confirmRejectContact, setConfirmRejectContact] = useState(null);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState(null);
  const [deleteUserReason, setDeleteUserReason] = useState("");
  const [deleteUserError, setDeleteUserError] = useState("");
  const [userAccessDrafts, setUserAccessDrafts] = useState({});
  const [expandedUserId, setExpandedUserId] = useState(null);
  const [chatTargetEmail, setChatTargetEmail] = useState("");
  const [sendingTestEmail, setSendingTestEmail] = useState(false);

  useEffect(() => {
    const unsub = authService.subscribe(setSession);
    authService.verifySession();
    return unsub;
  }, []);

  const decodedClaims = useMemo(() => authService.decodeTokenClaims(), [session.token]);

  const loadAllAdminData = useCallback(async () => {
    const current = authService.getSession();
    if (!current.isAuthenticated || !current.isAdmin) return;

    setLoading(true);
    setBanner({ show: false, variant: "info", message: "" });
    try {
      const [dashRes, ticketsRes, contactsRes, authRes, grievancesRes] = await Promise.all([
        authService.authorizedFetch(contactConfig.adminDashboardEndpoint, { method: "GET" }),
        authService.authorizedFetch(contactConfig.adminTicketsEndpoint, { method: "GET" }),
        authService.authorizedFetch(contactConfig.apiEndpoint, { method: "GET" }),
        authService.authorizedFetch(contactConfig.adminAuthOverviewEndpoint, { method: "GET" }),
        authService.authorizedFetch(contactConfig.adminGrievancesEndpoint, { method: "GET" }),
      ]);

      if (dashRes.status === 401 || ticketsRes.status === 401) {
        authService.clearSession();
        setBanner({ show: true, variant: "warning", message: "Your admin session expired. Please sign in again." });
        return;
      }

      if (dashRes.ok) {
        const dashData = await safeParseJson(dashRes);
        setDashboard(dashData);
      }
      if (ticketsRes.ok) {
        const list = await safeParseJson(ticketsRes);
        const safeList = Array.isArray(list) ? list : Array.isArray(list?.value) ? list.value : [];
        setTickets(safeList);
        const sDrafts = {};
        const hDrafts = {};
        const vDrafts = {};
        safeList.forEach((t) => {
          sDrafts[t.id] = t.status || "OPEN";
          hDrafts[t.id] = t.highlightLabel || "TOP_ISSUE";
          vDrafts[t.id] = t.resolvedVersion || "";
        });
        setStatusDrafts(sDrafts);
        setHighlightLabelDrafts(hDrafts);
        setVersionDrafts(vDrafts);
      }
      if (contactsRes.ok) {
        const cList = await safeParseJson(contactsRes);
        setContacts(Array.isArray(cList) ? cList : Array.isArray(cList?.value) ? cList.value : []);
      }
      if (authRes.ok) {
        const overview = await safeParseJson(authRes);
        setAuthOverview(overview);
        const drafts = {};
        (overview.users || []).forEach((u) => {
          const roles = Array.isArray(u.roles) && u.roles.length > 0 ? u.roles : [u.role || "CLIENT"];
          const assets = Array.isArray(u.assetAccess)
            ? u.assetAccess
            : Array.isArray(u.permissions)
            ? u.permissions
            : [];
          drafts[u.id] = { roles, assetAccess: assets };
        });
        setUserAccessDrafts(drafts);
      }
      if (grievancesRes && grievancesRes.ok) {
        const gList = await safeParseJson(grievancesRes);
        setGrievances(Array.isArray(gList) ? gList : Array.isArray(gList?.value) ? gList.value : []);
      }
    } catch (err) {
      setBanner({
        show: true,
        variant: "danger",
        message: err.message || "Unable to load administrator telemetry.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session.isAuthenticated && session.isAdmin) {
      loadAllAdminData();
    }
  }, [session.isAuthenticated, session.isAdmin, loadAllAdminData]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    if (loginHoneypot.trim() !== "") {
      setLoginError("Automated request rejected.");
      return;
    }
    const emailCheck = validateEmail(loginEmail, "Administrator email");
    if (!emailCheck.valid) {
      setLoginError(emailCheck.error);
      return;
    }
    const passCheck = validatePassword(loginPassword);
    if (!passCheck.valid) {
      setLoginError(passCheck.error);
      return;
    }

    setLoginSubmitting(true);
    try {
      await authService.loginAsAdmin(emailCheck.value, loginPassword);
      setLoginPassword("");
      setBanner({
        show: true,
        variant: "success",
        message: "Signed in as Administrator. Full ecosystem access granted.",
      });
    } catch (err) {
      setLoginError(err.message || "Administrator authentication failed.");
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await authService.logout();
    setDashboard(null);
    setAuthOverview(null);
    setTickets([]);
    setContacts([]);
    setGrievances([]);
  };

  const handleReplyGrievance = async (grievance) => {
    const replyCheck = validateMessageBody(grievanceReplyDrafts[grievance.id] || "", "Administrator reply", {
      required: true,
      min: 5,
      max: 3000,
    });
    if (!replyCheck.valid) {
      setBanner({ show: true, variant: "warning", message: replyCheck.error });
      return;
    }
    setBusyGrievanceId(grievance.id);
    try {
      const res = await authService.authorizedFetch(
        `${contactConfig.grievancesEndpoint}/admin/${encodeURIComponent(String(grievance.id))}/reply`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reply: replyCheck.value }),
        }
      );
      const data = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(data, "Failed to send grievance reply.", res.status));
      }
      const updated = data.grievance || { ...grievance, status: "CLOSED", adminReply: replyCheck.value };
      setGrievances((prev) => prev.map((g) => (g.id === grievance.id ? updated : g)));
      setGrievanceReplyDrafts((prev) => ({ ...prev, [grievance.id]: "" }));
      setBanner({
        show: true,
        variant: "success",
        message: `Grievance ${updated.grievanceCode || grievance.grievanceCode} has been replied to, emailed to ${grievance.userEmail} (${data.emailDelivered ? "delivered" : "queued"}), and CLOSED.`,
      });
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message || "Error replying to grievance." });
    } finally {
      setBusyGrievanceId(null);
    }
  };

  const handleUpdateStatus = async (ticketId) => {
    const nextStatus = statusDrafts[ticketId];
    if (!nextStatus) return;
    const verCheck = validateSingleLineField(versionDrafts[ticketId] ?? "", "Resolved version", {
      required: false,
      min: 1,
      max: 40,
    });
    if (!verCheck.valid) {
      setBanner({ show: true, variant: "warning", message: verCheck.error });
      return;
    }
    setBusyTicketId(ticketId);
    try {
      const res = await authService.authorizedFetch(`${contactConfig.ticketEndpoint}/${encodeURIComponent(String(ticketId))}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          resolvedVersion: verCheck.value,
        }),
      });
      const updated = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(updated, "Failed to update ticket status.", res.status));
      }
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? { ...t, status: updated.status, resolvedVersion: updated.resolvedVersion }
            : t
        )
      );
      setBanner({
        show: true,
        variant: "success",
        message: `Updated ${updated.ticketCode || ticketId} status to ${updated.status}.`,
      });
      loadAllAdminData();
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message });
    } finally {
      setBusyTicketId(null);
    }
  };

  const handleToggleHighlight = async (ticket, nextHighlighted, labelOverride) => {
    const label = labelOverride || highlightLabelDrafts[ticket.id] || ticket.highlightLabel || "TOP_ISSUE";
    const verCheck = validateSingleLineField(
      versionDrafts[ticket.id] ?? ticket.resolvedVersion ?? "",
      "Resolved version",
      { required: false, min: 1, max: 40 }
    );
    if (!verCheck.valid) {
      setBanner({ show: true, variant: "warning", message: verCheck.error });
      return;
    }
    setBusyTicketId(ticket.id);
    try {
      const res = await authService.authorizedFetch(`${contactConfig.ticketEndpoint}/${encodeURIComponent(String(ticket.id))}/highlight`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          highlighted: nextHighlighted,
          highlightLabel: label,
          resolvedVersion: verCheck.value,
        }),
      });
      const updated = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(updated, "Failed to update ticket highlight.", res.status));
      }
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticket.id
            ? {
                ...t,
                highlighted: updated.highlighted,
                highlightLabel: updated.highlightLabel,
                highlightedAt: updated.highlightedAt,
                resolvedVersion: updated.resolvedVersion,
              }
            : t
        )
      );
      setBanner({
        show: true,
        variant: "success",
        message: updated.highlighted
          ? `Pinned ${updated.ticketCode} for all users as ${updated.highlightLabel === "TOP_NOTED" ? "TOP NOTED" : "TOP ISSUE"}.`
          : `Removed highlight from ${updated.ticketCode}.`,
      });
      loadAllAdminData();
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message });
    } finally {
      setBusyTicketId(null);
    }
  };

  const handleSendTestEmail = async () => {
    setSendingTestEmail(true);
    try {
      const res = await authService.authorizedFetch(contactConfig.adminTestNotificationEndpoint, {
        method: "POST",
      });
      const body = await safeParseJson(res);
      if (res.ok && body.delivered) {
        setBanner({
          show: true,
          variant: "success",
          message: `Test email delivered to ${body.recipients || contactConfig.YOUR_EMAIL}.`,
        });
      } else {
        setBanner({
          show: true,
          variant: "warning",
          message: extractApiErrorMessage(body, "Test email could not be delivered right now. Please check email settings.", res.status),
        });
      }
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message || "Test email request failed." });
    } finally {
      setSendingTestEmail(false);
    }
  };

  const handleAcceptContact = async (msg) => {
    setBusyContactId(msg.id);
    try {
      const res = await authService.authorizedFetch(`${contactConfig.apiEndpoint}/${encodeURIComponent(String(msg.id))}/accept`, {
        method: "POST",
      });
      const data = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(data, "Failed to accept inquiry.", res.status));
      }
      setContacts((prev) =>
        prev.map((c) => (c.id === msg.id ? { ...c, ...(data.contact || {}), status: "ACCEPTED" } : c))
      );
      const credNote = data.userCreated
        ? "New user account created and login credentials shared in the acceptance email."
        : "User already exists — proposal accepted email sent without sharing credentials.";
      setBanner({
        show: true,
        variant: "success",
        message: `Accepted inquiry from ${msg.name} (${msg.email}). ${credNote}`,
      });
      loadAllAdminData();
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message || "Error accepting inquiry." });
    } finally {
      setBusyContactId(null);
    }
  };

  const requestRejectContact = (msg) => {
    if (!msg?.id) return;
    setConfirmRejectContact(msg);
  };

  const confirmAndRejectContact = async () => {
    const msg = confirmRejectContact;
    if (!msg?.id) return;
    setBusyContactId(msg.id);
    try {
      const res = await authService.authorizedFetch(`${contactConfig.apiEndpoint}/${encodeURIComponent(String(msg.id))}/reject`, {
        method: "POST",
      });
      const data = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(data, "Failed to remove inquiry.", res.status));
      }
      setContacts((prev) => prev.filter((c) => c.id !== msg.id));
      setConfirmRejectContact(null);
      setBanner({
        show: true,
        variant: "info",
        message: `Removed inquiry from ${msg.name} (${msg.email}) and dispatched a polite rejection email.`,
      });
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message || "Error removing inquiry." });
    } finally {
      setBusyContactId(null);
    }
  };

  const toggleUserRoleDraft = (userId, roleName) => {
    setUserAccessDrafts((prev) => {
      const current = prev[userId] || { roles: ["CLIENT"], assetAccess: [] };
      const hasRole = current.roles.includes(roleName);
      const nextRoles = hasRole
        ? current.roles.filter((r) => r !== roleName)
        : [...current.roles, roleName];
      const safeRoles = nextRoles.length > 0 ? nextRoles : [roleName];

      // Auto-add or remove the corresponding default API assetAccess set when toggling a role
      const roleAssets =
        roleName === "ADMIN"
          ? ADMIN_ASSET_CATALOG.map((a) => a.key)
          : CLIENT_ASSET_CATALOG.map((a) => a.key);
      const nextAssets = hasRole
        ? current.assetAccess.filter((a) => !roleAssets.includes(a))
        : Array.from(new Set([...current.assetAccess, ...roleAssets]));

      return {
        ...prev,
        [userId]: { roles: safeRoles, assetAccess: nextAssets },
      };
    });
  };

  const toggleUserAssetDraft = (userId, assetKey) => {
    setUserAccessDrafts((prev) => {
      const current = prev[userId] || { roles: ["CLIENT"], assetAccess: [] };
      const exists = current.assetAccess.includes(assetKey);
      const nextAssets = exists
        ? current.assetAccess.filter((a) => a !== assetKey)
        : [...current.assetAccess, assetKey];
      return {
        ...prev,
        [userId]: { ...current, assetAccess: nextAssets },
      };
    });
  };

  const handleSaveUserAccess = async (user) => {
    const draft = userAccessDrafts[user.id];
    if (!draft) return;
    setBusyUserId(user.id);
    try {
      const updated = await authService.updateUserAccess(user.id, draft.roles, draft.assetAccess);
      const cleanRoles = (updated.roles || []).map((r) => (r === "ADMIN" ? "Admin" : "User")).join(", ") || "User";
      setBanner({
        show: true,
        variant: "success",
        message: `Updated access for ${updated.email}: Role [${cleanRoles}].`,
      });
      await loadAllAdminData();
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message });
    } finally {
      setBusyUserId(null);
    }
  };

  const requestDeleteUser = (user) => {
    if (!user?.id) return;
    setDeleteUserReason("");
    setDeleteUserError("");
    setConfirmDeleteUser(user);
  };

  const confirmAndDeleteUser = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    const user = confirmDeleteUser;
    if (!user?.id) return;
    setDeleteUserError("");
    const reasonCheck = validateMessageBody(deleteUserReason, "Reason", {
      required: false,
      min: 0,
      max: 500,
    });
    if (!reasonCheck.valid) {
      setDeleteUserError(reasonCheck.error);
      return;
    }

    setBusyUserId(user.id);
    try {
      const res = await authService.deleteUserByAdmin(user.id, reasonCheck.value);
      setConfirmDeleteUser(null);
      setDeleteUserReason("");
      setBanner({
        show: true,
        variant: "info",
        message:
          res.message ||
          `Deleted user ${user.email}, purged all associated website data, and archived account record.`,
      });
      await loadAllAdminData();
    } catch (err) {
      setDeleteUserError(err.message || "Failed to delete user.");
    } finally {
      setBusyUserId(null);
    }
  };

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      if (filterSource && (t.appSource || "").toLowerCase() !== filterSource.toLowerCase()) return false;
      if (filterStatus && (t.status || "").toLowerCase() !== filterStatus.toLowerCase()) return false;
      if (filterHighlightedOnly && !t.highlighted) return false;
      if (q) {
        const hay = `${t.ticketCode || ""} ${t.title || ""} ${t.userEmail || ""} ${t.userName || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tickets, filterSource, filterStatus, filterHighlightedOnly, searchQuery]);

  const maxDailyCount = useMemo(() => {
    const days = dashboard?.breakdowns?.last7Days || [];
    return Math.max(1, ...days.map((d) => Number(d.count || 0)));
  }, [dashboard]);

  // =========================================================================
  // ADMIN LOGIN GATE (When unauthenticated or signed in as regular USER)
  // =========================================================================
  if (!session.isAuthenticated || !session.isAdmin) {
    return (
      <HelmetProvider>
        <Container className="admin-portal-container py-5 mt-5">
          <Helmet>
            <title>{`Admin Login | ${meta.title}`}</title>
          </Helmet>

          <Row className="justify-content-center">
            <Col md={7} lg={5}>
              <div className="admin-login-card p-4 p-md-5 rounded-4">
                <div className="admin-login-badge mb-3">
                  <FiShield size={16} /> ADMINISTRATOR ACCESS PORTAL
                </div>
                <h2 className="fw-bold mb-2">Login as Administrator</h2>
                <p className="text-muted small mb-4">
                  Sign in with an authorized Administrator account to access ecosystem analytics, application dashboards, user directory, access details, and Top Issue ticket highlighting.
                </p>

                {session.isAuthenticated && !session.isAdmin && (
                  <Alert variant="warning" className="small">
                    Currently signed in as standard user <strong>{session.user?.email}</strong> (User). Please sign in with an Administrator account below.
                  </Alert>
                )}

                {loginError && (
                  <Alert variant="danger" className="small">
                    {loginError}
                  </Alert>
                )}

                <form onSubmit={handleAdminLogin} className="d-flex flex-column gap-3">
                  <div style={{ position: "absolute", left: "-9999px", opacity: 0 }} aria-hidden="true">
                    <input
                      type="text"
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={loginHoneypot}
                      onChange={(e) => setLoginHoneypot(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-email" className="form-label small fw-semibold">
                      Administrator Email
                    </label>
                    <input
                      id="admin-email"
                      type="email"
                      className="form-control"
                      placeholder="admin@domain.com"
                      autoComplete="username"
                      maxLength={254}
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="admin-password" className="form-label small fw-semibold">
                      Password
                    </label>
                    <input
                      id="admin-password"
                      type="password"
                      className="form-control"
                      placeholder="Enter administrator password"
                      autoComplete="current-password"
                      maxLength={128}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                    />
                  </div>

                  <Button type="submit" variant="primary" className="w-100 py-2 fw-semibold" disabled={loginSubmitting}>
                    {loginSubmitting ? (
                      <Spinner animation="border" size="sm" className="me-2" />
                    ) : (
                      <FiLock className="me-2" />
                    )}
                    {loginSubmitting ? "Verifying Administrator Credentials…" : "Login as Admin"}
                  </Button>
                </form>

                <div className="admin-login-meta mt-4 pt-3 border-top small text-muted">
                  <div className="mb-1">Administrator sign-in only — admin registration is disabled.</div>
                  <div>Authorized administrator access only.</div>
                </div>
              </div>
            </Col>
          </Row>
        </Container>
      </HelmetProvider>
    );
  }

  // =========================================================================
  // AUTHENTICATED ADMIN CONSOLE
  // =========================================================================
  const summary = dashboard?.summary || {};
  const breakdowns = dashboard?.breakdowns || {};
  const systemHealth = dashboard?.systemHealth || {};
  const accessDetails = dashboard?.accessDetails || {};
  const applications = dashboard?.applications || [];

  return (
    <HelmetProvider>
      <Container fluid className="admin-portal-container px-3 px-md-5 py-5 mt-4">
        <Helmet>
          <title>{`Admin Command Center | ${meta.title}`}</title>
        </Helmet>

        {/* Top Header */}
        <div className="admin-topbar d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
          <div>
            <div className="admin-login-badge mb-2">
              <FiShield size={14} /> ADMINISTRATOR COMMAND CENTER
            </div>
            <h1 className="h2 fw-bold mb-1">Ecosystem Dashboard &amp; Analytics</h1>
            <p className="text-muted small mb-0">
              Signed in as <strong>{session.user?.name}</strong> ({session.user?.email}) · Role:{" "}
              <Badge bg="success">Admin</Badge>
            </p>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <Button variant="outline-primary" size="sm" onClick={loadAllAdminData} disabled={loading}>
              {loading ? (
                <Spinner animation="border" size="sm" className="me-1" />
              ) : (
                <FiRefreshCw className="me-1" />
              )}
              {loading ? "Syncing…" : "Refresh All"}
            </Button>
            <Button variant="outline-danger" size="sm" onClick={handleLogout}>
              <FiLogOut className="me-1" /> Sign Out
            </Button>
          </div>
        </div>

        {banner.show && (
          <Alert
            variant={banner.variant}
            dismissible
            onClose={() => setBanner({ ...banner, show: false })}
            className="mb-4"
          >
            {banner.message}
          </Alert>
        )}

        {/* Section Tabs (Admin Menus gated by per-API assetAccess) */}
        <div className="admin-tabs-bar mb-3">
          {session.hasAssetAccess("asset:admin:dashboard") && (
            <button
              type="button"
              className={`admin-tab-btn ${activeTab === "overview" ? "active" : ""}`}
              onClick={() => setActiveTab("overview")}
            >
              <FiBarChart2 /> Overview &amp; Analytics
            </button>
          )}
          {session.hasAssetAccess("asset:tickets:admin") && (
            <button
              type="button"
              className={`admin-tab-btn ${activeTab === "tickets" ? "active" : ""}`}
              onClick={() => setActiveTab("tickets")}
            >
              <FiLayers /> All Tickets &amp; Highlights
              <span className="admin-tab-count">{tickets.length}</span>
            </button>
          )}
          {session.hasAssetAccess("asset:admin:users") && (
            <button
              type="button"
              className={`admin-tab-btn ${activeTab === "access" ? "active" : ""}`}
              onClick={() => setActiveTab("access")}
            >
              <FiKey /> Access Details &amp; Users
              <span className="admin-tab-count">{authOverview?.totalUsers ?? "—"}</span>
            </button>
          )}
          {session.hasAssetAccess("asset:contacts:admin") && (
            <button
              type="button"
              className={`admin-tab-btn ${activeTab === "contacts" ? "active" : ""}`}
              onClick={() => setActiveTab("contacts")}
            >
              <FiMail /> Contact Inquiries
              <span className="admin-tab-count">{contacts.length}</span>
            </button>
          )}
          {session.hasAssetAccess("asset:chat:admin") && (
            <button
              type="button"
              className={`admin-tab-btn ${activeTab === "chat" ? "active" : ""}`}
              onClick={() => setActiveTab("chat")}
            >
              <FiMessageCircle /> Direct Chat
            </button>
          )}
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === "grievances" ? "active" : ""}`}
            onClick={() => setActiveTab("grievances")}
          >
            <FiFileText /> Grievances
            <span className="admin-tab-count">{grievances.length}</span>
          </button>
        </div>

        {/* Client Quick Menus (Visible whenever Admin ALSO holds Client permissions) */}
        {session.hasClientAccess && (
          <div className="d-flex align-items-center flex-wrap gap-2 mb-4 p-2 px-3 rounded-3 border border-info-subtle bg-info bg-opacity-10">
            <span className="small fw-semibold text-info me-1">Client Menus (Dual Access Active):</span>
            {session.hasAssetAccess("asset:tickets:client") && (
              <Link to="/contact?tab=registry" className="btn btn-sm btn-outline-info py-0 px-2">
                My Tickets &amp; Status
              </Link>
            )}
            {session.hasAssetAccess("asset:chat:client") && (
              <Link to="/chat" className="btn btn-sm btn-outline-info py-0 px-2">
                Client Direct Chat
              </Link>
            )}
            <Link to="/products" className="btn btn-sm btn-outline-info py-0 px-2">
              Products &amp; Issues
            </Link>
          </div>
        )}

        {/* ============================================================
            TAB 1: OVERVIEW & ANALYTICS
        ============================================================ */}
        {activeTab === "overview" && (
          <>
            {/* KPI Row */}
            <Row className="g-3 mb-4">
              <Col sm={6} lg={3}>
                <div className="admin-kpi-card">
                  <div className="kpi-label">Total Tickets</div>
                  <div className="kpi-value">{summary.totalTickets ?? tickets.length}</div>
                  <div className="kpi-sub">
                    {summary.openTickets ?? 0} Open · {summary.inProgressTickets ?? 0} In Progress
                  </div>
                </div>
              </Col>
              <Col sm={6} lg={3}>
                <div className="admin-kpi-card accent-amber">
                  <div className="kpi-label">Highlighted (Top Issues / Noted)</div>
                  <div className="kpi-value">{summary.highlightedTickets ?? 0}</div>
                  <div className="kpi-sub">Visible publicly to all users</div>
                </div>
              </Col>
              <Col sm={6} lg={3}>
                <div className="admin-kpi-card accent-green">
                  <div className="kpi-label">Resolution Rate</div>
                  <div className="kpi-value">{summary.resolutionRate ?? 0}%</div>
                  <div className="kpi-sub">
                    {(summary.resolvedTickets ?? 0) + (summary.closedTickets ?? 0)} Resolved / Closed
                  </div>
                </div>
              </Col>
              <Col sm={6} lg={3}>
                <div className="admin-kpi-card accent-blue">
                  <div className="kpi-label">Registered Accounts</div>
                  <div className="kpi-value">{authOverview?.totalUsers ?? "—"}</div>
                  <div className="kpi-sub">
                    {authOverview?.adminCount ?? 0} Admins · {authOverview?.activeRefreshTokens ?? 0} Active Sessions
                  </div>
                </div>
              </Col>
            </Row>

            <Row className="g-4 mb-4">
              {/* 7-Day Activity Chart */}
              <Col lg={6}>
                <div className="admin-panel h-100">
                  <h5 className="admin-panel-title">
                    <FiActivity /> Ticket Volume (Last 7 Days)
                  </h5>
                  <div className="admin-bar-chart mt-3">
                    {(breakdowns.last7Days || []).map((day) => {
                      const pct = Math.round(((day.count || 0) / maxDailyCount) * 100);
                      return (
                        <div key={day.date} className="chart-col">
                          <div className="chart-count">{day.count}</div>
                          <div className="chart-track">
                            <div className="chart-fill" style={{ height: `${Math.max(8, pct)}%` }} />
                          </div>
                          <div className="chart-label">{day.date.slice(5)}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </Col>

              {/* Breakdowns by Source & Priority */}
              <Col lg={6}>
                <div className="admin-panel h-100">
                  <h5 className="admin-panel-title">
                    <FiBarChart2 /> Distribution by Application &amp; Priority
                  </h5>
                  <Row className="g-3 mt-1">
                    <Col sm={6}>
                      <div className="small fw-semibold text-muted mb-2">BY APPLICATION SOURCE</div>
                      {Object.entries(breakdowns.bySource || {}).length === 0 ? (
                        <div className="small text-muted">No tickets yet.</div>
                      ) : (
                        Object.entries(breakdowns.bySource || {}).map(([src, count]) => (
                          <div key={src} className="metric-bar-row">
                            <div className="d-flex justify-content-between small mb-1">
                              <span>{src}</span>
                              <strong>{count}</strong>
                            </div>
                            <div className="metric-track">
                              <div
                                className="metric-fill"
                                style={{
                                  width: `${summary.totalTickets ? Math.round((count / summary.totalTickets) * 100) : 0}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))
                      )}
                    </Col>
                    <Col sm={6}>
                      <div className="small fw-semibold text-muted mb-2">BY PRIORITY</div>
                      {Object.entries(breakdowns.byPriority || {}).map(([prio, count]) => (
                        <div key={prio} className="metric-bar-row">
                          <div className="d-flex justify-content-between small mb-1">
                            <span>{prio}</span>
                            <strong>{count}</strong>
                          </div>
                          <div className="metric-track">
                            <div
                              className={`metric-fill prio-${prio.toLowerCase()}`}
                              style={{
                                width: `${summary.totalTickets ? Math.round((count / summary.totalTickets) * 100) : 0}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </Col>
                  </Row>
                </div>
              </Col>
            </Row>

            {/* Applications & Services Health */}
            <Row className="g-4">
              <Col lg={7}>
                <div className="admin-panel h-100">
                  <h5 className="admin-panel-title">
                    <FiServer /> Connected Applications &amp; Services
                  </h5>
                  <div className="app-cards-grid mt-3">
                    {applications.map((app) => (
                      <div key={app.name} className="app-status-card">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <strong>{app.name}</strong>
                          <Badge bg={app.status === "DOWN" ? "danger" : "success"}>{app.status}</Badge>
                        </div>
                        <div className="small text-muted mb-2">{app.type}</div>
                        <div className="small">
                          Tickets linked: <strong>{app.ticketCount}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Col>

              <Col lg={5}>
                <div className="admin-panel h-100">
                  <h5 className="admin-panel-title">
                    <FiMail /> Notification &amp; Service Health
                  </h5>
                  <div className="admin-kv-list mt-3">
                    <div className="kv-row">
                      <span>Data Store</span>
                      <Badge bg="success">Connected</Badge>
                    </div>
                    <div className="kv-row">
                      <span>Email Configured</span>
                      <Badge bg={systemHealth.emailConfigured ? "success" : "warning"}>
                        {systemHealth.emailConfigured ? "ACTIVE" : "NOT CONFIGURED"}
                      </Badge>
                    </div>
                    <div className="kv-row">
                      <span>Notification Target</span>
                      <code>{systemHealth.notificationTarget || contactConfig.YOUR_EMAIL}</code>
                    </div>
                    <div className="kv-row">
                      <span>Account Sync</span>
                      <Badge bg={systemHealth.peerHealth?.status === "UP" ? "success" : "secondary"}>
                        {systemHealth.peerHealth?.status || "ACTIVE"}
                      </Badge>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-top">
                    <Button
                      variant="outline-primary"
                      size="sm"
                      onClick={handleSendTestEmail}
                      disabled={sendingTestEmail}
                    >
                      {sendingTestEmail ? (
                        <Spinner animation="border" size="sm" className="me-1" />
                      ) : (
                        <FiSend className="me-1" />
                      )}
                      {sendingTestEmail ? "Sending Test Email…" : "Send Test Notification Email"}
                    </Button>
                  </div>
                </div>
              </Col>
            </Row>
          </>
        )}

        {/* ============================================================
            TAB 2: ALL TICKETS + HIGHLIGHT CONTROLS
        ============================================================ */}
        {activeTab === "tickets" && (
          <div className="admin-panel">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <div>
                <h5 className="admin-panel-title mb-1">
                  <FiLayers /> All Application Tickets &amp; Highlight Manager
                </h5>
                <p className="text-muted small mb-0">
                  Mark any ticket as <strong>TOP ISSUE</strong> or <strong>TOP NOTED</strong> to publish it prominently for all users across the Portfolio and Go-Seek.
                </p>
              </div>
              <Badge bg="secondary">{filteredTickets.length} shown</Badge>
            </div>

            <div className="row g-2 mb-4">
              <div className="col-md-3">
                <select
                  className="form-select form-select-sm"
                  value={filterSource}
                  onChange={(e) => setFilterSource(e.target.value)}
                >
                  <option value="">All Sources</option>
                  <option value="Go-Seek">Go-Seek</option>
                  <option value="Portfolio">Portfolio</option>
                </select>
              </div>
              <div className="col-md-3">
                <select
                  className="form-select form-select-sm"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="">All Statuses</option>
                  <option value="OPEN">OPEN</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="RESOLVED">RESOLVED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </div>
              <div className="col-md-4">
                <input
                  type="search"
                  className="form-control form-control-sm"
                  placeholder="Search ticket code, title, or reporter email…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="col-md-2 d-flex align-items-center">
                <label className="form-check-label small d-flex align-items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="form-check-input mt-0"
                    checked={filterHighlightedOnly}
                    onChange={(e) => setFilterHighlightedOnly(e.target.checked)}
                  />
                  Highlighted only
                </label>
              </div>
            </div>

            {filteredTickets.length === 0 ? (
              <div className="text-center py-5 text-muted">No tickets match the selected filters.</div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {filteredTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className={`admin-ticket-item ${ticket.highlighted ? "is-highlighted" : ""}`}
                  >
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <code className="admin-code-pill">{ticket.ticketCode}</code>
                        <Badge bg="secondary">{ticket.appSource || "Go-Seek"}</Badge>
                        <Badge bg={ticket.priority === "CRITICAL" || ticket.priority === "HIGH" ? "danger" : "info"}>
                          {ticket.priority || "MEDIUM"}
                        </Badge>
                        {ticket.highlighted && (
                          <Badge bg={ticket.highlightLabel === "TOP_NOTED" ? "info" : "warning"} text="dark">
                            {ticket.highlightLabel === "TOP_NOTED" ? "★ TOP NOTED" : "★ TOP ISSUE"}
                          </Badge>
                        )}
                        {ticket.resolvedVersion && (
                          <Badge bg="success">Resolved in {ticket.resolvedVersion}</Badge>
                        )}
                      </div>
                      <Badge bg={ticket.status === "RESOLVED" || ticket.status === "CLOSED" ? "success" : "primary"}>
                        {ticket.status || "OPEN"}
                      </Badge>
                    </div>

                    <h6 className="fw-bold mb-1">{ticket.title}</h6>
                    <p className="small text-muted mb-2">{ticket.description}</p>

                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 pt-2 border-top">
                      <div className="small text-muted">
                        <strong>{ticket.userName || "Reporter"}</strong> ({ticket.userEmail}) ·{" "}
                        <FiClock size={12} /> {formatTimestamp(ticket.createdAt)}
                      </div>

                      <div className="d-flex flex-wrap align-items-center gap-2">
                        {/* Highlight Controls */}
                        <select
                          className="form-select form-select-sm"
                          style={{ width: "auto" }}
                          value={highlightLabelDrafts[ticket.id] || ticket.highlightLabel || "TOP_ISSUE"}
                          onChange={(e) => {
                            const val = e.target.value;
                            setHighlightLabelDrafts((prev) => ({ ...prev, [ticket.id]: val }));
                            if (ticket.highlighted) {
                              handleToggleHighlight(ticket, true, val);
                            }
                          }}
                          aria-label={`Highlight label for ${ticket.ticketCode}`}
                        >
                          <option value="TOP_ISSUE">Top Issue</option>
                          <option value="TOP_NOTED">Top Noted</option>
                        </select>

                        <Button
                          size="sm"
                          variant={ticket.highlighted ? "warning" : "outline-warning"}
                          disabled={busyTicketId === ticket.id}
                          onClick={() => handleToggleHighlight(ticket, !ticket.highlighted)}
                        >
                          {busyTicketId === ticket.id ? (
                            <Spinner animation="border" size="sm" className="me-1" />
                          ) : (
                            <FiStar className="me-1" />
                          )}
                          {ticket.highlighted ? "Unhighlight" : "Highlight for All Users"}
                        </Button>

                        {/* Status & Resolved Version Controls */}
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          style={{ width: "120px" }}
                          placeholder="Resolved ver"
                          maxLength={40}
                          value={versionDrafts[ticket.id] ?? ticket.resolvedVersion ?? ""}
                          onChange={(e) =>
                            setVersionDrafts((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                          }
                          aria-label={`Resolved version for ${ticket.ticketCode}`}
                        />
                        <select
                          className="form-select form-select-sm"
                          style={{ width: "auto" }}
                          value={statusDrafts[ticket.id] || ticket.status || "OPEN"}
                          onChange={(e) =>
                            setStatusDrafts((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                          }
                          aria-label={`Status for ${ticket.ticketCode}`}
                        >
                          <option value="OPEN">OPEN</option>
                          <option value="IN_PROGRESS">IN_PROGRESS</option>
                          <option value="RESOLVED">RESOLVED</option>
                          <option value="CLOSED">CLOSED</option>
                        </select>
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={
                            busyTicketId === ticket.id ||
                            ((statusDrafts[ticket.id] || ticket.status) === ticket.status &&
                              (versionDrafts[ticket.id] ?? ticket.resolvedVersion ?? "") ===
                                (ticket.resolvedVersion ?? ""))
                          }
                          onClick={() => handleUpdateStatus(ticket.id)}
                        >
                          {busyTicketId === ticket.id && <Spinner animation="border" size="sm" className="me-1" />}
                          {busyTicketId === ticket.id ? "Saving…" : "Save Status"}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 3: ACCESS DETAILS & USERS DIRECTORY
        ============================================================ */}
        {activeTab === "access" && (
          <Row className="g-4">
            <Col lg={5}>
              <div className="admin-panel h-100">
                <h5 className="admin-panel-title">
                  <FiKey /> Administrator Access &amp; Session Details
                </h5>
                <div className="admin-kv-list mt-3">
                  <div className="kv-row">
                    <span>Signed-In Admin</span>
                    <strong>{session.user?.email}</strong>
                  </div>
                  <div className="kv-row">
                    <span>User ID</span>
                    <code>{session.user?.id ?? decodedClaims?.uid ?? "—"}</code>
                  </div>
                  <div className="kv-row">
                    <span>Role</span>
                    <Badge bg="success">Admin</Badge>
                  </div>
                  <div className="kv-row">
                    <span>Session Started</span>
                    <span>{decodedClaims?.iat ? formatTimestamp(decodedClaims.iat * 1000) : "—"}</span>
                  </div>
                  <div className="kv-row">
                    <span>Session Expires</span>
                    <span>{decodedClaims?.exp ? formatTimestamp(decodedClaims.exp * 1000) : "—"}</span>
                  </div>
                  <div className="kv-row">
                    <span>Configured Admins</span>
                    <code className="text-end">
                      {(accessDetails.configuredAdminEmails || authOverview?.configuredAdminEmails || []).join(", ") || "—"}
                    </code>
                  </div>
                </div>
              </div>
            </Col>

            <Col lg={7}>
              <div className="admin-panel h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="admin-panel-title mb-0">
                    <FiUsers /> Registered Users &amp; Role Management ({authOverview?.totalUsers ?? 0})
                  </h5>
                  <span className="small text-muted">
                    Locked accounts: <strong>{authOverview?.lockedAccountsCount ?? 0}</strong>
                  </span>
                </div>

                {!authOverview ? (
                  <div className="small text-muted py-4">
                    User directory is still loading. Click Refresh All to retry.
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {(authOverview.users || []).map((u) => {
                      const draft = userAccessDrafts[u.id] || {
                        roles: u.roles || [u.role || "CLIENT"],
                        assetAccess: u.assetAccess || u.permissions || [],
                      };
                      const isExpanded = expandedUserId === u.id;
                      return (
                        <div key={u.id || u.email} className="admin-ticket-item">
                          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                            <div>
                              <div className="d-flex align-items-center gap-2 flex-wrap">
                                <strong>{u.name}</strong> <code className="ms-1">#{u.id}</code>
                                <Badge bg={u.online ? "success" : "secondary"} className="fw-normal">
                                  {formatLastSeen(u.lastActiveAt, u.online)}
                                </Badge>
                              </div>
                              <div className="small text-muted">{u.email}</div>
                            </div>
                            <div className="d-flex align-items-center gap-2 flex-wrap">
                              <label className="form-check-label small d-inline-flex align-items-center gap-1">
                                <input
                                  type="checkbox"
                                  className="form-check-input mt-0"
                                  checked={draft.roles.includes("ADMIN")}
                                  onChange={() => toggleUserRoleDraft(u.id, "ADMIN")}
                                />
                                Admin
                              </label>
                              <label className="form-check-label small d-inline-flex align-items-center gap-1">
                                <input
                                  type="checkbox"
                                  className="form-check-input mt-0"
                                  checked={draft.roles.includes("CLIENT")}
                                  onChange={() => toggleUserRoleDraft(u.id, "CLIENT")}
                                />
                                User
                              </label>
                              <Button
                                size="sm"
                                variant="outline-secondary"
                                className="py-0 px-2"
                                onClick={() => setExpandedUserId(isExpanded ? null : u.id)}
                              >
                                {isExpanded ? "Hide Permissions" : "Permissions"}
                              </Button>
                              <Button
                                size="sm"
                                variant="primary"
                                className="py-0 px-2"
                                disabled={busyUserId === u.id}
                                onClick={() => handleSaveUserAccess(u)}
                              >
                                {busyUserId === u.id && <Spinner animation="border" size="sm" className="me-1" />}
                                {busyUserId === u.id ? "Saving…" : "Save Access"}
                              </Button>
                              {!(authOverview?.configuredAdminEmails || []).includes((u.email || "").toLowerCase()) &&
                                (u.email || "").toLowerCase() !== (session.user?.email || "").toLowerCase() && (
                                  <Button
                                    size="sm"
                                    variant="outline-danger"
                                    className="py-0 px-2"
                                    disabled={busyUserId === u.id}
                                    onClick={() => requestDeleteUser(u)}
                                    title={`Permanently delete ${u.email} and all associated data`}
                                  >
                                    {busyUserId === u.id ? (
                                      <Spinner animation="border" size="sm" className="me-1" />
                                    ) : (
                                      <FiTrash2 size={12} className="me-1" />
                                    )}
                                    Delete
                                  </Button>
                                )}
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="mt-2 pt-2 border-top">
                              <div className="small fw-semibold text-muted mb-1">ADMIN FEATURES</div>
                              <div className="d-flex flex-wrap gap-2 mb-2">
                                {ADMIN_ASSET_CATALOG.map((asset) => (
                                  <label key={asset.key} className="small d-inline-flex align-items-center gap-1">
                                    <input
                                      type="checkbox"
                                      className="form-check-input mt-0"
                                      checked={draft.assetAccess.includes(asset.key)}
                                      onChange={() => toggleUserAssetDraft(u.id, asset.key)}
                                    />
                                    <span>{asset.label}</span>
                                  </label>
                                ))}
                              </div>
                              <div className="small fw-semibold text-muted mb-1">USER FEATURES</div>
                              <div className="d-flex flex-wrap gap-2">
                                {CLIENT_ASSET_CATALOG.map((asset) => (
                                  <label key={asset.key} className="small d-inline-flex align-items-center gap-1">
                                    <input
                                      type="checkbox"
                                      className="form-check-input mt-0"
                                      checked={draft.assetAccess.includes(asset.key)}
                                      onChange={() => toggleUserAssetDraft(u.id, asset.key)}
                                    />
                                    <span>{asset.label}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {Array.isArray(authOverview?.deregisteredUsers) && authOverview.deregisteredUsers.length > 0 && (
                  <div className="mt-4 pt-3 border-top">
                    <h6 className="fw-bold mb-2">
                      Deregistered Users Archive ({authOverview.deregisteredUsersCount ?? authOverview.deregisteredUsers.length})
                    </h6>
                    <div className="d-flex flex-column gap-2">
                      {authOverview.deregisteredUsers.map((du) => (
                        <div key={du.id} className="admin-ticket-item py-2 px-3">
                          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                            <div>
                              <strong>{du.name}</strong> <code className="ms-1">orig #{du.originalUserId ?? "—"}</code>
                              <div className="small text-muted">{du.email}</div>
                            </div>
                            <div className="text-end small text-muted">
                              <div>Deregistered: {formatTimestamp(du.deregisteredAt)}</div>
                              {du.reason && <div>Reason: {du.reason}</div>}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Col>
          </Row>
        )}

        {/* ============================================================
            TAB 4: CONTACT INQUIRIES (ADD / REMOVE ACTIONS)
        ============================================================ */}
        {activeTab === "contacts" && (
          <div className="admin-panel">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div>
                <h5 className="admin-panel-title mb-1">
                  <FiMail /> Portfolio Contact Inquiries ({contacts.length})
                </h5>
                <p className="text-muted small mb-0">
                  <strong>Add</strong> accepts the proposal (creates an account &amp; emails credentials only if the user does not already exist) and opens a direct chat. <strong>Remove</strong> sends a polite rejection email and removes the inquiry.
                </p>
              </div>
            </div>
            {contacts.length === 0 ? (
              <div className="text-center py-4 text-muted">No contact inquiries recorded yet.</div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {contacts.map((msg) => {
                  const status = (msg.status || "PENDING").toUpperCase();
                  const isAccepted = status === "ACCEPTED";
                  return (
                    <div key={msg.id} className="admin-ticket-item">
                      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-1">
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <strong>{msg.subject || "Portfolio Inquiry"}</strong>
                          <Badge bg={isAccepted ? "success" : "warning"} text={isAccepted ? undefined : "dark"}>
                            {status}
                          </Badge>
                          {msg.userCreated && (
                            <Badge bg="info" text="dark">Account Provisioned</Badge>
                          )}
                        </div>
                        <span className="small text-muted">{formatTimestamp(msg.createdAt)}</span>
                      </div>
                      <div className="small text-muted mb-2">
                        From: <strong>{msg.name}</strong> ({msg.email})
                      </div>
                      <p className="small mb-3">{msg.message}</p>

                      <div className="d-flex flex-wrap align-items-center justify-content-end gap-2 pt-2 border-top">
                        {isAccepted && (
                          <Button
                            size="sm"
                            variant="outline-primary"
                            onClick={() => {
                              setChatTargetEmail(msg.email);
                              setActiveTab("chat");
                            }}
                          >
                            <FiMessageCircle className="me-1" /> Open Direct Chat
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant={isAccepted ? "outline-success" : "success"}
                          disabled={busyContactId === msg.id || isAccepted}
                          onClick={() => handleAcceptContact(msg)}
                        >
                          {busyContactId === msg.id ? (
                            <Spinner animation="border" size="sm" className="me-1" />
                          ) : (
                            <FiCheck className="me-1" />
                          )}
                          {busyContactId === msg.id
                            ? "Processing…"
                            : isAccepted
                            ? "Added / Accepted"
                            : "Add (Accept Proposal)"}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline-danger"
                          disabled={busyContactId === msg.id}
                          onClick={() => requestRejectContact(msg)}
                        >
                          {busyContactId === msg.id ? (
                            <Spinner animation="border" size="sm" className="me-1" />
                          ) : (
                            <FiTrash2 className="me-1" />
                          )}
                          Remove (Reject)
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 5: ENCRYPTED CHAT INBOX
        ============================================================ */}
        {activeTab === "chat" && (
          <EncryptedChatPanel embedded initialParticipantEmail={chatTargetEmail} />
        )}

        {/* ============================================================
            TAB 6: USER GRIEVANCES (REPLY, EMAIL & AUTO-CLOSE)
        ============================================================ */}
        {activeTab === "grievances" && (
          <div className="admin-panel">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div>
                <h5 className="admin-panel-title mb-1">
                  <FiFileText /> User Grievances ({grievances.length})
                </h5>
                <p className="text-muted small mb-0">
                  Reply to any open grievance below. Submitting your response automatically emails the user and marks the grievance as <strong>CLOSED</strong>.
                </p>
              </div>
              <Badge bg="secondary">
                {grievances.filter((g) => g.status !== "CLOSED").length} Open ·{" "}
                {grievances.filter((g) => g.status === "CLOSED").length} Closed
              </Badge>
            </div>

            {grievances.length === 0 ? (
              <div className="text-center py-4 text-muted">No user grievances have been filed yet.</div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {grievances.map((g) => {
                  const isClosed = (g.status || "").toUpperCase() === "CLOSED";
                  return (
                    <div key={g.id} className="admin-ticket-item">
                      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-1">
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <code className="admin-code-pill">{g.grievanceCode}</code>
                          <Badge bg="secondary">{g.category || "General"}</Badge>
                          <Badge bg={isClosed ? "success" : "warning"} text={isClosed ? undefined : "dark"}>
                            {isClosed ? "CLOSED" : "OPEN"}
                          </Badge>
                        </div>
                        <span className="small text-muted">{formatTimestamp(g.createdAt)}</span>
                      </div>

                      <h6 className="fw-bold mb-1">{g.subject}</h6>
                      <div className="small text-muted mb-2">
                        Filed by: <strong>{g.userName}</strong> ({g.userEmail})
                      </div>
                      <p className="small mb-2">{g.description}</p>
                      {(g.locationInfo || g.ipDetails || g.systemDetails) && (
                        <div className="p-2 px-3 rounded-3 border mb-3 small text-muted">
                          {g.locationInfo && (
                            <div>
                              <strong>Location:</strong> {g.locationInfo}
                            </div>
                          )}
                          {g.ipDetails && (
                            <div>
                              <strong>IP Details:</strong> {g.ipDetails}
                            </div>
                          )}
                          {g.systemDetails && (
                            <div className="text-break">
                              <strong>System Details:</strong> {g.systemDetails}
                            </div>
                          )}
                        </div>
                      )}

                      {isClosed ? (
                        <div className="p-3 rounded-3 border border-success-subtle bg-success bg-opacity-10 small">
                          <div className="fw-semibold mb-1">
                            Admin Response Sent via Email &amp; Closed ({formatTimestamp(g.repliedAt)})
                          </div>
                          <div>{g.adminReply}</div>
                        </div>
                      ) : (
                        <div className="pt-2 border-top">
                          <label className="form-label small fw-semibold mb-1">
                            Administrator Reply (will be emailed to {g.userEmail} &amp; close grievance)
                          </label>
                          <textarea
                            className="form-control form-control-sm mb-2"
                            rows="3"
                            maxLength={3000}
                            placeholder="Write your official resolution response..."
                            value={grievanceReplyDrafts[g.id] || ""}
                            onChange={(e) =>
                              setGrievanceReplyDrafts((prev) => ({ ...prev, [g.id]: e.target.value }))
                            }
                            disabled={busyGrievanceId === g.id}
                          />
                          <div className="d-flex justify-content-end">
                            <Button
                              size="sm"
                              variant="primary"
                              disabled={busyGrievanceId === g.id || !(grievanceReplyDrafts[g.id] || "").trim()}
                              onClick={() => handleReplyGrievance(g)}
                            >
                              {busyGrievanceId === g.id ? (
                                <Spinner animation="border" size="sm" className="me-1" />
                              ) : (
                                <FiSend className="me-1" />
                              )}
                              {busyGrievanceId === g.id
                                ? "Sending Email & Closing…"
                                : "Send Reply via Email & Close Grievance"}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Themed Reject Contact Inquiry Modal (Replaces window.confirm) */}
        <Modal
          show={Boolean(confirmRejectContact)}
          onHide={() => !busyContactId && setConfirmRejectContact(null)}
          backdrop={busyContactId ? "static" : true}
          keyboard={!busyContactId}
          centered
        >
          <Modal.Header closeButton={!busyContactId}>
            <Modal.Title className="fs-5 text-danger d-flex align-items-center gap-2">
              <FiTrash2 /> Reject &amp; Remove Inquiry
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p className="small mb-0">
              Send a polite rejection email to{" "}
              <strong>{confirmRejectContact?.email}</strong> ({confirmRejectContact?.name}) and remove this inquiry from your inbox?
            </p>
          </Modal.Body>
          <Modal.Footer>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmRejectContact(null)}
              disabled={Boolean(busyContactId)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={confirmAndRejectContact}
              disabled={Boolean(busyContactId)}
            >
              {busyContactId && <Spinner animation="border" size="sm" className="me-2" />}
              {busyContactId ? "Removing Inquiry…" : "Send Rejection & Remove"}
            </Button>
          </Modal.Footer>
        </Modal>

        {/* Themed Delete User Modal (Replaces window.confirm + window.prompt) */}
        <Modal
          show={Boolean(confirmDeleteUser)}
          onHide={() => !busyUserId && setConfirmDeleteUser(null)}
          backdrop={busyUserId ? "static" : true}
          keyboard={!busyUserId}
          centered
        >
          <Modal.Header closeButton={!busyUserId}>
            <Modal.Title className="fs-5 text-danger d-flex align-items-center gap-2">
              <FiTrash2 /> Permanently Delete User
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Alert variant="danger" className="small py-2">
              <strong>Permanent Action:</strong> Deleting{" "}
              <strong>
                {confirmDeleteUser?.name} ({confirmDeleteUser?.email})
              </strong>{" "}
              will purge all of their website data (chats, tickets, inquiries, grievances, and tasks), archive their deregistration record, and send a confirmation email.
            </Alert>
            {deleteUserError && (
              <Alert variant="warning" className="small py-2">
                {deleteUserError}
              </Alert>
            )}
            <form onSubmit={confirmAndDeleteUser}>
              <div className="mb-3">
                <label htmlFor="admin-delete-user-reason" className="form-label small text-muted">
                  Optional reason for deletion (max 500 characters)
                </label>
                <textarea
                  id="admin-delete-user-reason"
                  className="form-control form-control-sm"
                  rows="2"
                  maxLength={500}
                  placeholder="Optional administrative note…"
                  value={deleteUserReason}
                  onChange={(e) => setDeleteUserReason(e.target.value)}
                  disabled={Boolean(busyUserId)}
                />
              </div>
              <div className="d-flex justify-content-end gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setConfirmDeleteUser(null)}
                  disabled={Boolean(busyUserId)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="danger"
                  size="sm"
                  disabled={Boolean(busyUserId)}
                >
                  {busyUserId && <Spinner animation="border" size="sm" className="me-2" />}
                  {busyUserId ? "Deleting User & Data…" : "Permanently Delete User"}
                </Button>
              </div>
            </form>
          </Modal.Body>
        </Modal>
      </Container>
    </HelmetProvider>
  );
};

export default AdminDashboard;
