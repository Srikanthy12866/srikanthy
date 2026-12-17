import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Link, useParams, useSearchParams, useNavigate } from "react-router-dom";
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
  FiSearch,
  FiFilter,
  FiSliders,
  FiDownload,
  FiEye,
  FiEyeOff,
  FiArrowUp,
  FiArrowDown,
  FiChevronsLeft,
  FiChevronLeft,
  FiChevronRight,
  FiChevronsRight,
  FiHeart,
  FiCpu,
  FiGitBranch,
  FiX,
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
import { TurnstileWidget } from "../../components/TurnstileWidget";
import { PasswordField } from "../../components/PasswordField";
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

const AI_ACTIVE_STATUSES = [
  "PENDING",
  "UNDERSTANDING_TICKET",
  "CLONING_REPOS",
  "GENERATING_CHANGES",
  "PUSHING_BRANCH",
  "ANALYZING",
  "CODE_GENERATED",
  "TESTING",
  "MERGING",
  "DEPLOYING",
];

const ADMIN_SECTION_META = {
  overview: { title: "Overview & Analytics", subtitle: "Real-time ecosystem metrics, trends, and service status." },
  tickets: { title: "All Tickets & Highlights", subtitle: "Review, update statuses, and highlight top issues across applications." },
  users: { title: "User Management", subtitle: "Search, filter, export, and manage registered user roles and accounts." },
  contacts: { title: "Contact Inquiries", subtitle: "Review, accept, or reject incoming messages and collaboration inquiries." },
  chat: { title: "Direct Chat", subtitle: "Communicate directly with users." },
  grievances: { title: "Grievances", subtitle: "Review filed grievances and dispatch official email resolutions." },
  support: { title: "Software Support Payments", subtitle: "Review PhonePe, GitHub Sponsors, and Direct UPI support payments and receipts." },
  donations: { title: "Software Support Payments", subtitle: "Review PhonePe, GitHub Sponsors, and Direct UPI support payments and receipts." },
  ai: { title: "Autonomous AI Approvals", subtitle: "Inspect AI-generated branch fixes, test results, and approve or reject Medium/High-risk changes." },
};

export const AdminDashboard = () => {
  const { section } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(() => authService.getSession());
  const allowedTabs = ["overview", "tickets", "users", "contacts", "chat", "grievances", "support", "donations", "ai"];
  const routeSection = section || searchParams.get("tab") || "overview";
  const activeTab = allowedTabs.includes(routeSection) ? routeSection : "overview";

  const setActiveTab = useCallback((nextTab) => {
    navigate(nextTab === "overview" ? "/admin" : `/admin/${nextTab}`);
  }, [navigate]);

  // Admin Login & Password Reset State (with anti-bot honeypot, timing, Turnstile)
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginConfirmPassword, setLoginConfirmPassword] = useState("");
  const [loginHoneypot, setLoginHoneypot] = useState("");
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginSuccess, setLoginSuccess] = useState("");
  const [adminResetMode, setAdminResetMode] = useState(false);
  const [adminResetOtpStep, setAdminResetOtpStep] = useState(false);
  const [adminResetOtp, setAdminResetOtp] = useState("");
  const [adminResetInfo, setAdminResetInfo] = useState("");
  const [adminResetCooldown, setAdminResetCooldown] = useState(0);
  const [adminFormLoadedAt, setAdminFormLoadedAt] = useState(() => Date.now());
  const [adminTurnstileToken, setAdminTurnstileToken] = useState("");
  const [adminTurnstileResetKey, setAdminTurnstileResetKey] = useState(0);

  useEffect(() => {
    if (adminResetCooldown <= 0) return undefined;
    const t = setTimeout(() => setAdminResetCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [adminResetCooldown]);

  // Dashboard Data
  const [dashboard, setDashboard] = useState(null);
  const [authOverview, setAuthOverview] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [grievances, setGrievances] = useState([]);
  const [grievanceReplyDrafts, setGrievanceReplyDrafts] = useState({});
  const [busyGrievanceId, setBusyGrievanceId] = useState(null);
  const [donations, setDonations] = useState([]);
  const [donationNoteDrafts, setDonationNoteDrafts] = useState({});
  const [busyDonationId, setBusyDonationId] = useState(null);
  const [aiRuns, setAiRuns] = useState([]);
  const [aiHealth, setAiHealth] = useState(null);
  const [busyAiRunId, setBusyAiRunId] = useState(null);
  const [busyAiTicketId, setBusyAiTicketId] = useState(null);
  const [aiCommentDrafts, setAiCommentDrafts] = useState({});
  const [aiExtraInfoDrafts, setAiExtraInfoDrafts] = useState({});
  const [inspectedAiRun, setInspectedAiRun] = useState(null);
  const [inspectedAiDiff, setInspectedAiDiff] = useState(null);
  const [inspectedAiPatches, setInspectedAiPatches] = useState([]);
  const [inspectedAiTests, setInspectedAiTests] = useState([]);
  const [inspectedAiEvents, setInspectedAiEvents] = useState([]);
  const [loadingAiInspect, setLoadingAiInspect] = useState(false);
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
  const [busyUserAction, setBusyUserAction] = useState(null); // "save" | "reset" | "delete" | null
  const [confirmRejectContact, setConfirmRejectContact] = useState(null);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState(null);
  const [deleteUserReason, setDeleteUserReason] = useState("");
  const [deleteUserError, setDeleteUserError] = useState("");
  const [userAccessDrafts, setUserAccessDrafts] = useState({});
  const [expandedUserId, setExpandedUserId] = useState(null);
  const [userScope, setUserScope] = useState("ALL"); // ALL | ADMIN | USER | ONLINE | OFFLINE
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [showUserFilters, setShowUserFilters] = useState(false);
  const [userRoleFilter, setUserRoleFilter] = useState("ALL");
  const [userStatusFilter, setUserStatusFilter] = useState("ALL");
  const [userTableDensity, setUserTableDensity] = useState("standard"); // compact | standard | comfortable
  const [userSortField, setUserSortField] = useState("id"); // id | name | email | role
  const [userSortDir, setUserSortDir] = useState("desc"); // asc | desc
  const [userPage, setUserPage] = useState(1);
  const [userRowsPerPage, setUserRowsPerPage] = useState(5);
  const [chatTargetEmail, setChatTargetEmail] = useState("");
  const [sendingTestEmail, setSendingTestEmail] = useState(false);

  useEffect(() => {
    const unsub = authService.subscribe(setSession);
    authService.verifySession();
    return unsub;
  }, []);

  // Auto-dismiss transient notification banners after 5 seconds
  useEffect(() => {
    if (!banner.show) return undefined;
    const timer = setTimeout(() => {
      setBanner((prev) => ({ ...prev, show: false }));
    }, 5000);
    return () => clearTimeout(timer);
  }, [banner.show, banner.message]);

  const decodedClaims = useMemo(() => authService.decodeTokenClaims(), [session.token]);

  const refreshAuthOverviewSilent = useCallback(async () => {
    const current = authService.getSession();
    if (!current.isAuthenticated || !current.isAdmin) return;
    try {
      const authRes = await authService.authorizedFetch(contactConfig.adminAuthOverviewEndpoint, { method: "GET" });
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
    } catch {
      // Non-blocking silent refresh
    }
  }, []);

  const loadAllAdminData = useCallback(async (silent = false) => {
    const current = authService.getSession();
    if (!current.isAuthenticated || !current.isAdmin) return;

    if (!silent) {
      setLoading(true);
      setBanner({ show: false, variant: "info", message: "" });
    }
    try {
      const [dashRes, ticketsRes, contactsRes, authRes, grievancesRes, donationsRes, aiRunsRes, aiHealthRes] = await Promise.all([
        authService.authorizedFetch(contactConfig.adminDashboardEndpoint, { method: "GET" }),
        authService.authorizedFetch(contactConfig.adminTicketsEndpoint, { method: "GET" }),
        authService.authorizedFetch(contactConfig.apiEndpoint, { method: "GET" }),
        authService.authorizedFetch(contactConfig.adminAuthOverviewEndpoint, { method: "GET" }),
        authService.authorizedFetch(contactConfig.adminGrievancesEndpoint, { method: "GET" }),
        authService.authorizedFetch(`${contactConfig.supportEndpoint}/admin/all`, { method: "GET" }).catch(() => null),
        authService.authorizedFetch(`${contactConfig.adminAiEndpoint}/runs`, { method: "GET" }).catch(() => null),
        authService.authorizedFetch(`${contactConfig.adminAiEndpoint}/health`, { method: "GET" }).catch(() => null),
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
      if (donationsRes && donationsRes.ok) {
        const dList = await safeParseJson(donationsRes);
        setDonations(Array.isArray(dList) ? dList : Array.isArray(dList?.value) ? dList.value : []);
      }
      if (aiRunsRes && aiRunsRes.ok) {
        const runsList = await safeParseJson(aiRunsRes);
        setAiRuns(Array.isArray(runsList) ? runsList : Array.isArray(runsList?.value) ? runsList.value : []);
      }
      if (aiHealthRes && aiHealthRes.ok) {
        const healthData = await safeParseJson(aiHealthRes);
        setAiHealth(healthData);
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
    setLoginSuccess("");
    if (loginHoneypot.trim() !== "") {
      setLoginError("Automated request rejected.");
      return;
    }
    const emailCheck = validateEmail(loginEmail, "Administrator email");
    if (!emailCheck.valid) {
      setLoginError(emailCheck.error);
      return;
    }
    const botMeta = {
      formLoadedAt: adminFormLoadedAt,
      turnstileToken: adminTurnstileToken,
    };

    if (adminResetMode) {
      if (adminResetOtpStep) {
        if (!/^\d{6}$/.test(adminResetOtp.trim())) {
          setLoginError("Reset code must be a 6-digit number.");
          return;
        }
        const newPassCheck = validatePassword(loginPassword, {
          isRegister: true,
          confirmPassword: loginConfirmPassword,
        });
        if (!newPassCheck.valid) {
          setLoginError(newPassCheck.error);
          return;
        }
        setLoginSubmitting(true);
        try {
          const res = await authService.confirmPasswordReset(
            emailCheck.value,
            adminResetOtp.trim(),
            loginPassword,
            loginHoneypot,
            botMeta
          );
          setAdminResetMode(false);
          setAdminResetOtpStep(false);
          setAdminResetOtp("");
          setAdminResetInfo("");
          setLoginPassword("");
          setLoginConfirmPassword("");
          setLoginSuccess(res.message);
          setAdminTurnstileResetKey((k) => k + 1);
        } catch (err) {
          setLoginError(err.message || "Unable to reset password.");
        } finally {
          setLoginSubmitting(false);
        }
        return;
      }

      setLoginSubmitting(true);
      try {
        const res = await authService.requestPasswordReset(emailCheck.value, loginHoneypot, botMeta);
        setAdminResetOtpStep(true);
        setAdminResetOtp("");
        setLoginPassword("");
        setLoginConfirmPassword("");
        setAdminResetInfo(res.message);
        setAdminResetCooldown(res.resendAfterSeconds || 60);
        setAdminTurnstileResetKey((k) => k + 1);
      } catch (err) {
        setLoginError(err.message || "Unable to send password reset code.");
      } finally {
        setLoginSubmitting(false);
      }
      return;
    }

    const passCheck = validatePassword(loginPassword);
    if (!passCheck.valid) {
      setLoginError(passCheck.error);
      return;
    }

    setLoginSubmitting(true);
    try {
      await authService.loginAsAdmin(emailCheck.value, loginPassword, loginHoneypot, botMeta);
      setLoginPassword("");
      setBanner({
        show: true,
        variant: "success",
        message: "Signed in as Administrator. Full ecosystem access granted.",
      });
    } catch (err) {
      setLoginError(err.message || "Administrator authentication failed.");
      setAdminTurnstileResetKey((k) => k + 1);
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

  const handleProvideAiInfo = async (run) => {
    if (!run?.id || !run?.ticketId) return;
    const info = (aiExtraInfoDrafts[run.id] || "").trim();
    if (!info) {
      setBanner({ show: true, variant: "warning", message: "Please enter the requested information before re-running AI." });
      return;
    }
    setBusyAiRunId(run.id);
    try {
      const res = await authService.authorizedFetch(
        `${contactConfig.adminAiEndpoint}/tickets/${run.ticketId}/runs/${run.id}/retry?async=true`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ additionalInfo: info }),
        }
      );
      const created = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(created, "Failed to submit information to AI agent.", res.status));
      }
      setAiRuns((prev) => [created, ...prev.filter((r) => r.id !== created.id)]);
      setAiExtraInfoDrafts((prev) => ({ ...prev, [run.id]: "" }));
      setBanner({
        show: true,
        variant: "info",
        message: `Answers submitted! AI Run #${created.id} is now cloning repositories and implementing changes…`,
      });
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message || "Failed to provide info to AI." });
    } finally {
      setBusyAiRunId(null);
    }
  };

  const handleVerifyDonation = async (donation, approved) => {
    if (!donation?.id) return;
    setBusyDonationId(donation.id);
    try {
      const note = (donationNoteDrafts[donation.id] || "").trim();
      const res = await authService.authorizedFetch(
        `${contactConfig.supportEndpoint}/admin/${encodeURIComponent(String(donation.id))}/verify`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ approved, note }),
        }
      );
      const data = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(data, "Failed to update donation status.", res.status));
      }
      setDonations((prev) => prev.map((d) => (d.id === donation.id ? data : d)));
      setBanner({
        show: true,
        variant: approved ? "success" : "info",
        message: approved
          ? `Verified donation ${donation.donationCode} (₹${Number(donation.amountInr).toFixed(2)}) and emailed receipt to ${donation.donorEmail}.`
          : `Marked donation ${donation.donationCode} as Rejected.`,
      });
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message || "Error updating donation." });
    } finally {
      setBusyDonationId(null);
    }
  };

  const handleTriggerAiForTicket = async (ticket) => {
    if (!ticket?.id) return;
    if (ticket.status === "RESOLVED" || ticket.status === "CLOSED") {
      setBanner({
        show: true,
        variant: "warning",
        message: `Ticket ${ticket.ticketCode} is already ${ticket.status}. Reopen it to OPEN before running AI Fix again.`,
      });
      return;
    }
    setBusyAiTicketId(ticket.id);
    try {
      const res = await authService.authorizedFetch(
        `${contactConfig.adminAiEndpoint}/tickets/${encodeURIComponent(String(ticket.id))}/runs?async=true`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ticketCode: ticket.ticketCode,
            appSource: ticket.appSource,
            title: ticket.title,
            description: ticket.description,
            priority: ticket.priority,
            systemInfo: ticket.systemInfo,
            idempotencyKey: `manual-${ticket.id}-${Date.now()}`,
          }),
        }
      );
      const data = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(data, "Unable to run AI agent for ticket.", res.status));
      }
      setAiRuns((prev) => [data, ...prev.filter((r) => r.id !== data.id)]);
      setBanner({
        show: true,
        variant: "info",
        message: `AI Run #${data.id} started for ${ticket.ticketCode}. Tracking live status & activity logs…`,
      });
      setActiveTab("ai");
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message || "AI agent execution failed." });
    } finally {
      setBusyAiTicketId(null);
    }
  };

  const handleInspectAiRun = async (run) => {
    if (!run?.id || !run?.ticketId) return;
    setInspectedAiRun(run);
    setInspectedAiDiff(null);
    setInspectedAiPatches([]);
    setInspectedAiTests([]);
    setInspectedAiEvents([]);
    setLoadingAiInspect(true);
    try {
      const [patchesRes, diffRes, testsRes, eventsRes] = await Promise.all([
        authService.authorizedFetch(
          `${contactConfig.adminAiEndpoint}/tickets/${run.ticketId}/runs/${run.id}/patches`,
          { method: "GET" }
        ).catch(() => null),
        authService.authorizedFetch(
          `${contactConfig.adminAiEndpoint}/tickets/${run.ticketId}/runs/${run.id}/diff`,
          { method: "GET" }
        ).catch(() => null),
        authService.authorizedFetch(
          `${contactConfig.adminAiEndpoint}/tickets/${run.ticketId}/runs/${run.id}/tests`,
          { method: "GET" }
        ).catch(() => null),
        authService.authorizedFetch(
          `${contactConfig.adminAiEndpoint}/tickets/${run.ticketId}/runs/${run.id}/events`,
          { method: "GET" }
        ).catch(() => null),
      ]);
      if (patchesRes && patchesRes.ok) {
        const pList = await safeParseJson(patchesRes);
        setInspectedAiPatches(Array.isArray(pList) ? pList : []);
      }
      if (diffRes && diffRes.ok) {
        setInspectedAiDiff(await safeParseJson(diffRes));
      }
      if (testsRes && testsRes.ok) {
        const tList = await safeParseJson(testsRes);
        setInspectedAiTests(Array.isArray(tList) ? tList : []);
      }
      if (eventsRes && eventsRes.ok) {
        const eList = await safeParseJson(eventsRes);
        setInspectedAiEvents(Array.isArray(eList) ? eList : []);
      }
    } finally {
      setLoadingAiInspect(false);
    }
  };

  const activeAiRuns = useMemo(
    () => aiRuns.filter((r) => AI_ACTIVE_STATUSES.includes((r.status || "").toUpperCase())),
    [aiRuns]
  );

  useEffect(() => {
    if (!session?.isAdmin) return undefined;
    if (activeAiRuns.length === 0 && !inspectedAiRun && !busyAiTicketId) return undefined;
    const timer = setInterval(async () => {
      try {
        const runsRes = await authService.authorizedFetch(`${contactConfig.adminAiEndpoint}/runs`, {
          method: "GET",
        });
        if (runsRes && runsRes.ok) {
          const runsList = await safeParseJson(runsRes);
          if (Array.isArray(runsList)) {
            const hadActive = activeAiRuns.length > 0;
            const stillActive = runsList.some((r) =>
              AI_ACTIVE_STATUSES.includes((r.status || "").toUpperCase())
            );
            setAiRuns(runsList);
            if (inspectedAiRun) {
              const updated = runsList.find((r) => r.id === inspectedAiRun.id);
              if (updated) setInspectedAiRun(updated);
            }
            if (hadActive && !stillActive) {
              const tRes = await authService.authorizedFetch(contactConfig.adminTicketsEndpoint, { method: "GET" });
              if (tRes && tRes.ok) {
                const tList = await safeParseJson(tRes);
                if (Array.isArray(tList)) setTickets(tList);
              }
            }
          }
        }
        if (inspectedAiRun?.id && inspectedAiRun?.ticketId) {
          const [evRes, pRes, trRes] = await Promise.all([
            authService.authorizedFetch(
              `${contactConfig.adminAiEndpoint}/tickets/${inspectedAiRun.ticketId}/runs/${inspectedAiRun.id}/events`,
              { method: "GET" }
            ).catch(() => null),
            authService.authorizedFetch(
              `${contactConfig.adminAiEndpoint}/tickets/${inspectedAiRun.ticketId}/runs/${inspectedAiRun.id}/patches`,
              { method: "GET" }
            ).catch(() => null),
            authService.authorizedFetch(
              `${contactConfig.adminAiEndpoint}/tickets/${inspectedAiRun.ticketId}/runs/${inspectedAiRun.id}/tests`,
              { method: "GET" }
            ).catch(() => null),
          ]);
          if (evRes && evRes.ok) {
            const evList = await safeParseJson(evRes);
            if (Array.isArray(evList)) setInspectedAiEvents(evList);
          }
          if (pRes && pRes.ok) {
            const pList = await safeParseJson(pRes);
            if (Array.isArray(pList)) setInspectedAiPatches(pList);
          }
          if (trRes && trRes.ok) {
            const tList = await safeParseJson(trRes);
            if (Array.isArray(tList)) setInspectedAiTests(tList);
          }
        }
      } catch {
        // Non-blocking poll
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [session?.isAdmin, activeAiRuns.length, inspectedAiRun, busyAiTicketId]);

  const handleAiDecision = async (run, action) => {
    if (!run?.id || !run?.ticketId) return;
    setBusyAiRunId(run.id);
    try {
      const comment = (aiCommentDrafts[run.id] || "").trim();
      const res = await authService.authorizedFetch(
        `${contactConfig.adminAiEndpoint}/tickets/${run.ticketId}/runs/${run.id}/${action}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reviewerEmail: session?.user?.email || "srikanthy12866@gmail.com",
            comment: comment || `Admin ${action} action from Admin Panel`,
          }),
        }
      );
      const updated = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(updated, `Failed to ${action} AI run.`, res.status));
      }
      if (action === "retry") {
        setAiRuns((prev) => [updated, ...prev.filter((r) => r.id !== updated.id)]);
      } else {
        setAiRuns((prev) => prev.map((r) => (r.id === run.id ? updated : r)));
      }
      if (inspectedAiRun?.id === run.id || inspectedAiRun?.id === updated.id) setInspectedAiRun(updated);
      setBanner({
        show: true,
        variant: action === "reject" ? "warning" : "success",
        message: `AI Run #${run.id} (${run.ticketCode || `#${run.ticketId}`}) updated to ${updated.status}.`,
      });
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message || `Failed to ${action} AI run.` });
    } finally {
      setBusyAiRunId(null);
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
    setBusyUserAction("save");
    try {
      const updated = await authService.updateUserAccess(user.id, draft.roles, draft.assetAccess);
      const cleanRoles = (updated.roles || []).map((r) => (r === "ADMIN" ? "Admin" : "User")).join(", ") || "User";
      setAuthOverview((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          users: (prev.users || []).map((item) =>
            item.id === user.id ? { ...item, ...updated } : item
          ),
        };
      });
      setBanner({
        show: true,
        variant: "success",
        message: `Updated access for ${updated.email}: Role [${cleanRoles}].`,
      });
      refreshAuthOverviewSilent();
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message });
    } finally {
      setBusyUserId(null);
      setBusyUserAction(null);
    }
  };

  const handleResetUserPasswordByAdmin = async (user) => {
    if (!user?.id) return;
    setBusyUserId(user.id);
    setBusyUserAction("reset");
    try {
      const res = await authService.resetUserPasswordByAdmin(user.id);
      setBanner({
        show: true,
        variant: "success",
        message:
          res.message ||
          `Password reset for ${user.email}. A temporary password has been emailed to the user.`,
      });
    } catch (err) {
      setBanner({
        show: true,
        variant: "danger",
        message: err.message || "Failed to reset user password.",
      });
    } finally {
      setBusyUserId(null);
      setBusyUserAction(null);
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
    setBusyUserAction("delete");
    try {
      const res = await authService.deleteUserByAdmin(user.id, reasonCheck.value);
      setConfirmDeleteUser(null);
      setDeleteUserReason("");
      if (expandedUserId === user.id) {
        setExpandedUserId(null);
      }
      setAuthOverview((prev) => {
        if (!prev) return prev;
        const nextUsers = (prev.users || []).filter((item) => item.id !== user.id);
        return {
          ...prev,
          totalUsers: Math.max(0, (prev.totalUsers ?? nextUsers.length + 1) - 1),
          users: nextUsers,
        };
      });
      setUserAccessDrafts((prev) => {
        const copy = { ...prev };
        delete copy[user.id];
        return copy;
      });
      setBanner({
        show: true,
        variant: "info",
        message:
          res.message ||
          `Deleted user ${user.email}, purged all associated website data, and archived account record.`,
      });
      refreshAuthOverviewSilent();
    } catch (err) {
      setDeleteUserError(err.message || "Failed to delete user.");
    } finally {
      setBusyUserId(null);
      setBusyUserAction(null);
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

  const filteredUsers = useMemo(() => {
    const rawList = Array.isArray(authOverview?.users) ? authOverview.users : [];
    const q = userSearchQuery.trim().toLowerCase();

    const matches = rawList.filter((u) => {
      const roles = Array.isArray(u.roles) ? u.roles : [u.role || "CLIENT"];
      const isUserAdmin = roles.includes("ADMIN") || String(u.role || "").toUpperCase() === "ADMIN";
      const isOnline = Boolean(u.online);

      if (userScope === "ADMIN" && !isUserAdmin) return false;
      if (userScope === "USER" && isUserAdmin) return false;
      if (userScope === "ONLINE" && !isOnline) return false;
      if (userScope === "OFFLINE" && isOnline) return false;

      if (userRoleFilter === "ADMIN" && !isUserAdmin) return false;
      if (userRoleFilter === "USER" && isUserAdmin) return false;
      if (userStatusFilter === "ONLINE" && !isOnline) return false;
      if (userStatusFilter === "OFFLINE" && isOnline) return false;

      if (q) {
        const hay = `${u.id ?? ""} #${u.id ?? ""} ${u.name || ""} ${u.email || ""} ${isUserAdmin ? "admin" : "user"}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...matches].sort((a, b) => {
      let cmp = 0;
      if (userSortField === "id") {
        cmp = Number(a.id || 0) - Number(b.id || 0);
      } else if (userSortField === "name") {
        cmp = String(a.name || "").localeCompare(String(b.name || ""));
      } else if (userSortField === "email") {
        cmp = String(a.email || "").localeCompare(String(b.email || ""));
      } else if (userSortField === "role") {
        const ra = (Array.isArray(a.roles) && a.roles.includes("ADMIN")) || String(a.role || "").toUpperCase() === "ADMIN" ? "Admin" : "User";
        const rb = (Array.isArray(b.roles) && b.roles.includes("ADMIN")) || String(b.role || "").toUpperCase() === "ADMIN" ? "Admin" : "User";
        cmp = ra.localeCompare(rb);
      }
      return userSortDir === "asc" ? cmp : -cmp;
    });

    return sorted;
  }, [authOverview, userScope, userSearchQuery, userRoleFilter, userStatusFilter, userSortField, userSortDir]);

  const totalUserPages = Math.max(1, Math.ceil(filteredUsers.length / userRowsPerPage));
  const safeUserPage = Math.min(userPage, totalUserPages);
  const paginatedUsers = useMemo(() => {
    const start = (safeUserPage - 1) * userRowsPerPage;
    return filteredUsers.slice(start, start + userRowsPerPage);
  }, [filteredUsers, safeUserPage, userRowsPerPage]);

  const toggleUserSort = (field) => {
    if (userSortField === field) {
      setUserSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setUserSortField(field);
      setUserSortDir("asc");
    }
    setUserPage(1);
  };

  const cycleUserTableDensity = () => {
    setUserTableDensity((prev) => (prev === "standard" ? "compact" : prev === "compact" ? "comfortable" : "standard"));
  };

  const exportFilteredUsersCsv = () => {
    const escapeCsv = (val) => {
      const str = String(val ?? "");
      const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const header = ["User ID", "Name", "Email", "Role", "Last Active", "Status"].join(",");
    const rows = filteredUsers.map((u) => {
      const roles = Array.isArray(u.roles) ? u.roles : [u.role || "CLIENT"];
      const roleLabel = roles.includes("ADMIN") || String(u.role || "").toUpperCase() === "ADMIN" ? "Admin" : "User";
      return [
        escapeCsv(`#${u.id ?? ""}`),
        escapeCsv(u.name || ""),
        escapeCsv(u.email || ""),
        escapeCsv(roleLabel),
        escapeCsv(formatLastSeen(u.lastActiveAt, u.online)),
        escapeCsv(u.online ? "ONLINE" : "ACTIVE"),
      ].join(",");
    });
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `users-list-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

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
              <div className="mb-3">
                <Link to="/" className="small text-decoration-none text-muted">
                  ← Back to Portfolio Overview
                </Link>
              </div>
              <div className="admin-login-card p-4 p-md-5 rounded-4">
                <div className="admin-login-badge mb-3">
                  <FiShield size={16} /> ADMINISTRATOR ACCESS PORTAL
                </div>
                <h2 className="fw-bold mb-2">
                  {adminResetMode ? "Reset Administrator Password" : "Login as Administrator"}
                </h2>
                <p className="text-muted small mb-4">
                  {adminResetMode
                    ? adminResetOtpStep
                      ? "Enter the 6-digit code sent to your administrator email and choose a brand-new password."
                      : "Enter your registered administrator email to receive a 6-digit password reset code."
                    : "Sign in with an authorized Administrator account to manage tickets, users, inquiries, and grievances."}
                </p>

                {session.isAuthenticated && !session.isAdmin && (
                  <Alert variant="warning" className="small">
                    <div className="mb-2">
                      Currently signed in as standard user <strong>{session.user?.email}</strong> (User).
                    </div>
                    <div className="d-flex flex-wrap gap-2">
                      <Link to="/contact?tab=registry" className="btn btn-sm btn-outline-dark py-0 px-2">
                        Return to My Workspace
                      </Link>
                      <Button size="sm" variant="outline-danger" className="py-0 px-2" onClick={handleLogout}>
                        Sign Out
                      </Button>
                    </div>
                  </Alert>
                )}

                {loginSuccess && (
                  <Alert variant="success" className="small">
                    {loginSuccess}
                  </Alert>
                )}

                {adminResetMode && adminResetOtpStep && adminResetInfo && (
                  <Alert variant="info" className="small">
                    {adminResetInfo}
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
                      disabled={loginSubmitting || (adminResetMode && adminResetOtpStep)}
                      required
                    />
                  </div>

                  {adminResetMode && adminResetOtpStep ? (
                    <>
                      <div>
                        <label htmlFor="admin-reset-otp" className="form-label small fw-semibold">
                          6-Digit Reset Code
                        </label>
                        <input
                          id="admin-reset-otp"
                          type="text"
                          inputMode="numeric"
                          pattern="\d{6}"
                          maxLength={6}
                          autoComplete="one-time-code"
                          className="form-control text-center fw-bold fs-5"
                          style={{ letterSpacing: "0.35em" }}
                          placeholder="000000"
                          value={adminResetOtp}
                          onChange={(e) => setAdminResetOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                          disabled={loginSubmitting}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="admin-new-password" className="form-label small fw-semibold">
                          New Password
                        </label>
                        <PasswordField
                          id="admin-new-password"
                          placeholder="8+ chars (upper, lower, number, symbol)"
                          autoComplete="new-password"
                          minLength={8}
                          maxLength={72}
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          disabled={loginSubmitting}
                        />
                        <div className="form-text small">Must be 8–72 chars with uppercase, lowercase, number, and symbol. Cannot reuse previous passwords.</div>
                      </div>
                      <div>
                        <label htmlFor="admin-confirm-password" className="form-label small fw-semibold">
                          Confirm New Password
                        </label>
                        <PasswordField
                          id="admin-confirm-password"
                          placeholder="Re-enter new password"
                          autoComplete="new-password"
                          minLength={8}
                          maxLength={72}
                          value={loginConfirmPassword}
                          onChange={(e) => setLoginConfirmPassword(e.target.value)}
                          disabled={loginSubmitting}
                        />
                      </div>
                      <div className="d-flex justify-content-between align-items-center small">
                        <button
                          type="button"
                          className="btn btn-link btn-sm p-0 text-decoration-none"
                          disabled={loginSubmitting}
                          onClick={() => {
                            setAdminResetOtpStep(false);
                            setLoginError("");
                          }}
                        >
                          ← Change email
                        </button>
                        <button
                          type="button"
                          className="btn btn-link btn-sm p-0 text-decoration-none"
                          disabled={loginSubmitting || adminResetCooldown > 0}
                          onClick={async () => {
                            setLoginError("");
                            setLoginSubmitting(true);
                            try {
                              const res = await authService.requestPasswordReset(loginEmail, loginHoneypot, {
                                formLoadedAt: adminFormLoadedAt,
                                turnstileToken: adminTurnstileToken,
                              });
                              setAdminResetInfo(res.message);
                              setAdminResetCooldown(res.resendAfterSeconds || 60);
                            } catch (err) {
                              setLoginError(err.message || "Unable to resend reset code.");
                            } finally {
                              setLoginSubmitting(false);
                            }
                          }}
                        >
                          {adminResetCooldown > 0 ? `Resend in ${adminResetCooldown}s` : "Resend Code"}
                        </button>
                      </div>
                    </>
                  ) : !adminResetMode ? (
                    <div>
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <label htmlFor="admin-password" className="form-label small fw-semibold mb-0">
                          Password
                        </label>
                        <button
                          type="button"
                          className="btn btn-link btn-sm p-0 text-decoration-none"
                          disabled={loginSubmitting}
                          onClick={() => {
                            setAdminResetMode(true);
                            setAdminResetOtpStep(false);
                            setLoginError("");
                            setLoginSuccess("");
                            setAdminFormLoadedAt(Date.now());
                          }}
                        >
                          Forgot Password?
                        </button>
                      </div>
                      <PasswordField
                        id="admin-password"
                        placeholder="Enter administrator password"
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        disabled={loginSubmitting}
                      />
                    </div>
                  ) : (
                    <div>
                      <button
                        type="button"
                        className="btn btn-link btn-sm p-0 text-decoration-none"
                        disabled={loginSubmitting}
                        onClick={() => {
                          setAdminResetMode(false);
                          setAdminResetOtpStep(false);
                          setLoginError("");
                          setAdminFormLoadedAt(Date.now());
                        }}
                      >
                        ← Back to Administrator Sign In
                      </button>
                    </div>
                  )}

                  <TurnstileWidget
                    onVerify={setAdminTurnstileToken}
                    resetKey={adminTurnstileResetKey}
                  />

                  <Button type="submit" variant="primary" className="w-100 py-2 fw-semibold" disabled={loginSubmitting}>
                    {loginSubmitting ? (
                      <Spinner animation="border" size="sm" className="me-2" />
                    ) : (
                      <FiLock className="me-2" />
                    )}
                    {loginSubmitting
                      ? adminResetMode
                        ? adminResetOtpStep
                          ? "Resetting Password…"
                          : "Sending Reset Code…"
                        : "Verifying Administrator Credentials…"
                      : adminResetMode
                        ? adminResetOtpStep
                          ? "Reset Password"
                          : "Send Reset Code"
                        : "Login as Admin"}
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

  const sectionMeta = ADMIN_SECTION_META[activeTab] || ADMIN_SECTION_META.overview;

  return (
    <HelmetProvider>
      <Container fluid className="admin-portal-container px-3 px-md-4 py-2 mt-1">
        <Helmet>
          <title>{`${sectionMeta.title} | ${meta.title}`}</title>
        </Helmet>

        {/* Focused Page Header for the Active Segregated Menu */}
        <div className="admin-topbar d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>
            <h1 className="h3 fw-bold mb-1">{sectionMeta.title}</h1>
            <p className="text-muted small mb-0">{sectionMeta.subtitle}</p>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <Button variant="outline-primary" size="sm" onClick={loadAllAdminData} disabled={loading}>
              {loading ? (
                <Spinner animation="border" size="sm" className="me-1" />
              ) : (
                <FiRefreshCw className="me-1" />
              )}
              {loading ? "Syncing…" : "Refresh"}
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

        {/* ============================================================
            TAB 1: OVERVIEW & ANALYTICS
        ============================================================ */}
        {activeTab === "overview" && (
          <>
            {/* KPI Row */}
            <Row className="g-3 mb-3">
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

            <Row className="g-3 mb-3">
              {/* 7-Day Activity Chart */}
              <Col lg={6}>
                <div className="admin-panel h-100">
                  <h5 className="admin-panel-title">
                    <FiActivity /> Ticket Volume (Last 7 Days)
                  </h5>
                  <div className="admin-bar-chart mt-2">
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
            <Row className="g-3">
              <Col lg={7}>
                <div className="admin-panel h-100">
                  <h5 className="admin-panel-title">
                    <FiServer /> Connected Applications &amp; Services
                  </h5>
                  <div className="app-cards-grid mt-2">
                    {applications.map((app) => (
                      <div key={app.name} className="app-status-card">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <strong>{app.name}</strong>
                          <Badge
                            bg={
                              app.status === "DOWN"
                                ? "danger"
                                : app.status === "DEGRADED" || app.status === "UNKNOWN"
                                  ? "warning"
                                  : "success"
                            }
                          >
                            {app.status}
                          </Badge>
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
                  <div className="admin-kv-list mt-2">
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
                  <option value="Srikanthy-Portfolio">Srikanthy-Portfolio</option>
                  <option value="go-seek-backend">go-seek-backend</option>
                  <option value="auth-service">auth-service</option>
                  <option value="email-service">email-service</option>
                  <option value="Atonomous-Agent">Atonomous-Agent</option>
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
                {filteredTickets.map((ticket) => {
                  const latestRun = aiRuns.find((r) => r.ticketId === ticket.id);
                  const isWorking = Boolean(
                    latestRun && AI_ACTIVE_STATUSES.includes((latestRun.status || "").toUpperCase())
                  );
                  const isAssignedToAi =
                    busyAiTicketId === ticket.id ||
                    Boolean(latestRun && !["FAILED", "CANCELLED", "REJECTED", "RESOLVED"].includes(latestRun.status));
                  const isTicketClosedOrResolved =
                    ticket.status === "RESOLVED" || ticket.status === "CLOSED";
                  return (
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
                        {latestRun && (
                          <Badge
                            bg={
                              isWorking
                                ? "primary"
                                : latestRun.status === "RESOLVED" || latestRun.status === "VERIFIED"
                                ? "success"
                                : latestRun.status === "APPROVAL_REQUIRED"
                                ? "warning"
                                : latestRun.status === "FAILED" || latestRun.status === "REJECTED"
                                ? "danger"
                                : "secondary"
                            }
                          >
                            {isWorking ? `AI Working: ${latestRun.status}` : `AI: ${latestRun.status}`}
                          </Badge>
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
                          disabled={isAssignedToAi}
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
                          disabled={busyTicketId === ticket.id || isAssignedToAi}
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
                          disabled={isAssignedToAi}
                          value={versionDrafts[ticket.id] ?? ticket.resolvedVersion ?? ""}
                          onChange={(e) =>
                            setVersionDrafts((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                          }
                          aria-label={`Resolved version for ${ticket.ticketCode}`}
                        />
                        <select
                          className="form-select form-select-sm"
                          style={{ width: "auto" }}
                          disabled={isAssignedToAi}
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
                            isAssignedToAi ||
                            ((statusDrafts[ticket.id] || ticket.status) === ticket.status &&
                              (versionDrafts[ticket.id] ?? ticket.resolvedVersion ?? "") ===
                              (ticket.resolvedVersion ?? ""))
                          }
                          onClick={() => handleUpdateStatus(ticket.id)}
                        >
                          {busyTicketId === ticket.id && <Spinner animation="border" size="sm" className="me-1" />}
                          {busyTicketId === ticket.id ? "Saving…" : "Save Status"}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline-info"
                          disabled={busyAiTicketId === ticket.id || isAssignedToAi || isTicketClosedOrResolved}
                          onClick={() => handleTriggerAiForTicket(ticket)}
                        >
                          {busyAiTicketId === ticket.id || isWorking ? (
                            <Spinner animation="border" size="sm" className="me-1" />
                          ) : (
                            <FiCpu className="me-1" />
                          )}
                          {busyAiTicketId === ticket.id
                            ? "Running AI…"
                            : isTicketClosedOrResolved
                            ? `Ticket ${ticket.status}`
                            : isAssignedToAi
                            ? "Assigned to AI"
                            : "Run AI Fix"}
                        </Button>
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 3: USER MANAGEMENT (DEDICATED SEPARATE MENU)
        ============================================================ */}
        {activeTab === "users" && (
          <Row className="g-4">
            <Col lg={12}>
              <div className="admin-panel users-grid-panel">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                  <h5 className="users-grid-heading mb-0">
                    Users List
                  </h5>
                  <div className="d-flex align-items-center gap-3 small text-muted">
                    <span>
                      Total: <strong>{authOverview?.totalUsers ?? 0}</strong>
                    </span>
                    <span>
                      Locked accounts: <strong>{authOverview?.lockedAccountsCount ?? 0}</strong>
                    </span>
                  </div>
                </div>

                {/* User Scope floating-label select */}
                <div className="users-scope-wrapper mb-3">
                  <label htmlFor="admin-user-scope" className="users-scope-label">
                    User Scope
                  </label>
                  <select
                    id="admin-user-scope"
                    className="users-scope-select"
                    value={userScope}
                    onChange={(e) => {
                      setUserScope(e.target.value);
                      setUserPage(1);
                    }}
                  >
                    <option value="ALL">ALL USERS</option>
                    <option value="ADMIN">ADMINISTRATORS</option>
                    <option value="USER">NORMAL USERS</option>
                    <option value="ONLINE">ONLINE NOW</option>
                    <option value="OFFLINE">OFFLINE</option>
                  </select>
                </div>

                {/* Search + FILTERS + DENSITY + EXPORT Toolbar */}
                <div className="users-grid-toolbar mb-3">
                  <div className="users-search-box">
                    <FiSearch className="users-search-icon" size={16} />
                    <input
                      type="text"
                      className="users-search-input"
                      placeholder="Search by User ID, Name, or Email"
                      value={userSearchQuery}
                      onChange={(e) => {
                        setUserSearchQuery(e.target.value);
                        setUserPage(1);
                      }}
                    />
                    {userSearchQuery && (
                      <button
                        type="button"
                        className="users-search-clear"
                        onClick={() => {
                          setUserSearchQuery("");
                          setUserPage(1);
                        }}
                        aria-label="Clear user search"
                      >
                        ×
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    className={`users-toolbar-btn ${showUserFilters || userRoleFilter !== "ALL" || userStatusFilter !== "ALL" ? "is-active" : ""}`}
                    onClick={() => setShowUserFilters((v) => !v)}
                  >
                    <FiFilter size={14} />
                    <span>FILTERS</span>
                  </button>

                  <button
                    type="button"
                    className="users-toolbar-btn"
                    onClick={cycleUserTableDensity}
                    title={`Current density: ${userTableDensity}`}
                  >
                    <FiSliders size={14} />
                    <span>DENSITY ({userTableDensity.toUpperCase()})</span>
                  </button>

                  <button
                    type="button"
                    className="users-toolbar-btn"
                    onClick={exportFilteredUsersCsv}
                    disabled={filteredUsers.length === 0}
                  >
                    <FiDownload size={14} />
                    <span>EXPORT</span>
                  </button>
                </div>

                {/* Collapsible Filters Bar */}
                {showUserFilters && (
                  <div className="users-filter-drawer mb-3">
                    <div className="d-flex flex-wrap align-items-center gap-3">
                      <div className="d-flex align-items-center gap-2">
                        <span className="small text-muted fw-semibold">Role:</span>
                        <select
                          className="form-select form-select-sm"
                          style={{ width: "auto" }}
                          value={userRoleFilter}
                          onChange={(e) => {
                            setUserRoleFilter(e.target.value);
                            setUserPage(1);
                          }}
                        >
                          <option value="ALL">All Roles</option>
                          <option value="ADMIN">Admin</option>
                          <option value="USER">User</option>
                        </select>
                      </div>
                      <div className="d-flex align-items-center gap-2">
                        <span className="small text-muted fw-semibold">Presence:</span>
                        <select
                          className="form-select form-select-sm"
                          style={{ width: "auto" }}
                          value={userStatusFilter}
                          onChange={(e) => {
                            setUserStatusFilter(e.target.value);
                            setUserPage(1);
                          }}
                        >
                          <option value="ALL">All Statuses</option>
                          <option value="ONLINE">Online</option>
                          <option value="OFFLINE">Offline</option>
                        </select>
                      </div>
                      {(userRoleFilter !== "ALL" || userStatusFilter !== "ALL" || userScope !== "ALL" || userSearchQuery) && (
                        <Button
                          size="sm"
                          variant="link"
                          className="p-0 text-decoration-none small"
                          onClick={() => {
                            setUserScope("ALL");
                            setUserRoleFilter("ALL");
                            setUserStatusFilter("ALL");
                            setUserSearchQuery("");
                            setUserPage(1);
                          }}
                        >
                          Reset All
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {!authOverview ? (
                  <div className="small text-muted py-4">
                    User directory is still loading. Click Refresh All to retry.
                  </div>
                ) : (
                  <>
                    <div className="users-table-wrap">
                      <table className={`users-data-table density-${userTableDensity}`}>
                        <thead>
                          <tr>
                            <th className="sortable" onClick={() => toggleUserSort("id")}>
                              <span>USER ID</span>
                              {userSortField === "id" && (
                                userSortDir === "asc" ? <FiArrowUp size={13} className="ms-1" /> : <FiArrowDown size={13} className="ms-1" />
                              )}
                            </th>
                            <th className="sortable" onClick={() => toggleUserSort("name")}>
                              <span>NAME</span>
                              {userSortField === "name" && (
                                userSortDir === "asc" ? <FiArrowUp size={13} className="ms-1" /> : <FiArrowDown size={13} className="ms-1" />
                              )}
                            </th>
                            <th className="sortable" onClick={() => toggleUserSort("email")}>
                              <span>EMAIL</span>
                              {userSortField === "email" && (
                                userSortDir === "asc" ? <FiArrowUp size={13} className="ms-1" /> : <FiArrowDown size={13} className="ms-1" />
                              )}
                            </th>
                            <th className="sortable" onClick={() => toggleUserSort("role")}>
                              <span>ROLE</span>
                              {userSortField === "role" && (
                                userSortDir === "asc" ? <FiArrowUp size={13} className="ms-1" /> : <FiArrowDown size={13} className="ms-1" />
                              )}
                            </th>
                            <th>LAST ACTIVE</th>
                            <th>STATUS</th>
                            <th className="text-center">ACTIONS</th>
                          </tr>
                        </thead>
                        <tbody>
                          {paginatedUsers.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="text-center text-muted py-4">
                                No users match your current search or filter criteria.
                              </td>
                            </tr>
                          ) : (
                            paginatedUsers.map((u) => {
                              const draft = userAccessDrafts[u.id] || {
                                roles: u.roles || [u.role || "CLIENT"],
                                assetAccess: u.assetAccess || u.permissions || [],
                              };
                              const isExpanded = expandedUserId === u.id;
                              const isRowAdmin =
                                draft.roles.includes("ADMIN") || String(u.role || "").toUpperCase() === "ADMIN";
                              const canDeleteRow =
                                !(authOverview?.configuredAdminEmails || []).includes((u.email || "").toLowerCase()) &&
                                (u.email || "").toLowerCase() !== (session.user?.email || "").toLowerCase();

                              return (
                                <React.Fragment key={u.id || u.email}>
                                  <tr className={isExpanded ? "is-row-expanded" : ""}>
                                    <td className="users-cell-truncate users-cell-accent" title={`#${u.id}`}>
                                      #{u.id}
                                    </td>
                                    <td className="users-cell-truncate users-cell-accent" title={u.name || ""}>
                                      {u.name || "—"}
                                    </td>
                                    <td className="users-cell-truncate" title={u.email || ""}>
                                      {u.email || "—"}
                                    </td>
                                    <td>
                                      <Badge bg={isRowAdmin ? "success" : "primary"} className="fw-normal">
                                        {isRowAdmin ? "Admin" : "User"}
                                      </Badge>
                                    </td>
                                    <td className="users-cell-truncate" title={formatLastSeen(u.lastActiveAt, u.online)}>
                                      <span className={u.online ? "text-success fw-semibold" : "text-muted"}>
                                        {formatLastSeen(u.lastActiveAt, u.online)}
                                      </span>
                                    </td>
                                    <td>
                                      <span className={`users-status-label ${u.online ? "is-online" : ""}`}>
                                        {u.online ? "ONLINE" : "ACTIVE"}
                                      </span>
                                    </td>
                                    <td className="text-center">
                                      <button
                                        type="button"
                                        className={`users-action-eye ${isExpanded ? "is-open" : ""}`}
                                        onClick={() => setExpandedUserId(isExpanded ? null : u.id)}
                                        title={isExpanded ? "Hide access & actions" : "View & manage user access"}
                                        aria-label={`Manage access for ${u.email}`}
                                      >
                                        {isExpanded ? <FiEyeOff size={17} /> : <FiEye size={17} />}
                                      </button>
                                    </td>
                                  </tr>
                                  {isExpanded && (
                                    <tr className="users-detail-row">
                                      <td colSpan={7}>
                                        <div className="users-detail-panel">
                                          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                                            <div className="d-flex align-items-center gap-3 flex-wrap">
                                              <span className="small fw-semibold text-muted">ASSIGNED ROLES:</span>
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
                                            </div>
                                            <div className="d-flex align-items-center gap-2 flex-wrap">
                                              <Button
                                                size="sm"
                                                variant="primary"
                                                className="py-1 px-3"
                                                disabled={busyUserId === u.id}
                                                onClick={() => handleSaveUserAccess(u)}
                                              >
                                                {busyUserId === u.id && busyUserAction === "save" && (
                                                  <Spinner animation="border" size="sm" className="me-1" />
                                                )}
                                                {busyUserId === u.id && busyUserAction === "save" ? "Saving…" : "Save Access"}
                                              </Button>
                                              {!(authOverview?.configuredAdminEmails || []).includes((u.email || "").toLowerCase()) && (
                                                <Button
                                                  size="sm"
                                                  variant="outline-warning"
                                                  className="py-1 px-3"
                                                  disabled={busyUserId === u.id}
                                                  onClick={() => handleResetUserPasswordByAdmin(u)}
                                                  title={`Reset password for ${u.email} and email a new temporary password`}
                                                >
                                                  {busyUserId === u.id && busyUserAction === "reset" ? (
                                                    <Spinner animation="border" size="sm" className="me-1" />
                                                  ) : (
                                                    <FiKey size={12} className="me-1" />
                                                  )}
                                                  {busyUserId === u.id && busyUserAction === "reset"
                                                    ? "Resetting…"
                                                    : "Reset Password"}
                                                </Button>
                                              )}
                                              {canDeleteRow && (
                                                <Button
                                                  size="sm"
                                                  variant="outline-danger"
                                                  className="py-1 px-3"
                                                  disabled={busyUserId === u.id}
                                                  onClick={() => requestDeleteUser(u)}
                                                  title={`Permanently delete ${u.email} and all associated data`}
                                                >
                                                  {busyUserId === u.id && busyUserAction === "delete" ? (
                                                    <Spinner animation="border" size="sm" className="me-1" />
                                                  ) : (
                                                    <FiTrash2 size={12} className="me-1" />
                                                  )}
                                                  Delete
                                                </Button>
                                              )}
                                            </div>
                                          </div>

                                          <div className="pt-2 border-top">
                                            <div className="small fw-semibold text-muted mb-1">ADMIN FEATURES</div>
                                            <div className="d-flex flex-wrap gap-3 mb-2">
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
                                            <div className="d-flex flex-wrap gap-3">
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
                                        </div>
                                      </td>
                                    </tr>
                                  )}
                                </React.Fragment>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination Footer */}
                    <div className="users-grid-pagination">
                      <div className="small fw-semibold">
                        Page {safeUserPage} of {totalUserPages}
                      </div>
                      <div className="d-flex align-items-center gap-3 flex-wrap">
                        <div className="d-flex align-items-center gap-2 small">
                          <span className="text-muted">Rows per page:</span>
                          <select
                            className="users-rows-select"
                            value={userRowsPerPage}
                            onChange={(e) => {
                              setUserRowsPerPage(Number(e.target.value));
                              setUserPage(1);
                            }}
                          >
                            <option value={5}>5</option>
                            <option value={10}>10</option>
                            <option value={25}>25</option>
                            <option value={50}>50</option>
                          </select>
                        </div>
                        <div className="small text-muted">
                          {filteredUsers.length === 0
                            ? "0 of 0"
                            : `${(safeUserPage - 1) * userRowsPerPage + 1}–${Math.min(
                              safeUserPage * userRowsPerPage,
                              filteredUsers.length
                            )} of ${filteredUsers.length}`}
                        </div>
                        <div className="d-flex align-items-center gap-1">
                          <button
                            type="button"
                            className="users-page-btn"
                            disabled={safeUserPage <= 1}
                            onClick={() => setUserPage(1)}
                            aria-label="First page"
                          >
                            <FiChevronsLeft size={16} />
                          </button>
                          <button
                            type="button"
                            className="users-page-btn"
                            disabled={safeUserPage <= 1}
                            onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                            aria-label="Previous page"
                          >
                            <FiChevronLeft size={16} />
                          </button>
                          <button
                            type="button"
                            className="users-page-btn"
                            disabled={safeUserPage >= totalUserPages}
                            onClick={() => setUserPage((p) => Math.min(totalUserPages, p + 1))}
                            aria-label="Next page"
                          >
                            <FiChevronRight size={16} />
                          </button>
                          <button
                            type="button"
                            className="users-page-btn"
                            disabled={safeUserPage >= totalUserPages}
                            onClick={() => setUserPage(totalUserPages)}
                            aria-label="Last page"
                          >
                            <FiChevronsRight size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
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

        {/* ============================================================
            TAB 7: DEVELOPER DONATIONS (DIRECT UPI VERIFICATION)
        ============================================================ */}
        {(activeTab === "support" || activeTab === "donations") && (
          <div className="admin-panel">
            <h5 className="admin-panel-title mb-3">
              <FiHeart /> Software Support Payments ({donations.length})
            </h5>
            {donations.length === 0 ? (
              <div className="text-center py-4 text-muted">No support payments recorded yet.</div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {donations.map((d) => (
                  <div key={d.id || d.donationCode} className="admin-ticket-item">
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-1">
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <span className="admin-code-pill">{d.donationCode}</span>
                        <strong>₹{Number(d.amountInr).toFixed(2)} INR</strong>
                        <Badge
                          bg={
                            d.status === "VERIFIED"
                              ? "success"
                              : d.status === "UTR_SUBMITTED"
                                ? "warning"
                                : d.status === "REJECTED"
                                  ? "danger"
                                  : "secondary"
                          }
                        >
                          {d.status}
                        </Badge>
                      </div>
                      <span className="small text-muted">{formatTimestamp(d.createdAt)}</span>
                    </div>
                    <div className="small text-muted mb-1">
                      Donor: <strong>{d.donorName}</strong> ({d.donorEmail})
                      {d.utrNumber && (
                        <>
                          {" "}· UTR: <code>{d.utrNumber}</code>
                        </>
                      )}
                    </div>
                    {d.message && <p className="small mb-2">“{d.message}”</p>}

                    {d.status !== "VERIFIED" && d.status !== "REJECTED" && (
                      <div className="d-flex flex-wrap align-items-center gap-2 pt-2 border-top">
                        <input
                          type="text"
                          className="form-control form-control-sm flex-grow-1"
                          style={{ maxWidth: "340px" }}
                          placeholder="Verification note (optional)"
                          maxLength={300}
                          value={donationNoteDrafts[d.id] || ""}
                          onChange={(e) =>
                            setDonationNoteDrafts((prev) => ({ ...prev, [d.id]: e.target.value }))
                          }
                          disabled={busyDonationId === d.id}
                        />
                        <Button
                          size="sm"
                          variant="success"
                          disabled={busyDonationId === d.id}
                          onClick={() => handleVerifyDonation(d, true)}
                        >
                          {busyDonationId === d.id ? (
                            <Spinner animation="border" size="sm" className="me-1" />
                          ) : (
                            <FiCheck className="me-1" />
                          )}
                          Verify &amp; Send Receipt
                        </Button>
                        <Button
                          size="sm"
                          variant="outline-danger"
                          disabled={busyDonationId === d.id}
                          onClick={() => handleVerifyDonation(d, false)}
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 8: AUTONOMOUS AI AGENT APPROVALS & CODE BRANCHES
        ============================================================ */}
        {activeTab === "ai" && (
          <div className="admin-panel">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
              <h5 className="admin-panel-title mb-0">
                <FiCpu /> Autonomous AI Approvals ({aiRuns.length})
              </h5>
              <div className="d-flex align-items-center gap-2 flex-wrap small">
                {activeAiRuns.length > 0 || busyAiTicketId ? (
                  <Badge bg="primary" className="d-inline-flex align-items-center gap-1">
                    <Spinner animation="border" size="sm" style={{ width: "0.7rem", height: "0.7rem" }} />
                    Working on {activeAiRuns[0]?.ticketCode || "Issue"} (
                    {activeAiRuns[0]?.status || "ANALYZING"})
                  </Badge>
                ) : (
                  <Badge bg={aiHealth?.status === "UP" ? "success" : "secondary"}>
                    Agent: {aiHealth?.status === "UP" ? "IDLE / READY" : "OFFLINE"}
                  </Badge>
                )}
                {aiHealth?.status === "UP" && (
                  <>
                    <Badge bg={aiHealth.llmConfigured ? "info" : "warning"}>
                      Code Gen: {aiHealth.llmConfigured ? `${aiHealth.aiProvider} (ACTIVE)` : "Heuristic Only"}
                    </Badge>
                    <Badge bg={aiHealth.githubConfigured ? "success" : "warning"}>
                      Git Workspace: {aiHealth.githubConfigured ? "GitHub Clone READY" : "No Token"}
                    </Badge>
                    <Badge bg={aiHealth.sandboxEnabled || aiHealth.githubConfigured ? "success" : "secondary"}>
                      Tests: {aiHealth.sandboxEnabled ? "Local + GitHub CI" : aiHealth.githubConfigured ? "GitHub Actions CI" : "DISABLED"}
                    </Badge>
                  </>
                )}
              </div>
            </div>

            {aiRuns.length === 0 ? (
              <div className="text-center py-4 text-muted">
                No AI runs recorded yet. Submit a ticket or click <strong>Run AI Fix</strong> on any ticket in{" "}
                <strong>All Tickets</strong>.
              </div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {aiRuns.map((run) => {
                  const risk = (run.riskLevel || "MEDIUM").toUpperCase();
                  const isRunActive = AI_ACTIVE_STATUSES.includes((run.status || "").toUpperCase());
                  const isMergeReady = run.status === "APPROVAL_REQUIRED";
                  return (
                    <div key={run.id} className="admin-ticket-item">
                      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span className="admin-code-pill">
                            {run.ticketCode || `Ticket #${run.ticketId}`} · Run #{run.id}
                          </span>
                          <Badge
                            bg={
                              risk === "HIGH" ? "danger" : risk === "MEDIUM" ? "warning" : "info"
                            }
                          >
                            {risk} RISK
                          </Badge>
                          <Badge
                            bg={
                              isRunActive
                                ? "primary"
                                : run.status === "RESOLVED" || run.status === "VERIFIED" || run.status === "APPROVED"
                                  ? "success"
                                  : run.status === "APPROVAL_REQUIRED" || run.status === "NEEDS_INFORMATION"
                                    ? "warning"
                                    : run.status === "FAILED" || run.status === "REJECTED"
                                      ? "danger"
                                      : "secondary"
                            }
                          >
                            {isRunActive && (
                              <Spinner
                                animation="border"
                                size="sm"
                                className="me-1"
                                style={{ width: "0.65rem", height: "0.65rem" }}
                              />
                            )}
                            {run.status}
                          </Badge>
                          {run.repositoryName && (
                            <Badge bg="secondary">{run.repositoryName}</Badge>
                          )}
                          {run.branchName && (
                            <Badge bg="dark" className="d-inline-flex align-items-center gap-1">
                              <FiGitBranch size={11} /> {run.branchName}
                            </Badge>
                          )}
                        </div>
                        <Button
                          size="sm"
                          variant="outline-primary"
                          onClick={() => handleInspectAiRun(run)}
                        >
                          <FiEye className="me-1" /> Inspect Logs, Diff &amp; Tests
                        </Button>
                      </div>

                      <div className="fw-semibold mb-1">{run.summary || "AI Analysis"}</div>
                      <p className="small text-muted mb-2">{run.diagnosis}</p>
                      {run.repositoryName && run.branchName && (
                        <div className="d-flex align-items-center gap-2 flex-wrap mb-2 small">
                          <span className="text-muted fw-semibold">Affected Repos &amp; Live Branches:</span>
                          {run.repositoryName
                            .split(",")
                            .map((r) => r.trim())
                            .filter(Boolean)
                            .map((repo) => (
                              <a
                                key={repo}
                                href={`https://github.com/Srikanthy12866/${encodeURIComponent(repo)}/tree/${encodeURIComponent(run.branchName)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-outline-info btn-sm py-0 px-2"
                              >
                                <FiGitBranch size={11} className="me-1" />
                                {repo}:{run.branchName}
                              </a>
                            ))}
                        </div>
                      )}
                      {run.errorMessage && (
                        <Alert variant="danger" className="py-2 px-3 small mb-2">
                          <strong>Failure Reason:</strong> {run.errorMessage}
                        </Alert>
                      )}
                      {run.status === "FAILED" && (
                        <div className="mb-2">
                          <Button
                            size="sm"
                            variant="outline-warning"
                            disabled={busyAiRunId === run.id}
                            onClick={() => handleAiDecision(run, "retry")}
                          >
                            {busyAiRunId === run.id && <Spinner animation="border" size="sm" className="me-1" />}
                            Retry AI Run
                          </Button>
                        </div>
                      )}

                      {run.status === "NEEDS_INFORMATION" && (() => {
                        let missingList = [];
                        try {
                          const parsed = run.missingInformationJson ? JSON.parse(run.missingInformationJson) : [];
                          if (Array.isArray(parsed)) missingList = parsed;
                        } catch {
                          missingList = [];
                        }
                        return (
                          <div className="p-3 rounded border border-warning mb-2 small">
                            <div className="fw-bold text-warning mb-1">AI Needs More Information:</div>
                            {missingList.length > 0 && (
                              <ul className="mb-2 ps-3">
                                {missingList.map((item, idx) => (
                                  <li key={idx}>{item}</li>
                                ))}
                              </ul>
                            )}
                            <textarea
                              rows={2}
                              className="form-control form-control-sm mb-2"
                              placeholder="Provide the missing details, error logs, steps to reproduce, or file paths for AI..."
                              value={aiExtraInfoDrafts[run.id] || ""}
                              onChange={(e) =>
                                setAiExtraInfoDrafts((prev) => ({ ...prev, [run.id]: e.target.value }))
                              }
                            />
                            <div className="d-flex gap-2 flex-wrap">
                              <Button
                                size="sm"
                                variant="warning"
                                disabled={busyAiRunId === run.id}
                                onClick={() => handleProvideAiInfo(run)}
                              >
                                {busyAiRunId === run.id && <Spinner animation="border" size="sm" className="me-1" />}
                                Answer Queries &amp; Continue AI
                              </Button>
                              <Button
                                size="sm"
                                variant="outline-danger"
                                disabled={busyAiRunId === run.id}
                                onClick={() => handleAiDecision(run, "reject")}
                              >
                                Reject
                              </Button>
                            </div>
                          </div>
                        );
                      })()}

                      {isMergeReady && (
                        <div className="d-flex gap-2 align-items-center flex-wrap mt-2">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            style={{ maxWidth: 280 }}
                            placeholder="Merge / rejection note (optional)"
                            value={aiCommentDrafts[run.id] || ""}
                            onChange={(e) =>
                              setAiCommentDrafts((prev) => ({ ...prev, [run.id]: e.target.value }))
                            }
                          />
                          <Button
                            size="sm"
                            variant="success"
                            disabled={busyAiRunId === run.id}
                            onClick={() => handleAiDecision(run, "approve-and-deploy")}
                          >
                            {busyAiRunId === run.id && <Spinner animation="border" size="sm" className="me-1" />}
                            Approve, Merge to Main &amp; Deploy
                          </Button>
                          <Button
                            size="sm"
                            variant="outline-danger"
                            disabled={busyAiRunId === run.id}
                            onClick={() => handleAiDecision(run, "reject")}
                          >
                            Reject Merge Request
                          </Button>
                        </div>
                      )}

                      {run.status === "APPROVED" && (
                        <div className="d-flex gap-2 flex-wrap mt-2">
                          <Button
                            size="sm"
                            variant="outline-info"
                            disabled={busyAiRunId === run.id}
                            onClick={() => handleAiDecision(run, "verify")}
                          >
                            Run Verification Tests
                          </Button>
                          <Button
                            size="sm"
                            variant="primary"
                            disabled={busyAiRunId === run.id}
                            onClick={() => handleAiDecision(run, "resolve")}
                          >
                            Resolve Ticket &amp; Notify User
                          </Button>
                        </div>
                      )}

                      {run.status === "VERIFIED" && (
                        <div className="mt-2">
                          <Button
                            size="sm"
                            variant="primary"
                            disabled={busyAiRunId === run.id}
                            onClick={() => handleAiDecision(run, "resolve")}
                          >
                            Resolve Ticket &amp; Notify User
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* AI Diff & Test Results Inspection Modal */}
        <Modal
          show={Boolean(inspectedAiRun)}
          onHide={() => setInspectedAiRun(null)}
          size="lg"
          centered
        >
          <Modal.Header closeButton>
            <Modal.Title className="fs-5 d-flex align-items-center gap-2">
              <FiGitBranch /> {inspectedAiRun?.ticketCode || `Ticket #${inspectedAiRun?.ticketId}`} — Branch &amp; Test Evidence
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {loadingAiInspect ? (
              <div className="text-center py-4">
                <Spinner animation="border" variant="primary" />
                <div className="small text-muted mt-2">Loading generated diff and test logs…</div>
              </div>
            ) : (
              <div className="d-flex flex-column gap-3">
                <div>
                  <h6 className="fw-bold mb-1">Agent Activity Logs ({inspectedAiEvents.length})</h6>
                  {inspectedAiEvents.length === 0 ? (
                    <div className="small text-muted">No activity logs recorded yet.</div>
                  ) : (
                    <div
                      className="d-flex flex-column gap-1 p-2 border rounded small"
                      style={{ maxHeight: 200, overflow: "auto" }}
                    >
                      {inspectedAiEvents.map((ev) => (
                        <div key={ev.id} className="d-flex align-items-start gap-2">
                          <span className="text-muted text-nowrap" style={{ fontSize: "0.72rem" }}>
                            {ev.createdAt ? new Date(ev.createdAt).toLocaleTimeString() : ""}
                          </span>
                          <Badge bg="secondary" style={{ fontSize: "0.68rem" }}>
                            {ev.eventType}
                          </Badge>
                          <span>{ev.message}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h6 className="fw-bold mb-1">Test Results ({inspectedAiTests.length})</h6>
                  {inspectedAiTests.length === 0 ? (
                    <div className="small text-muted">No test runs recorded for this AI run.</div>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {inspectedAiTests.map((t) => (
                        <div key={t.id} className="p-2 border rounded small">
                          <div className="d-flex justify-content-between align-items-center">
                            <strong>{t.commandKey}</strong>
                            <Badge bg={t.status === "PASS" ? "success" : t.status === "SKIPPED" ? "secondary" : "danger"}>
                              {t.status}
                            </Badge>
                          </div>
                          {t.summary && <div className="text-muted mt-1">{t.summary}</div>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h6 className="fw-bold mb-1">Repository Branches, Pull Requests &amp; Diffs</h6>
                  {inspectedAiPatches.length > 0 ? (
                    <div className="d-flex flex-column gap-3">
                      {inspectedAiPatches.map((patch) => {
                        let filesList = [];
                        try {
                          const parsed = patch.changedFilesJson ? JSON.parse(patch.changedFilesJson) : [];
                          if (Array.isArray(parsed)) filesList = parsed;
                        } catch {
                          filesList = [];
                        }
                        return (
                        <div key={patch.id} className="p-2 border rounded">
                          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 small mb-1">
                            <div>
                              <strong>{patch.repositoryName || "Repository"}</strong> · Branch:{" "}
                              <code>{patch.branchName}</code>
                            </div>
                            <div className="d-flex align-items-center gap-2 flex-wrap">
                              {patch.mergeStatus && (
                                <Badge bg={patch.mergeStatus === "MERGED" ? "success" : "warning"}>
                                  {patch.mergeStatus}
                                </Badge>
                              )}
                              {patch.deployStatus && (
                                <Badge
                                  bg={
                                    patch.deployStatus === "DEPLOYED_VERIFIED"
                                      ? "success"
                                      : patch.deployStatus === "DEPLOY_FAILED"
                                      ? "danger"
                                      : "info"
                                  }
                                >
                                  {patch.deployStatus}
                                </Badge>
                              )}
                              {patch.repositoryName && patch.branchName && (
                                <a
                                  href={`https://github.com/Srikanthy12866/${encodeURIComponent(patch.repositoryName)}/tree/${encodeURIComponent(patch.branchName)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn btn-outline-secondary btn-sm py-0 px-2"
                                >
                                  View Branch
                                </a>
                              )}
                              {patch.pullRequestUrl && (
                                <a
                                  href={patch.pullRequestUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn btn-outline-primary btn-sm py-0 px-2"
                                >
                                  View GitHub PR
                                </a>
                              )}
                            </div>
                          </div>
                          {filesList.length > 0 && (
                            <div className="small mb-1">
                              <span className="text-muted">Changed files ({filesList.length}): </span>
                              {filesList.map((f) => (
                                <code key={f} className="me-2">{f}</code>
                              ))}
                            </div>
                          )}
                          {patch.deployDetail && (
                            <div className="small text-muted mb-1">{patch.deployDetail}</div>
                          )}
                          <pre
                            className="p-2 rounded border small mb-0"
                            style={{ maxHeight: 260, overflow: "auto", fontSize: "0.75rem" }}
                          >
                            {(patch.diffContent || "").split("\n").map((line, idx) => {
                              const isAdd = line.startsWith("+") && !line.startsWith("+++");
                              const isDel = line.startsWith("-") && !line.startsWith("---");
                              const isHunk = line.startsWith("@@");
                              return (
                                <div
                                  key={idx}
                                  style={{
                                    color: isAdd ? "#22c55e" : isDel ? "#ef4444" : isHunk ? "#38bdf8" : undefined,
                                  }}
                                >
                                  {line}
                                </div>
                              );
                            })}
                          </pre>
                        </div>
                        );
                      })}
                    </div>
                  ) : inspectedAiDiff ? (
                    <>
                      <div className="small text-muted mb-1">
                        Branch: <code>{inspectedAiDiff.branchName}</code> · PR Status: <strong>{inspectedAiDiff.pullRequestStatus}</strong>
                      </div>
                      <pre
                        className="p-2 rounded border small mb-0"
                        style={{ maxHeight: 280, overflow: "auto", fontSize: "0.75rem" }}
                      >
                        {inspectedAiDiff.diffContent}
                      </pre>
                    </>
                  ) : (
                    <div className="small text-muted">
                      No branch diff pushed yet (agent may still be cloning/generating changes or waiting on queries).
                    </div>
                  )}
                </div>
              </div>
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" size="sm" onClick={() => setInspectedAiRun(null)}>
              <FiX className="me-1" /> Close
            </Button>
          </Modal.Footer>
        </Modal>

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
