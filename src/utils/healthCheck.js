/**
 * Direct Microservice Health Check Utility
 * Calls all backend microservices (go-seek-backend, auth-service, and email-service)
 * to wake up Render containers and verify connectivity.
 */

const GO_SEEK_BACKEND_HEALTH = `${import.meta.env.VITE_BACKEND_URL || "https://go-seek-backend.onrender.com"}/api/health`;
const AUTH_SERVICE_HEALTH = `${import.meta.env.VITE_AUTH_URL || "https://auth-service-v3f4.onrender.com"}/api/health`;
const EMAIL_SERVICE_HEALTH = `${import.meta.env.VITE_EMAIL_URL || "https://email-service-9yg3.onrender.com"}/api/health`;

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

  // Directly trigger health check APIs across all microservices in parallel
  return Promise.all([
    ping("go-seek-backend", GO_SEEK_BACKEND_HEALTH),
    ping("auth-service", AUTH_SERVICE_HEALTH),
    ping("email-service", EMAIL_SERVICE_HEALTH),
  ]);
}
