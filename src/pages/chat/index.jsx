import React, { useState, useEffect, useCallback, useRef } from "react";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { Container, Row, Col, Alert, Button, Badge, Spinner, Modal } from "react-bootstrap";
import {
  FiLock,
  FiSend,
  FiRefreshCw,
  FiMessageCircle,
  FiShield,
  FiUser,
  FiPlus,
  FiTrash2,
  FiAlertTriangle,
} from "react-icons/fi";
import { contactConfig, meta } from "../../content_option";
import { authService, formatLastSeen } from "../../utils/authService";
import {
  validateEmail,
  validatePassword,
  validateName,
  validateChatDraft,
  validateOtpCode,
} from "../../utils/validation";
import { safeParseJson, extractApiErrorMessage } from "../../utils/httpClient";
import { TurnstileWidget } from "../../components/TurnstileWidget";
import { PasswordField } from "../../components/PasswordField";
import "./style.css";

const fmtTime = (val) => {
  if (!val) return "";
  try {
    return new Date(val).toLocaleString();
  } catch {
    return String(val);
  }
};

export const EncryptedChatPanel = ({ initialParticipantEmail = "", embedded = false }) => {
  const [session, setSession] = useState(() => authService.getSession());
  const isAuthenticated = session.isAuthenticated;
  const canUseAdminChat = session.hasAssetAccess("asset:chat:admin");
  const canUseClientChat = session.hasAssetAccess("asset:chat:client");
  const [chatViewMode, setChatViewMode] = useState(() => (canUseAdminChat ? "admin" : "client"));
  const isAdmin = canUseAdminChat && (!canUseClientChat || chatViewMode === "admin");

  useEffect(() => {
    if (canUseAdminChat && !canUseClientChat) setChatViewMode("admin");
    else if (!canUseAdminChat && canUseClientChat) setChatViewMode("client");
  }, [canUseAdminChat, canUseClientChat]);

  // Sign-in / Register / Password Reset form when unauthenticated
  const [authMode, setAuthMode] = useState("login"); // "login" | "register" | "reset"
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "", confirmPassword: "", website: "" });
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpInfo, setOtpInfo] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authFormLoadedAt, setAuthFormLoadedAt] = useState(() => Date.now());
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  useEffect(() => {
    if (otpCooldown <= 0) return undefined;
    const t = setTimeout(() => setOtpCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [otpCooldown]);

  // Chat state
  const [threads, setThreads] = useState([]);
  const [activeThread, setActiveThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [newChatEmail, setNewChatEmail] = useState(initialParticipantEmail);
  const [startingThread, setStartingThread] = useState(false);
  const [confirmDeleteThread, setConfirmDeleteThread] = useState(null);
  const [deletingThread, setDeletingThread] = useState(false);
  const [permanentlyRemoved, setPermanentlyRemoved] = useState(false);
  const [adminPresence, setAdminPresence] = useState(null);
  const [usersPresence, setUsersPresence] = useState({});
  const [banner, setBanner] = useState({ show: false, variant: "info", message: "" });
  const endRef = useRef(null);

  useEffect(() => {
    const unsub = authService.subscribe(setSession);
    authService.verifySession();
    return unsub;
  }, []);

  const scrollToBottom = () => {
    setTimeout(() => {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  };

  const loadUserChat = useCallback(async (silent = false) => {
    if (!authService.getSession().isAuthenticated) return;
    if (!silent) setLoading(true);
    try {
      const res = await authService.authorizedFetch(`${contactConfig.chatBaseEndpoint}/my`, {
        method: "GET",
      });
      if (res.status === 401) {
        authService.clearSession();
        return;
      }
      if (res.ok) {
        const data = await safeParseJson(res);
        setActiveThread(data.thread || null);
        setMessages(Array.isArray(data.messages) ? data.messages : []);
        setPermanentlyRemoved(Boolean(data.permanentlyRemoved));
      } else if (!silent) {
        const errData = await safeParseJson(res);
        setBanner({
          show: true,
          variant: "danger",
          message: extractApiErrorMessage(errData, "Unable to load conversation. Please try again.", res.status),
        });
      }
    } catch {
      if (!silent) {
        setBanner({ show: true, variant: "danger", message: "Unable to load conversation. Please try again." });
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const loadAdminThreads = useCallback(async (silent = false) => {
    const current = authService.getSession();
    if (!current.isAuthenticated || !current.isAdmin) return;
    if (!silent) setLoading(true);
    try {
      const res = await authService.authorizedFetch(`${contactConfig.chatBaseEndpoint}/admin/threads`, {
        method: "GET",
      });
      if (res.ok) {
        const list = await safeParseJson(res);
        const safe = Array.isArray(list) ? list : Array.isArray(list?.value) ? list.value : [];
        setThreads(safe);
        if (activeThread && !safe.some((t) => t.id === activeThread.id)) {
          // Conversation was deleted or user deregistered — vanish immediately from Admin view
          setActiveThread(null);
          setMessages([]);
        } else if (!activeThread && safe.length > 0) {
          const preferred = initialParticipantEmail
            ? safe.find((t) => (t.participantEmail || "").toLowerCase() === initialParticipantEmail.toLowerCase()) || safe[0]
            : safe[0];
          if (preferred) {
            await loadAdminThreadMessages(preferred.id, true);
          }
        }
      }
    } catch {
      if (!silent) {
        setBanner({ show: true, variant: "danger", message: "Unable to refresh conversation list." });
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [activeThread, initialParticipantEmail]);

  const loadAdminThreadMessages = async (threadId, silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await authService.authorizedFetch(
        `${contactConfig.chatBaseEndpoint}/admin/threads/${encodeURIComponent(String(threadId))}/messages`,
        { method: "GET" }
      );
      if (res.status === 404) {
        // Thread was permanently deleted (e.g. user deregistered) — vanish immediately
        setThreads((prev) => prev.filter((t) => t.id !== threadId));
        setActiveThread((prev) => (prev?.id === threadId ? null : prev));
        setMessages([]);
        return;
      }
      if (res.ok) {
        const data = await safeParseJson(res);
        setActiveThread(data.thread || null);
        setMessages(Array.isArray(data.messages) ? data.messages : []);
        setThreads((prev) => prev.map((t) => (t.id === threadId ? { ...t, unreadByAdmin: 0 } : t)));
      }
    } catch {
      if (!silent) {
        setBanner({ show: true, variant: "danger", message: "Unable to load messages for this thread." });
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const loadPresence = useCallback(async () => {
    if (!authService.getSession().isAuthenticated) return;
    if (isAdmin) {
      const map = await authService.getAllUsersPresence();
      setUsersPresence(map || {});
    } else {
      const status = await authService.getPresenceStatus("admin");
      if (status) setAdminPresence(status);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isAuthenticated) {
      setThreads([]);
      setActiveThread(null);
      setMessages([]);
      setAdminPresence(null);
      setUsersPresence({});
      return undefined;
    }

    if (isAdmin) {
      loadAdminThreads();
    } else {
      loadUserChat();
    }
    loadPresence();

    const timer = setInterval(() => {
      if (isAdmin) {
        loadAdminThreads(true);
        if (activeThread?.id) {
          loadAdminThreadMessages(activeThread.id, true);
        }
      } else {
        loadUserChat(true);
      }
      loadPresence();
    }, 8000);

    return () => clearInterval(timer);
  }, [isAuthenticated, isAdmin, activeThread?.id, loadAdminThreads, loadUserChat, loadPresence]);

  useEffect(() => {
    if (isAdmin && initialParticipantEmail) {
      setNewChatEmail(initialParticipantEmail);
      const match = threads.find(
        (t) => t.participantEmail?.toLowerCase() === initialParticipantEmail.toLowerCase()
      );
      if (match) {
        loadAdminThreadMessages(match.id);
      }
    }
  }, [initialParticipantEmail, isAdmin, threads.length]);

  const handleStartAdminThread = async (e) => {
    e.preventDefault();
    const emailCheck = validateEmail(newChatEmail, "User email");
    if (!emailCheck.valid) {
      setBanner({ show: true, variant: "warning", message: emailCheck.error });
      return;
    }
    setStartingThread(true);
    setBanner({ show: false, variant: "info", message: "" });
    try {
      const res = await authService.authorizedFetch(`${contactConfig.chatBaseEndpoint}/admin/threads/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailCheck.value }),
      });
      const data = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(data, "Could not start conversation thread.", res.status));
      }
      setActiveThread(data.thread || null);
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      setNewChatEmail("");
      await loadAdminThreads(true);
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message || "Could not start thread." });
    } finally {
      setStartingThread(false);
    }
  };

  const requestDeleteAdminThread = (thread) => {
    if (!thread?.id) return;
    setConfirmDeleteThread(thread);
  };

  const confirmAndDeleteAdminThread = async () => {
    const thread = confirmDeleteThread;
    if (!thread?.id) return;
    setDeletingThread(true);
    setBanner({ show: false, variant: "info", message: "" });
    try {
      const res = await authService.authorizedFetch(
        `${contactConfig.chatBaseEndpoint}/admin/threads/${encodeURIComponent(String(thread.id))}`,
        { method: "DELETE" }
      );
      const data = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(data, "Failed to delete conversation.", res.status));
      }
      setThreads((prev) => prev.filter((t) => t.id !== thread.id));
      if (activeThread?.id === thread.id) {
        setActiveThread(null);
        setMessages([]);
      }
      setConfirmDeleteThread(null);
      setBanner({
        show: true,
        variant: "info",
        message:
          data.message ||
          "Conversation removed from Admin view. The user can view it for 7 days before permanent removal.",
      });
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message || "Error deleting conversation." });
    } finally {
      setDeletingThread(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!isAdmin && activeThread?.deactivated) {
      setBanner({
        show: true,
        variant: "warning",
        message: "This deactivated conversation is read-only and will be permanently removed in a week.",
      });
      return;
    }
    if (isAdmin && !activeThread?.id) {
      setBanner({ show: true, variant: "warning", message: "Select or start a user conversation first." });
      return;
    }

    const draftCheck = validateChatDraft(draft);
    if (!draftCheck.valid) {
      setBanner({ show: true, variant: "warning", message: draftCheck.error });
      return;
    }

    setSending(true);
    setBanner({ show: false, variant: "info", message: "" });
    try {
      const url = isAdmin
        ? `${contactConfig.chatBaseEndpoint}/admin/threads/${encodeURIComponent(String(activeThread.id))}/messages`
        : `${contactConfig.chatBaseEndpoint}/my/messages`;
      const res = await authService.authorizedFetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: draftCheck.value }),
      });
      const data = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(data, "Failed to send message.", res.status));
      }
      if (data.message) {
        setMessages((prev) => [...prev, data.message]);
      }
      if (data.thread) {
        setActiveThread(data.thread);
      }
      setDraft("");
      setBanner({
        show: true,
        variant: "success",
        message: "Message sent.",
      });
      scrollToBottom();
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message || "Failed to send message." });
    } finally {
      setSending(false);
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");
    if (authForm.website && authForm.website.trim() !== "") {
      setAuthError("Automated request rejected.");
      return;
    }

    const emailCheck = validateEmail(authForm.email, "Email address");
    if (!emailCheck.valid) {
      setAuthError(emailCheck.error);
      return;
    }

    const botMeta = { formLoadedAt: authFormLoadedAt, turnstileToken };

    if (authMode === "reset") {
      if (otpStep) {
        const otpCheck = validateOtpCode(otpCode);
        if (!otpCheck.valid) {
          setAuthError(otpCheck.error);
          return;
        }
        const passCheck = validatePassword(authForm.password, {
          isRegister: true,
          confirmPassword: authForm.confirmPassword,
        });
        if (!passCheck.valid) {
          setAuthError(passCheck.error);
          return;
        }
        setAuthBusy(true);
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
          setOtpStep(false);
          setOtpCode("");
          setOtpInfo("");
          setAuthSuccess(result.message);
          setTurnstileResetKey((k) => k + 1);
        } catch (err) {
          setAuthError(err.message || "Unable to reset password.");
        } finally {
          setAuthBusy(false);
        }
        return;
      }

      setAuthBusy(true);
      try {
        const res = await authService.requestPasswordReset(emailCheck.value, authForm.website, botMeta);
        setOtpStep(true);
        setOtpCode("");
        setAuthForm((prev) => ({ ...prev, password: "", confirmPassword: "" }));
        setOtpInfo(res.message);
        setOtpCooldown(res.resendAfterSeconds || 60);
        setTurnstileResetKey((k) => k + 1);
      } catch (err) {
        setAuthError(err.message || "Unable to send password reset code.");
      } finally {
        setAuthBusy(false);
      }
      return;
    }

    if (otpStep) {
      const otpCheck = validateOtpCode(otpCode);
      if (!otpCheck.valid) {
        setAuthError(otpCheck.error);
        return;
      }
      setAuthBusy(true);
      try {
        if (authMode === "register") {
          await authService.verifyRegisterOtp(emailCheck.value, otpCheck.value);
        } else {
          await authService.verifyLoginOtp(emailCheck.value, otpCheck.value);
        }
        setAuthForm({ name: "", email: "", password: "", confirmPassword: "", website: "" });
        setOtpStep(false);
        setOtpCode("");
        setOtpInfo("");
      } catch (err) {
        setAuthError(err.message || "Invalid or expired verification code.");
      } finally {
        setAuthBusy(false);
      }
      return;
    }

    if (authMode === "register") {
      const nameCheck = validateName(authForm.name, "Full name");
      if (!nameCheck.valid) {
        setAuthError(nameCheck.error);
        return;
      }
    }
    const passCheck = validatePassword(authForm.password, {
      isRegister: authMode === "register",
      confirmPassword: authMode === "register" ? authForm.confirmPassword : undefined,
    });
    if (!passCheck.valid) {
      setAuthError(passCheck.error);
      return;
    }

    setAuthBusy(true);
    try {
      const challenge =
        authMode === "register"
          ? await authService.requestRegisterOtp(authForm.name.trim(), emailCheck.value, authForm.password, authForm.website, botMeta)
          : await authService.requestLoginOtp(emailCheck.value, authForm.password, authForm.website, botMeta);
      if (!challenge.otpRequired && challenge.session) {
        setAuthForm({ name: "", email: "", password: "", confirmPassword: "", website: "" });
        return;
      }
      setOtpStep(true);
      setOtpCode("");
      setOtpInfo(challenge.message);
      setOtpCooldown(challenge.resendAfterSeconds || 60);
    } catch (err) {
      setAuthError(err.message || "Authentication failed.");
    } finally {
      setAuthBusy(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="chat-auth-gate p-4 p-md-5 rounded-4 mx-auto" style={{ maxWidth: "520px" }}>
        <div className="chat-enc-pill mb-3">
          <FiMessageCircle size={13} /> DIRECT CHAT
        </div>
        <h3 className="fw-bold mb-2">
          {authMode === "reset" ? "Reset Account Password" : "Direct Chat with Srikanth"}
        </h3>
        <p className="text-muted small mb-4">
          {authMode === "reset"
            ? otpStep
              ? "Enter the 6-digit reset code sent to your email and choose a brand-new password (previous passwords cannot be reused)."
              : "Enter your registered email address to receive a 6-digit password reset code."
            : "Sign in with your account to send messages and stay connected directly."}
        </p>

        {!otpStep && authMode !== "reset" && (
          <div className="btn-group w-100 mb-3">
            <button
              type="button"
              className={`btn btn-sm ${authMode === "login" ? "btn-primary" : "btn-outline-secondary"}`}
              onClick={() => { setAuthMode("login"); setAuthError(""); setAuthSuccess(""); setOtpStep(false); setAuthFormLoadedAt(Date.now()); }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`btn btn-sm ${authMode === "register" ? "btn-primary" : "btn-outline-secondary"}`}
              onClick={() => { setAuthMode("register"); setAuthError(""); setAuthSuccess(""); setOtpStep(false); setAuthFormLoadedAt(Date.now()); }}
            >
              Register User Account
            </button>
          </div>
        )}

        {authSuccess && <Alert variant="success" className="small py-2">{authSuccess}</Alert>}
        {otpStep && otpInfo && <Alert variant="info" className="small py-2">{otpInfo}</Alert>}
        {authError && <Alert variant="danger" className="small py-2">{authError}</Alert>}

        <form onSubmit={handleAuthSubmit} className="d-flex flex-column gap-3">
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
              <input
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                autoComplete="one-time-code"
                className="form-control text-center fw-bold fs-5"
                style={{ letterSpacing: "0.35em" }}
                placeholder={authMode === "reset" ? "Enter 6-digit Reset Code" : "Enter 6-digit OTP"}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                disabled={authBusy}
                required
              />
              {authMode === "reset" && (
                <>
                  <PasswordField
                    className="form-control"
                    placeholder="New Password (8+ chars, upper, lower, number, symbol)"
                    value={authForm.password}
                    onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                    disabled={authBusy}
                  />
                  <PasswordField
                    className="form-control"
                    placeholder="Confirm New Password"
                    value={authForm.confirmPassword}
                    onChange={(e) => setAuthForm({ ...authForm, confirmPassword: e.target.value })}
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                    disabled={authBusy}
                  />
                </>
              )}
              <div className="d-flex justify-content-between align-items-center small">
                <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={() => { setOtpStep(false); setAuthError(""); }}>
                  Back
                </button>
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-none"
                  disabled={authBusy || otpCooldown > 0}
                  onClick={async () => {
                    if (otpCooldown > 0 || authBusy) return;
                    setAuthError("");
                    setAuthBusy(true);
                    try {
                      const botMeta = { formLoadedAt: authFormLoadedAt, turnstileToken };
                      const res =
                        authMode === "reset"
                          ? await authService.requestPasswordReset(authForm.email, authForm.website, botMeta)
                          : authMode === "register"
                          ? await authService.requestRegisterOtp(authForm.name.trim(), authForm.email, authForm.password, authForm.website, botMeta)
                          : await authService.requestLoginOtp(authForm.email, authForm.password, authForm.website, botMeta);
                      setOtpInfo(res.message);
                      setOtpCooldown(res.resendAfterSeconds || 60);
                    } catch (err) {
                      setAuthError(err.message || "Unable to resend verification code.");
                    } finally {
                      setAuthBusy(false);
                    }
                  }}
                >
                  {otpCooldown > 0 ? `Resend code in ${otpCooldown}s` : "Resend code"}
                </button>
              </div>
            </>
          ) : (
            <>
              {authMode === "register" && (
                <input
                  type="text"
                  className="form-control"
                  placeholder="Full Name"
                  value={authForm.name}
                  onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                  maxLength={100}
                  autoComplete="name"
                  required
                />
              )}
              <input
                type="email"
                className="form-control"
                placeholder="Email address"
                value={authForm.email}
                onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                maxLength={254}
                autoComplete="email"
                required
              />
              {authMode !== "reset" && (
                <>
                  <PasswordField
                    className="form-control"
                    placeholder={authMode === "register" ? "Password (min 8 chars)" : "Password"}
                    value={authForm.password}
                    onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                    minLength={authMode === "register" ? 8 : undefined}
                    maxLength={128}
                    autoComplete={authMode === "register" ? "new-password" : "current-password"}
                    disabled={authBusy}
                  />
                  {authMode === "register" && (
                    <PasswordField
                      className="form-control"
                      placeholder="Confirm Password"
                      value={authForm.confirmPassword}
                      onChange={(e) => setAuthForm({ ...authForm, confirmPassword: e.target.value })}
                      minLength={8}
                      maxLength={128}
                      autoComplete="new-password"
                      disabled={authBusy}
                    />
                  )}
                </>
              )}
              {authMode === "login" && (
                <div className="d-flex justify-content-end">
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none"
                    onClick={() => { setAuthMode("reset"); setAuthError(""); setAuthSuccess(""); setOtpStep(false); setAuthFormLoadedAt(Date.now()); }}
                  >
                    Forgot Password?
                  </button>
                </div>
              )}
              {authMode === "reset" && (
                <div>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none"
                    onClick={() => { setAuthMode("login"); setAuthError(""); setAuthSuccess(""); setOtpStep(false); setAuthFormLoadedAt(Date.now()); }}
                  >
                    ← Back to Sign In
                  </button>
                </div>
              )}
            </>
          )}
          <TurnstileWidget onVerify={setTurnstileToken} resetKey={turnstileResetKey} />
          <Button type="submit" variant="primary" disabled={authBusy}>
            {authBusy ? <Spinner animation="border" size="sm" className="me-2" /> : <FiLock className="me-2" />}
            {authBusy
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
              ? "Verify OTP & Open Chat"
              : authMode === "register"
              ? "Send Registration OTP"
              : "Sign In & Open Chat"}
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className={`chat-workspace ${embedded ? "is-embedded" : ""}`}>
      {canUseAdminChat && canUseClientChat && !embedded && (
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div className="btn-group btn-group-sm" role="group" aria-label="Chat role view">
            <button
              type="button"
              className={`btn ${chatViewMode === "admin" ? "btn-primary" : "btn-outline-primary"}`}
              onClick={() => {
                setChatViewMode("admin");
                setActiveThread(null);
                setMessages([]);
              }}
            >
              Admin Inbox (All Users)
            </button>
            <button
              type="button"
              className={`btn ${chatViewMode === "client" ? "btn-primary" : "btn-outline-primary"}`}
              onClick={() => {
                setChatViewMode("client");
                setActiveThread(null);
                setMessages([]);
              }}
            >
              Client Direct Chat
            </button>
          </div>
          <span className="small text-muted">Dual view available (Admin &amp; User)</span>
        </div>
      )}

      {banner.show && (
        <Alert
          variant={banner.variant}
          dismissible
          onClose={() => setBanner({ ...banner, show: false })}
          className="mb-3 py-2 small"
        >
          {banner.message}
        </Alert>
      )}

      <Row className="g-3">
        {isAdmin && (
          <Col lg={4}>
            <div className="chat-sidebar-panel">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <strong className="small">Conversations ({threads.length})</strong>
                <Button
                  size="sm"
                  variant="outline-secondary"
                  onClick={() => loadAdminThreads()}
                  disabled={loading}
                  aria-label="Refresh conversations"
                >
                  <FiRefreshCw className={loading ? "spin-icon" : ""} size={13} />
                </Button>
              </div>

              <form onSubmit={handleStartAdminThread} className="d-flex gap-1 mb-3">
                <input
                  type="email"
                  className="form-control form-control-sm"
                  placeholder="Start chat by user email…"
                  value={newChatEmail}
                  onChange={(e) => setNewChatEmail(e.target.value)}
                  maxLength={254}
                  disabled={startingThread}
                  required
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="primary"
                  title="Open or create chat"
                  disabled={startingThread || !newChatEmail.trim()}
                >
                  {startingThread ? <Spinner animation="border" size="sm" /> : <FiPlus />}
                </Button>
              </form>

              <div className="chat-threads-list">
                {threads.length === 0 ? (
                  <div className="small text-muted py-3 text-center">No chat threads yet.</div>
                ) : (
                  threads.map((t) => {
                    const p = usersPresence[(t.participantEmail || "").toLowerCase()];
                    const isOnline = Boolean(p?.online);
                    const statusLabel = formatLastSeen(p?.lastActiveAt, isOnline);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        className={`chat-thread-item ${activeThread?.id === t.id ? "active" : ""}`}
                        onClick={() => loadAdminThreadMessages(t.id)}
                      >
                        <div className="d-flex justify-content-between align-items-center w-100">
                          <strong className="text-truncate d-inline-flex align-items-center gap-2">
                            <span
                              className={`presence-dot ${isOnline ? "is-online" : "is-offline"}`}
                              title={statusLabel}
                            />
                            <span className="text-truncate">{t.participantName || t.participantEmail}</span>
                          </strong>
                          {t.unreadByAdmin > 0 && <Badge bg="danger" pill>{t.unreadByAdmin}</Badge>}
                        </div>
                        <div className={`chat-presence-sub ${isOnline ? "is-online" : ""}`}>
                          {statusLabel}
                        </div>
                        <div className="small opacity-75 text-truncate">{t.participantEmail}</div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </Col>
        )}

        <Col lg={isAdmin ? 8 : 12}>
          <div className="chat-main-panel">
            {/* Encryption & WhatsApp-Style Presence Header */}
            <div className="chat-panel-header">
              <div>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <FiMessageCircle />
                  <strong>
                    {isAdmin
                      ? activeThread
                        ? `${activeThread.participantName} (${activeThread.participantEmail})`
                        : "Select a conversation"
                      : "Direct Chat with Srikanth (Admin)"}
                  </strong>
                </div>
                {(() => {
                  const activePresence = isAdmin
                    ? activeThread
                      ? usersPresence[(activeThread.participantEmail || "").toLowerCase()]
                      : null
                    : adminPresence;
                  if (isAdmin && !activeThread) return null;
                  const online = Boolean(activePresence?.online);
                  const text = formatLastSeen(activePresence?.lastActiveAt, online);
                  return (
                    <div className={`chat-header-presence mt-1 ${online ? "is-online" : ""}`}>
                      <span className={`presence-dot ${online ? "is-online" : "is-offline"}`} />
                      <span>{text}</span>
                    </div>
                  );
                })()}
              </div>

              <div className="d-flex gap-2">
                {isAdmin && activeThread && (
                  <Button
                    size="sm"
                    variant="outline-danger"
                    onClick={() => requestDeleteAdminThread(activeThread)}
                    disabled={deletingThread}
                    title="Delete conversation (hides from Admin; permanently removed after 7 days)"
                  >
                    {deletingThread ? (
                      <Spinner animation="border" size="sm" className="me-1" />
                    ) : (
                      <FiTrash2 size={14} className="me-1" />
                    )}
                    <span className="d-none d-sm-inline">
                      {deletingThread ? "Deleting…" : "Delete"}
                    </span>
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline-primary"
                  onClick={() => (isAdmin && activeThread ? loadAdminThreadMessages(activeThread.id) : loadUserChat())}
                  disabled={loading}
                >
                  <FiRefreshCw className={loading ? "spin-icon" : ""} size={14} />
                </Button>
              </div>
            </div>

            {/* 7-Day Deactivation Warning Banner (User View) */}
            {!isAdmin && activeThread?.deactivated && (
              <Alert variant="warning" className="m-3 mb-0 py-2 small d-flex align-items-start gap-2">
                <FiAlertTriangle size={18} className="flex-shrink-0 mt-1" />
                <div>
                  <strong>Conversation Deactivated:</strong>{" "}
                  {activeThread.deactivationWarning ||
                    "This deactivated conversation will be disabled in a week and will be permanently removed."}
                  {activeThread.permanentDeleteAt && (
                    <div className="mt-1 opacity-75">
                      Scheduled permanent removal: <strong>{fmtTime(activeThread.permanentDeleteAt)}</strong>
                      {typeof activeThread.daysRemaining === "number"
                        ? ` (${activeThread.daysRemaining} ${activeThread.daysRemaining === 1 ? "day" : "days"} remaining)`
                        : ""}
                    </div>
                  )}
                </div>
              </Alert>
            )}

            {/* Message Feed */}
            <div className="chat-messages-feed">
              {loading && messages.length === 0 ? (
                <div className="chat-empty-state">
                  <Spinner animation="border" variant="primary" className="mb-2" />
                  <p className="mb-0">Loading conversation…</p>
                </div>
              ) : messages.length === 0 ? (
                <div className="chat-empty-state">
                  <FiShield size={28} className="mb-2 text-primary" />
                  <p className="mb-0">
                    {permanentlyRemoved
                      ? "Your previous deactivated conversation has passed its 7-day retention window and has been permanently removed."
                      : "No messages yet. Start the conversation below."}
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = isAdmin ? msg.senderRole === "ADMIN" : msg.senderRole !== "ADMIN";
                  return (
                    <div key={msg.id} className={`chat-bubble-row ${isMine ? "mine" : "theirs"}`}>
                      <div className={`chat-bubble ${isMine ? "mine" : "theirs"}`}>
                        <div className="chat-bubble-meta">
                          <span>
                            {msg.senderRole === "ADMIN" ? <FiShield size={11} /> : <FiUser size={11} />}{" "}
                            {msg.senderName || msg.senderEmail}
                          </span>
                          <span>{fmtTime(msg.createdAt)}</span>
                        </div>
                        <div className="chat-bubble-text">{msg.content}</div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            {/* Composer */}
            <form onSubmit={handleSendMessage} className="chat-composer">
              <input
                type="text"
                className="form-control"
                placeholder={
                  !isAdmin && activeThread?.deactivated
                    ? "This deactivated conversation is read-only and will be permanently removed in a week."
                    : isAdmin && !activeThread
                    ? "Select or start a user thread first…"
                    : "Write a message…"
                }
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                disabled={sending || (isAdmin && !activeThread) || (!isAdmin && activeThread?.deactivated)}
                maxLength={4000}
              />
              <Button
                type="submit"
                variant="primary"
                disabled={sending || !draft.trim() || (isAdmin && !activeThread) || (!isAdmin && activeThread?.deactivated)}
              >
                {sending ? <Spinner animation="border" size="sm" className="me-1" /> : <FiSend className="me-1" />}
                {sending ? "Sending…" : "Send"}
              </Button>
            </form>
          </div>
        </Col>
      </Row>

      {/* Themed Delete Conversation Confirmation Modal (Replaces blocking window.confirm) */}
      <Modal
        show={Boolean(confirmDeleteThread)}
        onHide={() => !deletingThread && setConfirmDeleteThread(null)}
        backdrop={deletingThread ? "static" : true}
        keyboard={!deletingThread}
        centered
      >
        <Modal.Header closeButton={!deletingThread}>
          <Modal.Title className="fs-5 text-danger d-flex align-items-center gap-2">
            <FiTrash2 /> Delete Conversation
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="small mb-2">
            Are you sure you want to delete the conversation with{" "}
            <strong>
              {confirmDeleteThread?.participantName ||
                confirmDeleteThread?.participantEmail ||
                `Thread #${confirmDeleteThread?.id}`}
            </strong>
            ?
          </p>
          <Alert variant="warning" className="small py-2 mb-0">
            This conversation will immediately vanish from your Admin view. The user will still be able to read it for{" "}
            <strong>7 days</strong> with a deactivation warning before it is permanently removed.
          </Alert>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setConfirmDeleteThread(null)}
            disabled={deletingThread}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={confirmAndDeleteAdminThread}
            disabled={deletingThread}
          >
            {deletingThread && <Spinner animation="border" size="sm" className="me-2" />}
            {deletingThread ? "Deleting Conversation…" : "Delete Conversation"}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export const ChatPage = () => {
  return (
    <HelmetProvider>
      <Container className="py-5 mt-5" style={{ maxWidth: "1180px" }}>
        <Helmet>
          <title>{`Chat | ${meta.title}`}</title>
        </Helmet>
        <div className="mb-4">
          <div className="chat-enc-pill mb-2">
            <FiMessageCircle size={12} /> DIRECT MESSAGING
          </div>
          <h1 className="h2 fw-bold mb-1">Direct Chat</h1>
          <p className="text-muted small mb-0">
            Communicate directly with Srikanth.
          </p>
        </div>
        <EncryptedChatPanel />
      </Container>
    </HelmetProvider>
  );
};

export default ChatPage;
