import React, { useState, useEffect, useCallback } from "react";
import "./style.css";
import { Link, useSearchParams } from "react-router-dom";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { meta, contactConfig } from "../../content_option";
import { authService } from "../../utils/authService";
import {
  validateEmail,
  validatePassword,
  validateName,
  validateSingleLineField,
  validateMessageBody,
  validateIpDetails,
  validateLocationInfo,
  validateOtpCode,
} from "../../utils/validation";
import { fetchWithTimeout, safeParseJson, extractApiErrorMessage } from "../../utils/httpClient";
import { pingMicroservices } from "../../utils/healthCheck";
import { HighlightedTickets } from "../../components/HighlightedTickets/HighlightedTickets";
import { TurnstileWidget } from "../../components/TurnstileWidget";
import { PasswordField } from "../../components/PasswordField";
import { Container, Row, Col, Alert, Modal, Button, Spinner } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import {
  FiMail,
  FiMessageSquare,
  FiAlertCircle,
  FiCheckCircle,
  FiSend,
  FiLifeBuoy,
  FiBriefcase,
  FiList,
  FiArrowLeft,
  FiLock,
  FiUnlock,
  FiRefreshCw,
  FiTag,
  FiUser,
  FiClock,
  FiShield,
  FiStar,
  FiFileText,
  FiTrash2,
} from "react-icons/fi";

export const ContactUs = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  // Centralized Auth Session State
  const [authSession, setAuthSession] = useState(() => authService.getSession());
  const isAuthenticated = authSession.isAuthenticated;
  const isAdmin = authSession.isAdmin;
  const currentUser = authSession.user;

  // Tabs: "contact" | "collab" | "ticket" | "registry" | "grievance"
  // Admins only see ticket resolution & submission tabs ("ticket" | "registry")
  const [activeTab, setActiveTab] = useState(() => {
    const initial = searchParams.get("tab");
    const allowed = isAdmin ? ["ticket", "registry"] : ["contact", "collab", "ticket", "registry", "grievance"];
    return allowed.includes(initial) ? initial : isAdmin ? "registry" : "contact";
  });

  const selectTab = (nextTab) => {
    setActiveTab(nextTab);
    setAlert({ show: false });
    setSearchParams({ tab: nextTab }, { replace: true });
  };

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    const allowed = isAdmin ? ["ticket", "registry"] : ["contact", "collab", "ticket", "registry", "grievance"];
    if (tabParam && allowed.includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams, isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      setActiveTab((prev) => (["ticket", "registry"].includes(prev) ? prev : "registry"));
    }
  }, [isAdmin]);

  // Direct Contact State
  const [contactData, setContactData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  // Commercial Collaboration State
  const [collabData, setCollabData] = useState({
    name: "",
    email: "",
    organization: "",
    collabType: "Enterprise Architecture Consulting",
    timeline: "1-3 Months",
    budgetScope: "Flexible / To Discuss",
    proposal: "",
  });

  // Ticket Form State
  const [ticketData, setTicketData] = useState({
    appSource: "Go-Seek",
    title: "",
    description: "",
    userName: currentUser?.name || "",
    userEmail: currentUser?.email || "",
    priority: "MEDIUM",
  });

  // Ticket Registry / Status Management State
  // viewScope: "all" (admin default) | "my" (user raised tickets)
  const [viewScope, setViewScope] = useState(() => (authService.getSession().isAdmin ? "all" : "my"));
  const [filterSource, setFilterSource] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [ticketsList, setTicketsList] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [updatingTicketId, setUpdatingTicketId] = useState(null);
  const [ticketStatusDrafts, setTicketStatusDrafts] = useState({});
  const [highlightDrafts, setHighlightDrafts] = useState({});
  const [versionDrafts, setVersionDrafts] = useState({});
  const [highlightRefreshKey, setHighlightRefreshKey] = useState(0);

  // Login / Register / Password Reset Modal State (2-Step Email OTP + Anti-Bot Guards)
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [authMode, setAuthMode] = useState("login"); // "login" | "register" | "reset"
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "", confirmPassword: "", website: "" });
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpInfo, setOtpInfo] = useState("");
  const [authSuccessInfo, setAuthSuccessInfo] = useState("");
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [authFormLoadedAt, setAuthFormLoadedAt] = useState(() => Date.now());
  const [authTurnstileToken, setAuthTurnstileToken] = useState("");
  const [authTurnstileResetKey, setAuthTurnstileResetKey] = useState(0);

  // Public form anti-bot timing, honeypot & Turnstile state
  const [pageFormLoadedAt, setPageFormLoadedAt] = useState(() => Date.now());
  const [publicHoneypot, setPublicHoneypot] = useState("");
  const [publicTurnstileToken, setPublicTurnstileToken] = useState("");
  const [publicTurnstileResetKey, setPublicTurnstileResetKey] = useState(0);

  useEffect(() => {
    if (showLoginModal) {
      setAuthFormLoadedAt(Date.now());
      setAuthTurnstileToken("");
      setAuthTurnstileResetKey((k) => k + 1);
      pingMicroservices().catch(() => {});
    }
  }, [showLoginModal]);

  useEffect(() => {
    if (otpCooldown <= 0) return undefined;
    const t = setTimeout(() => setOtpCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [otpCooldown]);

  // Grievance State (User filing & viewing)
  const [grievanceData, setGrievanceData] = useState({
    name: currentUser?.name || "",
    email: currentUser?.email || "",
    category: "Service / Product",
    subject: "",
    description: "",
  });
  const [grievanceMeta, setGrievanceMeta] = useState({
    locationInfo: "",
    ipDetails: "",
    systemDetails: "",
    collecting: false,
    locationGranted: false,
    error: "",
  });
  const [showGrievanceDetailsModal, setShowGrievanceDetailsModal] = useState(false);
  const [manualLocationInput, setManualLocationInput] = useState("");
  const [manualIpInput, setManualIpInput] = useState("");
  const [myGrievances, setMyGrievances] = useState([]);
  const [loadingGrievances, setLoadingGrievances] = useState(false);

  // User Self-Service Data Deletion Modal State
  const [showDeleteDataModal, setShowDeleteDataModal] = useState(false);
  const [deleteReason, setDeleteReason] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState({
    show: false,
    variant: "success",
    message: "",
    ticketCode: null,
  });

  // Auto-dismiss transient alerts after 5 seconds when no ticket reference code needs copying
  useEffect(() => {
    if (!alert.show || alert.ticketCode) return undefined;
    const timer = setTimeout(() => {
      setAlert((prev) => ({ ...prev, show: false }));
    }, 5000);
    return () => clearTimeout(timer);
  }, [alert.show, alert.message, alert.ticketCode]);

  // Subscribe to authService and verify active session on mount
  useEffect(() => {
    const unsubscribe = authService.subscribe((session) => {
      setAuthSession(session);
      if (session.isAdmin) {
        setViewScope("all");
        setActiveTab((prev) => (prev === "contact" || prev === "collab" || prev === "grievance" ? "registry" : prev));
      } else {
        setViewScope("my");
      }
      if (session.user) {
        setTicketData((prev) => ({
          ...prev,
          userName: prev.userName || session.user.name || "",
          userEmail: session.user.email || prev.userEmail,
        }));
        setGrievanceData((prev) => ({
          ...prev,
          name: prev.name || session.user.name || "",
          email: session.user.email || prev.email,
        }));
      }
    });
    authService.verifySession();
    return unsubscribe;
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");
    if (params.get("signin") === "1" && !authService.getSession().isAuthenticated) {
      setShowLoginModal(true);
    }
    if (window.location.hash === "#report-ticket" || tabParam === "ticket") {
      setActiveTab("ticket");
    } else if (!isAdmin && (tabParam === "collab" || params.get("type") === "hire")) {
      setActiveTab("collab");
    } else if (!isAdmin && tabParam === "grievance") {
      setActiveTab("grievance");
    } else if (tabParam === "registry" || tabParam === "tickets" || isAdmin) {
      setActiveTab("registry");
    }
  }, [isAdmin]);

  const fetchTickets = useCallback(async () => {
    const session = authService.getSession();
    if (!session.isAuthenticated) {
      setTicketsList([]);
      return;
    }

    setLoadingTickets(true);
    try {
      const effectiveScope = session.isAdmin && viewScope === "all" ? "all" : "my";
      const baseEndpoint =
        effectiveScope === "all"
          ? contactConfig.adminTicketsEndpoint
          : contactConfig.myTicketsEndpoint;

      const params = new URLSearchParams();
      if (filterSource) params.set("source", filterSource);
      if (filterStatus) params.set("status", filterStatus);
      if (effectiveScope === "all" && searchQuery.trim()) {
        params.set("email", searchQuery.trim());
      }
      const queryString = params.toString();
      const url = queryString ? `${baseEndpoint}?${queryString}` : baseEndpoint;

      const res = await authService.authorizedFetch(url, { method: "GET" });
      if (res.status === 401) {
        authService.clearSession();
        setTicketsList([]);
        setShowLoginModal(true);
        throw new Error("Your session has expired. Please sign in again.");
      }
      if (res.status === 403) {
        throw new Error("Access denied. Administrator role is required to view all tickets.");
      }
      if (!res.ok) {
        const errBody = await safeParseJson(res);
        throw new Error(extractApiErrorMessage(errBody, "Unable to retrieve tickets.", res.status));
      }

      const data = await safeParseJson(res);
      const list = Array.isArray(data) ? data : Array.isArray(data?.value) ? data.value : [];
      setTicketsList(list);

      const initialDrafts = {};
      list.forEach((t) => {
        initialDrafts[t.id] = t.status || "OPEN";
      });
      setTicketStatusDrafts(initialDrafts);
    } catch (err) {
      setAlert({
        show: true,
        variant: "warning",
        message: "Could not load tickets: " + (err.message || "Network issue"),
        ticketCode: null,
      });
    } finally {
      setLoadingTickets(false);
    }
  }, [viewScope, filterSource, filterStatus, searchQuery]);

  // Fetch tickets whenever registry tab is active, auth changes, or filters change
  useEffect(() => {
    if (activeTab === "registry" && isAuthenticated) {
      fetchTickets();
    } else if (!isAuthenticated) {
      setTicketsList([]);
    }
  }, [activeTab, isAuthenticated, fetchTickets]);

  const handleStatusChange = async (ticketId) => {
    if (!isAuthenticated || !isAdmin) {
      setShowLoginModal(true);
      return;
    }

    const newStatus = ticketStatusDrafts[ticketId];
    if (!newStatus) return;

    const verCheck = validateSingleLineField(versionDrafts[ticketId] ?? "", "Resolved version", {
      required: false,
      min: 1,
      max: 40,
    });
    if (!verCheck.valid) {
      setAlert({ show: true, variant: "warning", message: verCheck.error, ticketCode: null });
      return;
    }

    setUpdatingTicketId(ticketId);
    try {
      const res = await authService.authorizedFetch(
        `${contactConfig.backendBaseUrl}/api/tickets/${encodeURIComponent(String(ticketId))}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: newStatus,
            resolvedVersion: verCheck.value,
          }),
        }
      );

      const updated = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(updated, "Failed to update ticket status.", res.status));
      }

      setTicketsList((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? { ...t, status: updated.status, resolvedVersion: updated.resolvedVersion }
            : t
        )
      );
      setHighlightRefreshKey((k) => k + 1);

      setAlert({
        show: true,
        variant: "success",
        message: `Ticket ${updated.ticketCode || ticketId} status updated to ${updated.status}.`,
        ticketCode: null,
      });
    } catch (err) {
      setAlert({
        show: true,
        variant: "danger",
        message: "Error updating status: " + err.message,
        ticketCode: null,
      });
    } finally {
      setUpdatingTicketId(null);
    }
  };

  const handleToggleHighlight = async (ticket, nextHighlighted, labelOverride) => {
    if (!isAuthenticated || !isAdmin) return;
    const label = labelOverride || highlightDrafts[ticket.id] || ticket.highlightLabel || "TOP_ISSUE";
    const verCheck = validateSingleLineField(
      versionDrafts[ticket.id] ?? ticket.resolvedVersion ?? "",
      "Resolved version",
      { required: false, min: 1, max: 40 }
    );
    if (!verCheck.valid) {
      setAlert({ show: true, variant: "warning", message: verCheck.error, ticketCode: null });
      return;
    }
    setUpdatingTicketId(ticket.id);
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
        throw new Error(extractApiErrorMessage(updated, "Failed to update highlight.", res.status));
      }
      setTicketsList((prev) =>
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
      setHighlightRefreshKey((k) => k + 1);
      setAlert({
        show: true,
        variant: "success",
        message: updated.highlighted
          ? `Pinned ${updated.ticketCode} as ${updated.highlightLabel === "TOP_NOTED" ? "TOP NOTED" : "TOP ISSUE"} for all users.`
          : `Removed highlight from ${updated.ticketCode}.`,
        ticketCode: null,
      });
    } catch (err) {
      setAlert({
        show: true,
        variant: "danger",
        message: "Error updating highlight: " + err.message,
        ticketCode: null,
      });
    } finally {
      setUpdatingTicketId(null);
    }
  };

  const resetAuthModalState = () => {
    setOtpStep(false);
    setOtpCode("");
    setOtpInfo("");
    setAuthSuccessInfo("");
    setOtpCooldown(0);
    setLoginError("");
    setAuthFormLoadedAt(Date.now());
    setAuthTurnstileToken("");
    setAuthTurnstileResetKey((k) => k + 1);
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setLoginError("");
    setAuthSuccessInfo("");

    // Anti-bot honeypot check
    if (authForm.website && authForm.website.trim() !== "") {
      setLoginError("Automated request rejected.");
      return;
    }

    const emailCheck = validateEmail(authForm.email, "Email address");
    if (!emailCheck.valid) {
      setLoginError(emailCheck.error);
      return;
    }

    const botMeta = {
      formLoadedAt: authFormLoadedAt,
      turnstileToken: authTurnstileToken,
    };

    // Forgot Password / Email Password Reset Flow
    if (authMode === "reset") {
      if (otpStep) {
        const otpCheck = validateOtpCode(otpCode);
        if (!otpCheck.valid) {
          setLoginError(otpCheck.error);
          return;
        }
        const newPassCheck = validatePassword(authForm.password, {
          isRegister: true,
          confirmPassword: authForm.confirmPassword,
        });
        if (!newPassCheck.valid) {
          setLoginError(newPassCheck.error);
          return;
        }
        setAuthSubmitting(true);
        try {
          const result = await authService.confirmPasswordReset(
            emailCheck.value,
            otpCheck.value,
            authForm.password,
            authForm.website,
            botMeta
          );
          setAuthMode("login");
          setAuthForm({ name: "", email: emailCheck.value, password: "", confirmPassword: "", website: "" });
          resetAuthModalState();
          setAuthSuccessInfo(result.message);
        } catch (err) {
          setLoginError(err.message || "Unable to reset password. Please check your code and choose a new password.");
        } finally {
          setAuthSubmitting(false);
        }
        return;
      }

      setAuthSubmitting(true);
      try {
        const res = await authService.requestPasswordReset(emailCheck.value, authForm.website, botMeta);
        setOtpStep(true);
        setOtpCode("");
        setAuthForm((prev) => ({ ...prev, password: "", confirmPassword: "" }));
        setOtpInfo(res.message);
        setOtpCooldown(res.resendAfterSeconds || 60);
        setAuthTurnstileResetKey((k) => k + 1);
      } catch (err) {
        setLoginError(err.message || "Unable to send password reset code.");
      } finally {
        setAuthSubmitting(false);
      }
      return;
    }

    // Step 2: Verify 6-digit OTP for Login / Register
    if (otpStep) {
      const otpCheck = validateOtpCode(otpCode);
      if (!otpCheck.valid) {
        setLoginError(otpCheck.error);
        return;
      }
      setAuthSubmitting(true);
      try {
        const session =
          authMode === "register"
            ? await authService.verifyRegisterOtp(emailCheck.value, otpCheck.value)
            : await authService.verifyLoginOtp(emailCheck.value, otpCheck.value);
        setShowLoginModal(false);
        setAuthForm({ name: "", email: "", password: "", confirmPassword: "", website: "" });
        resetAuthModalState();
        setAlert({
          show: true,
          variant: "success",
          message: `Verified & signed in as ${session.user.name} (${session.user.email}).`,
          ticketCode: null,
        });
      } catch (err) {
        setLoginError(err.message || "Invalid or expired verification code.");
      } finally {
        setAuthSubmitting(false);
      }
      return;
    }

    // Step 1: Validate credentials and request OTP
    if (authMode === "register") {
      const nameCheck = validateName(authForm.name, "Full name");
      if (!nameCheck.valid) {
        setLoginError(nameCheck.error);
        return;
      }
    }

    const passCheck = validatePassword(authForm.password, {
      isRegister: authMode === "register",
      confirmPassword: authMode === "register" ? authForm.confirmPassword : undefined,
    });
    if (!passCheck.valid) {
      setLoginError(passCheck.error);
      return;
    }

    setAuthSubmitting(true);
    try {
      const challenge =
        authMode === "register"
          ? await authService.requestRegisterOtp(authForm.name.trim(), emailCheck.value, authForm.password, authForm.website, botMeta)
          : await authService.requestLoginOtp(emailCheck.value, authForm.password, authForm.website, botMeta);

      if (!challenge.otpRequired && challenge.session) {
        setShowLoginModal(false);
        setAuthForm({ name: "", email: "", password: "", confirmPassword: "", website: "" });
        resetAuthModalState();
        setAlert({
          show: true,
          variant: "success",
          message: `Signed in as Administrator (${challenge.session.user.email}).`,
          ticketCode: null,
        });
        return;
      }

      setOtpStep(true);
      setOtpCode("");
      setOtpInfo(challenge.message);
      setOtpCooldown(challenge.resendAfterSeconds || 60);
    } catch (err) {
      setLoginError(err.message || "Authentication failed. Please check your credentials.");
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (otpCooldown > 0 || authSubmitting) return;
    setLoginError("");
    setAuthSubmitting(true);
    try {
      const emailCheck = validateEmail(authForm.email, "Email address");
      const botMeta = { formLoadedAt: authFormLoadedAt, turnstileToken: authTurnstileToken };
      const challenge =
        authMode === "reset"
          ? await authService.requestPasswordReset(emailCheck.value, authForm.website, botMeta)
          : authMode === "register"
          ? await authService.requestRegisterOtp(authForm.name.trim(), emailCheck.value, authForm.password, authForm.website, botMeta)
          : await authService.requestLoginOtp(emailCheck.value, authForm.password, authForm.website, botMeta);
      setOtpInfo(challenge.message);
      setOtpCooldown(challenge.resendAfterSeconds || 60);
    } catch (err) {
      setLoginError(err.message || "Unable to resend verification code.");
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await authService.logout();
    setTicketsList([]);
    setAlert({
      show: true,
      variant: "info",
      message: "Signed out successfully.",
      ticketCode: null,
    });
  };

  // Submit Direct Contact Form
  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setAlert({ show: false, variant: "success", message: "", ticketCode: null });

    const nameCheck = validateName(contactData.name, "Your name");
    if (!nameCheck.valid) {
      setAlert({ show: true, variant: "danger", message: nameCheck.error, ticketCode: null });
      return;
    }
    const emailCheck = validateEmail(contactData.email, "Your email");
    if (!emailCheck.valid) {
      setAlert({ show: true, variant: "danger", message: emailCheck.error, ticketCode: null });
      return;
    }
    const subjectCheck = validateSingleLineField(contactData.subject, "Subject", {
      required: false,
      min: 3,
      max: 180,
    });
    if (!subjectCheck.valid) {
      setAlert({ show: true, variant: "danger", message: subjectCheck.error, ticketCode: null });
      return;
    }
    const msgCheck = validateMessageBody(contactData.message, "Message", {
      required: true,
      min: 10,
      max: 4000,
    });
    if (!msgCheck.valid) {
      setAlert({ show: true, variant: "danger", message: msgCheck.error, ticketCode: null });
      return;
    }

    setLoading(true);
    try {
      const response = await fetchWithTimeout(contactConfig.apiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: nameCheck.value,
          email: emailCheck.value,
          subject: subjectCheck.value || "Direct Portfolio Message",
          message: msgCheck.value,
          website: publicHoneypot,
          formLoadedAt: pageFormLoadedAt,
          turnstileToken: publicTurnstileToken,
        }),
      });

      const data = await safeParseJson(response);
      if (!response.ok) {
        throw new Error(extractApiErrorMessage(data, "Failed to submit contact message.", response.status));
      }

      setAlert({
        show: true,
        variant: "success",
        message: "Thank you! Your direct message has been delivered to Srikanth.",
        ticketCode: null,
      });
      setContactData({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setAlert({
        show: true,
        variant: "danger",
        message: err.message || "Unable to send message right now. Please try again.",
        ticketCode: null,
      });
    } finally {
      setLoading(false);
    }
  };

  // Submit Commercial Collaboration Form
  const handleCollabSubmit = async (e) => {
    e.preventDefault();
    setAlert({ show: false, variant: "success", message: "", ticketCode: null });

    const orgCheck = validateName(collabData.organization, "Organization / entity name", {
      required: true,
      min: 2,
      max: 120,
    });
    if (!orgCheck.valid) {
      setAlert({ show: true, variant: "danger", message: orgCheck.error, ticketCode: null });
      return;
    }
    const nameCheck = validateName(collabData.name, "Collaborator name");
    if (!nameCheck.valid) {
      setAlert({ show: true, variant: "danger", message: nameCheck.error, ticketCode: null });
      return;
    }
    const emailCheck = validateEmail(collabData.email, "Corporate / work email");
    if (!emailCheck.valid) {
      setAlert({ show: true, variant: "danger", message: emailCheck.error, ticketCode: null });
      return;
    }
    const proposalCheck = validateMessageBody(collabData.proposal, "Proposal details", {
      required: true,
      min: 20,
      max: 4000,
    });
    if (!proposalCheck.valid) {
      setAlert({ show: true, variant: "danger", message: proposalCheck.error, ticketCode: null });
      return;
    }

    setLoading(true);
    const formattedMessage = `
==================================================
COMMERCIAL COLLABORATION PROPOSAL
==================================================
Organization / Entity: ${orgCheck.value}
Collaborator Name:     ${nameCheck.value}
Work Email:            ${emailCheck.value}
Collaboration Domain:  ${collabData.collabType}
Expected Timeline:     ${collabData.timeline}
Budget / Scope Model:  ${collabData.budgetScope}

Detailed Proposal & Vision:
--------------------------------------------------
${proposalCheck.value}
==================================================
    `.trim();

    const payload = {
      name: `${nameCheck.value} (${orgCheck.value})`,
      email: emailCheck.value,
      subject: `[Commercial Collaboration] ${collabData.collabType} - ${orgCheck.value}`,
      message: formattedMessage,
      website: publicHoneypot,
      formLoadedAt: pageFormLoadedAt,
      turnstileToken: publicTurnstileToken,
    };

    try {
      const response = await fetchWithTimeout(contactConfig.apiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await safeParseJson(response);
      if (!response.ok) {
        throw new Error(extractApiErrorMessage(data, "Failed to submit collaboration proposal.", response.status));
      }

      setAlert({
        show: true,
        variant: "success",
        message: `Collaboration proposal submitted successfully! A direct notification has been dispatched to ${contactConfig.YOUR_EMAIL}.`,
        ticketCode: null,
      });

      setCollabData({
        name: "",
        email: "",
        organization: "",
        collabType: "Enterprise Architecture Consulting",
        timeline: "1-3 Months",
        budgetScope: "Flexible / To Discuss",
        proposal: "",
      });
    } catch (err) {
      setAlert({
        show: true,
        variant: "danger",
        message: err.message || "Unable to submit collaboration proposal right now. Please try again.",
        ticketCode: null,
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchMyGrievances = useCallback(async () => {
    const session = authService.getSession();
    if (!session.isAuthenticated) {
      setMyGrievances([]);
      return;
    }
    setLoadingGrievances(true);
    try {
      const res = await authService.authorizedFetch(contactConfig.myGrievancesEndpoint, { method: "GET" });
      if (res.ok) {
        const list = await safeParseJson(res);
        setMyGrievances(Array.isArray(list) ? list : Array.isArray(list?.value) ? list.value : []);
      }
    } catch {
      // Ignore transient fetch errors
    } finally {
      setLoadingGrievances(false);
    }
  }, []);

  const collectGrievanceDiagnostics = useCallback(async () => {
    setGrievanceMeta((prev) => ({ ...prev, collecting: true, error: "" }));

    // 1. System details (synchronous browser & device telemetry)
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Unknown";
    const systemSummary = [
      `Platform: ${navigator.platform || "Unknown"}`,
      `Language: ${navigator.language || "Unknown"}`,
      `Timezone: ${tz}`,
      `Screen: ${window.screen?.width || 0}x${window.screen?.height || 0}`,
      `CPU Cores: ${navigator.hardwareConcurrency || "N/A"}`,
      `Device Memory: ${navigator.deviceMemory ? `${navigator.deviceMemory}GB` : "N/A"}`,
      `UserAgent: ${navigator.userAgent || "Unknown"}`,
    ].join(" | ");

    // 2. IP Details lookup (bounded by 6s timeout so popup never hangs)
    let ipSummary = "";
    try {
      const ipRes = await fetchWithTimeout(
        "https://ipapi.co/json/",
        { headers: { Accept: "application/json" } },
        6000
      );
      if (ipRes.ok) {
        const d = await safeParseJson(ipRes);
        if (d && d.ip) {
          ipSummary = [
            `IP: ${d.ip}`,
            d.city ? `City: ${d.city}` : null,
            d.region ? `Region: ${d.region}` : null,
            d.country_name ? `Country: ${d.country_name}` : null,
            d.org ? `ISP: ${d.org}` : null,
          ]
            .filter(Boolean)
            .join(", ");
        }
      }
    } catch {
      // Fallback to ipify
      try {
        const fallback = await fetchWithTimeout("https://api.ipify.org?format=json", {}, 6000);
        if (fallback.ok) {
          const d = await safeParseJson(fallback);
          if (d?.ip) ipSummary = `IP: ${d.ip}`;
        }
      } catch {
        // Leave empty to prompt user
      }
    }

    // 3. Browser Geolocation (Location)
    let locationSummary = "";
    let locationGranted = false;
    let geoError = "";
    if (navigator.geolocation) {
      await new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude, longitude, accuracy } = pos.coords;
            locationSummary = `Lat: ${latitude.toFixed(5)}, Lng: ${longitude.toFixed(5)} (±${Math.round(accuracy)}m)`;
            locationGranted = true;
            resolve();
          },
          (err) => {
            geoError =
              err.code === 1
                ? "Location permission was denied."
                : "Unable to automatically detect your device location.";
            resolve();
          },
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
        );
      });
    } else {
      geoError = "Browser geolocation is not supported on this device.";
    }

    const missingLocation = !locationSummary;
    const missingIp = !ipSummary;

    setGrievanceMeta({
      locationInfo: locationSummary,
      ipDetails: ipSummary,
      systemDetails: systemSummary,
      collecting: false,
      locationGranted,
      error: missingLocation || missingIp ? geoError || "Required location or IP details could not be captured." : "",
    });

    if (missingLocation || missingIp) {
      setManualLocationInput((prev) => prev || locationSummary);
      setManualIpInput((prev) => prev || ipSummary);
      setShowGrievanceDetailsModal(true);
    } else {
      setShowGrievanceDetailsModal(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "grievance" && !isAdmin) {
      if (!grievanceMeta.locationInfo || !grievanceMeta.ipDetails || !grievanceMeta.systemDetails) {
        collectGrievanceDiagnostics();
      }
    }
  }, [activeTab, isAdmin, collectGrievanceDiagnostics, grievanceMeta.locationInfo, grievanceMeta.ipDetails, grievanceMeta.systemDetails]);

  useEffect(() => {
    if (activeTab === "grievance" && isAuthenticated && !isAdmin) {
      fetchMyGrievances();
    } else if (!isAuthenticated) {
      setMyGrievances([]);
    }
  }, [activeTab, isAuthenticated, isAdmin, fetchMyGrievances]);

  const handleSaveManualGrievanceDetails = (e) => {
    e.preventDefault();
    const locRaw = manualLocationInput || grievanceMeta.locationInfo || "";
    const ipRaw = manualIpInput || grievanceMeta.ipDetails || "";

    const locCheck = validateLocationInfo(locRaw);
    if (!locCheck.valid) {
      setGrievanceMeta((prev) => ({
        ...prev,
        error: locCheck.error,
      }));
      return;
    }

    const ipCheck = validateIpDetails(ipRaw);
    if (!ipCheck.valid) {
      setGrievanceMeta((prev) => ({
        ...prev,
        error: ipCheck.error,
      }));
      return;
    }

    setGrievanceMeta((prev) => ({
      ...prev,
      locationInfo: locCheck.value,
      ipDetails: ipCheck.value,
      error: "",
    }));
    setManualLocationInput(locCheck.value);
    setManualIpInput(ipCheck.value);
    setShowGrievanceDetailsModal(false);
  };

  const handleGrievanceSubmit = async (e) => {
    e.preventDefault();
    const locCheck = validateLocationInfo(grievanceMeta.locationInfo);
    const ipCheck = validateIpDetails(grievanceMeta.ipDetails);
    if (!locCheck.valid || !ipCheck.valid || !grievanceMeta.systemDetails) {
      setManualLocationInput(grievanceMeta.locationInfo || "");
      setManualIpInput(grievanceMeta.ipDetails || "");
      setGrievanceMeta((prev) => ({
        ...prev,
        error:
          (!locCheck.valid && locCheck.error) ||
          (!ipCheck.valid && ipCheck.error) ||
          "Location, IP details, and system details are required before filing a grievance.",
      }));
      setShowGrievanceDetailsModal(true);
      return;
    }

    const nameCheck = validateName(grievanceData.name, "Your name");
    if (!nameCheck.valid) {
      setAlert({ show: true, variant: "danger", message: nameCheck.error, ticketCode: null });
      return;
    }
    const emailCheck = validateEmail(grievanceData.email, "Your email");
    if (!emailCheck.valid) {
      setAlert({ show: true, variant: "danger", message: emailCheck.error, ticketCode: null });
      return;
    }
    const subjectCheck = validateSingleLineField(grievanceData.subject, "Grievance subject", {
      required: true,
      min: 5,
      max: 180,
    });
    if (!subjectCheck.valid) {
      setAlert({ show: true, variant: "danger", message: subjectCheck.error, ticketCode: null });
      return;
    }
    const descCheck = validateMessageBody(grievanceData.description, "Grievance description", {
      required: true,
      min: 15,
      max: 4000,
    });
    if (!descCheck.valid) {
      setAlert({ show: true, variant: "danger", message: descCheck.error, ticketCode: null });
      return;
    }

    setLoading(true);
    setAlert({ show: false, variant: "success", message: "", ticketCode: null });
    try {
      const payload = {
        name: nameCheck.value,
        email: emailCheck.value,
        category: grievanceData.category,
        subject: subjectCheck.value,
        description: descCheck.value,
        locationInfo: locCheck.value,
        ipDetails: ipCheck.value,
        systemDetails: grievanceMeta.systemDetails,
        website: publicHoneypot,
        formLoadedAt: pageFormLoadedAt,
        turnstileToken: publicTurnstileToken,
      };
      const res = isAuthenticated
        ? await authService.authorizedFetch(contactConfig.grievancesEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetchWithTimeout(contactConfig.grievancesEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
      const data = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(data, "Failed to submit grievance.", res.status));
      }
      setAlert({
        show: true,
        variant: "success",
        message: "Your grievance has been filed. Once an administrator replies, the response will be sent to your email and the grievance will be closed.",
        ticketCode: data.grievanceCode || null,
      });
      setGrievanceData({
        name: currentUser?.name || "",
        email: currentUser?.email || "",
        category: "Service / Product",
        subject: "",
        description: "",
      });
      if (isAuthenticated) {
        fetchMyGrievances();
      }
    } catch (err) {
      setAlert({
        show: true,
        variant: "danger",
        message: err.message || "Unable to file grievance right now.",
        ticketCode: null,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMyData = async (e) => {
    e.preventDefault();
    setDeleteError("");
    if (deleteConfirmText.trim().toUpperCase() !== "DELETE") {
      setDeleteError('Please type "DELETE" to confirm permanent removal of your account and data.');
      return;
    }
    const reasonCheck = validateMessageBody(deleteReason, "Reason for leaving", {
      required: false,
      min: 0,
      max: 500,
    });
    if (!reasonCheck.valid) {
      setDeleteError(reasonCheck.error);
      return;
    }
    setDeletingAccount(true);
    try {
      const res = await authService.deleteMyAccountAndData(reasonCheck.value);
      setShowDeleteDataModal(false);
      setDeleteReason("");
      setDeleteConfirmText("");
      setTicketsList([]);
      setMyGrievances([]);
      setAlert({
        show: true,
        variant: "info",
        message:
          res.message ||
          "Your account and all data have been permanently removed from the website and databases. A confirmation email has been sent.",
        ticketCode: null,
      });
    } catch (err) {
      setDeleteError(err.message || "Failed to delete your data. Please try again.");
    } finally {
      setDeletingAccount(false);
    }
  };

  // Submit Issue Ticket
  const handleTicketSubmit = async (e) => {
    e.preventDefault();
    setAlert({ show: false, variant: "success", message: "", ticketCode: null });

    const allowedSources = [
      "Go-Seek",
      "Portfolio",
      "Srikanthy-Portfolio",
      "go-seek-backend",
      "auth-service",
      "email-service",
      "Atonomous-Agent",
    ];
    const allowedPriorities = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
    const safeSource = allowedSources.includes(ticketData.appSource) ? ticketData.appSource : "Go-Seek";
    const safePriority = allowedPriorities.includes(ticketData.priority) ? ticketData.priority : "MEDIUM";

    const titleCheck = validateSingleLineField(ticketData.title, "Issue title", {
      required: true,
      min: 5,
      max: 180,
    });
    if (!titleCheck.valid) {
      setAlert({ show: true, variant: "danger", message: titleCheck.error, ticketCode: null });
      return;
    }
    const nameCheck = validateName(ticketData.userName, "Your name", {
      required: false,
      min: 2,
      max: 100,
    });
    if (!nameCheck.valid) {
      setAlert({ show: true, variant: "danger", message: nameCheck.error, ticketCode: null });
      return;
    }
    const emailCheck = validateEmail(ticketData.userEmail, "Reporter email");
    if (!emailCheck.valid) {
      setAlert({ show: true, variant: "danger", message: emailCheck.error, ticketCode: null });
      return;
    }
    const descCheck = validateMessageBody(ticketData.description, "Issue details", {
      required: true,
      min: 10,
      max: 4000,
    });
    if (!descCheck.valid) {
      setAlert({ show: true, variant: "danger", message: descCheck.error, ticketCode: null });
      return;
    }

    const payload = {
      appSource: safeSource,
      priority: safePriority,
      title: titleCheck.value,
      userName: nameCheck.value,
      userEmail: emailCheck.value,
      description: descCheck.value,
      website: publicHoneypot,
      formLoadedAt: pageFormLoadedAt,
      turnstileToken: publicTurnstileToken,
    };

    setLoading(true);
    try {
      const response = isAuthenticated
        ? await authService.authorizedFetch(contactConfig.ticketEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetchWithTimeout(contactConfig.ticketEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

      const data = await safeParseJson(response);
      if (!response.ok) {
        throw new Error(extractApiErrorMessage(data, "Failed to create issue ticket.", response.status));
      }

      setAlert({
        show: true,
        variant: "success",
        message: isAuthenticated
          ? `Issue ticket logged successfully! View it anytime under 'My Tickets & Status'.`
          : `Issue ticket logged successfully! Sign in with ${emailCheck.value} under 'My Tickets & Status' to view all your raised tickets.`,
        ticketCode: data.ticketCode,
      });

      setTicketData({
        appSource: "Go-Seek",
        title: "",
        description: "",
        userName: currentUser?.name || "",
        userEmail: currentUser?.email || "",
        priority: "MEDIUM",
      });
    } catch (err) {
      setAlert({
        show: true,
        variant: "danger",
        message: err.message || "Unable to submit ticket right now. Please try again.",
        ticketCode: null,
      });
    } finally {
      setLoading(false);
    }
  };

  const getPriorityBadgeClass = (p) => {
    switch (p?.toUpperCase()) {
      case "CRITICAL":
        return "bg-danger";
      case "HIGH":
        return "bg-warning text-dark";
      case "MEDIUM":
        return "bg-primary";
      default:
        return "bg-secondary";
    }
  };

  const getStatusBadgeClass = (s) => {
    switch (s?.toUpperCase()) {
      case "RESOLVED":
        return "bg-success";
      case "IN_PROGRESS":
        return "bg-info text-dark";
      case "CLOSED":
        return "bg-dark";
      default:
        return "bg-warning text-dark";
    }
  };

  return (
    <HelmetProvider>
      <Container className="contact-page-container pb-5">
        <Helmet>
          <meta charSet="utf-8" />
          <title>{`${meta.title} | Commercial Collaboration & Support`}</title>
          <meta name="description" content={meta.description} />
        </Helmet>

        {/* Back Link (only for guests who do not have the vertical sidebar) */}
        {!isAuthenticated && (
          <div className="mb-3 pt-4">
            <Link to="/" className="back-to-home-link d-inline-flex align-items-center text-decoration-none">
              <FiArrowLeft className="me-2" />
              <span>Back to Portfolio Overview</span>
            </Link>
          </div>
        )}

        <Row className="mb-4 mt-2">
          <Col lg="10">
            <h1 className="display-4 mb-2">{t("contact_me")} &amp; Commercial Desk</h1>
            <p className="text-muted contact-header-sub">
              Partner on high-performance enterprise systems, submit a commercial collaboration proposal, or manage issue tickets.
            </p>
            <hr className="t_border my-4 ml-0 text-left" />
          </Col>
        </Row>

        {/* Navigation Tabs (Direct Message & Commercial Collaboration hidden for Admins) */}
        <div className="contact-mode-tabs mb-4">
          {!isAdmin && (
            <>
              <button
                type="button"
                className={`contact-mode-btn ${activeTab === "contact" ? "active" : ""}`}
                onClick={() => selectTab("contact")}
              >
                <FiMessageSquare className="me-2" />
                <span>Direct Message</span>
              </button>

              <button
                type="button"
                className={`contact-mode-btn ${activeTab === "collab" ? "active" : ""}`}
                onClick={() => selectTab("collab")}
              >
                <FiBriefcase className="me-2" />
                <span>Commercial Collaboration</span>
                <span className="badge-new ms-2">Commercial</span>
              </button>
            </>
          )}

          <button
            type="button"
            className={`contact-mode-btn ${activeTab === "ticket" ? "active" : ""}`}
            onClick={() => selectTab("ticket")}
          >
            <FiLifeBuoy className="me-2" />
            <span>Submit Ticket</span>
          </button>

          <button
            type="button"
            className={`contact-mode-btn ${activeTab === "registry" ? "active" : ""}`}
            onClick={() => selectTab("registry")}
          >
            <FiList className="me-2" />
            <span>{isAdmin ? "All Tickets & Status" : "My Tickets & Status"}</span>
            {isAuthenticated && (
              <span className={`badge ${isAdmin ? "bg-success" : "bg-primary"} ms-2`}>
                {isAdmin ? "Admin" : "User"}
              </span>
            )}
          </button>

          {!isAdmin && (
            <button
              type="button"
              className={`contact-mode-btn ${activeTab === "grievance" ? "active" : ""}`}
              onClick={() => selectTab("grievance")}
            >
              <FiFileText className="me-2" />
              <span>File Grievance</span>
            </button>
          )}
        </div>

        {alert.show && (
          <Alert
            variant={alert.variant}
            className="rounded-3 mb-4 shadow-sm"
            onClose={() => setAlert({ show: false })}
            dismissible
          >
            <div className="d-flex align-items-center gap-2">
              {alert.variant === "success" ? <FiCheckCircle size={20} /> : <FiAlertCircle size={20} />}
              <div>
                <strong>{alert.message}</strong>
                {alert.ticketCode && (
                  <div className="mt-1">
                    Your Ticket Tracking Reference: <span className="badge bg-primary fs-6">{alert.ticketCode}</span>
                  </div>
                )}
              </div>
            </div>
          </Alert>
        )}

        <Row className="sec_sp">
          {/* Left Info Panel */}
          <Col lg="4" className="mb-4">
            <div className="contact-info-card p-4 rounded-3 h-100">
              <h3 className="color_sec mb-3">
                {activeTab === "collab"
                  ? "Enterprise Partnerships"
                  : activeTab === "registry"
                  ? "Ticket Management"
                  : activeTab === "ticket"
                  ? "Support Desk"
                  : t("get_in_touch")}
              </h3>
              <p className="contact-desc">
                {activeTab === "collab"
                  ? "Open for commercial software licensing, enterprise hardware telemetry driver integrations, and dedicated full-stack architecture contracts."
                  : activeTab === "registry"
                  ? "View tickets highlighted by your email address or authenticate as Administrator to review and update lifecycle statuses in real-time."
                  : contactConfig.description}
              </p>

              <div className="contact-details mt-4">
                <div className="contact-item d-flex align-items-center mb-3">
                  <FiMail className="contact-icon me-3 text-primary" />
                  <div>
                    <span className="contact-label d-block text-muted small">Direct Developer Email</span>
                    <a href={`mailto:${contactConfig.YOUR_EMAIL}`} className="contact-val">
                      {contactConfig.YOUR_EMAIL}
                    </a>
                  </div>
                </div>

                <div className="contact-backend-pill p-3 mt-4 rounded-3">
                  <div className="small font-monospace text-success mb-1">● DIRECT SUPPORT</div>
                  <div className="small text-muted">
                    Inquiries, proposals, grievances, and tickets are delivered directly with status updates.
                  </div>
                </div>

                {/* Authentication Status Pill */}
                <div className="admin-status-pill p-3 mt-3 rounded-3">
                  <div className="d-flex align-items-center justify-content-between">
                    <span className="small text-muted d-flex align-items-center gap-1">
                      {isAuthenticated ? <FiUnlock className="text-success" /> : <FiLock className="text-muted" />}
                      Account:
                    </span>
                    {isAuthenticated ? (
                      <span className={`badge ${isAdmin ? "bg-success" : "bg-primary"}`}>
                        {isAdmin ? "Administrator" : "Authenticated User"}
                      </span>
                    ) : (
                      <button
                        className="btn btn-sm btn-outline-primary py-0 px-2"
                        onClick={() => {
                          setAuthMode("login");
                          setLoginError("");
                          setShowLoginModal(true);
                        }}
                      >
                        Sign In / Register
                      </button>
                    )}
                  </div>
                  {isAuthenticated && currentUser && (
                    <>
                      <div className="mt-2 d-flex align-items-center justify-content-between">
                        <span className="small text-truncate" style={{ maxWidth: "180px" }} title={currentUser.email}>
                          {currentUser.email}
                        </span>
                        <button className="btn btn-sm btn-link text-danger p-0 text-decoration-none" onClick={handleLogout}>
                          Sign Out
                        </button>
                      </div>
                      {!isAdmin && (
                        <div className="mt-2 pt-2 border-top">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger w-100 d-inline-flex align-items-center justify-content-center gap-1"
                            onClick={() => {
                              setDeleteError("");
                              setDeleteReason("");
                              setDeleteConfirmText("");
                              setShowDeleteDataModal(true);
                            }}
                          >
                            <FiTrash2 size={13} /> Delete My Data &amp; Account
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </Col>

          {/* Right Action Panel */}
          <Col lg="8">
            {/* ========================================================
                TAB 1: DIRECT CONTACT FORM
            ======================================================== */}
            {!isAdmin && activeTab === "contact" && (
              <div className="contact-form-wrap p-4 rounded-3">
                <h4 className="mb-3">Send a Direct Message</h4>
                <form onSubmit={handleContactSubmit} className="contact__form">
                  <Row>
                    <Col md="6" className="form-group mb-3">
                      <label className="form-label small text-muted">Your Name *</label>
                      <input
                        className="form-control rounded-2"
                        name="name"
                        placeholder={t("name")}
                        value={contactData.name}
                        type="text"
                        maxLength={100}
                        required
                        onChange={(e) => setContactData({ ...contactData, name: e.target.value })}
                      />
                    </Col>
                    <Col md="6" className="form-group mb-3">
                      <label className="form-label small text-muted">Your Email *</label>
                      <input
                        className="form-control rounded-2"
                        name="email"
                        placeholder={t("email")}
                        type="email"
                        maxLength={254}
                        value={contactData.email}
                        required
                        onChange={(e) => setContactData({ ...contactData, email: e.target.value })}
                      />
                    </Col>
                  </Row>

                  <div className="form-group mb-3">
                    <label className="form-label small text-muted">Subject</label>
                    <input
                      className="form-control rounded-2"
                      name="subject"
                      placeholder="e.g. Project Collaboration Inquiry"
                      type="text"
                      maxLength={180}
                      value={contactData.subject}
                      onChange={(e) => setContactData({ ...contactData, subject: e.target.value })}
                    />
                  </div>

                  <div className="form-group mb-4">
                    <label className="form-label small text-muted">Message *</label>
                    <textarea
                      className="form-control rounded-2"
                      name="message"
                      placeholder={t("message")}
                      rows="5"
                      maxLength={4000}
                      value={contactData.message}
                      onChange={(e) => setContactData({ ...contactData, message: e.target.value })}
                      required
                    ></textarea>
                  </div>

                  <button className="btn btn-primary px-4 py-2 d-inline-flex align-items-center gap-2" type="submit" disabled={loading}>
                    {loading ? <Spinner animation="border" size="sm" /> : <FiSend />}
                    <span>{loading ? t("sending") : t("send")}</span>
                  </button>
                </form>
              </div>
            )}

            {/* ========================================================
                TAB 2: COMMERCIAL COLLABORATION FORM
            ======================================================== */}
            {!isAdmin && activeTab === "collab" && (
              <div className="collab-form-wrap p-4 rounded-3">
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <h4 className="mb-0">Commercial Collaboration Proposal</h4>
                  <span className="badge bg-primary">Partnership Portal</span>
                </div>
                <p className="text-muted small mb-4">
                  Submit enterprise collaboration proposals, software integration inquiries, or commercial contracts directly for evaluation.
                </p>

                <form onSubmit={handleCollabSubmit} className="contact__form">
                  <Row>
                    <Col md="6" className="form-group mb-3">
                      <label className="form-label small text-muted">Organization / Entity Name *</label>
                      <input
                        className="form-control rounded-2"
                        placeholder="Company, Startup, or Lab"
                        value={collabData.organization}
                        type="text"
                        maxLength={120}
                        required
                        onChange={(e) => setCollabData({ ...collabData, organization: e.target.value })}
                      />
                    </Col>
                    <Col md="6" className="form-group mb-3">
                      <label className="form-label small text-muted">Collaborator Name *</label>
                      <input
                        className="form-control rounded-2"
                        placeholder="Lead / Representative Name"
                        value={collabData.name}
                        type="text"
                        maxLength={100}
                        required
                        onChange={(e) => setCollabData({ ...collabData, name: e.target.value })}
                      />
                    </Col>
                  </Row>

                  <Row>
                    <Col md="6" className="form-group mb-3">
                      <label className="form-label small text-muted">Corporate / Work Email *</label>
                      <input
                        className="form-control rounded-2"
                        placeholder="representative@organization.com"
                        type="email"
                        maxLength={254}
                        value={collabData.email}
                        required
                        onChange={(e) => setCollabData({ ...collabData, email: e.target.value })}
                      />
                    </Col>
                    <Col md="6" className="form-group mb-3">
                      <label className="form-label small text-muted">Collaboration Model *</label>
                      <select
                        className="form-control rounded-2"
                        value={collabData.collabType}
                        onChange={(e) => setCollabData({ ...collabData, collabType: e.target.value })}
                      >
                        <option value="Enterprise Architecture Consulting">Enterprise Architecture Consulting</option>
                        <option value="Commercial Licensing / Partnership">Commercial Software Licensing / Partnership</option>
                        <option value="Custom Hardware Telemetry Development">Custom Hardware Telemetry Driver Development</option>
                        <option value="System Integration & Cloud Migration">System Integration &amp; Cloud Migration</option>
                        <option value="Open-Source Advisory & Sponsorship">Open-Source Advisory &amp; Sponsorship</option>
                      </select>
                    </Col>
                  </Row>

                  <Row>
                    <Col md="6" className="form-group mb-3">
                      <label className="form-label small text-muted">Projected Timeline</label>
                      <select
                        className="form-control rounded-2"
                        value={collabData.timeline}
                        onChange={(e) => setCollabData({ ...collabData, timeline: e.target.value })}
                      >
                        <option value="Immediate (< 1 Month)">Immediate (&lt; 1 Month)</option>
                        <option value="1-3 Months">1-3 Months</option>
                        <option value="3-6 Months">3-6 Months</option>
                        <option value="Long-term Strategic (> 6 Months)">Long-term Strategic (&gt; 6 Months)</option>
                        <option value="Flexible Roadmap">Flexible Roadmap</option>
                      </select>
                    </Col>
                    <Col md="6" className="form-group mb-3">
                      <label className="form-label small text-muted">Budget / Scope Model</label>
                      <select
                        className="form-control rounded-2"
                        value={collabData.budgetScope}
                        onChange={(e) => setCollabData({ ...collabData, budgetScope: e.target.value })}
                      >
                        <option value="Tier 1: < $5,000 (Advisory / Small Project)">Tier 1: &lt; $5,000 (Advisory / Small)</option>
                        <option value="Tier 2: $5,000 - $20,000 (Core Module)">Tier 2: $5,000 - $20,000 (Core Module)</option>
                        <option value="Tier 3: $20,000+ (Full Enterprise Solution)">Tier 3: $20,000+ (Full Enterprise Solution)</option>
                        <option value="Equity / Revenue-Share Model">Equity / Revenue-Share Model</option>
                        <option value="Flexible / To Discuss">Flexible / To Discuss</option>
                      </select>
                    </Col>
                  </Row>

                  <div className="form-group mb-4">
                    <label className="form-label small text-muted">Proposal Scope, Objectives &amp; Technical Requirements *</label>
                    <textarea
                      className="form-control rounded-2"
                      placeholder="Outline the collaboration goals, architecture requirements, technology stack, and desired outcomes..."
                      rows="5"
                      maxLength={4000}
                      value={collabData.proposal}
                      onChange={(e) => setCollabData({ ...collabData, proposal: e.target.value })}
                      required
                    ></textarea>
                  </div>

                  <button className="btn btn-primary px-4 py-2 d-inline-flex align-items-center gap-2" type="submit" disabled={loading}>
                    {loading ? <Spinner animation="border" size="sm" /> : <FiBriefcase />}
                    <span>{loading ? "Submitting Proposal…" : "Submit Collaboration Proposal"}</span>
                  </button>
                </form>
              </div>
            )}

            {/* ========================================================
                TAB 3: ISSUE TICKET SUBMISSION
            ======================================================== */}
            {activeTab === "ticket" && (
              <div className="ticket-form-wrap p-4 rounded-3">
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <h4 className="mb-0">Report Application Defect</h4>
                  <span className="badge bg-warning text-dark">Automated Support Dispatch</span>
                </div>
                <p className="text-muted small mb-4">
                  Log a defect or technical issue found in <strong>Go-Seek</strong> or this <strong>Portfolio</strong>.
                </p>

                <form onSubmit={handleTicketSubmit} className="contact__form">
                  <Row>
                    <Col md="6" className="form-group mb-3">
                      <label className="form-label small text-muted">Application Source *</label>
                      <select
                        className="form-control rounded-2"
                        value={ticketData.appSource}
                        onChange={(e) => setTicketData({ ...ticketData, appSource: e.target.value })}
                        required
                      >
                        <option value="Go-Seek">Go-Seek Application</option>
                        <option value="Portfolio">Portfolio Website (srikanthy)</option>
                        <option value="go-seek-backend">Go-Seek Backend API</option>
                        <option value="auth-service">Auth Service</option>
                        <option value="email-service">Email Service</option>
                        <option value="Atonomous-Agent">Autonomous AI Agent</option>
                      </select>
                    </Col>
                    <Col md="6" className="form-group mb-3">
                      <label className="form-label small text-muted">Priority / Severity *</label>
                      <select
                        className="form-control rounded-2"
                        value={ticketData.priority}
                        onChange={(e) => setTicketData({ ...ticketData, priority: e.target.value })}
                        required
                      >
                        <option value="LOW">Low - Visual / Minor glitch</option>
                        <option value="MEDIUM">Medium - Functional bug</option>
                        <option value="HIGH">High - Broken feature</option>
                        <option value="CRITICAL">Critical - Crash / Blocker</option>
                      </select>
                    </Col>
                  </Row>

                  <div className="form-group mb-3">
                    <label className="form-label small text-muted">Issue Title / Summary *</label>
                    <input
                      className="form-control rounded-2"
                      placeholder="e.g. High CPU utilization reporting mismatch"
                      type="text"
                      maxLength={180}
                      value={ticketData.title}
                      required
                      onChange={(e) => setTicketData({ ...ticketData, title: e.target.value })}
                    />
                  </div>

                  <Row>
                    <Col md="6" className="form-group mb-3">
                      <label className="form-label small text-muted">Your Name</label>
                      <input
                        className="form-control rounded-2"
                        placeholder="Reporter Name"
                        type="text"
                        maxLength={100}
                        value={ticketData.userName}
                        onChange={(e) => setTicketData({ ...ticketData, userName: e.target.value })}
                      />
                    </Col>
                    <Col md="6" className="form-group mb-3">
                      <label className="form-label small text-muted">Reporter Email *</label>
                      <input
                        className="form-control rounded-2"
                        placeholder="email@example.com"
                        type="email"
                        maxLength={254}
                        value={ticketData.userEmail}
                        required
                        onChange={(e) => setTicketData({ ...ticketData, userEmail: e.target.value })}
                      />
                    </Col>
                  </Row>

                  <div className="form-group mb-4">
                    <label className="form-label small text-muted">Issue Details &amp; Steps to Reproduce *</label>
                    <textarea
                      className="form-control rounded-2"
                      placeholder="Describe what occurred, your device or OS, and expected behavior..."
                      rows="4"
                      maxLength={4000}
                      value={ticketData.description}
                      onChange={(e) => setTicketData({ ...ticketData, description: e.target.value })}
                      required
                    ></textarea>
                  </div>

                  <button className="btn btn-warning px-4 py-2 d-inline-flex align-items-center gap-2 fw-semibold" type="submit" disabled={loading}>
                    {loading ? <Spinner animation="border" size="sm" /> : <FiLifeBuoy />}
                    <span>{loading ? "Submitting Ticket…" : "Submit Issue Ticket"}</span>
                  </button>
                </form>
              </div>
            )}

            {/* ========================================================
                TAB 4: TICKET REGISTRY & STATUS MANAGEMENT
            ======================================================== */}
            {activeTab === "registry" && (
              <div className="registry-wrap p-4 rounded-3">
                {/* Highlighted Portfolio Top Issues & Top Noted shown inside My Tickets & Status */}
                <HighlightedTickets
                  source="Portfolio"
                  title="Portfolio — Top Issues & Top Noted"
                  refreshTrigger={highlightRefreshKey}
                />

                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
                  <div>
                    <h4 className="mb-1">
                      {isAdmin && viewScope === "all"
                        ? "All Raised Tickets (Admin Console)"
                        : "My Raised Tickets & Lifecycle Status"}
                    </h4>
                    <p className="text-muted small mb-0">
                      {!isAuthenticated
                        ? "Sign in with your account to view tickets you raised, or sign in as Administrator to manage all tickets."
                        : isAdmin
                        ? `Signed in as Administrator (${currentUser?.email}). Viewing ${viewScope === "all" ? "all tickets across users" : "your own raised tickets"}.`
                        : `Signed in as ${currentUser?.name} (${currentUser?.email}). Showing all tickets raised from your account.`}
                    </p>
                  </div>

                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    {isAdmin && (
                      <Link to="/admin" className="btn btn-sm btn-success">
                        <FiShield className="me-1" /> Full Admin Dashboard
                      </Link>
                    )}
                    {isAuthenticated && (
                      <Button variant="outline-secondary" size="sm" onClick={fetchTickets} disabled={loadingTickets}>
                        {loadingTickets ? (
                          <Spinner animation="border" size="sm" className="me-1" />
                        ) : (
                          <FiRefreshCw className="me-1" />
                        )}
                        {loadingTickets ? "Refreshing…" : "Refresh"}
                      </Button>
                    )}
                    {!isAuthenticated ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setAuthMode("login");
                          setLoginError("");
                          setShowLoginModal(true);
                        }}
                      >
                        <FiLock className="me-1" /> Sign In / Register
                      </Button>
                    ) : (
                      <Button variant="outline-danger" size="sm" onClick={handleLogout}>
                        <FiUnlock className="me-1" /> Sign Out
                      </Button>
                    )}
                  </div>
                </div>

                {/* Unauthenticated Prompt */}
                {!isAuthenticated ? (
                  <div className="text-center py-5 border rounded-3 p-4">
                    <FiShield className="fs-1 mb-3 text-primary" />
                    <h5>Authentication Required</h5>
                    <p className="text-muted small mb-4 mx-auto" style={{ maxWidth: "460px" }}>
                      Sign in to view the tickets you raised, or create an account to track your requests.
                    </p>
                    <div className="d-flex justify-content-center gap-2 flex-wrap">
                      <Button
                        variant="primary"
                        onClick={() => {
                          setAuthMode("login");
                          setLoginError("");
                          setShowLoginModal(true);
                        }}
                      >
                        <FiLock className="me-1" /> Sign In
                      </Button>
                      <Button
                        variant="outline-primary"
                        onClick={() => {
                          setAuthMode("register");
                          setLoginError("");
                          setShowLoginModal(true);
                        }}
                      >
                        Create User Account
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Admin Scope Switcher & Filters */}
                    <div className="search-filter-box p-3 rounded-3 mb-4">
                      {isAdmin && (
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                          <div className="btn-group btn-group-sm" role="group" aria-label="Ticket view scope">
                            <button
                              type="button"
                              className={`btn ${viewScope === "all" ? "btn-primary" : "btn-outline-primary"}`}
                              onClick={() => setViewScope("all")}
                            >
                              All Tickets (Admin)
                            </button>
                            <button
                              type="button"
                              className={`btn ${viewScope === "my" ? "btn-primary" : "btn-outline-primary"}`}
                              onClick={() => setViewScope("my")}
                            >
                              My Raised Tickets
                            </button>
                          </div>
                          <span className="badge bg-success-subtle text-success border border-success-subtle">
                            {ticketsList.length} {ticketsList.length === 1 ? "ticket" : "tickets"} found
                          </span>
                        </div>
                      )}

                      <div className="row g-2 align-items-center">
                        <div className="col-sm-4">
                          <select
                            className="form-select form-select-sm"
                            value={filterSource}
                            onChange={(e) => setFilterSource(e.target.value)}
                            aria-label="Filter by application source"
                          >
                            <option value="">All Sources</option>
                            <option value="Go-Seek">Go-Seek</option>
                            <option value="Portfolio">Portfolio</option>
                          </select>
                        </div>
                        <div className="col-sm-4">
                          <select
                            className="form-select form-select-sm"
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            aria-label="Filter by ticket status"
                          >
                            <option value="">All Statuses</option>
                            <option value="OPEN">OPEN</option>
                            <option value="IN_PROGRESS">IN_PROGRESS</option>
                            <option value="RESOLVED">RESOLVED</option>
                            <option value="CLOSED">CLOSED</option>
                          </select>
                        </div>
                        {isAdmin && viewScope === "all" && (
                          <div className="col-sm-4">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Search email, code, or title…"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Tickets List */}
                    {loadingTickets ? (
                      <div className="text-center py-5 text-muted">
                        <Spinner animation="border" variant="primary" className="mb-2" />
                        <div>Loading ticket records…</div>
                      </div>
                    ) : ticketsList.length === 0 ? (
                      <div className="text-center py-5 text-muted border rounded-3 p-4">
                        <FiTag className="fs-1 mb-2 text-secondary" />
                        <h5>No Tickets Found</h5>
                        <p className="small mb-3">
                          {isAdmin && viewScope === "all"
                            ? "No tickets match the current filter criteria."
                            : `No tickets found for ${currentUser?.email}. Submit a ticket under the 'Submit Ticket' tab to track it here.`}
                        </p>
                        <Button size="sm" variant="outline-primary" onClick={() => setActiveTab("ticket")}>
                          Raise New Ticket
                        </Button>
                      </div>
                    ) : (
                      <div className="tickets-grid d-flex flex-column gap-3">
                        {ticketsList.map((ticket) => (
                          <div key={ticket.id} className="ticket-record-card p-3 rounded-3">
                            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                              <div className="d-flex align-items-center gap-2">
                                <span className="ticket-code-badge font-monospace">{ticket.ticketCode}</span>
                                <span className="badge bg-secondary">{ticket.appSource || "Go-Seek"}</span>
                                <span className={`badge ${getPriorityBadgeClass(ticket.priority)}`}>
                                  {ticket.priority || "MEDIUM"}
                                </span>
                                {ticket.highlighted && (
                                  <span className={`badge ${ticket.highlightLabel === "TOP_NOTED" ? "bg-info text-dark" : "bg-warning text-dark"}`}>
                                    ★ {ticket.highlightLabel === "TOP_NOTED" ? "TOP NOTED" : "TOP ISSUE"}
                                  </span>
                                )}
                                {ticket.resolvedVersion && (
                                  <span className="badge bg-success-subtle text-success border border-success-subtle">
                                    Resolved in {ticket.resolvedVersion}
                                  </span>
                                )}
                              </div>
                              <span className={`badge ${getStatusBadgeClass(ticket.status)} fs-7 px-3 py-1`}>
                                ● {ticket.status || "OPEN"}
                              </span>
                            </div>

                            <h5 className="ticket-record-title mb-1">{ticket.title}</h5>
                            <p className="ticket-record-desc text-muted small mb-2">{ticket.description}</p>

                            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top">
                              <div className="small text-muted d-flex align-items-center gap-3 flex-wrap">
                                <span className="d-inline-flex align-items-center gap-1">
                                  <FiUser size={13} /> {ticket.userName || "Reporter"} ({ticket.userEmail})
                                </span>
                                {ticket.createdAt && (
                                  <span className="d-inline-flex align-items-center gap-1">
                                    <FiClock size={13} /> {new Date(ticket.createdAt).toLocaleString()}
                                  </span>
                                )}
                              </div>

                              {/* Lifecycle Status & Highlight Controls (Admin Only) */}
                              {isAdmin ? (
                                <div className="status-updater-control d-flex align-items-center flex-wrap gap-2">
                                  <select
                                    className="form-select form-select-sm py-1 px-2"
                                    style={{ width: "auto" }}
                                    value={highlightDrafts[ticket.id] || ticket.highlightLabel || "TOP_ISSUE"}
                                    onChange={(e) => {
                                      const nextLabel = e.target.value;
                                      setHighlightDrafts({ ...highlightDrafts, [ticket.id]: nextLabel });
                                      if (ticket.highlighted) {
                                        handleToggleHighlight(ticket, true, nextLabel);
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
                                    className="py-1 px-2"
                                    disabled={updatingTicketId === ticket.id}
                                    onClick={() => handleToggleHighlight(ticket, !ticket.highlighted)}
                                  >
                                    {updatingTicketId === ticket.id ? (
                                      <Spinner animation="border" size="sm" className="me-1" />
                                    ) : (
                                      <FiStar className="me-1" />
                                    )}
                                    {ticket.highlighted ? "Unhighlight" : "Highlight"}
                                  </Button>
                                  <input
                                    type="text"
                                    className="form-control form-control-sm py-1 px-2"
                                    style={{ width: "110px" }}
                                    placeholder="Fixed ver (v1.0)"
                                    maxLength={40}
                                    value={versionDrafts[ticket.id] ?? ticket.resolvedVersion ?? ""}
                                    onChange={(e) =>
                                      setVersionDrafts({ ...versionDrafts, [ticket.id]: e.target.value })
                                    }
                                    aria-label={`Resolved version for ${ticket.ticketCode}`}
                                  />
                                  <label className="small text-muted mb-0 fw-semibold">Status:</label>
                                  <select
                                    className="form-select form-select-sm py-1 px-2 status-select"
                                    value={ticketStatusDrafts[ticket.id] || ticket.status || "OPEN"}
                                    onChange={(e) =>
                                      setTicketStatusDrafts({
                                        ...ticketStatusDrafts,
                                        [ticket.id]: e.target.value,
                                      })
                                    }
                                  >
                                    <option value="OPEN">OPEN</option>
                                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                                    <option value="RESOLVED">RESOLVED</option>
                                    <option value="CLOSED">CLOSED</option>
                                  </select>
                                  <Button
                                    size="sm"
                                    variant="primary"
                                    className="py-1 px-2"
                                    disabled={
                                      updatingTicketId === ticket.id ||
                                      ((ticketStatusDrafts[ticket.id] || ticket.status) === ticket.status &&
                                        (versionDrafts[ticket.id] ?? ticket.resolvedVersion ?? "") ===
                                          (ticket.resolvedVersion ?? ""))
                                    }
                                    onClick={() => handleStatusChange(ticket.id)}
                                  >
                                    {updatingTicketId === ticket.id && (
                                      <Spinner animation="border" size="sm" className="me-1" />
                                    )}
                                    {updatingTicketId === ticket.id ? "Saving…" : "Update"}
                                  </Button>
                                </div>
                              ) : (
                                <div className="small text-muted fst-italic">
                                  Status: <strong>{ticket.status || "OPEN"}</strong>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
            {/* ========================================================
                TAB 5: FILE GRIEVANCE (USER SIDE)
            ======================================================== */}
            {!isAdmin && activeTab === "grievance" && (
              <div className="contact-form-wrap p-4 rounded-3">
                <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
                  <h4 className="mb-0">File a Grievance</h4>
                  <span className="badge bg-danger">Formal Grievance Desk</span>
                </div>
                <p className="text-muted small mb-3">
                  Submit a formal grievance regarding your account, data privacy, service, or experience. An administrator will review and reply directly to your email, after which the grievance will be marked as closed.
                </p>

                <div className="p-3 rounded-3 border mb-4 small d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div>
                    <div className="fw-semibold mb-1">
                      Verification Details:{" "}
                      {grievanceMeta.collecting ? (
                        <span className="badge bg-info text-dark">Detecting…</span>
                      ) : grievanceMeta.locationInfo && grievanceMeta.ipDetails && grievanceMeta.systemDetails ? (
                        <span className="badge bg-success">Captured</span>
                      ) : (
                        <span className="badge bg-warning text-dark">Required</span>
                      )}
                    </div>
                    <div className="text-muted">
                      Location: <strong>{grievanceMeta.locationInfo || "Not provided"}</strong> · IP:{" "}
                      <strong>{grievanceMeta.ipDetails || "Not provided"}</strong>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline-primary"
                    onClick={() => setShowGrievanceDetailsModal(true)}
                  >
                    {grievanceMeta.locationInfo && grievanceMeta.ipDetails ? "View / Update Details" : "Provide Required Details"}
                  </Button>
                </div>

                <form onSubmit={handleGrievanceSubmit} className="contact__form">
                  <Row>
                    <Col md="6" className="form-group mb-3">
                      <label className="form-label small text-muted">Your Name *</label>
                      <input
                        className="form-control rounded-2"
                        placeholder="Your full name"
                        type="text"
                        maxLength={100}
                        value={grievanceData.name}
                        required
                        onChange={(e) => setGrievanceData({ ...grievanceData, name: e.target.value })}
                      />
                    </Col>
                    <Col md="6" className="form-group mb-3">
                      <label className="form-label small text-muted">Your Email *</label>
                      <input
                        className="form-control rounded-2"
                        placeholder="you@example.com"
                        type="email"
                        maxLength={254}
                        value={grievanceData.email}
                        required
                        readOnly={isAuthenticated && Boolean(currentUser?.email)}
                        onChange={(e) => setGrievanceData({ ...grievanceData, email: e.target.value })}
                      />
                    </Col>
                  </Row>

                  <Row>
                    <Col md="5" className="form-group mb-3">
                      <label className="form-label small text-muted">Grievance Category *</label>
                      <select
                        className="form-control rounded-2"
                        value={grievanceData.category}
                        onChange={(e) => setGrievanceData({ ...grievanceData, category: e.target.value })}
                      >
                        <option value="Service / Product">Service / Product</option>
                        <option value="Account / Access">Account / Access</option>
                        <option value="Privacy / Data">Privacy / Data</option>
                        <option value="Commercial / Billing">Commercial / Billing</option>
                        <option value="Other">Other</option>
                      </select>
                    </Col>
                    <Col md="7" className="form-group mb-3">
                      <label className="form-label small text-muted">Subject *</label>
                      <input
                        className="form-control rounded-2"
                        placeholder="Brief summary of your grievance"
                        type="text"
                        maxLength={180}
                        value={grievanceData.subject}
                        required
                        onChange={(e) => setGrievanceData({ ...grievanceData, subject: e.target.value })}
                      />
                    </Col>
                  </Row>

                  <div className="form-group mb-4">
                    <label className="form-label small text-muted">Detailed Description *</label>
                    <textarea
                      className="form-control rounded-2"
                      placeholder="Describe your grievance clearly so the administrator can resolve it..."
                      rows="5"
                      maxLength={4000}
                      value={grievanceData.description}
                      required
                      onChange={(e) => setGrievanceData({ ...grievanceData, description: e.target.value })}
                    />
                  </div>

                  <button
                    className="btn btn-danger px-4 py-2 d-inline-flex align-items-center gap-2"
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? <Spinner animation="border" size="sm" /> : <FiFileText />}
                    <span>{loading ? "Submitting Grievance…" : "Submit Grievance"}</span>
                  </button>
                </form>

                {isAuthenticated && (
                  <div className="mt-5 pt-4 border-top">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h5 className="mb-0">My Filed Grievances ({myGrievances.length})</h5>
                      <Button size="sm" variant="outline-secondary" onClick={fetchMyGrievances} disabled={loadingGrievances}>
                        <FiRefreshCw className={loadingGrievances ? "spin-icon me-1" : "me-1"} /> Refresh
                      </Button>
                    </div>
                    {loadingGrievances ? (
                      <div className="text-center py-4 text-muted small">
                        <Spinner animation="border" size="sm" className="me-2" />
                        Loading your filed grievances…
                      </div>
                    ) : myGrievances.length === 0 ? (
                      <div className="small text-muted">You have not filed any grievances yet.</div>
                    ) : (
                      <div className="d-flex flex-column gap-3">
                        {myGrievances.map((g) => (
                          <div key={g.id} className="ticket-record-card p-3 rounded-3">
                            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-1">
                              <div className="d-flex align-items-center gap-2">
                                <span className="ticket-code-badge font-monospace">{g.grievanceCode}</span>
                                <span className="badge bg-secondary">{g.category}</span>
                              </div>
                              <span className={`badge ${g.status === "CLOSED" ? "bg-success" : "bg-warning text-dark"}`}>
                                {g.status}
                              </span>
                            </div>
                            <h6 className="fw-bold mb-1">{g.subject}</h6>
                            <p className="small text-muted mb-2">{g.description}</p>
                            {g.adminReply && (
                              <div className="p-2 px-3 rounded-3 border border-success-subtle bg-success bg-opacity-10 small mt-2">
                                <strong className="d-block mb-1">Administrator Reply (Closed &amp; Emailed):</strong>
                                <div>{g.adminReply}</div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </Col>
        </Row>

        {/* Required Grievance Location / IP / System Details Popup Modal */}
        <Modal
          show={showGrievanceDetailsModal}
          onHide={() => !grievanceMeta.collecting && setShowGrievanceDetailsModal(false)}
          backdrop={grievanceMeta.collecting ? "static" : true}
          keyboard={!grievanceMeta.collecting}
          centered
        >
          <Modal.Header closeButton={!grievanceMeta.collecting}>
            <Modal.Title className="fs-5 d-flex align-items-center gap-2">
              <FiAlertCircle className="text-warning" /> Required Details for Grievance
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Alert variant="warning" className="small py-2">
              To file a grievance, we require your <strong>Location</strong>, <strong>IP Details</strong>, and <strong>System Details</strong> for verification.
              {grievanceMeta.error && <div className="mt-1 fw-semibold">{grievanceMeta.error}</div>}
            </Alert>

            <div className="mb-3">
              <Button
                type="button"
                variant="outline-primary"
                size="sm"
                className="w-100"
                disabled={grievanceMeta.collecting}
                onClick={collectGrievanceDiagnostics}
              >
                {grievanceMeta.collecting ? (
                  <Spinner animation="border" size="sm" className="me-2" />
                ) : (
                  <FiRefreshCw className="me-1" />
                )}
                {grievanceMeta.collecting ? "Detecting Location & IP…" : "Allow Permission & Retry Automatic Detection"}
              </Button>
            </div>

            <form onSubmit={handleSaveManualGrievanceDetails}>
              <div className="mb-3">
                <label className="form-label small text-muted">Location (Coordinates or City, Country) *</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="e.g. Bengaluru, India"
                  maxLength={240}
                  value={manualLocationInput}
                  onChange={(e) => setManualLocationInput(e.target.value)}
                  disabled={grievanceMeta.collecting}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label small text-muted">IP Details *</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="e.g. 203.0.113.10 (or auto-detected)"
                  maxLength={240}
                  value={manualIpInput}
                  onChange={(e) => setManualIpInput(e.target.value)}
                  disabled={grievanceMeta.collecting}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label small text-muted">System Details (Auto-captured)</label>
                <textarea
                  className="form-control form-control-sm"
                  rows="2"
                  value={grievanceMeta.systemDetails || "Capturing system details..."}
                  readOnly
                />
              </div>
              <div className="d-flex justify-content-end gap-2 mt-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowGrievanceDetailsModal(false)}
                  disabled={grievanceMeta.collecting}
                >
                  Close
                </Button>
                <Button variant="primary" size="sm" type="submit" disabled={grievanceMeta.collecting}>
                  Save Required Details
                </Button>
              </div>
            </form>
          </Modal.Body>
        </Modal>

        {/* Delete My Data & Account Confirmation Modal */}
        <Modal
          show={showDeleteDataModal}
          onHide={() => !deletingAccount && setShowDeleteDataModal(false)}
          backdrop={deletingAccount ? "static" : true}
          keyboard={!deletingAccount}
          centered
        >
          <Modal.Header closeButton={!deletingAccount}>
            <Modal.Title className="fs-5 text-danger d-flex align-items-center gap-2">
              <FiTrash2 /> Delete My Account &amp; All Data
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Alert variant="danger" className="small py-2">
              <strong>Permanent Action:</strong> This will permanently remove your account, tickets, direct conversations, contact inquiries, tasks, and grievances from the entire website and databases. A confirmation email will be sent to <strong>{currentUser?.email}</strong>.
            </Alert>
            {deleteError && <Alert variant="warning" className="small py-2">{deleteError}</Alert>}
            <form onSubmit={handleDeleteMyData}>
              <div className="mb-3">
                <label className="form-label small text-muted">Reason for leaving (Optional)</label>
                <textarea
                  className="form-control form-control-sm"
                  rows="2"
                  maxLength={500}
                  placeholder="Optional feedback..."
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  disabled={deletingAccount}
                />
              </div>
              <div className="mb-3">
                <label className="form-label small text-muted">
                  Type <code>DELETE</code> to confirm *
                </label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="DELETE"
                  maxLength={20}
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  disabled={deletingAccount}
                  required
                />
              </div>
              <div className="d-flex justify-content-end gap-2 mt-4">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowDeleteDataModal(false)}
                  disabled={deletingAccount}
                >
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  type="submit"
                  disabled={deletingAccount || deleteConfirmText.trim().toUpperCase() !== "DELETE"}
                >
                  {deletingAccount && <Spinner animation="border" size="sm" className="me-2" />}
                  {deletingAccount ? "Removing All Data…" : "Permanently Delete My Data"}
                </Button>
              </div>
            </form>
          </Modal.Body>
        </Modal>

        {/* Secure Account Sign In / Registration Modal (2-Step Email OTP for Normal Users) */}
        <Modal
          show={showLoginModal}
          onHide={() => {
            if (!authSubmitting) {
              setShowLoginModal(false);
              resetAuthModalState();
            }
          }}
          backdrop={authSubmitting ? "static" : true}
          keyboard={!authSubmitting}
          centered
        >
          <Modal.Header closeButton={!authSubmitting}>
            <Modal.Title className="fs-5 d-flex align-items-center gap-2">
              <FiLock className="text-primary" />{" "}
              {authMode === "reset"
                ? otpStep
                  ? "Enter Reset Code & New Password"
                  : "Reset Account Password"
                : otpStep
                ? "Verify Email OTP"
                : authMode === "login"
                ? "Sign In to Go-Seek Account"
                : "Create Go-Seek Account"}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {!otpStep && authMode !== "reset" && (
              <div className="btn-group w-100 mb-3" role="group">
                <button
                  type="button"
                  className={`btn btn-sm ${authMode === "login" ? "btn-primary" : "btn-outline-secondary"}`}
                  disabled={authSubmitting}
                  onClick={() => {
                    setAuthMode("login");
                    resetAuthModalState();
                  }}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${authMode === "register" ? "btn-primary" : "btn-outline-secondary"}`}
                  disabled={authSubmitting}
                  onClick={() => {
                    setAuthMode("register");
                    resetAuthModalState();
                  }}
                >
                  Register
                </button>
              </div>
            )}

            <p className="text-muted small mb-3">
              {authMode === "reset"
                ? otpStep
                  ? "Enter the 6-digit code sent to your registered email and choose a brand-new password (previous passwords cannot be reused)."
                  : "Enter your registered email address and we will send a 6-digit password reset code."
                : otpStep
                ? "Enter the 6-digit verification code sent to your email address to complete sign-in."
                : authMode === "login"
                ? "Sign in with your email and password. Normal users verify login via a 6-digit email OTP."
                : "Register a user account. We will email a 6-digit OTP to verify your address before activating your account."}
            </p>

            {authSuccessInfo && <Alert variant="success" className="py-2 small">{authSuccessInfo}</Alert>}
            {otpStep && otpInfo && <Alert variant="info" className="py-2 small">{otpInfo}</Alert>}
            {loginError && <Alert variant="danger" className="py-2 small">{loginError}</Alert>}

            <form onSubmit={handleAuthSubmit}>
              {/* Hidden anti-bot honeypot field */}
              <div style={{ position: "absolute", left: "-9999px", opacity: 0 }} aria-hidden="true">
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={authForm.website}
                  onChange={(e) => setAuthForm({ ...authForm, website: e.target.value })}
                />
              </div>

              {otpStep ? (
                <>
                  <div className="mb-3">
                    <label className="form-label small text-muted">
                      {authMode === "reset" ? "6-Digit Password Reset Code *" : "6-Digit Verification Code (OTP) *"}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="\d{6}"
                      maxLength={6}
                      autoComplete="one-time-code"
                      className="form-control form-control-sm text-center fw-bold fs-5"
                      style={{ letterSpacing: "0.35em" }}
                      placeholder="000000"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      disabled={authSubmitting}
                      required
                    />
                  </div>

                  {authMode === "reset" && (
                    <>
                      <div className="mb-3">
                        <label className="form-label small text-muted">New Password *</label>
                        <PasswordField
                          className="form-control form-control-sm"
                          placeholder="8+ chars (upper, lower, number, symbol)"
                          maxLength={72}
                          minLength={8}
                          autoComplete="new-password"
                          value={authForm.password}
                          onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                          disabled={authSubmitting}
                        />
                        <div className="form-text small">Previous passwords cannot be reused.</div>
                      </div>
                      <div className="mb-3">
                        <label className="form-label small text-muted">Confirm New Password *</label>
                        <PasswordField
                          className="form-control form-control-sm"
                          placeholder="Re-enter your new password"
                          maxLength={72}
                          minLength={8}
                          autoComplete="new-password"
                          value={authForm.confirmPassword}
                          onChange={(e) => setAuthForm({ ...authForm, confirmPassword: e.target.value })}
                          disabled={authSubmitting}
                        />
                      </div>
                    </>
                  )}

                  <div className="d-flex justify-content-between align-items-center mt-2 mb-2">
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-decoration-none"
                      disabled={authSubmitting}
                      onClick={() => resetAuthModalState()}
                    >
                      Change email / back
                    </button>
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-decoration-none"
                      disabled={authSubmitting || otpCooldown > 0}
                      onClick={handleResendOtp}
                    >
                      {otpCooldown > 0 ? `Resend code in ${otpCooldown}s` : "Resend code"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {authMode === "register" && (
                    <div className="mb-3">
                      <label className="form-label small text-muted">Full Name *</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Your full name"
                        maxLength={100}
                        autoComplete="name"
                        value={authForm.name}
                        onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                        disabled={authSubmitting}
                        required
                      />
                    </div>
                  )}

                  <div className="mb-3">
                    <label className="form-label small text-muted">Email Address *</label>
                    <input
                      type="email"
                      className="form-control form-control-sm"
                      placeholder="you@example.com"
                      maxLength={254}
                      autoComplete="email"
                      value={authForm.email}
                      onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                      disabled={authSubmitting}
                      required
                    />
                  </div>

                  {authMode !== "reset" && (
                    <div className="mb-2">
                      <label className="form-label small text-muted">Password *</label>
                      <PasswordField
                        className="form-control form-control-sm"
                        placeholder={authMode === "register" ? "Minimum 8 characters" : "••••••••"}
                        maxLength={128}
                        autoComplete={authMode === "register" ? "new-password" : "current-password"}
                        value={authForm.password}
                        onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                        minLength={authMode === "register" ? 8 : undefined}
                        disabled={authSubmitting}
                      />
                    </div>
                  )}

                  {authMode === "login" && (
                    <div className="d-flex justify-content-end mb-2">
                      <button
                        type="button"
                        className="btn btn-link btn-sm p-0 text-decoration-none"
                        disabled={authSubmitting}
                        onClick={() => {
                          setAuthMode("reset");
                          resetAuthModalState();
                        }}
                      >
                        Forgot Password?
                      </button>
                    </div>
                  )}

                  {authMode === "reset" && (
                    <div className="mb-2">
                      <button
                        type="button"
                        className="btn btn-link btn-sm p-0 text-decoration-none"
                        disabled={authSubmitting}
                        onClick={() => {
                          setAuthMode("login");
                          resetAuthModalState();
                        }}
                      >
                        ← Back to Sign In
                      </button>
                    </div>
                  )}

                  {authMode === "register" && (
                    <div className="mb-3">
                      <label className="form-label small text-muted">Confirm Password *</label>
                      <PasswordField
                        className="form-control form-control-sm"
                        placeholder="Re-enter your password"
                        maxLength={128}
                        autoComplete="new-password"
                        value={authForm.confirmPassword}
                        onChange={(e) => setAuthForm({ ...authForm, confirmPassword: e.target.value })}
                        disabled={authSubmitting}
                      />
                    </div>
                  )}
                </>
              )}

              <TurnstileWidget
                onVerify={setAuthTurnstileToken}
                resetKey={authTurnstileResetKey}
              />

              <div className="d-flex justify-content-end gap-2 mt-4">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setShowLoginModal(false);
                    setAuthMode("login");
                    resetAuthModalState();
                  }}
                  disabled={authSubmitting}
                >
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" disabled={authSubmitting}>
                  {authSubmitting && <Spinner animation="border" size="sm" className="me-2" />}
                  {authSubmitting
                    ? authMode === "reset"
                      ? otpStep
                        ? "Resetting Password…"
                        : "Sending Reset Code…"
                      : otpStep
                      ? "Verifying OTP…"
                      : "Sending OTP…"
                    : authMode === "reset"
                    ? otpStep
                      ? "Reset Password"
                      : "Send Reset Code"
                    : otpStep
                    ? "Verify & Continue"
                    : authMode === "login"
                    ? "Send Login OTP"
                    : "Send Registration OTP"}
                </Button>
              </div>
            </form>
          </Modal.Body>
        </Modal>
      </Container>
      <div className={loading ? "loading-bar" : "d-none"}></div>
    </HelmetProvider>
  );
};

export default ContactUs;
