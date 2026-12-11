import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { installBrowserGlobals, mockJsonResponse, mockHtmlResponse } from "./helpers/testEnv.mjs";

installBrowserGlobals();
const {
  validateIpDetails,
  validateLocationInfo,
  validateName,
  validateEmail,
  validateSingleLineField,
  validateMessageBody,
} = await import("../src/utils/validation.js");
const { fetchWithTimeout, safeParseJson, extractApiErrorMessage } = await import("../src/utils/httpClient.js");

/**
 * Simulates ContactUs Grievance Required Details Popup + Grievance Submission + Admin Reply pipelines.
 */
function submitGrievanceWithPopupGuard({ data, meta }) {
  const locCheck = validateLocationInfo(meta?.locationInfo);
  const ipCheck = validateIpDetails(meta?.ipDetails);
  const hasSystem = typeof meta?.systemDetails === "string" && meta.systemDetails.trim().length >= 5;

  if (!locCheck.valid || !ipCheck.valid || !hasSystem) {
    return {
      accepted: false,
      popupRequired: true,
      popupError:
        (!locCheck.valid && locCheck.error) ||
        (!ipCheck.valid && ipCheck.error) ||
        "Location, IP details, and system details are required before filing a grievance.",
    };
  }

  const nameCheck = validateName(data?.name, "Your name");
  if (!nameCheck.valid) return { accepted: false, popupRequired: false, formError: nameCheck.error };
  const emailCheck = validateEmail(data?.email, "Your email");
  if (!emailCheck.valid) return { accepted: false, popupRequired: false, formError: emailCheck.error };
  const subjectCheck = validateSingleLineField(data?.subject, "Grievance subject", {
    required: true,
    min: 5,
    max: 180,
  });
  if (!subjectCheck.valid) return { accepted: false, popupRequired: false, formError: subjectCheck.error };
  const descCheck = validateMessageBody(data?.description, "Grievance description", {
    required: true,
    min: 15,
    max: 4000,
  });
  if (!descCheck.valid) return { accepted: false, popupRequired: false, formError: descCheck.error };

  return { accepted: true, popupRequired: false };
}

async function adminReplyGrievancePipeline(grievanceId, rawReply) {
  const replyCheck = validateMessageBody(rawReply, "Administrator reply", {
    required: true,
    min: 5,
    max: 3000,
  });
  if (!replyCheck.valid) throw new Error(replyCheck.error);

  const res = await fetchWithTimeout(
    `https://go-seek-backend.onrender.com/api/grievances/admin/${encodeURIComponent(String(grievanceId))}/reply`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reply: replyCheck.value }),
    }
  );
  const data = await safeParseJson(res);
  if (!res.ok) {
    throw new Error(extractApiErrorMessage(data, "Failed to send grievance reply.", res.status));
  }
  return data;
}

const INVALID_IP_DETAILS = [
  ["null", null],
  ["undefined", undefined],
  ["number", 2130706433],
  ["boolean", true],
  ["object", { ip: "1.1.1.1" }],
  ["array", ["1.1.1.1"]],
  ["empty string", ""],
  ["spaces only", "     "],
  ["tab only", "\t"],
  ["newline only", "\n"],
  ["241-char IP string (>240)", `IP: 1.1.1.1, City: ${"A".repeat(230)}`],
  ["null byte in IP", "192.168.1.1\x00"],
  ["CRLF in IP", "192.168.1.1\r\nX-Forwarded-For: 127.0.0.1"],
  ["LF in IP", "192.168.1.1\n10.0.0.1"],
  ["RTL override in IP", "192.168.\u202E1.1"],
  ["zero-width space in IP", "192.168.\u200B1.1"],
  ["XSS script tag", "<script>alert(1)</script>"],
  ["XSS after valid IP", "1.1.1.1 <img src=x onerror=alert(1)>"],
  ["angle brackets around IP", "<203.0.113.10>"],
  ["random junk word 'asdf'", "asdf"],
  ["hostname 'localhost'", "localhost"],
  ["domain name instead of IP", "example.com"],
  ["URL instead of IP", "https://203.0.113.10"],
  ["IPv4 1st octet 256", "256.0.0.1"],
  ["IPv4 2nd octet 256", "10.256.0.1"],
  ["IPv4 3rd octet 256", "10.0.256.1"],
  ["IPv4 4th octet 256", "10.0.0.256"],
  ["IPv4 all octets 999", "999.999.999.999"],
  ["IPv4 4-digit octet", "192.168.1.1000"],
  ["IPv4 negative octet", "-1.0.0.1"],
  ["IPv4 negative last octet", "192.168.1.-5"],
  ["IPv4 only 1 octet", "127"],
  ["IPv4 only 2 octets", "192.168"],
  ["IPv4 only 3 octets", "192.168.1"],
  ["IPv4 5 octets", "192.168.1.1.1"],
  ["IPv4 6 octets", "1.2.3.4.5.6"],
  ["IPv4 leading dot", ".192.168.1.1"],
  ["IPv4 trailing dot", "192.168.1.1."],
  ["IPv4 consecutive dots", "192..168.1.1"],
  ["IPv4 triple dots", "192...1"],
  ["IPv4 dots only", "..."],
  ["IPv4 leading zero 1st octet (octal ambiguity)", "01.2.3.4"],
  ["IPv4 leading zero 2nd octet", "1.02.3.4"],
  ["IPv4 leading zero 3rd octet", "1.2.003.4"],
  ["IPv4 leading zero 4th octet", "1.2.3.04"],
  ["IPv4 double zero octet", "192.168.00.1"],
  ["IPv4 alphabetic octets", "abc.def.ghi.jkl"],
  ["IPv4 hex octets", "0x7f.0.0.1"],
  ["IPv4 with port suffix", "203.0.113.10:8080"],
  ["IPv4 with CIDR /24", "203.0.113.10/24"],
  ["IPv4 with trailing SQLi", "203.0.113.10' OR '1'='1"],
  ["IPv4 with trailing space & words", "203.0.113.10 DROP TABLE users"],
  ["IPv4 with comma & arbitrary unlabelled text", "203.0.113.10, random payload"],
  ["IP: prefix with empty address", "IP: "],
  ["IP: prefix with invalid IPv4", "IP: 300.1.1.1, City: Bengaluru"],
  ["IP: prefix with disallowed key injection", "IP: 203.0.113.10, AdminRole: true"],
  ["IP: prefix with <script> in City", "IP: 203.0.113.10, City: <script>alert(1)</script>"],
  ["IPv6 single colon", ":"],
  ["IPv6 triple colon :::", ":::"],
  ["IPv6 triple colon with hex :::1", ":::1"],
  ["IPv6 two double-colons", "2001::db8::1"],
  ["IPv6 three double-colons", "2001::db8::85a3::1"],
  ["IPv6 single leading colon", ":2001:db8::1"],
  ["IPv6 single trailing colon", "2001:db8::1:"],
  ["IPv6 single leading colon full", ":1:2:3:4:5:6:7:8"],
  ["IPv6 single trailing colon full", "1:2:3:4:5:6:7:8:"],
  ["IPv6 5-hex-digit group", "2001:0db81::1"],
  ["IPv6 6-hex-digit group", "abcdef::1"],
  ["IPv6 non-hex 'g' character", "2001:db8g::1"],
  ["IPv6 non-hex 'z' character", "fe80::zzzz"],
  ["IPv6 7 groups without ::", "2001:db8:1:2:3:4:5"],
  ["IPv6 6 groups without ::", "2001:db8:1:2:3:4"],
  ["IPv6 9 groups", "1:2:3:4:5:6:7:8:9"],
  ["IPv6 8 groups WITH ::", "1:2:3:4:5:6:7:8::"],
  ["IPv6 8 groups with middle ::", "1:2:3:4::5:6:7:8"],
  ["IPv6 zone index %eth0", "fe80::1%eth0"],
  ["IPv6 bracketed with port", "[2001:db8::1]:443"],
  ["IPv6 CIDR /64", "2001:db8::/64"],
  ["IPv6 >45 characters", "2001:0db8:85a3:0000:0000:8a2e:0370:7334:9999:1111"],
  ["IPv6 trailing garbage", "2001:db8::1 malicious"],
];

const INVALID_LOCATIONS = [
  ["null", null],
  ["undefined", undefined],
  ["number", 560001],
  ["boolean", false],
  ["object", { city: "Bengaluru" }],
  ["array", ["Bengaluru"]],
  ["empty string", ""],
  ["spaces only", "      "],
  ["tab only", "\t"],
  ["newline only", "\n"],
  ["1-char location (<3)", "B"],
  ["2-char location (<3)", "IN"],
  ["2-char padded (<3)", "  NY  "],
  ["241-char location (>240)", "L".repeat(241)],
  ["500-char location (>240)", "Bengaluru, India ".repeat(35)],
  ["numbers only (ZIP code without city)", "560001"],
  ["single digits separated by commas", "1, 2, 3"],
  ["single letters separated by spaces (no 2-letter word)", "A B C D"],
  ["punctuation only", "---, ---"],
  ["question marks only", "????"],
  ["dots only", "......"],
  ["emoji only", "📍🌍🗺️"],
  ["zero-width spaces only", "\u200B\u200B\u200B\u200B"],
  ["null byte in location", "Bengaluru,\x00 India"],
  ["newline in location", "Bengaluru\nIndia"],
  ["CRLF in location", "Bengaluru\r\nIndia"],
  ["ESC char in location", "Bengaluru\x1BIndia"],
  ["DEL char in location", "Bengaluru\x7FIndia"],
  ["RTL override in location", "Bengaluru \u202E India"],
  ["<script> in location", "<script>alert(1)</script>"],
  ["<img> tag in location", "<img src=x onerror=alert(1)>"],
  ["angle brackets in location", "Bengaluru <India>"],
  ["javascript: URI in location", "javascript:alert(1)"],
  ["vbscript: URI in location", "vbscript:msgbox(1)"],
  ["onload= handler in location", "Bengaluru onload=alert(1)"],
  ["Lat > 90 (Lat: 90.0001)", "Lat: 90.0001, Lng: 77.5946"],
  ["Lat < -90 (Lat: -90.0001)", "Lat: -90.0001, Lng: 77.5946"],
  ["Lat = 120", "Lat: 120, Lng: 77.5946"],
  ["Lat = -180", "Lat: -180, Lng: 0"],
  ["Lng > 180 (Lng: 180.0001)", "Lat: 12.9716, Lng: 180.0001"],
  ["Lng < -180 (Lng: -180.0001)", "Lat: 12.9716, Lng: -180.0001"],
  ["Lng = 360", "Lat: 12.9716, Lng: 360"],
  ["Lat & Lng both 999", "Lat: 999, Lng: -999"],
  ["Lat non-numeric", "Lat: abc, Lng: 77.59"],
  ["Lng non-numeric", "Lat: 12.97, Lng: xyz"],
  ["Lat missing Lng", "Lat: 12.9716"],
  ["Lat with trailing SQLi", "Lat: 12.9716, Lng: 77.5946' OR '1'='1"],
  ["Lat with arbitrary suffix", "Lat: 12.9716, Lng: 77.5946 HACKED"],
  ["Raw numeric lat > 90", "91.25, 77.59"],
  ["Raw numeric lat < -90", "-95.00, 77.59"],
  ["Raw numeric lng > 180", "12.97, 185.00"],
  ["Raw numeric lng < -180", "12.97, -195.00"],
  ["Raw numeric both out of bounds", "200.0, 400.0"],
  ["Single number with comma", "12.9716, "],
  ["Comma with single number", ", 77.5946"],
];

const MISSING_DIAGNOSTICS_COMBINATIONS = [
  ["all 3 missing (location, IP, system)", { locationInfo: "", ipDetails: "", systemDetails: "" }],
  ["missing location only", { locationInfo: "", ipDetails: "IP: 203.0.113.10", systemDetails: "Platform: Linux x86_64" }],
  ["missing IP only", { locationInfo: "Bengaluru, India", ipDetails: "", systemDetails: "Platform: Linux x86_64" }],
  ["missing systemDetails only", { locationInfo: "Bengaluru, India", ipDetails: "IP: 203.0.113.10", systemDetails: "" }],
  ["whitespace systemDetails", { locationInfo: "Bengaluru, India", ipDetails: "IP: 203.0.113.10", systemDetails: "   " }],
  ["null meta object", null],
  ["undefined meta object", undefined],
  ["invalid IP with valid location & system", { locationInfo: "Bengaluru, India", ipDetails: "999.999.999.999", systemDetails: "Platform: Linux" }],
  ["invalid location with valid IP & system", { locationInfo: "Lat: 999, Lng: 999", ipDetails: "IP: 203.0.113.10", systemDetails: "Platform: Linux" }],
  ["XSS in location triggers popup", { locationInfo: "<script>alert(1)</script>", ipDetails: "IP: 203.0.113.10", systemDetails: "Platform: Linux" }],
  ["XSS in IP triggers popup", { locationInfo: "Bengaluru, India", ipDetails: "<script>alert(1)</script>", systemDetails: "Platform: Linux" }],
  ["2-char location triggers popup", { locationInfo: "NY", ipDetails: "IP: 203.0.113.10", systemDetails: "Platform: Linux" }],
];

const INVALID_GRIEVANCE_FORM_FIELDS = [
  ["empty name", { name: "", email: "u@example.com", subject: "Account access issue", description: "I am unable to access my raised tickets dashboard." }],
  ["1-char name", { name: "X", email: "u@example.com", subject: "Account access issue", description: "I am unable to access my raised tickets dashboard." }],
  ["XSS name", { name: "<script>alert(1)</script>", email: "u@example.com", subject: "Account access issue", description: "I am unable to access my raised tickets dashboard." }],
  ["over-100-char name", { name: "N".repeat(101), email: "u@example.com", subject: "Account access issue", description: "I am unable to access my raised tickets dashboard." }],
  ["symbols-only name", { name: "@@@@####", email: "u@example.com", subject: "Account access issue", description: "I am unable to access my raised tickets dashboard." }],
  ["empty email", { name: "Srikanth User", email: "", subject: "Account access issue", description: "I am unable to access my raised tickets dashboard." }],
  ["malformed email missing @", { name: "Srikanth User", email: "invalid-email", subject: "Account access issue", description: "I am unable to access my raised tickets dashboard." }],
  ["malformed email double dot", { name: "Srikanth User", email: "u..ser@example.com", subject: "Account access issue", description: "I am unable to access my raised tickets dashboard." }],
  ["CRLF email", { name: "Srikanth User", email: "u@example.com\r\nBcc:a@b.com", subject: "Account access issue", description: "I am unable to access my raised tickets dashboard." }],
  ["empty subject", { name: "Srikanth User", email: "u@example.com", subject: "", description: "I am unable to access my raised tickets dashboard." }],
  ["4-char subject (<5)", { name: "Srikanth User", email: "u@example.com", subject: "Help", description: "I am unable to access my raised tickets dashboard." }],
  ["181-char subject (>180)", { name: "Srikanth User", email: "u@example.com", subject: "S".repeat(181), description: "I am unable to access my raised tickets dashboard." }],
  ["newline in subject", { name: "Srikanth User", email: "u@example.com", subject: "Line1\nLine2", description: "I am unable to access my raised tickets dashboard." }],
  ["XSS in subject", { name: "Srikanth User", email: "u@example.com", subject: "<svg onload=alert(1)>Issue", description: "I am unable to access my raised tickets dashboard." }],
  ["symbols-only subject", { name: "Srikanth User", email: "u@example.com", subject: "-------", description: "I am unable to access my raised tickets dashboard." }],
  ["empty description", { name: "Srikanth User", email: "u@example.com", subject: "Account access issue", description: "" }],
  ["whitespace description", { name: "Srikanth User", email: "u@example.com", subject: "Account access issue", description: "                  " }],
  ["zero-width description", { name: "Srikanth User", email: "u@example.com", subject: "Account access issue", description: "\u200B".repeat(25) }],
  ["14-char description (<15)", { name: "Srikanth User", email: "u@example.com", subject: "Account access issue", description: "Too short text" }],
  ["4001-char description (>4000)", { name: "Srikanth User", email: "u@example.com", subject: "Account access issue", description: "D".repeat(4001) }],
  ["null byte in description", { name: "Srikanth User", email: "u@example.com", subject: "Account access issue", description: "My grievance details\x00 contain null byte." }],
  ["RTL override in description", { name: "Srikanth User", email: "u@example.com", subject: "Account access issue", description: "My grievance details \u202E contain bidi spoof." }],
  ["<script> in description", { name: "Srikanth User", email: "u@example.com", subject: "Account access issue", description: "Details <script>alert(1)</script> inside grievance." }],
  ["<iframe> in description", { name: "Srikanth User", email: "u@example.com", subject: "Account access issue", description: "Details <iframe src='//evil'></iframe> inside grievance." }],
  ["javascript: in description", { name: "Srikanth User", email: "u@example.com", subject: "Account access issue", description: "Please check javascript:alert(document.cookie) link." }],
];

const INVALID_ADMIN_GRIEVANCE_REPLIES = [
  ["null reply", null],
  ["undefined reply", undefined],
  ["numeric reply", 12345],
  ["boolean reply", true],
  ["object reply", { reply: "Resolved" }],
  ["array reply", ["Resolved"]],
  ["empty reply", ""],
  ["spaces-only reply", "         "],
  ["tabs/newlines-only reply", "\t\n\r\n"],
  ["zero-width spaces reply", "\u200B\u200B\u200B\u200B\u200B\u200B"],
  ["1-char reply (<5)", "K"],
  ["2-char reply (<5)", "OK"],
  ["4-char reply (<5)", "Done"],
  ["4-char padded (<5)", "  Done  "],
  ["3001-char reply (>3000)", "R".repeat(3001)],
  ["6000-char reply (>3000)", "A".repeat(6000)],
  ["null byte in reply", "Your grievance has been resolved.\x00"],
  ["ESC char in reply", "Your grievance\x1B[31m has been resolved."],
  ["DEL char in reply", "Your grievance\x7F has been resolved."],
  ["RTL override in reply", "Your grievance \u202E has been resolved."],
  ["<script> in reply", "Resolved <script>alert(1)</script> thank you."],
  ["<img onerror> in reply", "Resolved <img src=x onerror=alert(1)> thank you."],
  ["<svg onload> in reply", "Resolved <svg onload=alert(1)> thank you."],
  ["<iframe> in reply", "Resolved <iframe src='//evil'></iframe>"],
  ["javascript: in reply", "See javascript:alert(1) for resolution"],
  ["vbscript: in reply", "See vbscript:msgbox(1) for resolution"],
  ["data:text/html in reply", "See data:text/html,<script>alert(1)</script>"],
];

const ADMIN_REPLY_SERVER_ERRORS = [
  ["400 Empty reply rejected", () => mockJsonResponse(400, { message: "Reply is required" })],
  ["401 Expired admin token", () => mockJsonResponse(401, { error: "Unauthorized" })],
  ["403 Non-admin forbidden", () => mockJsonResponse(403, { message: "Administrator privileges required" })],
  ["404 Grievance not found (user deleted)", () => mockJsonResponse(404, { message: "Grievance not found" })],
  ["409 Grievance already CLOSED", () => mockJsonResponse(409, { message: "Grievance is already closed" })],
  ["429 Too many requests", () => mockJsonResponse(429, { error: "Rate limited" })],
  ["500 Email dispatch error", () => mockJsonResponse(500, { error: "Internal failure" })],
  ["502 Bad Gateway HTML", () => mockHtmlResponse(502, "<!DOCTYPE html><html><body>502 Bad Gateway</body></html>")],
  ["503 Service Unavailable HTML", () => mockHtmlResponse(503, "<html><body>503 Service Unavailable</body></html>")],
  ["504 Gateway Timeout HTML", () => mockHtmlResponse(504, "<!DOCTYPE html><html><body>504 Timeout</body></html>")],
  ["Network failure TypeError", () => Promise.reject(new TypeError("Failed to fetch"))],
  ["Request timeout AbortError", () => {
    const e = new Error("Aborted");
    e.name = "AbortError";
    return Promise.reject(e);
  }],
];

describe("Functionality 4 — Grievance Filing, Location/IP/System Popup & Admin Reply (225+ Negative Scenarios)", () => {
  beforeEach(() => {
    globalThis.fetch = async () => {
      throw new Error("Unexpected network call on invalid client input");
    };
  });

  // 1. 80 Invalid IPv4 / IPv6 / Structured IP inputs in Required Details Popup
  for (const [label, badIp] of INVALID_IP_DETAILS) {
    it(`[Grievance Popup Neg - IP Details] rejects ${label}`, () => {
      const res = validateIpDetails(badIp);
      assert.equal(res.valid, false);
      assert.ok(res.error.length > 0);
    });
  }

  // 2. 55 Invalid Location / GPS Coordinates inputs in Required Details Popup
  for (const [label, badLoc] of INVALID_LOCATIONS) {
    it(`[Grievance Popup Neg - Location] rejects ${label}`, () => {
      const res = validateLocationInfo(badLoc);
      assert.equal(res.valid, false);
      assert.ok(res.error.length > 0);
    });
  }

  // 3. 12 Missing / Invalid Diagnostics combinations re-trigger Required Details Popup
  for (const [label, badMeta] of MISSING_DIAGNOSTICS_COMBINATIONS) {
    it(`[Grievance Neg - Missing Diagnostics Popup Trigger] blocks submit and opens popup when ${label}`, () => {
      const outcome = submitGrievanceWithPopupGuard({
        data: {
          name: "Srikanth User",
          email: "user@example.com",
          subject: "Formal service grievance",
          description: "Detailed formal grievance description with more than fifteen characters.",
        },
        meta: badMeta,
      });
      assert.equal(outcome.accepted, false);
      assert.equal(outcome.popupRequired, true);
      assert.ok(outcome.popupError.length > 0);
    });
  }

  // 4. 25 Invalid Grievance Form Fields (even when Location, IP & System are valid)
  const validMeta = {
    locationInfo: "Lat: 12.97160, Lng: 77.59460 (±20m)",
    ipDetails: "IP: 203.0.113.10, City: Bengaluru, Country: India",
    systemDetails: "Platform: Linux x86_64 | Timezone: Asia/Kolkata",
  };
  for (const [label, badData] of INVALID_GRIEVANCE_FORM_FIELDS) {
    it(`[Grievance Form Neg] rejects ${label}`, () => {
      const outcome = submitGrievanceWithPopupGuard({ data: badData, meta: validMeta });
      assert.equal(outcome.accepted, false);
      assert.equal(outcome.popupRequired, false);
      assert.ok(outcome.formError.length > 0);
    });
  }

  // 5. 27 Invalid Admin Grievance Reply payloads
  for (const [label, badReply] of INVALID_ADMIN_GRIEVANCE_REPLIES) {
    it(`[Admin Grievance Reply Neg - Input] rejects ${label}`, async () => {
      await assert.rejects(() => adminReplyGrievancePipeline(101, badReply));
    });
  }

  // 6. 12 Admin Grievance Reply Server / Closed-Grievance / 502-HTML / Timeout errors
  // + 14 Grievance Filing Server / 502-HTML / Timeout errors (26 cases)
  for (const [label, responder] of ADMIN_REPLY_SERVER_ERRORS) {
    it(`[Admin Grievance Reply Neg - Server] safely handles ${label}`, async () => {
      globalThis.fetch = async () => responder();
      await assert.rejects(async () => {
        try {
          await adminReplyGrievancePipeline(101, "Official resolution sent to your email address.");
        } catch (err) {
          assert.equal(/<\s*html/i.test(err.message), false);
          throw err;
        }
      });
    });

    it(`[User Grievance Submit Neg - Server] safely handles ${label}`, async () => {
      globalThis.fetch = async () => responder();
      await assert.rejects(async () => {
        try {
          const res = await fetchWithTimeout("https://go-seek-backend.onrender.com/api/grievances", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: "Srikanth User",
              email: "user@example.com",
              category: "Privacy / Data",
              subject: "Data export request issue",
              description: "Detailed formal grievance description with valid diagnostics.",
              ...validMeta,
            }),
          });
          const data = await safeParseJson(res);
          if (!res.ok) {
            throw new Error(extractApiErrorMessage(data, "Failed to submit grievance.", res.status));
          }
        } catch (err) {
          assert.equal(/<\s*html/i.test(err.message), false);
          throw err;
        }
      });
    });
  }
});
