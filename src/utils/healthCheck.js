/**
 * Smart DR Gateway Health Check & Keep-Alive Utility
 * Pings the Cloudflare Worker DR Gateway (/gateway/status) every 10 minutes
 * so the active half-month Render slot stays warm and failed services auto-failover.
 */
import { DR_GATEWAY_URL, AI_AGENT_URL, getActiveSlotKey } from "./serviceUrls";

export const KEEP_ALIVE_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes

export async function pingMicroservices() {
  const slot = getActiveSlotKey();
  const start = Date.now();
  try {
    const [gwRes, aiRes] = await Promise.all([
      fetch(`${DR_GATEWAY_URL}/gateway/status`, { method: "GET", mode: "cors", cache: "no-cache" }),
      fetch(`${AI_AGENT_URL}/api/health`, { method: "GET", mode: "cors", cache: "no-cache" }).catch(() => null),
    ]);
    const gwData = await gwRes.json().catch(() => null);
    const elapsed = Date.now() - start;
    const services = gwData?.services || {};

    return [
      {
        name: "go-seek-backend",
        ok: Boolean(services.backend?.ok || gwRes.ok),
        slot: services.backend?.activeSlot || slot,
        failover: Boolean(services.backend?.failover),
        elapsed,
      },
      {
        name: "auth-service",
        ok: Boolean(services.auth?.ok || gwRes.ok),
        slot: services.auth?.activeSlot || slot,
        failover: Boolean(services.auth?.failover),
        elapsed,
      },
      {
        name: "email-service",
        ok: Boolean(services.email?.ok || gwRes.ok),
        slot: services.email?.activeSlot || slot,
        failover: Boolean(services.email?.failover),
        elapsed,
      },
      {
        name: "ai-ticket-agent",
        ok: Boolean(aiRes && aiRes.ok),
        slot,
        failover: false,
        elapsed,
      },
    ];
  } catch (err) {
    return [
      { name: "go-seek-backend", ok: false, error: err.message, slot, failover: false },
      { name: "auth-service", ok: false, error: err.message, slot, failover: false },
      { name: "email-service", ok: false, error: err.message, slot, failover: false },
      { name: "ai-ticket-agent", ok: false, error: err.message, slot, failover: false },
    ];
  }
}

export function startMicroserviceKeepAlive(intervalMs = KEEP_ALIVE_INTERVAL_MS) {
  pingMicroservices().catch(() => {});
  const timerId = setInterval(() => {
    pingMicroservices().catch(() => {});
  }, intervalMs);
  return () => clearInterval(timerId);
}
