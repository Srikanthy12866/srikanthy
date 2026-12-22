/**
 * Centralized DR Gateway URL resolver for srikanthy.
 * All requests route through the single Cloudflare Worker DR Gateway, which handles:
 * - Timeline rotation: Slot A (UTC Days 1–15), Slot B (UTC Days 16–31)
 * - Instant per-service failover on timeout / network error / 502-504
 *
 * Explicit Vite env vars (VITE_GATEWAY_URL, VITE_BACKEND_URL, VITE_AUTH_URL, VITE_EMAIL_URL, VITE_AI_AGENT_URL)
 * always take precedence when set.
 */

export const DR_GATEWAY_URL =
  import.meta.env.VITE_GATEWAY_URL || "https://go-seek-dr-gateway.sonicc12866.workers.dev";

export const AI_AGENT_URL =
  import.meta.env.VITE_AI_AGENT_URL || "https://atonomous-agent.onrender.com";

export function getActiveSlotKey(date = new Date()) {
  return date.getUTCDate() <= 15 ? "A" : "B";
}

export function getActiveServiceUrls(date = new Date()) {
  const slotKey = getActiveSlotKey(date);
  return {
    slotKey,
    slotLabel: slotKey === "A" ? "Slot A (Days 1–15)" : "Slot B (Days 16–31)",
    gatewayUrl: DR_GATEWAY_URL,
    backendUrl: import.meta.env.VITE_BACKEND_URL || DR_GATEWAY_URL,
    authUrl: import.meta.env.VITE_AUTH_URL || DR_GATEWAY_URL,
    emailUrl: import.meta.env.VITE_EMAIL_URL || DR_GATEWAY_URL,
    aiAgentUrl: AI_AGENT_URL,
  };
}

export async function fetchWithFailover(serviceKey, path, options = {}) {
  const urls = getActiveServiceUrls();
  const baseMap = {
    backend: urls.backendUrl,
    auth: urls.authUrl,
    email: urls.emailUrl,
  };
  const base = (baseMap[serviceKey] || DR_GATEWAY_URL).replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return fetch(`${base}${cleanPath}`, options);
}
