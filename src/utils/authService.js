/**
 * Centralized Authentication, RBAC Roles & Per-API AssetAccess Service for the Portfolio Application.
 * - Uses auth-service JWT + OAuth 2.0 Refresh Token Rotation
 * - Tracks multi-role access (ADMIN, CLIENT, USER) and granular per-API assetAccess permissions
 * - Single-flight refresh lock prevents concurrent 401s from triggering reuse detection
 * - Automatic session validation and 401 retry via authorizedFetch()
 */

const AUTH_BASE_URL =
  import.meta.env.VITE_AUTH_URL || "https://auth-service-v3f4.onrender.com";

export const ADMIN_ASSET_CATALOG = [
  { key: "asset:admin:dashboard", label: "Admin Dashboard & Analytics API" },
  { key: "asset:admin:notifications", label: "Admin Test Email Notification API" },
  { key: "asset:admin:users", label: "Admin Users & Access Management API" },
  { key: "asset:tickets:admin", label: "Admin All Tickets / Status / Highlight API" },
  { key: "asset:contacts:admin", label: "Admin Contact Inquiries (Add/Remove) API" },
  { key: "asset:chat:admin", label: "Admin Multi-Thread Encrypted Chat API" },
  { key: "asset:resume:admin", label: "Admin Resume Upload API" },
];

export const CLIENT_ASSET_CATALOG = [
  { key: "asset:tickets:client", label: "Client My Tickets & Tracker API" },
  { key: "asset:chat:client", label: "Client Direct Encrypted Chat API" },
  { key: "asset:tasks:client", label: "Client Tasks API" },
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
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

function isTokenExpired(claims, skewSeconds = 10) {
  if (!claims || typeof claims.exp !== "number") return false;
  return Date.now() >= (claims.exp - skewSeconds) * 1000;
}

function normalizeUserAccess(user, token) {
  if (!user && !token) return null;
  const claims = decodeJwtPayload(token);
  if (!user && !claims) return null;

  // Prefer signed JWT claims over mutable sessionStorage user fields to prevent client-side RBAC tampering
  const primaryRole = (claims?.role || user?.role || "CLIENT").toUpperCase();

  const rawRoles = Array.isArray(claims?.roles) && claims.roles.length > 0
    ? claims.roles
    : Array.isArray(user?.roles) && user.roles.length > 0
    ? user.roles
    : primaryRole === "ADMIN"
    ? ["ADMIN", "CLIENT"]
    : ["CLIENT"];
  const roles = Array.from(new Set(rawRoles.map((r) => String(r).trim().toUpperCase()).filter(Boolean)));

  const rawAssets = Array.isArray(claims?.assetAccess)
    ? claims.assetAccess
    : Array.isArray(claims?.permissions)
    ? claims.permissions
    : Array.isArray(user?.assetAccess)
    ? user.assetAccess
    : Array.isArray(user?.permissions)
    ? user.permissions
    : [
        ...(roles.includes("ADMIN") ? ADMIN_ASSET_CATALOG.map((a) => a.key) : []),
        ...(roles.includes("CLIENT") || roles.includes("USER") ? CLIENT_ASSET_CATALOG.map((a) => a.key) : []),
      ];
  const assetAccess = Array.from(new Set(rawAssets.map((a) => String(a).trim().toLowerCase()).filter(Boolean)));

  return {
    id: claims?.userId ?? claims?.uid ?? user?.id ?? user?.userId ?? null,
    name: claims?.name || user?.name || "",
    email: (claims?.sub || user?.email || "").toLowerCase(),
    role: primaryRole,
    roles,
    assetAccess,
    createdAt: claims?.createdAt || user?.createdAt || null,
    lastActiveAt: user?.lastActiveAt || null,
    online: Boolean(user?.online),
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
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { error: text };
  }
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
    const expiredWithoutRefresh = Boolean(token && isTokenExpired(claims) && !refreshToken);
    const roles = expiredWithoutRefresh ? [] : user?.roles || [];
    const assetAccess = expiredWithoutRefresh ? [] : user?.assetAccess || [];
    const role = expiredWithoutRefresh ? "USER" : (user?.role || "USER").toUpperCase();
    const isAuthenticated = Boolean(token && user?.email && !expiredWithoutRefresh);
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

  async login(email, password) {
    const res = await fetch(`${AUTH_BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ email: email.trim(), password }),
    });

    const data = await parseJsonSafely(res);
    if (!res.ok) {
      const msg =
        data.message ||
        data.error ||
        (data.details && Object.values(data.details).join(", ")) ||
        "Invalid email or password.";
      throw new Error(msg);
    }

    const token = data.token || data.accessToken || "";
    const refreshToken = data.refreshToken || "";
    const user = {
      id: data.userId ?? data.id ?? null,
      name: data.name || email.trim(),
      email: data.email || email.trim().toLowerCase(),
      role: (data.role || "CLIENT").toUpperCase(),
      roles: data.roles,
      assetAccess: data.assetAccess || data.permissions,
      createdAt: data.createdAt || null,
    };

    writeState({ token, refreshToken, user });
    return this.getSession();
  },

  async register(name, email, password) {
    const normalizedEmail = (email || "").trim().toLowerCase();

    const res = await fetch(`${AUTH_BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        name: name.trim(),
        email: normalizedEmail,
        password,
      }),
    });

    const data = await parseJsonSafely(res);
    if (!res.ok) {
      const msg =
        data.message ||
        data.error ||
        (data.details && Object.values(data.details).join(", ")) ||
        "Registration failed. Please check your details.";
      throw new Error(msg);
    }

    const token = data.token || data.accessToken || "";
    const refreshToken = data.refreshToken || "";
    const user = {
      id: data.userId ?? data.id ?? null,
      name: data.name || name.trim(),
      email: data.email || normalizedEmail,
      role: (data.role || "CLIENT").toUpperCase(),
      roles: data.roles,
      assetAccess: data.assetAccess || data.permissions,
      createdAt: data.createdAt || null,
    };

    writeState({ token, refreshToken, user });
    return this.getSession();
  },

  async refreshSession() {
    if (refreshPromise) return refreshPromise;

    const { refreshToken, user } = readState();
    if (!refreshToken) return null;

    refreshPromise = (async () => {
      try {
        const res = await fetch(`${AUTH_BASE_URL}/api/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ refreshToken }),
        });

        if (!res.ok) {
          this.clearSession();
          return null;
        }

        const data = await parseJsonSafely(res);
        const newToken = data.accessToken || data.token || "";
        const newRefresh = data.refreshToken || "";
        if (!newToken) {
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
    const safeUserId = encodeURIComponent(String(userId));
    const res = await this.authorizedFetch(`${AUTH_BASE_URL}/api/auth/admin/users/${safeUserId}/access`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roles, assetAccess }),
    });
    const data = await parseJsonSafely(res);
    if (!res.ok) {
      throw new Error(data.message || data.error || "Failed to update user roles and asset permissions.");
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
    const safeUserId = encodeURIComponent(String(userId));
    const res = await this.authorizedFetch(`${AUTH_BASE_URL}/api/auth/admin/users/${safeUserId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: reason ? reason.trim() : "" }),
    });
    const data = await parseJsonSafely(res);
    if (!res.ok) {
      throw new Error(data.message || data.error || "Failed to delete user account.");
    }
    return data;
  },

  async logout() {
    const { token } = readState();
    this.clearSession();
    if (token) {
      try {
        await fetch(`${AUTH_BASE_URL}/api/auth/logout`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        });
      } catch {
        // Best-effort server-side revocation
      }
    }
  },

  async deleteMyAccountAndData(reason = "") {
    const res = await this.authorizedFetch(`${AUTH_BASE_URL}/api/auth/me`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: reason ? reason.trim() : "" }),
    });
    const data = await parseJsonSafely(res);
    if (!res.ok) {
      throw new Error(data.message || data.error || "Failed to delete your account and data.");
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
    const makeRequest = (bearerToken) => {
      const headers = new Headers(options.headers || {});
      if (!headers.has("Accept")) headers.set("Accept", "application/json");
      if (bearerToken) {
        headers.set("Authorization", `Bearer ${bearerToken}`);
      }
      return fetch(url, { ...options, headers });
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

  async loginAsAdmin(email, password) {
    const session = await this.login(email, password);
    if (!session.hasAdminAccess) {
      await this.logout();
      throw new Error("Access denied: This account does not have Administrator privileges.");
    }
    return session;
  },
};

export default authService;
