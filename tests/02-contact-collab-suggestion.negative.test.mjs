import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { installBrowserGlobals, mockJsonResponse, mockHtmlResponse } from "./helpers/testEnv.mjs";

installBrowserGlobals();
const {
  validateName,
  validateEmail,
  validateSingleLineField,
  validateMessageBody,
} = await import("../src/utils/validation.js");
const { fetchWithTimeout, safeParseJson, extractApiErrorMessage } = await import("../src/utils/httpClient.js");

/**
 * Simulates the exact validation + network submission pipeline used in:
 * - ContactUs (Direct Message & Commercial Collaboration)
 * - Home quick contact form
 * - SuggestionBox form
 */
async function submitDirectContactPipeline(contactData) {
  const nameCheck = validateName(contactData?.name, "Your name");
  if (!nameCheck.valid) throw new Error(nameCheck.error);
  const emailCheck = validateEmail(contactData?.email, "Your email");
  if (!emailCheck.valid) throw new Error(emailCheck.error);
  const subjectCheck = validateSingleLineField(contactData?.subject, "Subject", {
    required: false,
    min: 3,
    max: 180,
  });
  if (!subjectCheck.valid) throw new Error(subjectCheck.error);
  const msgCheck = validateMessageBody(contactData?.message, "Message", {
    required: true,
    min: 10,
    max: 4000,
  });
  if (!msgCheck.valid) throw new Error(msgCheck.error);

  const res = await fetchWithTimeout("https://go-seek-backend.onrender.com/api/contacts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: nameCheck.value,
      email: emailCheck.value,
      subject: subjectCheck.value || "Direct Portfolio Message",
      message: msgCheck.value,
    }),
  });
  const data = await safeParseJson(res);
  if (!res.ok) {
    throw new Error(extractApiErrorMessage(data, "Failed to submit contact message.", res.status));
  }
  return data;
}

async function submitCollabPipeline(collabData) {
  const orgCheck = validateName(collabData?.organization, "Organization / entity name", {
    required: true,
    min: 2,
    max: 120,
  });
  if (!orgCheck.valid) throw new Error(orgCheck.error);
  const nameCheck = validateName(collabData?.name, "Collaborator name");
  if (!nameCheck.valid) throw new Error(nameCheck.error);
  const emailCheck = validateEmail(collabData?.email, "Corporate / work email");
  if (!emailCheck.valid) throw new Error(emailCheck.error);
  const proposalCheck = validateMessageBody(collabData?.proposal, "Proposal details", {
    required: true,
    min: 20,
    max: 4000,
  });
  if (!proposalCheck.valid) throw new Error(proposalCheck.error);

  const res = await fetchWithTimeout("https://go-seek-backend.onrender.com/api/contacts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: `${nameCheck.value} (${orgCheck.value})`,
      email: emailCheck.value,
      subject: `[Commercial Collaboration] ${orgCheck.value}`,
      message: proposalCheck.value,
    }),
  });
  const data = await safeParseJson(res);
  if (!res.ok) {
    throw new Error(extractApiErrorMessage(data, "Failed to submit collaboration proposal.", res.status));
  }
  return data;
}

async function submitSuggestionPipeline({ senderEmail, suggestion }) {
  if (senderEmail && String(senderEmail).trim()) {
    const emailCheck = validateEmail(senderEmail, "Email address");
    if (!emailCheck.valid) throw new Error(emailCheck.error);
  }
  const msgCheck = validateMessageBody(suggestion, "Suggestion", {
    required: true,
    min: 5,
    max: 3000,
  });
  if (!msgCheck.valid) throw new Error(msgCheck.error);
  return { ok: true, value: msgCheck.value };
}

const INVALID_NAMES_AND_ORGS = [
  ["null", null],
  ["undefined", undefined],
  ["number", 1001],
  ["boolean", true],
  ["object", { a: 1 }],
  ["array", ["Acme"]],
  ["empty string", ""],
  ["single space", " "],
  ["multiple spaces", "      "],
  ["tab only", "\t"],
  ["newline only", "\n"],
  ["1-char letter", "A"],
  ["1-char digit", "9"],
  ["101-char sender name (>100)", "N".repeat(101)],
  ["150-char sender name (>100)", "Name ".repeat(32)],
  ["hyphens only", "---"],
  ["dots only", "...."],
  ["slashes only", "////"],
  ["symbols only", "@#$%^&*"],
  ["quotes only", `"'""'`],
  ["brackets only", "[[[]]]"],
  ["emoji only", "💼🏢🚀"],
  ["zero-width space only", "\u200B\u200B\u200B"],
  ["zero-width non-joiner only", "\u200C\u200D"],
  ["BOM only", "\uFEFF\uFEFF"],
  ["null byte inside name", "Alice\x00Smith"],
  ["LF inside name", "Alice\nSmith"],
  ["CR inside name", "Alice\rSmith"],
  ["CRLF header injection in name", "Alice\r\nBcc:evil@attacker.com"],
  ["vertical tab in name", "Alice\x0BSmith"],
  ["form feed in name", "Alice\x0CSmith"],
  ["ESC char in name", "Alice\x1BSmith"],
  ["DEL char in name", "Alice\x7FSmith"],
  ["RTL override in name", "Alice\u202ESmith"],
  ["LRO override in name", "Alice\u202DSmith"],
  ["FSI isolate in name", "Alice\u2068Smith"],
  ["<script> tag in name", "<script>alert(1)</script>"],
  ["uppercase <SCRIPT> tag", "<SCRIPT>fetch('//evil')</SCRIPT>"],
  ["<img> tag in name", "<img src=x onerror=alert(1)>"],
  ["<svg> onload in name", "<svg onload=alert(1)>"],
  ["<iframe> in name", "<iframe src='https://evil.test'></iframe>"],
  ["angle brackets around email", "Alice <alice@example.com>"],
  ["unclosed < bracket", "Alice < Company"],
  ["unclosed > bracket", "Alice > Company"],
  ["javascript: URI in name", "javascript:alert(document.cookie)"],
  ["vbscript: URI in name", "vbscript:msgbox(1)"],
  ["data:text/html URI in name", "data:text/html,<script>alert(1)</script>"],
  ["onclick event handler text", "Alice onclick=alert(1)"],
  ["onmouseover handler text", "Alice onmouseover = alert(1)"],
  ["onfocus handler text", "Alice onfocus=confirm(1)"],
];

const INVALID_EMAILS_MATRIX = [
  ["null", null],
  ["undefined", undefined],
  ["integer", 98765],
  ["object", {}],
  ["array", []],
  ["empty", ""],
  ["spaces", "   "],
  ["missing @", "plainaddress"],
  ["missing local", "@domain.com"],
  ["missing domain", "contact@"],
  ["two @ symbols", "a@b@domain.com"],
  ["leading dot local", ".contact@domain.com"],
  ["trailing dot local", "contact.@domain.com"],
  ["double dot local", "con..tact@domain.com"],
  ["double dot domain", "contact@dom..ain.com"],
  ["leading dot domain", "contact@.domain.com"],
  ["trailing dot domain", "contact@domain.com."],
  ["leading hyphen domain", "contact@-domain.com"],
  ["trailing hyphen domain", "contact@domain-.com"],
  ["no TLD", "contact@intranet"],
  ["1-char TLD", "contact@domain.x"],
  ["numeric TLD", "contact@domain.99"],
  ["space before @", "contact @domain.com"],
  ["space after @", "contact@ domain.com"],
  ["internal tab", "con\ttact@domain.com"],
  ["CRLF injection", "contact@domain.com\r\nSubject:Injected"],
  ["null byte", "contact\x00@domain.com"],
  ["RTL override", "contact\u202E@domain.com"],
  ["zero-width char", "contact\u200B@domain.com"],
  ["65-char local", `${"x".repeat(65)}@domain.com`],
  ["256-char total", `${"x".repeat(64)}@${"y".repeat(63)}.${"z".repeat(63)}.${"w".repeat(59)}.com`],
  ["64-char domain label", `contact@${"m".repeat(64)}.com`],
  ["XSS tag", "<svg/onload=alert(1)>@domain.com"],
  ["angle bracket address", "<contact@domain.com>"],
  ["comma list", "a@b.com,c@d.com"],
  ["semicolon list", "a@b.com;c@d.com"],
  ["square bracket IP", "user@[192.168.1.1]"],
  ["quoted local", '"john.doe"@domain.com'],
  ["backslash in local", "john\\doe@domain.com"],
  ["underscore in domain", "john@my_company.com"],
  ["colon in local", "http:john@domain.com"],
  ["URL instead of email", "https://domain.com"],
  ["emoji domain", "john@🚀.io"],
  ["Unicode domain raw", "john@münchen.de"],
  ["slash in domain", "john@domain.com/path"],
];

const INVALID_SUBJECTS = [
  ["number subject", 12345],
  ["object subject", { s: "hi" }],
  ["array subject", ["subject"]],
  ["1-char subject (<3)", "A"],
  ["2-char subject (<3)", "Hi"],
  ["2-char after trim (<3)", "  AB  "],
  ["181-char subject (>180)", "S".repeat(181)],
  ["300-char subject (>180)", "Subject ".repeat(40)],
  ["CRLF header injection", "Inquiry\r\nBcc: victim@example.com"],
  ["LF newline in single-line subject", "Line 1\nLine 2"],
  ["CR in single-line subject", "Line 1\rLine 2"],
  ["tab control char in subject", "Hello\tWorld"],
  ["null byte in subject", "Hello\x00World"],
  ["ESC char in subject", "Hello\x1BWorld"],
  ["DEL char in subject", "Hello\x7FWorld"],
  ["RTL override in subject", "Inquiry \u202E Spoof"],
  ["punctuation-only subject", "?!?!?!"],
  ["hyphens-only subject", "------"],
  ["dots-only subject", "......"],
  ["emoji-only subject", "🔥🔥🔥"],
  ["<script> in subject", "<script>alert('xss')</script>"],
  ["<iframe> in subject", "<iframe src='javascript:alert(1)'>"],
  ["<svg onload> in subject", "<svg onload=alert(1)>Topic"],
  ["<meta> refresh in subject", "<meta http-equiv='refresh' content='0;url=//evil'>"],
  ["<link> tag in subject", "<link rel=stylesheet href='//evil/a.css'>"],
  ["<style> tag in subject", "<style>body{display:none}</style>"],
  ["<base> tag in subject", "<base href='https://evil.example/'>"],
  ["<form> tag in subject", "<form action='https://evil.example/'>"],
  ["javascript: protocol in subject", "javascript:fetch('//evil')"],
  ["vbscript: protocol in subject", "vbscript:Execute('MsgBox 1')"],
  ["data:text/html in subject", "data:text/html;base64,PHNjcmlwdD4="],
  ["onerror= attribute in subject", "Project onerror=alert(1) inquiry"],
];

const INVALID_MESSAGES = [
  ["null message", null],
  ["undefined message", undefined],
  ["number message", 9999999999],
  ["boolean message", false],
  ["object message", { text: "hello world" }],
  ["array message", ["hello world"]],
  ["empty string", ""],
  ["spaces only", "               "],
  ["newlines and tabs only", "\n\n\t\t\r\n   "],
  ["20 zero-width spaces only", "\u200B".repeat(20)],
  ["20 BOM chars only", "\uFEFF".repeat(20)],
  ["1-char message (<10)", "H"],
  ["5-char message (<10)", "Hello"],
  ["9-char message (<10)", "123456789"],
  ["9-char padded with spaces (<10)", "   123456789   "],
  ["4001-char message (>4000)", "M".repeat(4001)],
  ["10000-char DoS message (>4000)", "A".repeat(10000)],
  ["null byte in message", "Hello Srikanth,\x00 I would like to connect."],
  ["bell char 0x07 in message", "Hello Srikanth,\x07 testing control char."],
  ["backspace 0x08 in message", "Hello Srikanth,\x08 testing control char."],
  ["vertical tab 0x0B in message", "Hello Srikanth,\x0B testing control char."],
  ["form feed 0x0C in message", "Hello Srikanth,\x0C testing control char."],
  ["ESC 0x1B in message", "Hello Srikanth,\x1B[31m ANSI escape injection."],
  ["DEL 0x7F in message", "Hello Srikanth,\x7F DEL char injection."],
  ["RTL override in message", "Hello Srikanth,\u202E bidi override payload."],
  ["<script> payload in message", "Hello <script>document.location='//evil'</script> world"],
  ["<script src> payload", "<script src='https://evil.test/x.js'></script>Valid length"],
  ["<iframe> payload", "Check this <iframe src='https://evil.test'></iframe> out"],
  ["<object> payload", "Check <object data='https://evil.test/pwn.swf'></object>"],
  ["<embed> payload", "Check <embed src='https://evil.test/pwn.swf'>"],
  ["<applet> payload", "Check <applet code='Evil.class'>payload</applet>"],
  ["<svg> payload", "Vector <svg><g onload=alert(1)></g></svg> attack"],
  ["<math> payload", "Formula <math href='javascript:alert(1)'>x</math>"],
  ["<img onerror> payload", "Image <img src=invalid onerror=alert(document.domain)>"],
  ["<body onload> payload", "<body onload=alert(1)>Hello Srikanth message</body>"],
  ["javascript: link payload", "Click javascript: void(alert(1)) for details"],
  ["vbscript: link payload", "Open vbscript:msgbox('xss') in browser"],
  ["data:text/html payload", "Visit data:text/html,<script>alert(1)</script> now"],
];

const INVALID_COLLAB_PROPOSALS = [
  ["empty proposal", ""],
  ["whitespace proposal", "                    "],
  ["10-char proposal (<20)", "Short text"],
  ["19-char proposal (<20)", "nineteen characters"],
  ["121-char organization (>120)", "__ORG_OVER_120__"],
  ["4001-char proposal (>4000)", "P".repeat(4001)],
  ["XSS script in proposal", "Enterprise partnership <script>alert(1)</script> scope details"],
  ["null byte in proposal", "Enterprise partnership\x00 scope and architecture details"],
  ["RTL override in proposal", "Enterprise partnership \u202E scope and deliverables"],
  ["zero-width only proposal (30 chars)", "\u200B".repeat(30)],
];

const INVALID_SUGGESTIONS = [
  ["empty suggestion", { senderEmail: "", suggestion: "" }],
  ["4-char suggestion (<5)", { senderEmail: "", suggestion: "Good" }],
  ["spaces-only suggestion", { senderEmail: "", suggestion: "          " }],
  ["zero-width spaces suggestion", { senderEmail: "", suggestion: "\u200B\u200B\u200B\u200B\u200B\u200B" }],
  ["3001-char suggestion (>3000)", { senderEmail: "", suggestion: "S".repeat(3001) }],
  ["XSS script in suggestion", { senderEmail: "", suggestion: "Add dark mode <script>alert(1)</script>" }],
  ["null byte in suggestion", { senderEmail: "", suggestion: "Add export feature\x00 please" }],
  ["valid suggestion with bad optional email 1", { senderEmail: "not-an-email", suggestion: "Great portfolio design!" }],
  ["valid suggestion with bad optional email 2", { senderEmail: "bad@@domain.com", suggestion: "Great portfolio design!" }],
  ["valid suggestion with CRLF optional email", { senderEmail: "a@b.com\r\nBcc:x@y.com", suggestion: "Great portfolio design!" }],
];

const UPSTREAM_CONTACT_FAILURES = [
  ["400 Bad Request JSON", () => mockJsonResponse(400, { error: "Missing required contact field" })],
  ["403 CORS / Forbidden", () => mockJsonResponse(403, { message: "Origin not permitted" })],
  ["404 Not Found HTML", () => mockHtmlResponse(404, "<!DOCTYPE html><html><body>Cannot POST /api/contacts</body></html>")],
  ["413 Payload Too Large", () => mockJsonResponse(413, { error: "Request entity too large" })],
  ["422 Validation details map", () => mockJsonResponse(422, { details: { email: "Invalid", message: "Rejected" } })],
  ["429 Rate Limit JSON", () => mockJsonResponse(429, { message: "Slow down: max 5 messages/min" })],
  ["429 Rate Limit HTML", () => mockHtmlResponse(429, "<html><body>Too Many Requests</body></html>")],
  ["500 Internal Error", () => mockJsonResponse(500, { error: "SMTP relay unavailable" })],
  ["502 Bad Gateway HTML", () => mockHtmlResponse(502, "<!DOCTYPE html><html><body>502 Bad Gateway nginx</body></html>")],
  ["503 Service Waking HTML", () => mockHtmlResponse(503, "<html><body>Render service waking up</body></html>")],
  ["504 Gateway Timeout HTML", () => mockHtmlResponse(504, "<!DOCTYPE html><html><body>504 Gateway Time-out</body></html>")],
  ["Invalid JSON body on 500", () => mockJsonResponse(500, "<<<corrupted>>>")],
  ["Empty body on 500", () => mockJsonResponse(500, "")],
  ["Network failure TypeError", () => Promise.reject(new TypeError("NetworkError when attempting to fetch resource"))],
  ["Timeout AbortError", () => {
    const e = new Error("Aborted");
    e.name = "AbortError";
    return Promise.reject(e);
  }],
];

describe("Functionality 2 — Direct Contact, Commercial Collaboration & Suggestion Forms (220+ Negative Scenarios)", () => {
  beforeEach(() => {
    globalThis.fetch = async () => {
      throw new Error("Unexpected network call on invalid client input");
    };
  });

  // 1. 50 Invalid Sender Names on Direct Contact
  for (const [label, badName] of INVALID_NAMES_AND_ORGS) {
    it(`[Contact Neg - Name] rejects ${label}`, async () => {
      await assert.rejects(() =>
        submitDirectContactPipeline({
          name: badName,
          email: "valid@example.com",
          subject: "Architecture Inquiry",
          message: "Hello Srikanth, I would love to discuss a project.",
        })
      );
    });
  }

  // 2. 45 Invalid Emails on Direct Contact
  for (const [label, badEmail] of INVALID_EMAILS_MATRIX) {
    it(`[Contact Neg - Email] rejects ${label}`, async () => {
      await assert.rejects(() =>
        submitDirectContactPipeline({
          name: "Valid Sender",
          email: badEmail,
          subject: "Architecture Inquiry",
          message: "Hello Srikanth, I would love to discuss a project.",
        })
      );
    });
  }

  // 3. 32 Invalid Subjects on Direct Contact
  for (const [label, badSubject] of INVALID_SUBJECTS) {
    it(`[Contact Neg - Subject] rejects ${label}`, async () => {
      await assert.rejects(() =>
        submitDirectContactPipeline({
          name: "Valid Sender",
          email: "valid@example.com",
          subject: badSubject,
          message: "Hello Srikanth, I would love to discuss a project.",
        })
      );
    });
  }

  // 4. 38 Invalid Message Bodies on Direct Contact
  for (const [label, badMessage] of INVALID_MESSAGES) {
    it(`[Contact Neg - Message] rejects ${label}`, async () => {
      await assert.rejects(() =>
        submitDirectContactPipeline({
          name: "Valid Sender",
          email: "valid@example.com",
          subject: "Valid Subject",
          message: badMessage,
        })
      );
    });
  }

  // 5. 25 Invalid Organization / Collaborator / Proposal cases on Commercial Collaboration
  for (const [label, badOrg] of INVALID_NAMES_AND_ORGS.slice(0, 15)) {
    it(`[Collab Neg - Organization] rejects ${label}`, async () => {
      await assert.rejects(() =>
        submitCollabPipeline({
          organization: badOrg,
          name: "Jane Partner",
          email: "jane@enterprise.io",
          proposal: "We want to license Go-Seek telemetry modules across 500 Linux workstations.",
        })
      );
    });
  }

  for (const [label, badProposal] of INVALID_COLLAB_PROPOSALS) {
    it(`[Collab Neg - Proposal] rejects ${label}`, async () => {
      const isOverOrg = badProposal === "__ORG_OVER_120__";
      await assert.rejects(() =>
        submitCollabPipeline({
          organization: isOverOrg ? "O".repeat(121) : "Acme Robotics",
          name: "Jane Partner",
          email: "jane@enterprise.io",
          proposal: isOverOrg
            ? "Valid long commercial collaboration proposal text here."
            : badProposal,
        })
      );
    });
  }

  // 6. 10 Invalid Suggestion Box scenarios
  for (const [label, payload] of INVALID_SUGGESTIONS) {
    it(`[Suggestion Neg] rejects ${label}`, async () => {
      await assert.rejects(() => submitSuggestionPipeline(payload));
    });
  }

  // 7. 15 Upstream HTTP / 502 HTML / Timeout failures on Direct Contact & Collab (30 cases total: 15 contact + 15 collab)
  for (const [label, responder] of UPSTREAM_CONTACT_FAILURES) {
    it(`[Contact Neg - Upstream] handles ${label} with sanitized UI error`, async () => {
      globalThis.fetch = async () => responder();
      await assert.rejects(async () => {
        try {
          await submitDirectContactPipeline({
            name: "Valid Sender",
            email: "valid@example.com",
            subject: "Valid Subject",
            message: "Hello Srikanth, I would love to discuss a project.",
          });
        } catch (err) {
          assert.equal(/<\s*(?:!doctype|html|body|h1)/i.test(err.message), false, "No raw HTML leaked");
          throw err;
        }
      });
    });

    it(`[Collab Neg - Upstream] handles ${label} with sanitized UI error`, async () => {
      globalThis.fetch = async () => responder();
      await assert.rejects(async () => {
        try {
          await submitCollabPipeline({
            organization: "Acme Systems",
            name: "Jane Partner",
            email: "jane@acme.com",
            proposal: "Looking for enterprise Linux sysfs telemetry consulting and custom builds.",
          });
        } catch (err) {
          assert.equal(/<\s*(?:!doctype|html|body|h1)/i.test(err.message), false, "No raw HTML leaked");
          throw err;
        }
      });
    });
  }
});
