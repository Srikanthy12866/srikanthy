/**
 * Strict, security-hardened client-side input validation & sanitization utilities.
 * Protects forms, modals, and API services against malformed inputs, control/null characters,
 * CRLF header injection, XSS/script payloads, whitespace-only bypasses, and oversized DoS strings.
 */

const CONTROL_CHARS_SINGLE_LINE = /[\x00-\x1F\x7F]/;
const NULL_OR_DANGEROUS_CONTROL = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/;
const BIDI_OR_INVISIBLE_SPOOF = /[\u202A-\u202E\u2066-\u2069]/;
const VISIBLE_CONTENT_CHAR = /[^\s\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/;
const DANGEROUS_MARKUP_PATTERN =
  /<\s*\/?\s*(script|iframe|object|embed|svg|math|style|link|meta|base|form|applet)\b|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|on[a-z]{2,}\s*=/i;

const EMAIL_LOCAL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const EMAIL_DOMAIN_REGEX = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;

export function isString(val) {
  return typeof val === "string";
}

export function normalizeSingleLine(val) {
  if (!isString(val)) return "";
  return val.replace(/[\x00-\x1F\x7F]+/g, " ").replace(/\s+/g, " ").trim();
}

export function normalizeMultiLine(val) {
  if (!isString(val)) return "";
  return val
    .replace(/\r\n?/g, "\n")
    .replace(NULL_OR_DANGEROUS_CONTROL, "")
    .trim();
}

export function containsDangerousMarkup(val) {
  if (!isString(val)) return false;
  return DANGEROUS_MARKUP_PATTERN.test(val);
}

/**
 * Validates an email address according to RFC 5321/5322 practical security rules.
 * Returns { valid: boolean, value: string, error: string }
 */
export function validateEmail(rawEmail, label = "Email address") {
  if (!isString(rawEmail)) {
    return { valid: false, value: "", error: `${label} is required.` };
  }
  if (CONTROL_CHARS_SINGLE_LINE.test(rawEmail)) {
    return { valid: false, value: "", error: `${label} contains invalid control characters.` };
  }
  const trimmed = rawEmail.trim();
  if (!trimmed) {
    return { valid: false, value: "", error: `${label} is required.` };
  }
  if (trimmed.length > 254) {
    return { valid: false, value: "", error: `${label} cannot exceed 254 characters.` };
  }
  if (/\s/.test(trimmed)) {
    return { valid: false, value: "", error: `${label} must not contain spaces.` };
  }
  const parts = trimmed.split("@");
  if (parts.length !== 2) {
    return { valid: false, value: "", error: `Please enter a valid ${label.toLowerCase()}.` };
  }
  const [local, domain] = parts;
  if (!local || local.length > 64 || local.startsWith(".") || local.endsWith(".") || local.includes("..")) {
    return { valid: false, value: "", error: `Please enter a valid ${label.toLowerCase()}.` };
  }
  if (!EMAIL_LOCAL_REGEX.test(local)) {
    return { valid: false, value: "", error: `Please enter a valid ${label.toLowerCase()}.` };
  }
  if (!domain || domain.length > 253 || domain.includes("..") || !EMAIL_DOMAIN_REGEX.test(domain)) {
    return { valid: false, value: "", error: `Please enter a valid ${label.toLowerCase()}.` };
  }
  return { valid: true, value: trimmed.toLowerCase(), error: "" };
}

/**
 * Validates a password for login or registration.
 */
export function validatePassword(rawPassword, { isRegister = false, confirmPassword } = {}) {
  if (!isString(rawPassword) || rawPassword.length === 0) {
    return { valid: false, error: "Password is required." };
  }
  if (CONTROL_CHARS_SINGLE_LINE.test(rawPassword) || BIDI_OR_INVISIBLE_SPOOF.test(rawPassword)) {
    return { valid: false, error: "Password contains invalid control characters." };
  }
  if (!VISIBLE_CONTENT_CHAR.test(rawPassword)) {
    return { valid: false, error: "Password cannot consist solely of spaces." };
  }
  if (rawPassword.length > 128) {
    return { valid: false, error: "Password cannot exceed 128 characters." };
  }
  if (isRegister) {
    if (rawPassword.length < 8) {
      return { valid: false, error: "Password must be at least 8 characters long." };
    }
    if (confirmPassword !== undefined && rawPassword !== confirmPassword) {
      return { valid: false, error: "Passwords do not match." };
    }
  }
  return { valid: true, error: "" };
}

/**
 * Validates a person or organization name.
 */
export function validateName(rawName, label = "Name", { required = true, min = 2, max = 100 } = {}) {
  if (rawName === null || rawName === undefined || rawName === "") {
    if (!required) return { valid: true, value: "", error: "" };
    return { valid: false, value: "", error: `${label} is required.` };
  }
  if (!isString(rawName)) {
    return { valid: false, value: "", error: `${label} must be valid text.` };
  }
  if (CONTROL_CHARS_SINGLE_LINE.test(rawName) || BIDI_OR_INVISIBLE_SPOOF.test(rawName)) {
    return { valid: false, value: "", error: `${label} contains invalid control characters.` };
  }
  const trimmed = rawName.replace(/\s+/g, " ").trim();
  if (!trimmed) {
    if (!required) return { valid: true, value: "", error: "" };
    return { valid: false, value: "", error: `${label} is required.` };
  }
  if (trimmed.length < min) {
    return { valid: false, value: "", error: `${label} must be at least ${min} characters.` };
  }
  if (trimmed.length > max) {
    return { valid: false, value: "", error: `${label} cannot exceed ${max} characters.` };
  }
  if (containsDangerousMarkup(trimmed) || /[<>]/.test(trimmed)) {
    return { valid: false, value: "", error: `${label} contains disallowed HTML or script characters.` };
  }
  if (!/[\p{L}\p{N}]/u.test(trimmed)) {
    return { valid: false, value: "", error: `${label} must contain letters or numbers.` };
  }
  return { valid: true, value: trimmed, error: "" };
}

/**
 * Validates a single-line subject, title, or version field.
 */
export function validateSingleLineField(
  rawText,
  label = "Subject",
  { required = true, min = 3, max = 200, disallowMarkup = true } = {}
) {
  if (rawText === null || rawText === undefined || rawText === "") {
    if (!required) return { valid: true, value: "", error: "" };
    return { valid: false, value: "", error: `${label} is required.` };
  }
  if (!isString(rawText)) {
    return { valid: false, value: "", error: `${label} must be valid text.` };
  }
  if (CONTROL_CHARS_SINGLE_LINE.test(rawText) || BIDI_OR_INVISIBLE_SPOOF.test(rawText)) {
    return { valid: false, value: "", error: `${label} contains invalid line breaks or control characters.` };
  }
  const trimmed = rawText.replace(/\s+/g, " ").trim();
  if (!trimmed) {
    if (!required) return { valid: true, value: "", error: "" };
    return { valid: false, value: "", error: `${label} cannot be blank.` };
  }
  if (trimmed.length < min) {
    return { valid: false, value: "", error: `${label} must be at least ${min} characters.` };
  }
  if (trimmed.length > max) {
    return { valid: false, value: "", error: `${label} cannot exceed ${max} characters.` };
  }
  if (disallowMarkup && containsDangerousMarkup(trimmed)) {
    return { valid: false, value: "", error: `${label} contains disallowed script or HTML markup.` };
  }
  if (!/[\p{L}\p{N}]/u.test(trimmed)) {
    return { valid: false, value: "", error: `${label} must contain letters or numbers.` };
  }
  return { valid: true, value: trimmed, error: "" };
}

/**
 * Validates a multi-line message, description, proposal, suggestion, or reply.
 */
export function validateMessageBody(
  rawText,
  label = "Message",
  { required = true, min = 10, max = 4000, disallowMarkup = true } = {}
) {
  if (rawText === null || rawText === undefined || rawText === "") {
    if (!required) return { valid: true, value: "", error: "" };
    return { valid: false, value: "", error: `${label} is required.` };
  }
  if (!isString(rawText)) {
    return { valid: false, value: "", error: `${label} must be valid text.` };
  }
  if (NULL_OR_DANGEROUS_CONTROL.test(rawText) || BIDI_OR_INVISIBLE_SPOOF.test(rawText)) {
    return { valid: false, value: "", error: `${label} contains invalid control characters.` };
  }
  const normalized = rawText.replace(/\r\n?/g, "\n").trim();
  if (!normalized || !VISIBLE_CONTENT_CHAR.test(normalized)) {
    if (!required) return { valid: true, value: "", error: "" };
    return { valid: false, value: "", error: `${label} cannot be empty or whitespace only.` };
  }
  if (normalized.length < min) {
    return { valid: false, value: "", error: `${label} must be at least ${min} characters.` };
  }
  if (normalized.length > max) {
    return { valid: false, value: "", error: `${label} cannot exceed ${max} characters.` };
  }
  if (disallowMarkup && containsDangerousMarkup(normalized)) {
    return { valid: false, value: "", error: `${label} contains disallowed script or HTML content.` };
  }
  return { valid: true, value: normalized, error: "" };
}

/**
 * Validates a ticket tracking reference code (e.g. TICK-9021, GS-123456).
 */
export function validateTicketCode(rawCode) {
  if (!isString(rawCode)) {
    return { valid: false, value: "", error: "Please enter a ticket reference code." };
  }
  if (CONTROL_CHARS_SINGLE_LINE.test(rawCode)) {
    return { valid: false, value: "", error: "Ticket code contains invalid characters." };
  }
  const cleaned = rawCode.trim().toUpperCase();
  if (!cleaned) {
    return { valid: false, value: "", error: "Please enter a ticket reference code." };
  }
  if (cleaned.length < 3 || cleaned.length > 32) {
    return { valid: false, value: "", error: "Ticket code must be between 3 and 32 characters." };
  }
  if (!/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(cleaned)) {
    return {
      valid: false,
      value: "",
      error: "Ticket code may only contain letters, numbers, and hyphens (e.g. TICK-9021).",
    };
  }
  return { valid: true, value: cleaned, error: "" };
}

function isValidIpv4(ip) {
  const parts = ip.split(".");
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false;
    if (part.length > 1 && part.startsWith("0")) return false;
    const num = Number(part);
    return num >= 0 && num <= 255;
  });
}

function isValidIpv6(ip) {
  if (!ip || ip.length < 2 || ip.length > 45) return false;
  if (!/^[0-9a-fA-F:]+$/.test(ip)) return false;
  if (ip.includes(":::")) return false;
  if ((ip.startsWith(":") && !ip.startsWith("::")) || (ip.endsWith(":") && !ip.endsWith("::"))) {
    return false;
  }
  const doubleColonParts = ip.split("::");
  if (doubleColonParts.length > 2) return false;
  const groups = ip.split(":").filter((g) => g.length > 0);
  if (!groups.every((g) => g.length <= 4)) return false;
  if (doubleColonParts.length === 2) {
    return groups.length < 8;
  }
  return groups.length === 8;
}

/**
 * Validates IP details (either auto-detected "IP: x.x.x.x, City: ..." or manual IPv4 / IPv6 address).
 */
export function validateIpDetails(rawIp) {
  if (!isString(rawIp)) {
    return { valid: false, value: "", error: "IP details are required." };
  }
  if (CONTROL_CHARS_SINGLE_LINE.test(rawIp) || BIDI_OR_INVISIBLE_SPOOF.test(rawIp)) {
    return { valid: false, value: "", error: "IP details contain invalid control characters." };
  }
  const trimmed = rawIp.trim();
  if (!trimmed) {
    return { valid: false, value: "", error: "IP details are required." };
  }
  if (trimmed.length > 240) {
    return { valid: false, value: "", error: "IP details cannot exceed 240 characters." };
  }
  if (containsDangerousMarkup(trimmed) || /[<>]/.test(trimmed)) {
    return { valid: false, value: "", error: "IP details contain invalid characters." };
  }

  // Case 1: Auto-detected structured summary ("IP: <addr>" or "IP: <addr>, City: ..., Country: ...")
  if (/^IP:\s*/i.test(trimmed)) {
    const structuredMatch = trimmed.match(
      /^IP:\s*([^\s,]+)(?:,\s*(?:City|Region|Country|ISP):\s*[^,<>]+)*$/i
    );
    if (!structuredMatch) {
      return {
        valid: false,
        value: "",
        error: "Please provide a valid IPv4 (e.g. 203.0.113.10) or IPv6 address.",
      };
    }
    const ipCandidate = structuredMatch[1].trim();
    if (!isValidIpv4(ipCandidate) && !isValidIpv6(ipCandidate)) {
      return {
        valid: false,
        value: "",
        error: "Please provide a valid IPv4 (e.g. 203.0.113.10) or IPv6 address.",
      };
    }
    return { valid: true, value: trimmed, error: "" };
  }

  // Case 2: Pure manual IPv4 or IPv6 address (no trailing garbage allowed)
  if (!isValidIpv4(trimmed) && !isValidIpv6(trimmed)) {
    return {
      valid: false,
      value: "",
      error: "Please provide a valid IPv4 (e.g. 203.0.113.10) or IPv6 address.",
    };
  }

  return { valid: true, value: `IP: ${trimmed}`, error: "" };
}

/**
 * Validates Grievance location info (either GPS coordinates or City, Country).
 */
export function validateLocationInfo(rawLoc) {
  if (!isString(rawLoc)) {
    return { valid: false, value: "", error: "Location details are required." };
  }
  if (CONTROL_CHARS_SINGLE_LINE.test(rawLoc) || BIDI_OR_INVISIBLE_SPOOF.test(rawLoc)) {
    return { valid: false, value: "", error: "Location contains invalid control characters." };
  }
  const trimmed = rawLoc.replace(/\s+/g, " ").trim();
  if (!trimmed) {
    return { valid: false, value: "", error: "Location details are required." };
  }
  if (trimmed.length < 3 || trimmed.length > 240) {
    return { valid: false, value: "", error: "Location must be between 3 and 240 characters." };
  }
  if (containsDangerousMarkup(trimmed) || /[<>]/.test(trimmed)) {
    return { valid: false, value: "", error: "Location contains invalid characters." };
  }

  // Case 1: Auto-detected GPS coordinates ("Lat: 12.97160, Lng: 77.59460 (±20m)")
  if (/^Lat:/i.test(trimmed)) {
    const coordMatch = trimmed.match(
      /^Lat:\s*(-?\d+(?:\.\d+)?),\s*Lng:\s*(-?\d+(?:\.\d+)?)(?:\s*\(±\d+m\))?$/i
    );
    if (!coordMatch) {
      return { valid: false, value: "", error: "Invalid coordinate format." };
    }
    const lat = Number(coordMatch[1]);
    const lng = Number(coordMatch[2]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return { valid: false, value: "", error: "Coordinates are out of valid latitude/longitude range." };
    }
    return { valid: true, value: trimmed, error: "" };
  }

  // Case 2: Raw numeric "lat, lng" input (e.g. "12.9716, 77.5946")
  const rawCoordMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (rawCoordMatch) {
    const lat = Number(rawCoordMatch[1]);
    const lng = Number(rawCoordMatch[2]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return { valid: false, value: "", error: "Coordinates are out of valid latitude/longitude range." };
    }
    return { valid: true, value: `Lat: ${lat}, Lng: ${lng}`, error: "" };
  }

  if (!/\p{L}{2,}/u.test(trimmed)) {
    return {
      valid: false,
      value: "",
      error: "Please enter a valid city and country (e.g. Bengaluru, India) or allow location access.",
    };
  }
  return { valid: true, value: trimmed, error: "" };
}

/**
 * Validates a chat message draft.
 */
export function validateChatDraft(rawText) {
  return validateMessageBody(rawText, "Chat message", {
    required: true,
    min: 1,
    max: 4000,
    disallowMarkup: true,
  });
}

/**
 * Validates a 6-digit numeric Email OTP code.
 */
export function validateOtpCode(rawOtp) {
  if (!isString(rawOtp)) {
    return { valid: false, value: "", error: "Please enter the 6-digit verification code." };
  }
  if (CONTROL_CHARS_SINGLE_LINE.test(rawOtp) || BIDI_OR_INVISIBLE_SPOOF.test(rawOtp)) {
    return { valid: false, value: "", error: "Verification code contains invalid characters." };
  }
  const cleaned = rawOtp.trim();
  if (!/^\d{6}$/.test(cleaned)) {
    return { valid: false, value: "", error: "Verification code must be exactly 6 digits." };
  }
  return { valid: true, value: cleaned, error: "" };
}
