/**
 * Centralized DR Gateway URL resolver for srikanthy.
 * All service URLs are injected strictly via Vite environment variables:
 *   VITE_GATEWAY_URL   (single Cloudflare Worker DR Gateway endpoint)
 *   VITE_BACKEND_URL   (optional override)
 *   VITE_AUTH_URL      (optional override)
 *   VITE_EMAIL_URL     (optional override)
 *   VITE_AI_AGENT_URL  (optional override)
 *
 * No backend URLs or slot mappings are hardcoded in source code.
 */

export const DR_GATEWAY_URL = (import.meta.env?.VITE_GATEWAY_URL || "").replace(/\/+$/, "");

export const AI_AGENT_URL = (import.meta.env?.VITE_AI_AGENT_URL || DR_GATEWAY_URL).replace(/\/+$/, "");

export function getActiveSlotKey(date = new Date()) {
  return date.getUTCDate() <= 15 ? "A" : "B";
}

export function getActiveServiceUrls(date = new Date()) {
  const slotKey = getActiveSlotKey(date);
  return {
    slotKey,
    slotLabel: slotKey === "A" ? "Slot A (Days 1–15)" : "Slot B (Days 16–31)",
    gatewayUrl: DR_GATEWAY_URL,
    backendUrl: (import.meta.env?.VITE_BACKEND_URL || DR_GATEWAY_URL).replace(/\/+$/, ""),
    authUrl: (import.meta.env?.VITE_AUTH_URL || DR_GATEWAY_URL).replace(/\/+$/, ""),
    emailUrl: (import.meta.env?.VITE_EMAIL_URL || DR_GATEWAY_URL).replace(/\/+$/, ""),
    aiAgentUrl: AI_AGENT_URL,
  };
}

export async function fetchWithFailover(serviceKey, path, options = {}) {
  const urls = getActiveServiceUrls();
  const baseMap = {
    backend: urls.backendUrl,
    auth: urls.authUrl,
    email: urls.emailUrl,
    aiAgent: urls.aiAgentUrl,
  };
  const base = (baseMap[serviceKey] || DR_GATEWAY_URL).replace(/\/+$/, "");
  if (!base) {
    throw new Error(`Missing environment configuration for service: ${serviceKey}`);
  }
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return fetch(`${base}${cleanPath}`, options);
}
