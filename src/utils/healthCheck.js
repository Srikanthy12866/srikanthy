/**
 * Direct Microservice Health Check & Anti-Cold-Start Keep-Alive Utility
 * Pings all Render backend microservices (go-seek-backend, auth-service, email-service, and ai-ticket-agent)
 * immediately on load and every 10 minutes (600,000 ms) to prevent Render free-tier idle spin-down.
 */

const GO_SEEK_BACKEND_HEALTH = `${import.meta.env.VITE_BACKEND_URL || "https://go-seek-backend.onrender.com"}/api/health`;
const AUTH_SERVICE_HEALTH = `${import.meta.env.VITE_AUTH_URL || "https://auth-service-v3f4.onrender.com"}/api/health`;
const EMAIL_SERVICE_HEALTH = `${import.meta.env.VITE_EMAIL_URL || "https://email-service-9yg3.onrender.com"}/api/health`;
const AI_AGENT_HEALTH = `${import.meta.env.VITE_AI_AGENT_URL || "https://atonomous-agent.onrender.com"}/api/health`;

export const KEEP_ALIVE_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes

export async function pingMicroservices() {
  const ping = async (name, url) => {
    const start = Date.now();
    try {
      const res = await fetch(url, {
        method: "GET",
        mode: "cors",
        cache: "no-cache",
      });
      const data = await res.json().catch(() => null);
      const elapsed = Date.now() - start;
      if (import.meta.env.DEV) {
        console.log(`[HealthCheck] ${name} status ${res.status} in ${elapsed}ms`);
      }
      return { name, ok: res.ok, status: res.status, data, elapsed };
    } catch (err) {
      if (import.meta.env.DEV) {
        console.warn(`[HealthCheck] ${name} connecting:`, err.message);
      }
      return { name, ok: false, error: err.message };
    }
  };

  return Promise.all([
    ping("go-seek-backend", GO_SEEK_BACKEND_HEALTH),
    ping("auth-service", AUTH_SERVICE_HEALTH),
    ping("email-service", EMAIL_SERVICE_HEALTH),
    ping("ai-ticket-agent", AI_AGENT_HEALTH),
  ]);
}

/**
 * Starts an immediate wakeup ping followed by a 10-minute periodic keep-alive heartbeat.
 * Returns a cleanup callback to stop the timer on unmount.
 */
export function startMicroserviceKeepAlive(intervalMs = KEEP_ALIVE_INTERVAL_MS) {
  pingMicroservices().catch(() => {});
  const timerId = setInterval(() => {
    pingMicroservices().catch(() => {});
  }, intervalMs);
  return () => clearInterval(timerId);
}
