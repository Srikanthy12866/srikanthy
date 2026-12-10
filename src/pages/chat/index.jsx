import React, { useState, useEffect, useCallback, useRef } from "react";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { Container, Row, Col, Alert, Button, Badge } from "react-bootstrap";
import {
  FiLock,
  FiSend,
  FiRefreshCw,
  FiMessageCircle,
  FiShield,
  FiUser,
  FiKey,
  FiPlus,
  FiEye,
  FiEyeOff,
  FiTrash2,
  FiAlertTriangle,
} from "react-icons/fi";
import { contactConfig, meta } from "../../content_option";
import { authService, formatLastSeen } from "../../utils/authService";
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

  // Sign-in form when unauthenticated
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");

  // Chat state
  const [threads, setThreads] = useState([]);
  const [activeThread, setActiveThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showCipher, setShowCipher] = useState(false);
  const [newChatEmail, setNewChatEmail] = useState(initialParticipantEmail);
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
        const data = await res.json();
        setActiveThread(data.thread || null);
        setMessages(Array.isArray(data.messages) ? data.messages : []);
        setPermanentlyRemoved(Boolean(data.permanentlyRemoved));
      }
    } catch {
      if (!silent) {
        setBanner({ show: true, variant: "danger", message: "Unable to load encrypted chat." });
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
        const list = await res.json();
        const safe = Array.isArray(list) ? list : [];
        setThreads(safe);
        if (!activeThread && safe.length > 0) {
          const preferred = initialParticipantEmail
            ? safe.find((t) => t.participantEmail.toLowerCase() === initialParticipantEmail.toLowerCase()) || safe[0]
            : safe[0];
          if (preferred) {
            await loadAdminThreadMessages(preferred.id, true);
          }
        }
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
      if (res.ok) {
        const data = await res.json();
        setActiveThread(data.thread || null);
        setMessages(Array.isArray(data.messages) ? data.messages : []);
        setThreads((prev) => prev.map((t) => (t.id === threadId ? { ...t, unreadByAdmin: 0 } : t)));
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
    if (!newChatEmail.trim()) return;
    setLoading(true);
    try {
      const res = await authService.authorizedFetch(`${contactConfig.chatBaseEndpoint}/admin/threads/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newChatEmail.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || "Could not start thread.");
      }
      setActiveThread(data.thread);
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      setNewChatEmail("");
      await loadAdminThreads(true);
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAdminThread = async (thread) => {
    if (!thread?.id) return;
    const label = thread.participantName || thread.participantEmail || `Thread #${thread.id}`;
    if (
      !window.confirm(
        `Delete conversation with ${label}?\n\nIt will immediately be hidden from your Admin view. The user will still be able to view it for 7 days with a warning before it is permanently removed.`
      )
    ) {
      return;
    }
    setDeletingThread(true);
    setBanner({ show: false, variant: "info", message: "" });
    try {
      const res = await authService.authorizedFetch(
        `${contactConfig.chatBaseEndpoint}/admin/threads/${encodeURIComponent(String(thread.id))}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || "Failed to delete conversation.");
      }
      setThreads((prev) => prev.filter((t) => t.id !== thread.id));
      if (activeThread?.id === thread.id) {
        setActiveThread(null);
        setMessages([]);
      }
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
    if (!draft.trim()) return;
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

    setSending(true);
    setBanner({ show: false, variant: "info", message: "" });
    try {
      const url = isAdmin
        ? `${contactConfig.chatBaseEndpoint}/admin/threads/${encodeURIComponent(String(activeThread.id))}/messages`
        : `${contactConfig.chatBaseEndpoint}/my/messages`;
      const res = await authService.authorizedFetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: draft.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || "Failed to send message.");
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
        message: "Encrypted message sent & notifications dispatched to both parties.",
      });
      scrollToBottom();
    } catch (err) {
      setBanner({ show: true, variant: "danger", message: err.message });
    } finally {
      setSending(false);
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthBusy(true);
    try {
      if (authMode === "register") {
        await authService.register(authForm.name.trim(), authForm.email.trim(), authForm.password);
      } else {
        await authService.login(authForm.email.trim(), authForm.password);
      }
      setAuthForm({ name: "", email: "", password: "" });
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
          <FiLock size={13} /> AES-256-GCM · SHA-256(userId + createdAt)
        </div>
        <h3 className="fw-bold mb-2">Encrypted Direct Chat with Srikanth</h3>
        <p className="text-muted small mb-4">
          Sign in with your account (or the credentials sent in your Proposal Accepted email) to send end-to-end encrypted messages and receive instant notifications.
        </p>

        <div className="btn-group w-100 mb-3">
          <button
            type="button"
            className={`btn btn-sm ${authMode === "login" ? "btn-primary" : "btn-outline-secondary"}`}
            onClick={() => { setAuthMode("login"); setAuthError(""); }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`btn btn-sm ${authMode === "register" ? "btn-primary" : "btn-outline-secondary"}`}
            onClick={() => { setAuthMode("register"); setAuthError(""); }}
          >
            Register User Account
          </button>
        </div>

        {authError && <Alert variant="danger" className="small py-2">{authError}</Alert>}

        <form onSubmit={handleAuthSubmit} className="d-flex flex-column gap-3">
          {authMode === "register" && (
            <input
              type="text"
              className="form-control"
              placeholder="Full Name"
              value={authForm.name}
              onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
              required
            />
          )}
          <input
            type="email"
            className="form-control"
            placeholder="Email address"
            value={authForm.email}
            onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
            required
          />
          <input
            type="password"
            className="form-control"
            placeholder="Password"
            value={authForm.password}
            onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
            minLength={authMode === "register" ? 8 : undefined}
            required
          />
          <Button type="submit" variant="primary" disabled={authBusy}>
            <FiLock className="me-2" />
            {authBusy ? "Authenticating…" : authMode === "register" ? "Create Account & Open Chat" : "Sign In & Open Chat"}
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
          <span className="small text-muted">Dual access enabled (ADMIN + CLIENT)</span>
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
                <Button size="sm" variant="outline-secondary" onClick={() => loadAdminThreads()}>
                  <FiRefreshCw size={13} />
                </Button>
              </div>

              <form onSubmit={handleStartAdminThread} className="d-flex gap-1 mb-3">
                <input
                  type="email"
                  className="form-control form-control-sm"
                  placeholder="Start chat by user email…"
                  value={newChatEmail}
                  onChange={(e) => setNewChatEmail(e.target.value)}
                  required
                />
                <Button type="submit" size="sm" variant="primary" title="Open or create chat">
                  <FiPlus />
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
                        <div className="chat-thread-fp">
                          <FiKey size={10} /> Key FP: <code>{t.keyFingerprint || "—"}</code>
                        </div>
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
                      : "Direct Encrypted Chat with Srikanth (Admin)"}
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
                {activeThread && (
                  <div className="chat-enc-meta mt-1">
                    <span className="chat-enc-pill">
                      <FiLock size={11} /> AES-256-GCM · Key = SHA-256(userId + createdAt)
                    </span>
                    <span className="small text-muted">
                      Key Fingerprint: <code>{activeThread.keyFingerprint || "—"}</code>
                      {activeThread.participantUserId ? ` · UID #${activeThread.participantUserId}` : ""}
                    </span>
                  </div>
                )}
              </div>

              <div className="d-flex gap-2">
                {isAdmin && activeThread && (
                  <Button
                    size="sm"
                    variant="outline-danger"
                    onClick={() => handleDeleteAdminThread(activeThread)}
                    disabled={deletingThread}
                    title="Delete conversation (hides from Admin; permanently removed after 7 days)"
                  >
                    <FiTrash2 size={14} className="me-1" />
                    <span className="d-none d-sm-inline">
                      {deletingThread ? "Deleting…" : "Delete"}
                    </span>
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline-secondary"
                  onClick={() => setShowCipher((s) => !s)}
                  title="Toggle encrypted ciphertext preview"
                >
                  {showCipher ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                </Button>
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
              {messages.length === 0 ? (
                <div className="chat-empty-state">
                  <FiShield size={28} className="mb-2 text-primary" />
                  <p className="mb-0">
                    {permanentlyRemoved
                      ? "Your previous deactivated conversation has passed its 7-day retention window and has been permanently removed."
                      : (
                        <>
                          Messages in this thread are encrypted at rest with your unique{" "}
                          <code>SHA-256(userId + createdAt)</code> AES-256-GCM key. Both parties receive notifications on every message.
                        </>
                      )}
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
                        {showCipher && msg.encryptedPreview && (
                          <div className="chat-cipher-box">
                            <FiLock size={10} /> Ciphertext: <code>{msg.encryptedPreview}</code>
                          </div>
                        )}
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
                    : "Write an encrypted message (notifies both parties)…"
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
                <FiSend className="me-1" /> {sending ? "Encrypting…" : "Send"}
              </Button>
            </form>
          </div>
        </Col>
      </Row>
    </div>
  );
};

export const ChatPage = () => {
  return (
    <HelmetProvider>
      <Container className="py-5 mt-5" style={{ maxWidth: "1180px" }}>
        <Helmet>
          <title>Encrypted Chat | {meta.title}</title>
        </Helmet>
        <div className="mb-4">
          <div className="chat-enc-pill mb-2">
            <FiLock size={12} /> END-TO-END ENCRYPTED MESSAGING
          </div>
          <h1 className="h2 fw-bold mb-1">Interactive Encrypted Chat</h1>
          <p className="text-muted small mb-0">
            Direct communication with Srikanth. Every message is encrypted with{" "}
            <code>SHA-256(userId + createdAt)</code> AES-256-GCM and sends notifications to both parties.
          </p>
        </div>
        <EncryptedChatPanel />
      </Container>
    </HelmetProvider>
  );
};

export default ChatPage;
