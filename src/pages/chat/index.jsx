import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { Alert, Button, Spinner, Modal } from "react-bootstrap";
import {
  FiLock,
  FiSend,
  FiRefreshCw,
  FiMessageCircle,
  FiShield,
  FiPlus,
  FiTrash2,
  FiAlertTriangle,
  FiSearch,
  FiArrowLeft,
  FiArrowDown,
  FiSmile,
  FiCheck,
  FiClock,
  FiX,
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

const QUICK_EMOJIS = [
  "👋", "😊", "🙏", "👍", "❤️", "🎉",
  "🔥", "✅", "⚡", "💡", "🚀", "🤝",
  "😅", "🤔", "👀", "📌", "🛠️", "✨",
  "📎", "📞", "💬", "⏰", "🎯", "🙌",
];

const getInitials = (name, email) => {
  const src = (name || email || "?").trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return src.slice(0, 2).toUpperCase();
};

const fmtClockTime = (val) => {
  if (!val) return "";
  try {
    return new Date(val).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  } catch {
    return "";
  }
};

const fmtDateTimeFull = (val) => {
  if (!val) return "";
  try {
    return new Date(val).toLocaleString();
  } catch {
    return String(val);
  }
};

const dayKey = (val) => {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

const fmtDateDivider = (val) => {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (dayKey(d) === dayKey(today)) return "Today";
  if (dayKey(d) === dayKey(yesterday)) return "Yesterday";
  return d.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
};

const fmtSidebarTime = (val) => {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (dayKey(d) === dayKey(today)) return fmtClockTime(d);
  if (dayKey(d) === dayKey(yesterday)) return "Yesterday";
  const diffDays = (today.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays < 7) return d.toLocaleDateString(undefined, { weekday: "short" });
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

const DoubleCheck = ({ read }) => (
  <span className={`wa-ticks ${read ? "is-read" : "is-delivered"}`} aria-label={read ? "Read" : "Sent"}>
    <FiCheck size={13} className="wa-tick wa-tick-1" />
    <FiCheck size={13} className="wa-tick wa-tick-2" />
  </span>
);

export const EncryptedChatPanel = ({ initialParticipantEmail = "", embedded = false }) => {
  const [session, setSession] = useState(() => authService.getSession());
  const isAuthenticated = session.isAuthenticated;
  const canUseAdminChat = session.hasAssetAccess("asset:chat:admin");
  const canUseClientChat = session.hasAssetAccess("asset:chat:client");
  const isAdmin = canUseAdminChat;

  // Auth gate state (unauthenticated)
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
  const [threadSearch, setThreadSearch] = useState("");
  const [showNewChatForm, setShowNewChatForm] = useState(false);
  const [newChatEmail, setNewChatEmail] = useState(initialParticipantEmail);
  const [startingThread, setStartingThread] = useState(false);
  const [confirmDeleteThread, setConfirmDeleteThread] = useState(null);
  const [deletingThread, setDeletingThread] = useState(false);
  const [permanentlyRemoved, setPermanentlyRemoved] = useState(false);
  const [adminPresence, setAdminPresence] = useState(null);
  const [usersPresence, setUsersPresence] = useState({});
  const [banner, setBanner] = useState({ show: false, variant: "info", message: "" });
  const [mobileView, setMobileView] = useState("list"); // "list" | "chat"
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showMsgSearch, setShowMsgSearch] = useState(false);
  const [msgSearch, setMsgSearch] = useState("");
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  const feedRef = useRef(null);
  const endRef = useRef(null);
  const composerRef = useRef(null);
  const emojiWrapRef = useRef(null);
  const prevMsgCountRef = useRef(0);
  const isNearBottomRef = useRef(true);

  useEffect(() => {
    const unsub = authService.subscribe(setSession);
    authService.verifySession();
    return unsub;
  }, []);

  // Close emoji popover on outside click
  useEffect(() => {
    if (!showEmojiPicker) return undefined;
    const onClick = (e) => {
      if (emojiWrapRef.current && !emojiWrapRef.current.contains(e.target)) {
        setShowEmojiPicker(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [showEmojiPicker]);

  const scrollToBottom = useCallback((instant = false) => {
    requestAnimationFrame(() => {
      if (endRef.current) {
        endRef.current.scrollIntoView({ behavior: instant ? "auto" : "smooth" });
      }
    });
  }, []);

  const handleFeedScroll = () => {
    const el = feedRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distance < 120;
    isNearBottomRef.current = nearBottom;
    setShowScrollBtn(!nearBottom && messages.length > 0);
  };

  // Auto-scroll when new messages arrive and user is near bottom
  useEffect(() => {
    if (messages.length > prevMsgCountRef.current && isNearBottomRef.current) {
      scrollToBottom(prevMsgCountRef.current === 0);
    }
    prevMsgCountRef.current = messages.length;
  }, [messages.length, scrollToBottom]);

  // Auto-resize composer textarea
  useEffect(() => {
    const el = composerRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [draft]);

  const mergeServerMessages = (prev, incoming) => {
    const pendingOptimistic = prev.filter((m) => m.__pending || m.__failed);
    if (pendingOptimistic.length === 0) return incoming;
    return [...incoming, ...pendingOptimistic];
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
        const list = Array.isArray(data.messages) ? data.messages : [];
        setMessages((prev) => mergeServerMessages(prev, list));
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

  const loadAdminThreadMessages = useCallback(async (threadId, silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await authService.authorizedFetch(
        `${contactConfig.chatBaseEndpoint}/admin/threads/${encodeURIComponent(String(threadId))}/messages`,
        { method: "GET" }
      );
      if (res.status === 404) {
        setThreads((prev) => prev.filter((t) => t.id !== threadId));
        setActiveThread((prev) => (prev?.id === threadId ? null : prev));
        setMessages([]);
        return;
      }
      if (res.ok) {
        const data = await safeParseJson(res);
        setActiveThread(data.thread || null);
        const list = Array.isArray(data.messages) ? data.messages : [];
        setMessages((prev) => (silent ? mergeServerMessages(prev, list) : list));
        setThreads((prev) => prev.map((t) => (t.id === threadId ? { ...t, unreadByAdmin: 0 } : t)));
        if (!silent) {
          isNearBottomRef.current = true;
          prevMsgCountRef.current = 0;
        }
      }
    } catch {
      if (!silent) {
        setBanner({ show: true, variant: "danger", message: "Unable to load messages for this thread." });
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
          setActiveThread(null);
          setMessages([]);
        } else if (!activeThread && initialParticipantEmail && safe.length > 0) {
          const preferred = safe.find(
            (t) => (t.participantEmail || "").toLowerCase() === initialParticipantEmail.toLowerCase()
          );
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
  }, [activeThread, initialParticipantEmail, loadAdminThreadMessages]);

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

  // Fast WhatsApp-feel polling (3.5s while visible, pauses when tab is hidden)
  useEffect(() => {
    if (!isAuthenticated) {
      setThreads([]);
      setActiveThread(null);
      setMessages([]);
      setAdminPresence(null);
      setUsersPresence({});
      return undefined;
    }

    if (isAdmin) loadAdminThreads();
    else loadUserChat();
    loadPresence();

    const tick = () => {
      if (document.visibilityState === "hidden") return;
      if (isAdmin) {
        loadAdminThreads(true);
        if (activeThread?.id && document.hasFocus()) loadAdminThreadMessages(activeThread.id, true);
      } else {
        if (document.hasFocus()) loadUserChat(true);
      }
      loadPresence();
    };

    const timer = setInterval(tick, 3500);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [isAuthenticated, isAdmin, activeThread?.id, loadAdminThreads, loadAdminThreadMessages, loadUserChat, loadPresence]);

  useEffect(() => {
    if (isAdmin && initialParticipantEmail) {
      setNewChatEmail(initialParticipantEmail);
      const match = threads.find(
        (t) => t.participantEmail?.toLowerCase() === initialParticipantEmail.toLowerCase()
      );
      if (match) {
        loadAdminThreadMessages(match.id);
        setMobileView("chat");
      }
    }
  }, [initialParticipantEmail, isAdmin, threads.length, loadAdminThreadMessages]);

  const handleSelectThread = (thread) => {
    if (!thread?.id) return;
    setActiveThread(thread);
    setShowMsgSearch(false);
    setMsgSearch("");
    setShowEmojiPicker(false);
    setMobileView("chat");
    loadAdminThreadMessages(thread.id);
    setTimeout(() => composerRef.current?.focus(), 120);
  };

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
      setShowNewChatForm(false);
      setMobileView("chat");
      await loadAdminThreads(true);
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message || "Could not start thread." });
    } finally {
      setStartingThread(false);
    }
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
        setMobileView("list");
      }
      setConfirmDeleteThread(null);
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message || "Error deleting conversation." });
    } finally {
      setDeletingThread(false);
    }
  };

  // Optimistic WhatsApp-instant message sending
  const sendText = async (rawText, retryTempId = null) => {
    if (!isAdmin && activeThread?.deactivated) {
      setBanner({
        show: true,
        variant: "warning",
        message: "This deactivated conversation is read-only and will be permanently removed in a week.",
      });
      return;
    }
    if (isAdmin && !activeThread?.id) return;

    const draftCheck = validateChatDraft(rawText);
    if (!draftCheck.valid) {
      setBanner({ show: true, variant: "warning", message: draftCheck.error });
      return;
    }

    const tempId = retryTempId || `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const optimisticMsg = {
      id: tempId,
      content: draftCheck.value,
      senderRole: isAdmin ? "ADMIN" : "USER",
      senderName: session.user?.name || (isAdmin ? "Admin" : "You"),
      senderEmail: session.user?.email || "",
      createdAt: new Date().toISOString(),
      __pending: true,
      __failed: false,
    };

    if (!retryTempId) {
      setDraft("");
      setShowEmojiPicker(false);
      setMessages((prev) => [...prev, optimisticMsg]);
    } else {
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, __pending: true, __failed: false } : m))
      );
    }
    isNearBottomRef.current = true;
    scrollToBottom();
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
        setMessages((prev) => prev.map((m) => (m.id === tempId ? data.message : m)));
      }
      if (data.thread) {
        setActiveThread(data.thread);
        if (isAdmin) {
          setThreads((prev) => {
            const updated = prev.map((t) => (t.id === data.thread.id ? data.thread : t));
            return updated.sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0));
          });
        }
      }
      composerRef.current?.focus();
    } catch (err) {
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, __pending: false, __failed: true, __error: err.message } : m))
      );
    } finally {
      setSending(false);
    }
  };

  const handleSendMessage = (e) => {
    e?.preventDefault();
    if (!draft.trim()) return;
    void sendText(draft);
  };

  const handleComposerKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (draft.trim()) void sendText(draft);
    }
  };

  const insertEmoji = (emoji) => {
    setDraft((prev) => prev + emoji);
    composerRef.current?.focus();
  };

  // Filtered sidebar threads (Admin)
  const filteredThreads = useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        (t.participantName || "").toLowerCase().includes(q) ||
        (t.participantEmail || "").toLowerCase().includes(q)
    );
  }, [threads, threadSearch]);

  // Filtered messages for in-chat search
  const visibleMessages = useMemo(() => {
    const q = msgSearch.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((m) => (m.content || "").toLowerCase().includes(q));
  }, [messages, msgSearch]);

  // Compute honest read receipts for both sides without defaulting unknown counts to "read"
  const computeReadCutoff = useCallback(
    (senderIsAdmin, rawUnread) => {
      if (typeof rawUnread !== "number" || !Number.isFinite(rawUnread)) return 0;
      if (rawUnread <= 0) return messages.length;
      let remaining = rawUnread;
      for (let i = messages.length - 1; i >= 0; i -= 1) {
        const m = messages[i];
        if (m.__pending || m.__failed) continue;
        const msgIsAdmin = m.senderRole === "ADMIN";
        if (msgIsAdmin === senderIsAdmin) {
          remaining -= 1;
          if (remaining <= 0) return i;
        }
      }
      return 0;
    },
    [messages]
  );

  const adminReadCutoff = useMemo(
    () => computeReadCutoff(true, activeThread?.unreadByUser),
    [computeReadCutoff, activeThread?.unreadByUser]
  );

  const userReadCutoff = useMemo(
    () => computeReadCutoff(false, activeThread?.unreadByAdmin),
    [computeReadCutoff, activeThread?.unreadByAdmin]
  );

  // Auth submit handler (preserved verbatim)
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
      <div className="chat-auth-gate p-4 p-md-5 mx-auto" style={{ maxWidth: "520px" }}>
        <div className="chat-enc-pill mb-3">
          <FiMessageCircle size={13} /> CHAT
        </div>
        <h3 className="fw-bold mb-2">
          {authMode === "reset" ? "Reset Account Password" : "Chat with Srikanth"}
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

  // Active peer info
  const peerName = isAdmin
    ? activeThread?.participantName || activeThread?.participantEmail || ""
    : "Srikanth Yepalagunta";
  const peerEmail = isAdmin ? activeThread?.participantEmail || "" : "Admin";
  const activePresence = isAdmin
    ? activeThread
      ? usersPresence[(activeThread.participantEmail || "").toLowerCase()]
      : null
    : adminPresence;
  const peerOnline = Boolean(activePresence?.online);
  const peerStatusText = formatLastSeen(activePresence?.lastActiveAt, peerOnline);
  const composerDisabled = (isAdmin && !activeThread) || (!isAdmin && Boolean(activeThread?.deactivated));

  return (
    <div className={`wa-shell ${embedded ? "is-embedded" : ""} ${isAdmin ? "has-sidebar" : "single-pane"} mobile-${mobileView}`}>
      {/* LEFT PANE: WhatsApp Conversation List (Admin) */}
      {isAdmin && (
        <aside className="wa-sidebar">
          <div className="wa-sidebar-header">
            <div className="wa-sidebar-title">
              <strong>Chats</strong>
              <span className="wa-count-pill">{threads.length}</span>
            </div>
            <div className="wa-icon-actions">
              <button
                type="button"
                className="wa-icon-btn"
                title="New chat by email"
                aria-label="New chat by email"
                onClick={() => setShowNewChatForm((v) => !v)}
              >
                {showNewChatForm ? <FiX size={17} /> : <FiPlus size={17} />}
              </button>
              <button
                type="button"
                className="wa-icon-btn"
                title="Refresh chats"
                aria-label="Refresh chats"
                onClick={() => loadAdminThreads()}
                disabled={loading}
              >
                <FiRefreshCw className={loading ? "spin-icon" : ""} size={15} />
              </button>
            </div>
          </div>

          {showNewChatForm && (
            <form onSubmit={handleStartAdminThread} className="wa-new-chat-bar">
              <input
                type="email"
                className="wa-search-input"
                placeholder="User email to start chat…"
                value={newChatEmail}
                onChange={(e) => setNewChatEmail(e.target.value)}
                maxLength={254}
                disabled={startingThread}
                autoFocus
                required
              />
              <button
                type="submit"
                className="wa-mini-submit"
                disabled={startingThread || !newChatEmail.trim()}
                title="Open chat"
              >
                {startingThread ? <Spinner animation="border" size="sm" /> : <FiPlus size={15} />}
              </button>
            </form>
          )}

          <div className="wa-search-wrap">
            <FiSearch size={14} className="wa-search-icon" />
            <input
              type="search"
              className="wa-search-input"
              placeholder="Search or filter chats"
              value={threadSearch}
              onChange={(e) => setThreadSearch(e.target.value)}
              aria-label="Search conversations"
            />
          </div>

          <div className="wa-thread-list">
            {filteredThreads.length === 0 ? (
              <div className="wa-empty-list">
                {threadSearch ? "No matching chats." : "No conversations yet."}
              </div>
            ) : (
              filteredThreads.map((t) => {
                const p = usersPresence[(t.participantEmail || "").toLowerCase()];
                const isOnline = Boolean(p?.online);
                const isActive = activeThread?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={`wa-thread-row ${isActive ? "is-active" : ""}`}
                    onClick={() => handleSelectThread(t)}
                  >
                    <div className="wa-avatar">
                      <span>{getInitials(t.participantName, t.participantEmail)}</span>
                      <span className={`wa-avatar-dot ${isOnline ? "is-online" : "is-offline"}`} />
                    </div>
                    <div className="wa-thread-body">
                      <div className="wa-thread-top">
                        <span className="wa-thread-name">{t.participantName || t.participantEmail}</span>
                        <span className={`wa-thread-time ${t.unreadByAdmin > 0 ? "is-unread" : ""}`}>
                          {fmtSidebarTime(t.lastMessageAt)}
                        </span>
                      </div>
                      <div className="wa-thread-bottom">
                        <span className="wa-thread-sub">
                          {isOnline ? "online" : t.participantEmail}
                        </span>
                        {t.unreadByAdmin > 0 && (
                          <span className="wa-unread-badge">{t.unreadByAdmin}</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>
      )}

      {/* RIGHT PANE: WhatsApp Active Conversation */}
      <section className="wa-main">
        {isAdmin && !activeThread ? (
          <div className="wa-placeholder">
            <div className="wa-placeholder-icon">
              <FiMessageCircle size={34} />
            </div>
            <h4>Select a conversation</h4>
            <p className="text-muted small mb-0">
              Choose a user from the left list or click <strong>+</strong> to start a new chat by email.
            </p>
          </div>
        ) : (
          <>
            {/* Conversation Header */}
            <header className="wa-header">
              <div className="wa-header-left">
                {isAdmin && (
                  <button
                    type="button"
                    className="wa-icon-btn wa-back-btn"
                    onClick={() => setMobileView("list")}
                    aria-label="Back to chats"
                  >
                    <FiArrowLeft size={18} />
                  </button>
                )}
                <div className="wa-avatar wa-avatar--sm">
                  <span>{getInitials(peerName, peerEmail)}</span>
                  <span className={`wa-avatar-dot ${peerOnline ? "is-online" : "is-offline"}`} />
                </div>
                <div className="wa-peer-meta">
                  <div className="wa-peer-name">{peerName}</div>
                  <div className={`wa-peer-status ${peerOnline ? "is-online" : ""}`}>
                    {peerStatusText || (isAdmin ? peerEmail : "Direct chat")}
                  </div>
                </div>
              </div>

              <div className="wa-icon-actions">
                <button
                  type="button"
                  className={`wa-icon-btn ${showMsgSearch ? "is-active" : ""}`}
                  onClick={() => {
                    setShowMsgSearch((v) => !v);
                    setMsgSearch("");
                  }}
                  title="Search messages"
                  aria-label="Search messages"
                >
                  <FiSearch size={16} />
                </button>
                <button
                  type="button"
                  className="wa-icon-btn"
                  onClick={() => (isAdmin && activeThread ? loadAdminThreadMessages(activeThread.id) : loadUserChat())}
                  disabled={loading}
                  title="Refresh"
                  aria-label="Refresh messages"
                >
                  <FiRefreshCw className={loading ? "spin-icon" : ""} size={15} />
                </button>
                {isAdmin && activeThread && (
                  <button
                    type="button"
                    className="wa-icon-btn is-danger"
                    onClick={() => setConfirmDeleteThread(activeThread)}
                    disabled={deletingThread}
                    title="Delete conversation"
                    aria-label="Delete conversation"
                  >
                    <FiTrash2 size={15} />
                  </button>
                )}
              </div>
            </header>

            {/* In-chat message search */}
            {showMsgSearch && (
              <div className="wa-msg-search-bar">
                <FiSearch size={14} className="wa-search-icon" />
                <input
                  type="search"
                  className="wa-search-input"
                  placeholder="Search messages in this chat…"
                  value={msgSearch}
                  onChange={(e) => setMsgSearch(e.target.value)}
                  autoFocus
                />
                {msgSearch && (
                  <span className="wa-search-count">{visibleMessages.length}</span>
                )}
                <button
                  type="button"
                  className="wa-icon-btn"
                  onClick={() => {
                    setShowMsgSearch(false);
                    setMsgSearch("");
                  }}
                  aria-label="Close search"
                >
                  <FiX size={15} />
                </button>
              </div>
            )}

            {/* Inline error banner (only shown on real warnings/errors) */}
            {banner.show && (
              <Alert
                variant={banner.variant}
                dismissible
                onClose={() => setBanner({ ...banner, show: false })}
                className="wa-inline-alert small py-2 mb-0"
              >
                {banner.message}
              </Alert>
            )}

            {/* 7-Day Deactivation Warning (User View) */}
            {!isAdmin && activeThread?.deactivated && (
              <Alert variant="warning" className="wa-inline-alert small py-2 mb-0 d-flex align-items-start gap-2">
                <FiAlertTriangle size={16} className="flex-shrink-0 mt-1" />
                <div>
                  <strong>Conversation Deactivated:</strong>{" "}
                  {activeThread.deactivationWarning ||
                    "This deactivated conversation will be disabled in a week and will be permanently removed."}
                  {activeThread.permanentDeleteAt && (
                    <span className="ms-1 opacity-75">
                      ({fmtDateTimeFull(activeThread.permanentDeleteAt)})
                    </span>
                  )}
                </div>
              </Alert>
            )}

            {/* Message Feed (WhatsApp Wallpaper + Grouped Bubbles + Date Dividers) */}
            <div className="wa-feed" ref={feedRef} onScroll={handleFeedScroll}>
              {loading && messages.length === 0 ? (
                <div className="wa-feed-empty">
                  <Spinner animation="border" size="sm" className="me-2" />
                  Loading messages…
                </div>
              ) : visibleMessages.length === 0 ? (
                <div className="wa-feed-empty">
                  <FiShield size={24} className="mb-2" />
                  <div>
                    {msgSearch
                      ? `No messages match "${msgSearch}".`
                      : permanentlyRemoved
                      ? "Your previous deactivated conversation has been permanently removed."
                      : "No messages yet. Say hello below!"}
                  </div>
                </div>
              ) : (
                visibleMessages.map((msg, idx) => {
                  const isMine = isAdmin ? msg.senderRole === "ADMIN" : msg.senderRole !== "ADMIN";
                  const prev = visibleMessages[idx - 1];
                  const showDate = !prev || dayKey(prev.createdAt) !== dayKey(msg.createdAt);
                  const isGroupStart = showDate || !prev || prev.senderRole !== msg.senderRole;
                  const originalIndex = messages.indexOf(msg);
                  const msgIsAdmin = msg.senderRole === "ADMIN";
                  const isRead =
                    !msg.__pending &&
                    !msg.__failed &&
                    originalIndex >= 0 &&
                    originalIndex < (msgIsAdmin ? adminReadCutoff : userReadCutoff);

                  return (
                    <React.Fragment key={msg.id}>
                      {showDate && (
                        <div className="wa-date-divider">
                          <span>{fmtDateDivider(msg.createdAt)}</span>
                        </div>
                      )}
                      <div className={`wa-msg-row ${isMine ? "is-mine" : "is-theirs"} ${isGroupStart ? "is-group-start" : ""}`}>
                        <div className={`wa-bubble ${isMine ? "is-mine" : "is-theirs"} ${isGroupStart ? "has-tail" : ""} ${msg.__failed ? "is-failed" : ""}`}>
                          <span className="wa-bubble-text">{msg.content}</span>
                          <span className="wa-bubble-meta">
                            <span className="wa-bubble-time">{fmtClockTime(msg.createdAt)}</span>
                            {msg.__pending ? (
                              <FiClock size={12} className="wa-clock" aria-label="Sending" />
                            ) : msg.__failed ? (
                              <button
                                type="button"
                                className="wa-retry-btn"
                                title={msg.__error || "Failed to send — click to retry"}
                                onClick={() => void sendText(msg.content, msg.id)}
                              >
                                Retry
                              </button>
                            ) : (
                              <DoubleCheck read={isRead} />
                            )}
                          </span>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            {/* Floating Scroll-to-Latest Button */}
            {showScrollBtn && (
              <button
                type="button"
                className="wa-scroll-bottom-btn"
                onClick={() => {
                  isNearBottomRef.current = true;
                  scrollToBottom();
                }}
                aria-label="Scroll to latest message"
              >
                <FiArrowDown size={17} />
              </button>
            )}

            {/* Composer Bar */}
            <form onSubmit={handleSendMessage} className="wa-composer">
              <div className="wa-emoji-wrap" ref={emojiWrapRef}>
                <button
                  type="button"
                  className="wa-icon-btn"
                  onClick={() => setShowEmojiPicker((v) => !v)}
                  disabled={composerDisabled}
                  title="Emoji"
                  aria-label="Insert emoji"
                >
                  <FiSmile size={20} />
                </button>
                {showEmojiPicker && (
                  <div className="wa-emoji-popover" role="dialog" aria-label="Emoji picker">
                    {QUICK_EMOJIS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        className="wa-emoji-btn"
                        onClick={() => insertEmoji(em)}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <textarea
                ref={composerRef}
                rows={1}
                className="wa-composer-input"
                placeholder={
                  !isAdmin && activeThread?.deactivated
                    ? "This conversation is read-only."
                    : "Type a message"
                }
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleComposerKeyDown}
                disabled={composerDisabled}
                maxLength={4000}
              />

              <button
                type="submit"
                className="wa-send-btn"
                disabled={composerDisabled || !draft.trim() || sending}
                title="Send (Enter)"
                aria-label="Send message"
              >
                {sending ? <Spinner animation="border" size="sm" /> : <FiSend size={17} />}
              </button>
            </form>
          </>
        )}
      </section>

      {/* Delete Conversation Modal */}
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
            {deletingThread ? "Deleting…" : "Delete Conversation"}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export const ChatPage = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(() => authService.getSession().isAuthenticated);

  useEffect(() => {
    const unsubscribe = authService.subscribe((next) => {
      setIsAuthenticated(Boolean(next?.isAuthenticated));
    });
    return unsubscribe;
  }, []);

  return (
    <HelmetProvider>
      <div className={`wa-page ${isAuthenticated ? "is-authed" : "is-guest"}`}>
        <Helmet>
          <title>{`Chat | ${meta.title}`}</title>
        </Helmet>
        <EncryptedChatPanel />
      </div>
    </HelmetProvider>
  );
};

export default ChatPage;
