import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  installBrowserGlobals,
  buildTestJwt,
  mockJsonResponse,
  mockHtmlResponse,
} from "./helpers/testEnv.mjs";

installBrowserGlobals();
const { validateChatDraft, validateEmail, validateName, validatePassword } = await import(
  "../src/utils/validation.js"
);
const { authService, formatLastSeen } = await import("../src/utils/authService.js");
const { safeParseJson, extractApiErrorMessage } = await import("../src/utils/httpClient.js");

/**
 * Simulates EncryptedChatPanel message send, start thread, delete thread, and deregistered thread vanish pipelines.
 */
async function sendChatMessagePipeline({ isAdmin, activeThread, draft }) {
  if (!isAdmin && activeThread?.deactivated) {
    throw new Error(
      "This deactivated conversation is read-only and will be permanently removed in a week."
    );
  }
  if (isAdmin && !activeThread?.id) {
    throw new Error("Select or start a user conversation first.");
  }
  const draftCheck = validateChatDraft(draft);
  if (!draftCheck.valid) {
    throw new Error(draftCheck.error);
  }

  const url = isAdmin
    ? `https://go-seek-backend.onrender.com/api/chat/admin/threads/${encodeURIComponent(String(activeThread.id))}/messages`
    : "https://go-seek-backend.onrender.com/api/chat/my/messages";

  const res = await authService.authorizedFetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content: draftCheck.value }),
  });
  const data = await safeParseJson(res);
  if (!res.ok) {
    throw new Error(extractApiErrorMessage(data, "Failed to send message.", res.status));
  }
  return data;
}

async function startAdminThreadPipeline(newChatEmail) {
  const emailCheck = validateEmail(newChatEmail, "User email");
  if (!emailCheck.valid) throw new Error(emailCheck.error);

  const res = await authService.authorizedFetch(
    "https://go-seek-backend.onrender.com/api/chat/admin/threads/start",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailCheck.value }),
    }
  );
  const data = await safeParseJson(res);
  if (!res.ok) {
    throw new Error(extractApiErrorMessage(data, "Could not start conversation thread.", res.status));
  }
  return data;
}

const INVALID_CHAT_DRAFTS = [
  ["null draft", null],
  ["undefined draft", undefined],
  ["number draft", 0],
  ["positive number draft", 12345],
  ["boolean true draft", true],
  ["boolean false draft", false],
  ["object draft", { content: "hi" }],
  ["array draft", ["hi"]],
  ["empty string", ""],
  ["single space", " "],
  ["multiple spaces", "        "],
  ["tab only", "\t"],
  ["newline only", "\n"],
  ["CRLF only", "\r\n"],
  ["mixed whitespace only", "  \t\r\n  \n "],
  ["zero-width space U+200B", "\u200B"],
  ["multiple zero-width spaces", "\u200B\u200B\u200B\u200B"],
  ["zero-width non-joiner U+200C", "\u200C\u200C"],
  ["zero-width joiner U+200D", "\u200D\u200D"],
  ["word joiner U+2060", "\u2060\u2060"],
  ["BOM U+FEFF only", "\uFEFF\uFEFF"],
  ["LTR mark U+200E only", "\u200E"],
  ["RTL mark U+200F only", "\u200F"],
  ["4001-char message (>4000)", "C".repeat(4001)],
  ["5000-char message (>4000)", "X".repeat(5000)],
  ["25000-char DoS message (>4000)", "Z".repeat(25000)],
  ["null byte 0x00", "Hello\x00Admin"],
  ["SOH control char 0x01", "Hello\x01Admin"],
  ["STX control char 0x02", "Hello\x02Admin"],
  ["ETX control char 0x03", "Hello\x03Admin"],
  ["EOT control char 0x04", "Hello\x04Admin"],
  ["ENQ control char 0x05", "Hello\x05Admin"],
  ["ACK control char 0x06", "Hello\x06Admin"],
  ["BEL control char 0x07", "Hello\x07Admin"],
  ["BS control char 0x08", "Hello\x08Admin"],
  ["VT control char 0x0B", "Hello\x0BAdmin"],
  ["FF control char 0x0C", "Hello\x0CAdmin"],
  ["SO control char 0x0E", "Hello\x0EAdmin"],
  ["SI control char 0x0F", "Hello\x0FAdmin"],
  ["DLE control char 0x10", "Hello\x10Admin"],
  ["DC1 control char 0x11", "Hello\x11Admin"],
  ["DC2 control char 0x12", "Hello\x12Admin"],
  ["DC3 control char 0x13", "Hello\x13Admin"],
  ["DC4 control char 0x14", "Hello\x14Admin"],
  ["NAK control char 0x15", "Hello\x15Admin"],
  ["SYN control char 0x16", "Hello\x16Admin"],
  ["ETB control char 0x17", "Hello\x17Admin"],
  ["CAN control char 0x18", "Hello\x18Admin"],
  ["EM control char 0x19", "Hello\x19Admin"],
  ["SUB control char 0x1A", "Hello\x1AAdmin"],
  ["ESC control char 0x1B", "Hello\x1B[31mAdmin"],
  ["FS control char 0x1C", "Hello\x1CAdmin"],
  ["GS control char 0x1D", "Hello\x1DAdmin"],
  ["RS control char 0x1E", "Hello\x1EAdmin"],
  ["US control char 0x1F", "Hello\x1FAdmin"],
  ["DEL control char 0x7F", "Hello\x7FAdmin"],
  ["Bidi LRE U+202A", "Hello \u202A spoof"],
  ["Bidi RLE U+202B", "Hello \u202B spoof"],
  ["Bidi PDF U+202C", "Hello \u202C spoof"],
  ["Bidi LRO U+202D", "Hello \u202D spoof"],
  ["Bidi RLO U+202E", "Hello \u202E spoof"],
  ["Bidi LRI U+2066", "Hello \u2066 spoof"],
  ["Bidi RLI U+2067", "Hello \u2067 spoof"],
  ["Bidi FSI U+2068", "Hello \u2068 spoof"],
  ["Bidi PDI U+2069", "Hello \u2069 spoof"],
  ["<script> tag", "<script>alert(1)</script>"],
  ["uppercase <SCRIPT>", "<SCRIPT>fetch('//evil')</SCRIPT>"],
  ["spaced < script >", "< script >alert(1)</ script >"],
  ["<iframe> tag", "<iframe src='https://evil.test'></iframe>"],
  ["<object> tag", "<object data='https://evil.test'></object>"],
  ["<embed> tag", "<embed src='https://evil.test'>"],
  ["<applet> tag", "<applet code='Evil.class'></applet>"],
  ["<svg> tag", "<svg onload=alert(1)></svg>"],
  ["<math> tag", "<math><mi>x</mi></math>"],
  ["<style> tag", "<style>body{opacity:0}</style>"],
  ["<link> tag", "<link rel='stylesheet' href='//evil'>"],
  ["<meta> tag", "<meta http-equiv='refresh' content='0;url=//evil'>"],
  ["<base> tag", "<base href='https://evil.test/'>"],
  ["<form> tag", "<form action='https://evil.test/'><input></form>"],
  ["<img onerror=>", "<img src=x onerror=alert(document.cookie)>"],
  ["<div onmouseover=>", "<div onmouseover=alert(1)>hover</div>"],
  ["<a onclick=>", "<a onclick=alert(1)>click</a>"],
  ["<input onfocus=>", "<input autofocus onfocus=alert(1)>"],
  ["javascript: URI", "Open javascript:alert(1)"],
  ["JAVASCRIPT: uppercase URI", "Open JAVASCRIPT:alert(1)"],
  ["javascript : spaced URI", "Open javascript :alert(1)"],
  ["vbscript: URI", "Open vbscript:msgbox(1)"],
  ["data:text/html URI", "Open data:text/html,<script>alert(1)</script>"],
];

const INVALID_START_THREAD_EMAILS = [
  ["null", null],
  ["undefined", undefined],
  ["number", 123],
  ["object", {}],
  ["array", []],
  ["empty", ""],
  ["spaces", "    "],
  ["missing @", "participant.domain.com"],
  ["only @", "@"],
  ["leading @", "@domain.com"],
  ["trailing @", "participant@"],
  ["double @", "part@@domain.com"],
  ["triple @", "a@b@c@domain.com"],
  ["leading dot local", ".part@domain.com"],
  ["trailing dot local", "part.@domain.com"],
  ["double dot local", "pa..rt@domain.com"],
  ["double dot domain", "part@dom..ain.com"],
  ["leading dot domain", "part@.domain.com"],
  ["trailing dot domain", "part@domain.com."],
  ["leading hyphen domain", "part@-domain.com"],
  ["trailing hyphen domain", "part@domain-.com"],
  ["no TLD", "part@localhost"],
  ["1-char TLD", "part@domain.a"],
  ["numeric TLD", "part@domain.00"],
  ["space in local", "part one@domain.com"],
  ["space in domain", "part@dom ain.com"],
  ["tab in email", "part\t@domain.com"],
  ["newline in email", "part\n@domain.com"],
  ["CRLF in email", "part@domain.com\r\nX-Inject:1"],
  ["null byte in email", "part\x00@domain.com"],
  ["RTL override in email", "part\u202E@domain.com"],
  ["zero-width space in email", "part\u200B@domain.com"],
  ["65-char local", `${"u".repeat(65)}@domain.com`],
  ["256-char email", `${"u".repeat(64)}@${"a".repeat(63)}.${"b".repeat(63)}.${"c".repeat(60)}.com`],
  ["64-char domain label", `part@${"d".repeat(64)}.com`],
  ["XSS script email", "<script>alert(1)</script>@domain.com"],
  ["angle brackets", "User <part@domain.com>"],
  ["comma separated", "u1@domain.com,u2@domain.com"],
  ["semicolon separated", "u1@domain.com;u2@domain.com"],
  ["IP bracket literal", "part@[127.0.0.1]"],
  ["quoted local", '"part"@domain.com'],
  ["backslash in local", "part\\1@domain.com"],
  ["underscore in domain", "part@sub_domain.com"],
  ["URL as email", "https://domain.com/user"],
  ["emoji in email", "part🔥@domain.com"],
  ["Cyrillic domain", "part@домен.com"],
  ["SQLi single quote in domain", "part@dom'ain.com"],
  ["question mark query", "part@domain.com?thread=1"],
  ["hash fragment", "part@domain.com#chat"],
  ["colon in local", "chat:part@domain.com"],
];

const DEACTIVATED_AND_STATE_GUARDS = [
  ["user sending on deactivated thread (7 days left)", { isAdmin: false, activeThread: { id: 1, deactivated: true, daysRemaining: 7 }, draft: "Hello?" }],
  ["user sending on deactivated thread (1 day left)", { isAdmin: false, activeThread: { id: 2, deactivated: true, daysRemaining: 1 }, draft: "Still there?" }],
  ["user sending on deactivated thread (0 days left)", { isAdmin: false, activeThread: { id: 3, deactivated: true, daysRemaining: 0 }, draft: "Test" }],
  ["user sending on deactivated thread with empty draft", { isAdmin: false, activeThread: { id: 4, deactivated: true }, draft: "" }],
  ["admin sending when activeThread is null", { isAdmin: true, activeThread: null, draft: "Hello user" }],
  ["admin sending when activeThread is undefined", { isAdmin: true, activeThread: undefined, draft: "Hello user" }],
  ["admin sending when activeThread has no id", { isAdmin: true, activeThread: {}, draft: "Hello user" }],
  ["admin sending when activeThread.id is 0/falsy", { isAdmin: true, activeThread: { id: 0 }, draft: "Hello user" }],
  ["admin sending when activeThread.id is empty string", { isAdmin: true, activeThread: { id: "" }, draft: "Hello user" }],
  ["admin sending on deactivated thread with XSS draft", { isAdmin: true, activeThread: { id: 10 }, draft: "<script>alert(1)</script>" }],
];

const CHAT_API_FAILURES = [
  ["400 Bad Request", () => mockJsonResponse(400, { message: "Message content cannot be blank" })],
  ["401 Session Expired", () => mockJsonResponse(401, { error: "Token expired" })],
  ["403 Deactivated / Read-Only Thread rejected by server", () => mockJsonResponse(403, { message: "Conversation is deactivated and read-only" })],
  ["404 Thread vanished (user deregistered)", () => mockJsonResponse(404, { message: "Thread not found" })],
  ["409 Thread conflict", () => mockJsonResponse(409, { message: "Conversation state conflict" })],
  ["413 Message too large", () => mockJsonResponse(413, { error: "Payload too large" })],
  ["429 Rate limited", () => mockJsonResponse(429, { message: "Too many messages" })],
  ["500 Database error", () => mockJsonResponse(500, { error: "Failed to persist message" })],
  ["502 Bad Gateway HTML", () => mockHtmlResponse(502, "<!DOCTYPE html><html><body>502 Bad Gateway</body></html>")],
  ["503 Service Waking HTML", () => mockHtmlResponse(503, "<html><body>503 Service Unavailable</body></html>")],
  ["504 Gateway Timeout HTML", () => mockHtmlResponse(504, "<!doctype html><html><body>504 Gateway Timeout</body></html>")],
  ["Corrupted JSON on 500", () => mockJsonResponse(500, "{corrupted")],
  ["Empty body on 500", () => mockJsonResponse(500, "")],
  ["Network offline TypeError", () => Promise.reject(new TypeError("Failed to fetch"))],
  ["Request timeout AbortError", () => {
    const e = new Error("Aborted");
    e.name = "AbortError";
    return Promise.reject(e);
  }],
];

const MALFORMED_LAST_SEEN_INPUTS = [
  ["null timestamp offline", null, false, "Offline"],
  ["undefined timestamp offline", undefined, false, "Offline"],
  ["empty string timestamp offline", "", false, "Offline"],
  ["garbage string timestamp", "not-a-valid-date", false, "Offline"],
  ["NaN timestamp", Number.NaN, false, "Offline"],
  ["Infinity timestamp", Number.POSITIVE_INFINITY, false, "Offline"],
  ["-Infinity timestamp", Number.NEGATIVE_INFINITY, false, "Offline"],
  ["plain object timestamp", { bad: true }, false, "Offline"],
  ["invalid ISO month 99", "2026-99-99T99:99:99Z", false, "Offline"],
  ["XSS string as timestamp", "<script>alert(1)</script>", false, "Offline"],
];

const INVALID_CHAT_AUTH_GATE_INPUTS = [
  ["chat gate register 1-char name", { mode: "register", name: "X", email: "u@example.com", pass: "ValidPass123" }],
  ["chat gate register XSS name", { mode: "register", name: "<script>x</script>", email: "u@example.com", pass: "ValidPass123" }],
  ["chat gate register empty name", { mode: "register", name: "   ", email: "u@example.com", pass: "ValidPass123" }],
  ["chat gate register bad email", { mode: "register", name: "Valid User", email: "bad@@email", pass: "ValidPass123" }],
  ["chat gate register 7-char password", { mode: "register", name: "Valid User", email: "u@example.com", pass: "Short1!" }],
  ["chat gate register spaces password", { mode: "register", name: "Valid User", email: "u@example.com", pass: "        " }],
  ["chat gate login empty email", { mode: "login", name: "", email: "", pass: "ValidPass123" }],
  ["chat gate login CRLF email", { mode: "login", name: "", email: "u@example.com\r\nX:1", pass: "ValidPass123" }],
  ["chat gate login empty password", { mode: "login", name: "", email: "u@example.com", pass: "" }],
  ["chat gate login null-byte password", { mode: "login", name: "", email: "u@example.com", pass: "Pass\x00123" }],
];

describe("Functionality 5 — Direct Chat, Presence & 7-Day Soft-Delete Lifecycle (215+ Negative Scenarios)", () => {
  beforeEach(() => {
    installBrowserGlobals();
    const adminJwt = buildTestJwt({
      sub: "srikanthy12866@gmail.com",
      role: "ADMIN",
      roles: ["ADMIN", "CLIENT"],
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    globalThis.sessionStorage.setItem("gs_auth_token", adminJwt);
    globalThis.sessionStorage.setItem(
      "gs_auth_user",
      JSON.stringify({ email: "srikanthy12866@gmail.com", role: "ADMIN" })
    );
    globalThis.fetch = async () => {
      throw new Error("Unexpected network call on invalid client input");
    };
  });

  // 1. 88 Invalid Chat Message Drafts
  for (const [label, badDraft] of INVALID_CHAT_DRAFTS) {
    it(`[Chat Neg - Draft] rejects ${label}`, async () => {
      await assert.rejects(() =>
        sendChatMessagePipeline({
          isAdmin: false,
          activeThread: { id: 42, deactivated: false },
          draft: badDraft,
        })
      );
    });
  }

  // 2. 50 Invalid User Emails on Admin Start Thread
  for (const [label, badEmail] of INVALID_START_THREAD_EMAILS) {
    it(`[Chat Neg - Start Thread Email] rejects ${label}`, async () => {
      await assert.rejects(() => startAdminThreadPipeline(badEmail));
    });
  }

  // 3. 10 Deactivated 7-Day Read-Only & Unselected Admin Thread State Guards
  for (const [label, params] of DEACTIVATED_AND_STATE_GUARDS) {
    it(`[Chat Neg - Lifecycle Guard] blocks ${label}`, async () => {
      await assert.rejects(() => sendChatMessagePipeline(params));
    });
  }

  // 4. 15 Send Message API Failures + 15 Start Thread API Failures + 15 Delete Thread API Failures (45 cases)
  for (const [label, responder] of CHAT_API_FAILURES) {
    it(`[Chat Neg - Send API] safely handles ${label}`, async () => {
      globalThis.fetch = async () => responder();
      await assert.rejects(async () => {
        try {
          await sendChatMessagePipeline({
            isAdmin: true,
            activeThread: { id: 77 },
            draft: "Hello, checking in on your issue ticket.",
          });
        } catch (err) {
          assert.equal(/<\s*html/i.test(err.message), false);
          throw err;
        }
      });
    });

    it(`[Chat Neg - Start Thread API] safely handles ${label}`, async () => {
      globalThis.fetch = async () => responder();
      await assert.rejects(async () => {
        try {
          await startAdminThreadPipeline("user@example.com");
        } catch (err) {
          assert.equal(/<\s*html/i.test(err.message), false);
          throw err;
        }
      });
    });

    it(`[Chat Neg - Delete Thread API] safely handles ${label}`, async () => {
      globalThis.fetch = async () => responder();
      await assert.rejects(async () => {
        try {
          const res = await authService.authorizedFetch(
            "https://go-seek-backend.onrender.com/api/chat/admin/threads/77",
            { method: "DELETE" }
          );
          const data = await safeParseJson(res);
          if (!res.ok) {
            throw new Error(extractApiErrorMessage(data, "Failed to delete conversation.", res.status));
          }
        } catch (err) {
          assert.equal(/<\s*html/i.test(err.message), false);
          throw err;
        }
      });
    });
  }

  // 5. 10 Malformed Presence / Last-Seen Timestamp Negative Cases
  for (const [label, badTs, online, expected] of MALFORMED_LAST_SEEN_INPUTS) {
    it(`[Chat Neg - Presence formatLastSeen] handles ${label} -> '${expected}'`, () => {
      assert.equal(formatLastSeen(badTs, online), expected);
    });
  }

  // 6. 10 Chat Auth Gate Negative Cases + 2 Deregistered User Vanish State Transitions (12 cases)
  for (const [label, tc] of INVALID_CHAT_AUTH_GATE_INPUTS) {
    it(`[Chat Neg - Auth Gate] rejects ${label}`, () => {
      const nameOk = tc.mode === "register" ? validateName(tc.name).valid : true;
      const emailOk = validateEmail(tc.email).valid;
      const passOk = validatePassword(tc.pass, { isRegister: tc.mode === "register" }).valid;
      assert.equal(nameOk && emailOk && passOk, false);
    });
  }

  it("[Chat Neg - Deregistered Vanish] 404 when loading thread messages removes vanished thread from admin list", async () => {
    let threads = [{ id: 10, participantEmail: "deleted@example.com" }, { id: 11, participantEmail: "active@example.com" }];
    let activeThread = threads[0];
    globalThis.fetch = async () => mockJsonResponse(404, { error: "Thread deleted" });

    const res = await authService.authorizedFetch(
      "https://go-seek-backend.onrender.com/api/chat/admin/threads/10/messages",
      { method: "GET" }
    );
    if (res.status === 404) {
      threads = threads.filter((t) => t.id !== 10);
      if (activeThread?.id === 10) activeThread = null;
    }
    assert.equal(threads.length, 1);
    assert.equal(threads[0].id, 11);
    assert.equal(activeThread, null);
  });

  it("[Chat Neg - Malformed Thread List] non-array / HTML response from /admin/threads defaults safely to []", async () => {
    globalThis.fetch = async () => mockHtmlResponse(200, "<!DOCTYPE html><html><body>Unexpected proxy page</body></html>");
    const res = await authService.authorizedFetch("https://go-seek-backend.onrender.com/api/chat/admin/threads");
    const list = await safeParseJson(res);
    const safe = Array.isArray(list) ? list : [];
    assert.deepEqual(safe, []);
  });
});
