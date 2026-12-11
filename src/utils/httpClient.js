/**
 * Safe, timeout-guarded HTTP & JSON parsing helpers.
 * - Prevents indefinitely spinning loaders via AbortController timeouts
 * - Prevents SyntaxError crashes when upstream proxies return 502/503/504 HTML pages
 * - Sanitizes raw HTML / oversized error payloads so markup never leaks into UI alerts
 */

const DEFAULT_TIMEOUT_MS = 20000;
const HTML_SNIFF_REGEX = /^\s*(?:<!doctype\s+html|<\s*html\b|<\s*head\b|<\s*body\b)/i;

export async function fetchWithTimeout(url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  if (!url || typeof url !== "string") {
    throw new Error("Invalid request URL.");
  }

  const controller = new AbortController();
  const externalSignal = options.signal;
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut || err?.name === "AbortError") {
      throw new Error("Request timed out. The server may be waking up—please try again.");
    }
    throw new Error("Network error. Please check your internet connection and try again.");
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener?.("abort", onExternalAbort);
    }
  }
}

export function sanitizeServerText(rawText, status = 0) {
  if (!rawText || typeof rawText !== "string") return "";
  const trimmed = rawText.trim();
  if (!trimmed) return "";
  if (HTML_SNIFF_REGEX.test(trimmed)) {
    if (status === 502 || status === 503 || status === 504) {
      return "Service is temporarily unavailable or waking up. Please retry in a few seconds.";
    }
    if (status === 404) {
      return "Requested service endpoint was not found.";
    }
    if (status === 429) {
      return "Too many requests. Please wait a moment and try again.";
    }
    return `Server returned an unexpected error${status ? ` (HTTP ${status})` : ""}.`;
  }
  const stripped = trimmed.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return stripped.length > 260 ? `${stripped.slice(0, 260)}…` : stripped;
}

export async function safeParseJson(response) {
  if (!response) return {};
  let text = "";
  try {
    text = await response.text();
  } catch {
    return {};
  }
  if (!text || !text.trim()) return {};
  try {
    const parsed = JSON.parse(text);
    return parsed !== null && typeof parsed === "object" ? parsed : { value: parsed };
  } catch {
    const clean = sanitizeServerText(text, response.status);
    return clean ? { error: clean } : {};
  }
}

export function extractApiErrorMessage(data, fallback = "Request failed. Please try again.", status = 0) {
  if (status === 429) {
    const msg429 = data?.message || data?.error;
    return msg429 ? sanitizeServerText(String(msg429), status) : "Too many requests. Please wait a moment and try again.";
  }
  if (data && typeof data === "object") {
    const raw =
      (typeof data.message === "string" && data.message) ||
      (typeof data.error === "string" && data.error) ||
      (data.details && typeof data.details === "object" && Object.values(data.details).filter(Boolean).join(", ")) ||
      "";
    const cleaned = sanitizeServerText(raw, status);
    if (cleaned) return cleaned;
  }
  return fallback;
}
