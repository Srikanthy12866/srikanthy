/**
 * Centralized Authentication, RBAC Roles & Per-API AssetAccess Service for the Portfolio Application.
 * - Uses auth-service JWT + OAuth 2.0 Refresh Token Rotation
 * - Tracks multi-role access (ADMIN, CLIENT, USER) and granular per-API assetAccess permissions
 * - Single-flight refresh lock prevents concurrent 401s from triggering reuse detection
 * - Automatic session validation and 401 retry via authorizedFetch()
 */

import { validateEmail, validateName, validatePassword, validateMessageBody, validateOtpCode } from "./validation.js";
import { fetchWithTimeout, safeParseJson, extractApiErrorMessage } from "./httpClient.js";

import { DR_GATEWAY_URL } from "./serviceUrls.js";

const AUTH_BASE_URL =
  import.meta.env?.VITE_AUTH_URL || DR_GATEWAY_URL;

export const ADMIN_ASSET_CATALOG = [
  { key: "asset:admin:dashboard", label: "Dashboard & Analytics" },
  { key: "asset:admin:notifications", label: "Email Notifications" },
  { key: "asset:admin:users", label: "User & Role Management" },
  { key: "asset:tickets:admin", label: "Ticket Resolution & Highlights" },
  { key: "asset:contacts:admin", label: "Contact Inquiry Moderation" },
  { key: "asset:chat:admin", label: "Admin Direct Chat" },
  { key: "asset:resume:admin", label: "Resume Management" },
];

export const CLIENT_ASSET_CATALOG = [
  { key: "asset:tickets:client", label: "My Tickets & Tracker" },
  { key: "asset:chat:client", label: "Direct Chat" },
  { key: "asset:tasks:client", label: "Tasks" },
];

const STORAGE_KEYS = {
  token: "gs_auth_token",
  refreshToken: "gs_refresh_token",
  user: "gs_auth_user",
};

const listeners = new Set();
let refreshPromise = null;

function decodeJwtPayload(token) {
  if (!token || typeof token !== "string") return null;
  try {
    const parts = token.trim().split(".");
    if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const jsonStr = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function isTokenExpired(claims, skewSeconds = 10) {
  if (!claims) return true;
  if (claims.exp === undefined || claims.exp === null) return false;
  if (typeof claims.exp !== "number" || !Number.isFinite(claims.exp) || claims.exp <= 0) {
    return true;
  }
  return Date.now() >= (claims.exp - skewSeconds) * 1000;
}

function normalizeUserAccess(user, token) {
  const safeUser = user && typeof user === "object" && !Array.isArray(user) ? user : null;
  if (!safeUser && !token) return null;
  const claims = decodeJwtPayload(token);
  if (!safeUser && !claims) return null;

  // Prefer signed JWT claims over mutable sessionStorage user fields to prevent client-side RBAC tampering
  const rawPrimaryRole =
    (typeof claims?.role === "string" && claims.role) ||
    (typeof safeUser?.role === "string" && safeUser.role) ||
    "CLIENT";
  const primaryRole = rawPrimaryRole.trim().toUpperCase() || "CLIENT";

  const rawRoles = Array.isArray(claims?.roles) && claims.roles.length > 0
    ? claims.roles
    : Array.isArray(safeUser?.roles) && safeUser.roles.length > 0
    ? safeUser.roles
    : primaryRole === "ADMIN"
    ? ["ADMIN", "CLIENT"]
    : ["CLIENT"];
  const roles = Array.from(new Set(rawRoles.map((r) => String(r).trim().toUpperCase()).filter(Boolean)));

  const rawAssets = Array.isArray(claims?.assetAccess)
    ? claims.assetAccess
    : Array.isArray(claims?.permissions)
    ? claims.permissions
    : Array.isArray(safeUser?.assetAccess)
    ? safeUser.assetAccess
    : Array.isArray(safeUser?.permissions)
    ? safeUser.permissions
    : [
        ...(roles.includes("ADMIN") ? ADMIN_ASSET_CATALOG.map((a) => a.key) : []),
        ...(roles.includes("CLIENT") || roles.includes("USER") ? CLIENT_ASSET_CATALOG.map((a) => a.key) : []),
      ];
  const assetAccess = Array.from(new Set(rawAssets.map((a) => String(a).trim().toLowerCase()).filter(Boolean)));

  const rawEmail =
    (typeof claims?.sub === "string" && claims.sub) ||
    (typeof safeUser?.email === "string" && safeUser.email) ||
    "";

  return {
    id: claims?.userId ?? claims?.uid ?? safeUser?.id ?? safeUser?.userId ?? null,
    name:
      (typeof claims?.name === "string" && claims.name) ||
      (typeof safeUser?.name === "string" && safeUser.name) ||
      "",
    email: rawEmail.trim().toLowerCase(),
    role: primaryRole,
    roles,
    assetAccess,
    createdAt: claims?.createdAt || safeUser?.createdAt || null,
    lastActiveAt: safeUser?.lastActiveAt || null,
    online: Boolean(safeUser?.online),
  };
}

function readState() {
  try {
    const token = sessionStorage.getItem(STORAGE_KEYS.token) || "";
    const refreshToken = sessionStorage.getItem(STORAGE_KEYS.refreshToken) || "";
    const rawUser = sessionStorage.getItem(STORAGE_KEYS.user);
    const parsed = rawUser ? JSON.parse(rawUser) : null;
    const user = normalizeUserAccess(parsed, token);
    return { token, refreshToken, user };
  } catch {
    return { token: "", refreshToken: "", user: null };
  }
}

function writeState({ token, refreshToken, user }) {
  const normalized = normalizeUserAccess(user, token);
  try {
    if (token) sessionStorage.setItem(STORAGE_KEYS.token, token);
    else sessionStorage.removeItem(STORAGE_KEYS.token);

    if (refreshToken) sessionStorage.setItem(STORAGE_KEYS.refreshToken, refreshToken);
    else sessionStorage.removeItem(STORAGE_KEYS.refreshToken);

    if (normalized) sessionStorage.setItem(STORAGE_KEYS.user, JSON.stringify(normalized));
    else sessionStorage.removeItem(STORAGE_KEYS.user);

    sessionStorage.removeItem("admin_auth_token");
    sessionStorage.removeItem("admin_auth_email");
  } catch {
    // Ignore storage quota errors
  }
  notify();
}

function notify() {
  const snapshot = authService.getSession();
  listeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch (err) {
      console.error("Auth listener error:", err);
    }
  });
}

async function parseJsonSafely(response) {
  return safeParseJson(response);
}

export function formatLastSeen(lastActiveAt, online = false) {
  if (online) return "Online";
  if (!lastActiveAt) return "Offline";
  try {
    const date = new Date(lastActiveAt);
    if (Number.isNaN(date.getTime())) return "Offline";
    const now = new Date();
    const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (diffSec >= -10 && diffSec <= 75) return "Online";

    const timeStr = date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const sameDay =
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth() &&
      date.getDate() === now.getDate();
    if (sameDay) return `last seen today at ${timeStr}`;

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday =
      date.getFullYear() === yesterday.getFullYear() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getDate() === yesterday.getDate();
    if (isYesterday) return `last seen yesterday at ${timeStr}`;

    const dateStr = date.toLocaleDateString([], { day: "numeric", month: "short" });
    return `last seen ${dateStr} at ${timeStr}`;
  } catch {
    return "Offline";
  }
}

export const authService = {
  getSession() {
    const { token, refreshToken, user } = readState();
    const claims = decodeJwtPayload(token);
    const invalidToken = Boolean(token && !claims);
    const expiredWithoutRefresh = Boolean(token && (invalidToken || (isTokenExpired(claims) && !refreshToken)));
    const roles = expiredWithoutRefresh ? [] : user?.roles || [];
    const assetAccess = expiredWithoutRefresh ? [] : user?.assetAccess || [];
    const role = expiredWithoutRefresh ? "USER" : (user?.role || "USER").toUpperCase();
    const isAuthenticated = Boolean(token && claims && user?.email && !expiredWithoutRefresh);
    const hasAdminAccess = Boolean(
      isAuthenticated &&
        (role === "ADMIN" || roles.includes("ADMIN") || assetAccess.some((a) => a.includes(":admin")))
    );
    const hasClientAccess = Boolean(
      isAuthenticated &&
        (roles.includes("CLIENT") || assetAccess.some((a) => a.endsWith(":client")))
    );

    return {
      token,
      refreshToken,
      user,
      role,
      roles,
      assetAccess,
      isAuthenticated,
      isAdmin: hasAdminAccess,
      hasAdminAccess,
      hasClientAccess,
      hasRole: (r) => roles.includes(String(r || "").trim().toUpperCase()),
      hasAssetAccess: (asset) => assetAccess.includes(String(asset || "").trim().toLowerCase()),
    };
  },

  subscribe(callback) {
    listeners.add(callback);
    return () => listeners.delete(callback);
  },

  clearSession() {
    writeState({ token: "", refreshToken: "", user: null });
  },

  async login(email, password, website = "", botMeta = {}) {
    if (typeof website === "string" && website.trim() !== "") {
      throw new Error("Automated request rejected.");
    }
    const emailCheck = validateEmail(email, "Email address");
    if (!emailCheck.valid) {
      throw new Error(emailCheck.error);
    }
    const passCheck = validatePassword(password, { isRegister: false });
    if (!passCheck.valid) {
      throw new Error(passCheck.error);
    }

    const payload = { email: emailCheck.value, password, website: "" };
    if (botMeta?.formLoadedAt) payload.formLoadedAt = botMeta.formLoadedAt;
    if (botMeta?.turnstileToken) payload.turnstileToken = botMeta.turnstileToken;

    const res = await fetchWithTimeout(`${AUTH_BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    }, 45000);

    const data = await parseJsonSafely(res);
    if (!res.ok) {
      throw new Error(extractApiErrorMessage(data, "Invalid email or password.", res.status));
    }

    const token = typeof (data.token || data.accessToken) === "string" ? (data.token || data.accessToken).trim() : "";
    const claims = decodeJwtPayload(token);
    if (!token || !claims || isTokenExpired(claims)) {
      throw new Error("Invalid or expired authentication token received from server.");
    }
    const refreshToken = typeof data.refreshToken === "string" ? data.refreshToken.trim() : "";
    const user = {
      id: data.userId ?? data.id ?? null,
      name: data.name || emailCheck.value,
      email: data.email || emailCheck.value,
      role: (data.role || "CLIENT").toUpperCase(),
      roles: data.roles,
      assetAccess: data.assetAccess || data.permissions,
      createdAt: data.createdAt || null,
    };

    writeState({ token, refreshToken, user });
    return this.getSession();
  },

  async register(name, email, password) {
    const nameCheck = validateName(name, "Full name");
    if (!nameCheck.valid) {
      throw new Error(nameCheck.error);
    }
    const emailCheck = validateEmail(email, "Email address");
    if (!emailCheck.valid) {
      throw new Error(emailCheck.error);
    }
    const passCheck = validatePassword(password, { isRegister: true });
    if (!passCheck.valid) {
      throw new Error(passCheck.error);
    }

    const res = await fetchWithTimeout(`${AUTH_BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        name: nameCheck.value,
        email: emailCheck.value,
        password,
      }),
    }, 45000);

    const data = await parseJsonSafely(res);
    if (!res.ok) {
      throw new Error(extractApiErrorMessage(data, "Registration failed. Please check your details.", res.status));
    }

    const token = typeof (data.token || data.accessToken) === "string" ? (data.token || data.accessToken).trim() : "";
    const claims = decodeJwtPayload(token);
    if (!token || !claims || isTokenExpired(claims)) {
      throw new Error("Invalid or expired authentication token received from server.");
    }
    const refreshToken = typeof data.refreshToken === "string" ? data.refreshToken.trim() : "";
    const user = {
      id: data.userId ?? data.id ?? null,
      name: data.name || nameCheck.value,
      email: data.email || emailCheck.value,
      role: (data.role || "CLIENT").toUpperCase(),
      roles: data.roles,
      assetAccess: data.assetAccess || data.permissions,
      createdAt: data.createdAt || null,
    };

    writeState({ token, refreshToken, user });
    return this.getSession();
  },

  async requestLoginOtp(email, password, website = "", botMeta = {}) {
    if (typeof website === "string" && website.trim() !== "") {
      throw new Error("Automated request rejected.");
    }
    const emailCheck = validateEmail(email, "Email address");
    if (!emailCheck.valid) throw new Error(emailCheck.error);
    const passCheck = validatePassword(password, { isRegister: false });
    if (!passCheck.valid) throw new Error(passCheck.error);

    const payload = { email: emailCheck.value, password, website: "" };
    if (botMeta?.formLoadedAt) payload.formLoadedAt = botMeta.formLoadedAt;
    if (botMeta?.turnstileToken) payload.turnstileToken = botMeta.turnstileToken;

    const res = await fetchWithTimeout(`${AUTH_BASE_URL}/api/auth/otp/login/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    }, 45000);
    const data = await parseJsonSafely(res);
    if (!res.ok) {
      throw new Error(extractApiErrorMessage(data, "Invalid email or password.", res.status));
    }
    // Admin accounts authenticate directly without OTP
    if (data.otpRequired === false && data.auth) {
      const auth = data.auth;
      const token = typeof (auth.token || auth.accessToken) === "string" ? (auth.token || auth.accessToken).trim() : "";
      const claims = decodeJwtPayload(token);
      if (!token || !claims || isTokenExpired(claims)) {
        throw new Error("Invalid or expired authentication token received from server.");
      }
      const refreshToken = typeof auth.refreshToken === "string" ? auth.refreshToken.trim() : "";
      const user = {
        id: auth.userId ?? auth.id ?? null,
        name: auth.name || emailCheck.value,
        email: auth.email || emailCheck.value,
        role: (auth.role || "ADMIN").toUpperCase(),
        roles: auth.roles,
        assetAccess: auth.assetAccess || auth.permissions,
        createdAt: auth.createdAt || null,
      };
      writeState({ token, refreshToken, user });
      return { otpRequired: false, session: this.getSession() };
    }
    return {
      otpRequired: true,
      email: data.email || emailCheck.value,
      expiresInSeconds: Number(data.expiresInSeconds || 300),
      resendAfterSeconds: Number(data.resendAfterSeconds || 60),
      message: data.message || `A 6-digit verification code has been sent to ${emailCheck.value}.`,
    };
  },

  async verifyLoginOtp(email, otp) {
    const emailCheck = validateEmail(email, "Email address");
    if (!emailCheck.valid) throw new Error(emailCheck.error);
    const otpCheck = validateOtpCode(otp);
    if (!otpCheck.valid) throw new Error(otpCheck.error);

    const res = await fetchWithTimeout(`${AUTH_BASE_URL}/api/auth/otp/login/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ email: emailCheck.value, otp: otpCheck.value }),
    });
    const data = await parseJsonSafely(res);
    if (!res.ok) {
      throw new Error(extractApiErrorMessage(data, "Invalid or expired verification code.", res.status));
    }
    const token = typeof (data.token || data.accessToken) === "string" ? (data.token || data.accessToken).trim() : "";
    const claims = decodeJwtPayload(token);
    if (!token || !claims || isTokenExpired(claims)) {
      throw new Error("Invalid or expired authentication token received from server.");
    }
    const refreshToken = typeof data.refreshToken === "string" ? data.refreshToken.trim() : "";
    const user = {
      id: data.userId ?? data.id ?? null,
      name: data.name || emailCheck.value,
      email: data.email || emailCheck.value,
      role: (data.role || "CLIENT").toUpperCase(),
      roles: data.roles,
      assetAccess: data.assetAccess || data.permissions,
      createdAt: data.createdAt || null,
    };
    writeState({ token, refreshToken, user });
    return this.getSession();
  },

  async requestRegisterOtp(name, email, password, website = "", botMeta = {}) {
    if (typeof website === "string" && website.trim() !== "") {
      throw new Error("Automated request rejected.");
    }
    const nameCheck = validateName(name, "Full name");
    if (!nameCheck.valid) throw new Error(nameCheck.error);
    const emailCheck = validateEmail(email, "Email address");
    if (!emailCheck.valid) throw new Error(emailCheck.error);
    const passCheck = validatePassword(password, { isRegister: true });
    if (!passCheck.valid) throw new Error(passCheck.error);

    const payload = { name: nameCheck.value, email: emailCheck.value, password, website: "" };
    if (botMeta?.formLoadedAt) payload.formLoadedAt = botMeta.formLoadedAt;
    if (botMeta?.turnstileToken) payload.turnstileToken = botMeta.turnstileToken;

    const res = await fetchWithTimeout(`${AUTH_BASE_URL}/api/auth/otp/register/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    }, 45000);
    const data = await parseJsonSafely(res);
    if (!res.ok) {
      throw new Error(extractApiErrorMessage(data, "Registration failed. Please check your details.", res.status));
    }
    return {
      otpRequired: true,
      email: data.email || emailCheck.value,
      expiresInSeconds: Number(data.expiresInSeconds || 300),
      resendAfterSeconds: Number(data.resendAfterSeconds || 60),
      message: data.message || `A 6-digit verification code has been sent to ${emailCheck.value}.`,
    };
  },

  async verifyRegisterOtp(email, otp) {
    const emailCheck = validateEmail(email, "Email address");
    if (!emailCheck.valid) throw new Error(emailCheck.error);
    const otpCheck = validateOtpCode(otp);
    if (!otpCheck.valid) throw new Error(otpCheck.error);

    const res = await fetchWithTimeout(`${AUTH_BASE_URL}/api/auth/otp/register/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ email: emailCheck.value, otp: otpCheck.value }),
    });
    const data = await parseJsonSafely(res);
    if (!res.ok) {
      throw new Error(extractApiErrorMessage(data, "Invalid or expired verification code.", res.status));
    }
    const token = typeof (data.token || data.accessToken) === "string" ? (data.token || data.accessToken).trim() : "";
    const claims = decodeJwtPayload(token);
    if (!token || !claims || isTokenExpired(claims)) {
      throw new Error("Invalid or expired authentication token received from server.");
    }
    const refreshToken = typeof data.refreshToken === "string" ? data.refreshToken.trim() : "";
    const user = {
      id: data.userId ?? data.id ?? null,
      name: data.name || emailCheck.value,
      email: data.email || emailCheck.value,
      role: (data.role || "CLIENT").toUpperCase(),
      roles: data.roles,
      assetAccess: data.assetAccess || data.permissions,
      createdAt: data.createdAt || null,
    };
    writeState({ token, refreshToken, user });
    return this.getSession();
  },

  async requestPasswordReset(email, website = "", botMeta = {}) {
    if (typeof website === "string" && website.trim() !== "") {
      throw new Error("Automated request rejected.");
    }
    const emailCheck = validateEmail(email, "Email address");
    if (!emailCheck.valid) throw new Error(emailCheck.error);

    const payload = { email: emailCheck.value, website: "" };
    if (botMeta?.formLoadedAt) payload.formLoadedAt = botMeta.formLoadedAt;
    if (botMeta?.turnstileToken) payload.turnstileToken = botMeta.turnstileToken;

    const res = await fetchWithTimeout(`${AUTH_BASE_URL}/api/auth/password-reset/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    }, 45000);
    const data = await parseJsonSafely(res);
    if (!res.ok) {
      throw new Error(extractApiErrorMessage(data, "Unable to send password reset code.", res.status));
    }
    return {
      email: data.email || emailCheck.value,
      expiresInSeconds: Number(data.expiresInSeconds || 600),
      resendAfterSeconds: Number(data.resendAfterSeconds || 60),
      message: data.message || `If an account exists for ${emailCheck.value}, a 6-digit password reset code has been sent.`,
    };
  },

  async confirmPasswordReset(email, otp, newPassword, website = "", botMeta = {}) {
    if (typeof website === "string" && website.trim() !== "") {
      throw new Error("Automated request rejected.");
    }
    const emailCheck = validateEmail(email, "Email address");
    if (!emailCheck.valid) throw new Error(emailCheck.error);
    const otpCheck = validateOtpCode(otp);
    if (!otpCheck.valid) throw new Error(otpCheck.error);
    const passCheck = validatePassword(newPassword, { isRegister: true });
    if (!passCheck.valid) throw new Error(passCheck.error);

    const payload = {
      email: emailCheck.value,
      otp: otpCheck.value,
      newPassword,
      website: "",
    };
    if (botMeta?.formLoadedAt) payload.formLoadedAt = botMeta.formLoadedAt;
    if (botMeta?.turnstileToken) payload.turnstileToken = botMeta.turnstileToken;

    const res = await fetchWithTimeout(`${AUTH_BASE_URL}/api/auth/password-reset/confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await parseJsonSafely(res);
    if (!res.ok) {
      throw new Error(extractApiErrorMessage(data, "Unable to reset password. Please check your code and try again.", res.status));
    }
    return {
      resetCompleted: Boolean(data.resetCompleted ?? true),
      email: data.email || emailCheck.value,
      message: data.message || "Your password has been reset successfully. Please sign in with your new password.",
    };
  },

  async refreshSession() {
    if (refreshPromise) return refreshPromise;

    const { refreshToken, user } = readState();
    if (!refreshToken) return null;

    refreshPromise = (async () => {
      try {
        const res = await fetchWithTimeout(`${AUTH_BASE_URL}/api/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ refreshToken }),
        });

        if (!res.ok) {
          this.clearSession();
          return null;
        }

        const data = await parseJsonSafely(res);
        const newToken = typeof (data.accessToken || data.token) === "string" ? (data.accessToken || data.token).trim() : "";
        const newRefresh = typeof data.refreshToken === "string" ? data.refreshToken.trim() : "";
        const newClaims = decodeJwtPayload(newToken);
        if (!newToken || !newClaims || isTokenExpired(newClaims)) {
          this.clearSession();
          return null;
        }

        const updatedUser = {
          id: data.userId ?? user?.id ?? null,
          name: data.name || user?.name || "",
          email: data.email || user?.email || "",
          role: (data.role || user?.role || "CLIENT").toUpperCase(),
          roles: data.roles || user?.roles,
          assetAccess: data.assetAccess || data.permissions || user?.assetAccess,
          createdAt: data.createdAt || user?.createdAt || null,
        };

        writeState({ token: newToken, refreshToken: newRefresh, user: updatedUser });
        return newToken;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();

    return refreshPromise;
  },

  async verifySession() {
    const { token } = readState();
    if (!token) return null;

    try {
      const res = await this.authorizedFetch(`${AUTH_BASE_URL}/api/auth/me`, {
        method: "GET",
      });
      if (!res.ok) {
        if (res.status === 401 || res.status === 404) {
          this.clearSession();
        }
        return null;
      }
      const profile = await parseJsonSafely(res);
      const current = readState();
      const updatedUser = {
        id: profile.id ?? current.user?.id ?? null,
        name: profile.name || current.user?.name || "",
        email: profile.email || current.user?.email || "",
        role: (profile.role || current.user?.role || "CLIENT").toUpperCase(),
        roles: profile.roles || current.user?.roles,
        assetAccess: profile.assetAccess || profile.permissions || current.user?.assetAccess,
        createdAt: profile.createdAt || current.user?.createdAt || null,
        lastActiveAt: profile.lastActiveAt || current.user?.lastActiveAt || null,
        online: typeof profile.online === "boolean" ? profile.online : Boolean(current.user?.online),
      };
      writeState({
        token: current.token,
        refreshToken: current.refreshToken,
        user: updatedUser,
      });
      return updatedUser;
    } catch {
      return readState().user;
    }
  },

  async updateUserAccess(userId, roles, assetAccess) {
    if (
      userId === null ||
      userId === undefined ||
      typeof userId === "object" ||
      typeof userId === "boolean" ||
      String(userId).trim() === ""
    ) {
      throw new Error("A valid user ID is required.");
    }
    if (!Array.isArray(roles) || roles.length === 0) {
      throw new Error("At least one role must be assigned.");
    }
    const ALLOWED_ROLES = new Set(["ADMIN", "CLIENT", "USER"]);
    const normalizedRoles = roles
      .map((r) => (typeof r === "string" ? r.trim().toUpperCase() : ""))
      .filter(Boolean);
    if (normalizedRoles.length === 0 || normalizedRoles.some((r) => !ALLOWED_ROLES.has(r))) {
      throw new Error("Invalid role specified.");
    }
    const safeUserId = encodeURIComponent(String(userId).trim());
    const res = await this.authorizedFetch(`${AUTH_BASE_URL}/api/auth/admin/users/${safeUserId}/access`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roles: Array.from(new Set(normalizedRoles)),
        assetAccess: Array.isArray(assetAccess) ? assetAccess.filter((a) => typeof a === "string") : [],
      }),
    });
    const data = await parseJsonSafely(res);
    if (!res.ok) {
      throw new Error(extractApiErrorMessage(data, "Failed to update user roles and asset permissions.", res.status));
    }

    // If the currently signed-in admin edited their own permissions, rotate token immediately
    const current = readState();
    if (current.user && (current.user.id === userId || current.user.email === data.email?.toLowerCase())) {
      const renewed = await this.refreshSession();
      if (!renewed) {
        writeState({
          token: current.token,
          refreshToken: current.refreshToken,
          user: data,
        });
      }
    }
    return data;
  },

  async deleteUserByAdmin(userId, reason = "") {
    if (
      userId === null ||
      userId === undefined ||
      typeof userId === "object" ||
      typeof userId === "boolean" ||
      String(userId).trim() === ""
    ) {
      throw new Error("A valid user ID is required.");
    }
    if (reason !== null && reason !== undefined && reason !== "") {
      const reasonCheck = validateMessageBody(reason, "Deletion reason", {
        required: false,
        min: 0,
        max: 500,
      });
      if (!reasonCheck.valid) {
        throw new Error(reasonCheck.error);
      }
    }
    const safeUserId = encodeURIComponent(String(userId).trim());
    const cleanReason = typeof reason === "string" ? reason.trim().slice(0, 500) : "";
    const res = await this.authorizedFetch(`${AUTH_BASE_URL}/api/auth/admin/users/${safeUserId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: cleanReason }),
    });
    const data = await parseJsonSafely(res);
    if (!res.ok) {
      throw new Error(extractApiErrorMessage(data, "Failed to delete user account.", res.status));
    }
    return data;
  },

  async resetUserPasswordByAdmin(userId) {
    if (
      userId === null ||
      userId === undefined ||
      typeof userId === "object" ||
      typeof userId === "boolean" ||
      String(userId).trim() === ""
    ) {
      throw new Error("A valid user ID is required.");
    }
    const safeUserId = encodeURIComponent(String(userId).trim());
    const res = await this.authorizedFetch(`${AUTH_BASE_URL}/api/auth/admin/users/${safeUserId}/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    const data = await parseJsonSafely(res);
    if (!res.ok) {
      throw new Error(extractApiErrorMessage(data, "Failed to reset user password.", res.status));
    }
    return data;
  },

  async logout() {
    const { token } = readState();
    this.clearSession();
    if (token) {
      try {
        await fetchWithTimeout(
          `${AUTH_BASE_URL}/api/auth/logout`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
          },
          8000
        );
      } catch {
        // Best-effort server-side revocation
      }
    }
  },

  async deleteMyAccountAndData(reason = "") {
    if (!readState().token) {
      throw new Error("You must be signed in to delete your account.");
    }
    if (reason !== null && reason !== undefined && reason !== "") {
      const reasonCheck = validateMessageBody(reason, "Reason for leaving", {
        required: false,
        min: 0,
        max: 500,
      });
      if (!reasonCheck.valid) {
        throw new Error(reasonCheck.error);
      }
    }
    const cleanReason = typeof reason === "string" ? reason.trim().slice(0, 500) : "";
    const res = await this.authorizedFetch(`${AUTH_BASE_URL}/api/auth/me`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: cleanReason }),
    });
    const data = await parseJsonSafely(res);
    if (!res.ok) {
      if (res.status === 401 || res.status === 404) {
        this.clearSession();
      }
      throw new Error(extractApiErrorMessage(data, "Failed to delete your account and data.", res.status));
    }
    this.clearSession();
    return data;
  },

  async sendPresenceHeartbeat() {
    if (!readState().token) return null;
    try {
      const res = await this.authorizedFetch(`${AUTH_BASE_URL}/api/auth/presence/heartbeat`, {
        method: "POST",
      });
      if (!res.ok) {
        if (res.status === 401 || res.status === 404) {
          this.clearSession();
        }
        return null;
      }
      return await parseJsonSafely(res);
    } catch {
      return null;
    }
  },

  async getPresenceStatus(email = "admin") {
    if (!readState().token) return null;
    try {
      const q = email ? `?email=${encodeURIComponent(String(email))}` : "";
      const res = await this.authorizedFetch(`${AUTH_BASE_URL}/api/auth/presence/status${q}`, {
        method: "GET",
      });
      if (!res.ok) return null;
      return await parseJsonSafely(res);
    } catch {
      return null;
    }
  },

  async getAllUsersPresence() {
    if (!readState().token) return {};
    try {
      const res = await this.authorizedFetch(`${AUTH_BASE_URL}/api/auth/presence/all`, {
        method: "GET",
      });
      if (!res.ok) return {};
      const data = await parseJsonSafely(res);
      return data && typeof data === "object" ? data : {};
    } catch {
      return {};
    }
  },

  async authorizedFetch(url, options = {}) {
    const { timeoutMs = 20000, ...fetchOpts } = options;
    const makeRequest = (bearerToken) => {
      const headers = new Headers(fetchOpts.headers || {});
      if (!headers.has("Accept")) headers.set("Accept", "application/json");
      if (bearerToken) {
        headers.set("Authorization", `Bearer ${bearerToken}`);
      }
      return fetchWithTimeout(url, { ...fetchOpts, headers }, timeoutMs);
    };

    const { token } = readState();
    let response = await makeRequest(token);

    if (response.status === 401 && readState().refreshToken) {
      const renewed = await this.refreshSession();
      if (renewed) {
        response = await makeRequest(renewed);
      }
    }

    return response;
  },

  decodeTokenClaims() {
    return decodeJwtPayload(readState().token);
  },

  async loginAsAdmin(email, password, website = "", botMeta = {}) {
    const session = await this.login(email, password, website, botMeta);
    if (!session.hasAdminAccess) {
      await this.logout();
      throw new Error("Access denied: This account does not have Administrator privileges.");
    }
    return session;
  },
};

export default authService;
