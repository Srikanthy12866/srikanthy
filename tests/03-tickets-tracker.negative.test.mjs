import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { installBrowserGlobals, mockJsonResponse, mockHtmlResponse } from "./helpers/testEnv.mjs";

installBrowserGlobals();
const {
  validateTicketCode,
  validateSingleLineField,
  validateName,
  validateEmail,
  validateMessageBody,
} = await import("../src/utils/validation.js");
const { fetchWithTimeout, safeParseJson, extractApiErrorMessage } = await import("../src/utils/httpClient.js");

async function lookupTicketByCodePipeline(rawCode) {
  const codeCheck = validateTicketCode(rawCode);
  if (!codeCheck.valid) throw new Error(codeCheck.error);

  const res = await fetchWithTimeout(
    `https://go-seek-backend.onrender.com/api/tickets/track/${encodeURIComponent(codeCheck.value)}`,
    { method: "GET" },
    15000
  );
  const data = await safeParseJson(res);
  if (res.status === 404) {
    throw new Error(`No ticket found matching reference "${codeCheck.value}".`);
  }
  if (!res.ok) {
    throw new Error(extractApiErrorMessage(data, "Unable to fetch ticket status right now.", res.status));
  }
  if (!data || !data.ticketCode) {
    throw new Error("Received an invalid ticket response. Please try again.");
  }
  return data;
}

async function submitIssueTicketPipeline(ticketData) {
  const titleCheck = validateSingleLineField(ticketData?.title, "Issue title", {
    required: true,
    min: 5,
    max: 180,
  });
  if (!titleCheck.valid) throw new Error(titleCheck.error);
  const nameCheck = validateName(ticketData?.userName, "Your name", {
    required: false,
    min: 2,
    max: 100,
  });
  if (!nameCheck.valid) throw new Error(nameCheck.error);
  const emailCheck = validateEmail(ticketData?.userEmail, "Reporter email");
  if (!emailCheck.valid) throw new Error(emailCheck.error);
  const descCheck = validateMessageBody(ticketData?.description, "Issue details", {
    required: true,
    min: 10,
    max: 4000,
  });
  if (!descCheck.valid) throw new Error(descCheck.error);

  const res = await fetchWithTimeout("https://go-seek-backend.onrender.com/api/tickets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      appSource: ["Go-Seek", "Portfolio"].includes(ticketData?.appSource) ? ticketData.appSource : "Go-Seek",
      priority: ["LOW", "MEDIUM", "HIGH", "CRITICAL"].includes(ticketData?.priority) ? ticketData.priority : "MEDIUM",
      title: titleCheck.value,
      userName: nameCheck.value,
      userEmail: emailCheck.value,
      description: descCheck.value,
    }),
  });
  const data = await safeParseJson(res);
  if (!res.ok) {
    throw new Error(extractApiErrorMessage(data, "Failed to create issue ticket.", res.status));
  }
  return data;
}

const INVALID_TICKET_CODES = [
  ["null", null],
  ["undefined", undefined],
  ["number", 9021],
  ["boolean true", true],
  ["boolean false", false],
  ["object", { code: "TICK-9021" }],
  ["array", ["TICK-9021"]],
  ["empty string", ""],
  ["single space", " "],
  ["spaces only", "      "],
  ["tab only", "\t"],
  ["newline only", "\n"],
  ["1-char code (<3)", "T"],
  ["2-char code (<3)", "GS"],
  ["2-char padded (<3)", "  T1  "],
  ["33-char code (>32)", "T".repeat(33)],
  ["64-char code (>32)", `TICK-${"9".repeat(60)}`],
  ["500-char DoS code (>32)", "A".repeat(500)],
  ["leading hyphen", "-TICK-9021"],
  ["trailing hyphen", "TICK-9021-"],
  ["both leading and trailing hyphens", "-TICK-9021-"],
  ["consecutive double hyphens", "TICK--9021"],
  ["triple hyphens only", "---"],
  ["internal space", "TICK 9021"],
  ["underscore separator", "TICK_9021"],
  ["dot separator", "TICK.9021"],
  ["colon separator", "TICK:9021"],
  ["semicolon separator", "TICK;9021"],
  ["comma separator", "TICK,9021"],
  ["plus sign", "TICK+9021"],
  ["equals sign", "TICK=9021"],
  ["hash prefix", "#TICK-9021"],
  ["at symbol", "TICK@9021"],
  ["dollar symbol", "TICK$9021"],
  ["percent encoding", "TICK%2D9021"],
  ["ampersand", "TICK&9021"],
  ["asterisk wildcard", "TICK-*"],
  ["question mark query", "TICK-9021?admin=1"],
  ["forward slash path", "TICK/9021"],
  ["backslash path", "TICK\\9021"],
  ["parentheses", "TICK-(9021)"],
  ["square brackets", "TICK-[9021]"],
  ["curly braces", "TICK-{9021}"],
  ["pipe character", "TICK|9021"],
  ["tilde character", "TICK~9021"],
  ["backtick command", "TICK`id`"],
  ["single quote", "TICK'9021"],
  ["double quote", 'TICK"9021'],
  ["less-than bracket", "TICK<9021"],
  ["greater-than bracket", "TICK>9021"],
  ["path traversal ../", "../admin/dashboard"],
  ["path traversal ../../etc/passwd", "../../etc/passwd"],
  ["encoded traversal ..%2f", "..%2fadmin"],
  ["SQLi OR 1=1", "TICK-1' OR '1'='1"],
  ["SQLi UNION SELECT", "TICK-1 UNION SELECT 1"],
  ["SQLi DROP TABLE", "TICK-1; DROP TABLE tickets--"],
  ["SQLi comment --", "TICK-9021--"],
  ["SQLi block comment", "TICK/*comment*/9021"],
  ["XSS script tag", "<script>alert(1)</script>"],
  ["XSS img onerror", "<img src=x onerror=1>"],
  ["XSS svg onload", "<svg/onload=alert(1)>"],
  ["javascript: URI", "javascript:alert(1)"],
  ["null byte in code", "TICK-\x009021"],
  ["CR in code", "TICK-\r9021"],
  ["LF in code", "TICK-\n9021"],
  ["CRLF in code", "TICK-9021\r\nX-Test:1"],
  ["tab inside code", "TICK-\t9021"],
  ["ESC char in code", "TICK-\x1B9021"],
  ["DEL char in code", "TICK-\x7F9021"],
  ["zero-width space in code", "TICK-\u200B9021"],
  ["BOM in code", "\uFEFFTICK-9021"],
  ["RTL override in code", "TICK-\u202E9021"],
  ["non-breaking space in code", "TICK\u00A09021"],
  ["Cyrillic homoglyph T/C/K", "ТІСК-9021"],
  ["full-width Unicode digits", "TICK-９０２１"],
  ["accented Latin characters", "TÍCK-9021"],
  ["emoji in ticket code", "TICK-🔥12"],
  ["Arabic digits", "TICK-١٢٣٤"],
  ["Devanagari digits", "TICK-१२३४"],
  ["URL passed as ticket code", "https://go-seek/TICK-9021"],
];

const INVALID_TICKET_TITLES = [
  ["null title", null],
  ["undefined title", undefined],
  ["number title", 404],
  ["boolean title", true],
  ["object title", {}],
  ["array title", ["Bug"]],
  ["empty title", ""],
  ["spaces only", "       "],
  ["1-char title (<5)", "X"],
  ["2-char title (<5)", "UI"],
  ["3-char title (<5)", "Bug"],
  ["4-char title (<5)", "Fail"],
  ["4-char padded (<5)", "  Fail  "],
  ["181-char title (>180)", "T".repeat(181)],
  ["400-char title (>180)", "Crash ".repeat(70)],
  ["newline in title", "CPU Spike\non Ubuntu 24.04"],
  ["CRLF in title", "CPU Spike\r\nInjected: true"],
  ["tab in title", "CPU\tSpike issue"],
  ["null byte in title", "CPU\x00Spike issue"],
  ["RTL override in title", "CPU \u202E Spike issue"],
  ["punctuation only (6 chars)", "!!!!!!"],
  ["hyphens only (8 chars)", "--------"],
  ["emoji only (6 chars)", "🐛🔥💥🚨⚠️❌"],
  ["<script> in title", "<script>alert('ticket')</script>"],
  ["<svg onload> in title", "<svg onload=alert(1)>Crash bug"],
  ["<iframe> in title", "<iframe src='//evil.test'></iframe>Bug"],
  ["<img onerror> in title", "<img src=x onerror=alert(1)>Bug"],
  ["javascript: in title", "javascript:alert(document.cookie)"],
  ["vbscript: in title", "vbscript:msgbox('ticket')"],
  ["data:text/html in title", "data:text/html,<script>alert(1)</script>"],
];

const INVALID_TICKET_REPORTER_NAMES = [
  ["1-char optional reporter name (<2)", "A"],
  ["101-char reporter name (>100)", "R".repeat(101)],
  ["symbols-only reporter name", "$$$@@@"],
  ["XSS script reporter name", "<script>alert(1)</script>"],
  ["angle brackets reporter name", "Dev <dev@example.com>"],
  ["newline in reporter name", "Dev\nUser"],
  ["null byte in reporter name", "Dev\x00User"],
  ["RTL override in reporter name", "Dev\u202EUser"],
  ["numeric non-string reporter name", 12345],
  ["object non-string reporter name", { name: "Dev" }],
];

const INVALID_TICKET_EMAILS = [
  ["null email", null],
  ["empty email", ""],
  ["spaces email", "   "],
  ["missing @", "reporter.example.com"],
  ["double @", "rep@@example.com"],
  ["missing domain", "rep@"],
  ["missing local", "@example.com"],
  ["leading dot", ".rep@example.com"],
  ["trailing dot", "rep.@example.com"],
  ["double dot local", "re..p@example.com"],
  ["double dot domain", "rep@ex..ample.com"],
  ["no TLD", "rep@localhost"],
  ["1-char TLD", "rep@example.z"],
  ["numeric TLD", "rep@example.404"],
  ["leading hyphen domain", "rep@-example.com"],
  ["trailing hyphen domain", "rep@example-.com"],
  ["space in email", "rep user@example.com"],
  ["CRLF in email", "rep@example.com\r\nCc:a@b.com"],
  ["null byte in email", "rep\x00@example.com"],
  ["65-char local", `${"r".repeat(65)}@example.com`],
  ["256-char email", `${"r".repeat(64)}@${"a".repeat(63)}.${"b".repeat(63)}.${"c".repeat(60)}.io`],
  ["XSS email", "<script>@example.com"],
  ["SQLi email", "rep'OR'1'='1@example.com"],
  ["RTL override email", "rep\u202E@example.com"],
  ["zero-width email", "rep\u200B@example.com"],
];

const INVALID_TICKET_DESCRIPTIONS = [
  ["null description", null],
  ["undefined description", undefined],
  ["number description", 12345],
  ["object description", {}],
  ["empty description", ""],
  ["whitespace description", "             "],
  ["zero-width spaces description", "\u200B".repeat(25)],
  ["5-char description (<10)", "Crash"],
  ["9-char description (<10)", "App hangs"],
  ["4001-char description (>4000)", "D".repeat(4001)],
  ["null byte description", "Steps to reproduce:\x00 click start"],
  ["ESC control char description", "Steps to reproduce:\x1B[2J crash"],
  ["DEL char description", "Steps to reproduce:\x7F crash"],
  ["RTL override description", "Steps to reproduce:\u202E crash"],
  ["<script> in description", "App crashes when entering <script>alert(1)</script>"],
  ["<iframe> in description", "Embed <iframe src='//evil.test'></iframe> fails"],
  ["<svg onload> in description", "Icon <svg onload=alert(1)> fails to load"],
  ["<img onerror> in description", "Avatar <img src=x onerror=alert(1)> broken"],
  ["<object> in description", "Plugin <object data='//evil'></object> crash"],
  ["<embed> in description", "Media <embed src='//evil'> crash"],
  ["javascript: in description", "Link javascript:alert(document.domain) broken"],
  ["vbscript: in description", "Link vbscript:msgbox(1) broken"],
  ["data:text/html in description", "Payload data:text/html,<script>alert(1)</script>"],
];

const INVALID_RESOLVED_VERSIONS = [
  ["41-char resolvedVersion (>40)", "v" + "1".repeat(40)],
  ["newline in resolvedVersion", "v0.1.2\nv0.1.3"],
  ["CRLF in resolvedVersion", "v0.1.2\r\nX-Header:1"],
  ["null byte in resolvedVersion", "v0.1.2\x00"],
  ["RTL override in resolvedVersion", "v0.1.\u202E2"],
  ["punctuation-only resolvedVersion", "---...---"],
  ["<script> in resolvedVersion", "<script>alert(1)</script>"],
  ["onload= in resolvedVersion", "v1.0 onload=alert(1)"],
  ["javascript: in resolvedVersion", "javascript:alert(1)"],
  ["non-string number resolvedVersion", 102],
];

const TRACKER_API_NEGATIVE_RESPONSES = [
  ["404 Ticket not found", () => mockJsonResponse(404, { error: "Ticket not found" })],
  ["400 Bad ticket format", () => mockJsonResponse(400, { message: "Invalid ticket code" })],
  ["401 Unauthorized", () => mockJsonResponse(401, { error: "Unauthorized" })],
  ["403 Forbidden", () => mockJsonResponse(403, { error: "Access denied" })],
  ["429 Rate limited", () => mockJsonResponse(429, { message: "Rate limit exceeded" })],
  ["500 Internal error", () => mockJsonResponse(500, { error: "Query failed" })],
  ["502 Bad Gateway HTML", () => mockHtmlResponse(502, "<!DOCTYPE html><html><body>502 Bad Gateway</body></html>")],
  ["503 Service Unavailable HTML", () => mockHtmlResponse(503, "<html><body>Service Waking Up</body></html>")],
  ["504 Gateway Timeout HTML", () => mockHtmlResponse(504, "<!doctype html><html><body>504 Timeout</body></html>")],
  ["200 OK with empty object (missing ticketCode)", () => mockJsonResponse(200, {})],
  ["200 OK with malformed JSON", () => mockJsonResponse(200, "{not_valid_json")],
  ["200 OK with null JSON", () => mockJsonResponse(200, "null")],
  ["200 OK with primitive number JSON", () => mockJsonResponse(200, "12345")],
  ["Network offline TypeError", () => Promise.reject(new TypeError("Failed to fetch"))],
  ["Timeout AbortError", () => {
    const e = new Error("Aborted");
    e.name = "AbortError";
    return Promise.reject(e);
  }],
];

describe("Functionality 3 — Issue Ticket Submission, Registry & Ticket Tracker (220+ Negative Scenarios)", () => {
  beforeEach(() => {
    globalThis.fetch = async () => {
      throw new Error("Unexpected network call on invalid client input");
    };
  });

  // 1. 80 Invalid Ticket Tracking Codes
  for (const [label, badCode] of INVALID_TICKET_CODES) {
    it(`[Tracker Neg - Code] rejects ${label}`, async () => {
      await assert.rejects(() => lookupTicketByCodePipeline(badCode));
    });
  }

  // 2. 15 Tracker API Negative Responses
  for (const [label, responder] of TRACKER_API_NEGATIVE_RESPONSES) {
    it(`[Tracker Neg - API] safely handles ${label}`, async () => {
      globalThis.fetch = async () => responder();
      await assert.rejects(async () => {
        try {
          await lookupTicketByCodePipeline("TICK-9021");
        } catch (err) {
          assert.equal(/<\s*html/i.test(err.message), false, "No raw HTML leaked into tracker alert");
          throw err;
        }
      });
    });
  }

  // 3. 30 Invalid Ticket Titles
  for (const [label, badTitle] of INVALID_TICKET_TITLES) {
    it(`[Ticket Submit Neg - Title] rejects ${label}`, async () => {
      await assert.rejects(() =>
        submitIssueTicketPipeline({
          appSource: "Go-Seek",
          priority: "HIGH",
          title: badTitle,
          userName: "Srikanth Tester",
          userEmail: "tester@example.com",
          description: "Opening the CPU telemetry tab throws an unhandled exception.",
        })
      );
    });
  }

  // 4. 10 Invalid Optional Reporter Names
  for (const [label, badName] of INVALID_TICKET_REPORTER_NAMES) {
    it(`[Ticket Submit Neg - Reporter Name] rejects ${label}`, async () => {
      await assert.rejects(() =>
        submitIssueTicketPipeline({
          appSource: "Go-Seek",
          priority: "MEDIUM",
          title: "CPU telemetry refresh delay",
          userName: badName,
          userEmail: "tester@example.com",
          description: "Opening the CPU telemetry tab delays rendering by 4 seconds.",
        })
      );
    });
  }

  // 5. 25 Invalid Reporter Emails
  for (const [label, badEmail] of INVALID_TICKET_EMAILS) {
    it(`[Ticket Submit Neg - Reporter Email] rejects ${label}`, async () => {
      await assert.rejects(() =>
        submitIssueTicketPipeline({
          appSource: "Portfolio",
          priority: "LOW",
          title: "Theme toggle animation issue",
          userName: "Srikanth Tester",
          userEmail: badEmail,
          description: "Clicking theme toggle rapidly flickers on mobile viewport.",
        })
      );
    });
  }

  // 6. 23 Invalid Ticket Descriptions
  for (const [label, badDesc] of INVALID_TICKET_DESCRIPTIONS) {
    it(`[Ticket Submit Neg - Description] rejects ${label}`, async () => {
      await assert.rejects(() =>
        submitIssueTicketPipeline({
          appSource: "Go-Seek",
          priority: "CRITICAL",
          title: "Application fails to launch on Ubuntu",
          userName: "Srikanth Tester",
          userEmail: "tester@example.com",
          description: badDesc,
        })
      );
    });
  }

  // 7. 10 Invalid Resolved Version drafts (Registry / Admin Status & Highlight update)
  for (const [label, badVer] of INVALID_RESOLVED_VERSIONS) {
    it(`[Ticket Registry Neg - ResolvedVersion] rejects ${label}`, () => {
      const check = validateSingleLineField(badVer, "Resolved version", {
        required: false,
        min: 1,
        max: 40,
      });
      assert.equal(check.valid, false);
    });
  }

  // 8. 15 Ticket Creation Upstream Failures + 2 Enum Tampering Normalization Checks (17 cases)
  for (const [label, responder] of TRACKER_API_NEGATIVE_RESPONSES) {
    if (label.startsWith("200 OK")) {
      it(`[Ticket Submit Neg - Malformed 200] handles ${label} without throwing SyntaxError`, async () => {
        globalThis.fetch = async () => responder();
        const res = await submitIssueTicketPipeline({
          appSource: "Go-Seek",
          priority: "HIGH",
          title: "Valid issue title here",
          userName: "Tester",
          userEmail: "tester@example.com",
          description: "Valid detailed steps to reproduce the issue on Ubuntu 24.04.",
        });
        assert.equal(typeof res, "object");
      });
    } else {
      it(`[Ticket Submit Neg - Upstream] safely handles ${label}`, async () => {
        globalThis.fetch = async () => responder();
        await assert.rejects(async () => {
          try {
            await submitIssueTicketPipeline({
              appSource: "Go-Seek",
              priority: "HIGH",
              title: "Valid issue title here",
              userName: "Tester",
              userEmail: "tester@example.com",
              description: "Valid detailed steps to reproduce the issue on Ubuntu 24.04.",
            });
          } catch (err) {
            assert.equal(/<\s*html/i.test(err.message), false);
            throw err;
          }
        });
      });
    }
  }

  it("[Ticket Submit Neg - Tampered Enum] sanitizes tampered appSource='<script>' to 'Go-Seek'", async () => {
    let sentPayload = null;
    globalThis.fetch = async (_url, opts) => {
      sentPayload = JSON.parse(opts.body);
      return mockJsonResponse(201, { ticketCode: "GS-1001" });
    };
    await submitIssueTicketPipeline({
      appSource: "<script>alert(1)</script>",
      priority: "INVALID_PRIORITY_DROP_TABLE",
      title: "Valid issue summary title",
      userName: "Tester",
      userEmail: "tester@example.com",
      description: "Valid detailed issue reproduction steps here.",
    });
    assert.equal(sentPayload.appSource, "Go-Seek");
    assert.equal(sentPayload.priority, "MEDIUM");
  });

  it("[Ticket Submit Neg - Tampered Priority] sanitizes non-string priority to 'MEDIUM'", async () => {
    let sentPayload = null;
    globalThis.fetch = async (_url, opts) => {
      sentPayload = JSON.parse(opts.body);
      return mockJsonResponse(201, { ticketCode: "GS-1002" });
    };
    await submitIssueTicketPipeline({
      appSource: 999,
      priority: { evil: true },
      title: "Valid issue summary title",
      userName: "",
      userEmail: "tester@example.com",
      description: "Valid detailed issue reproduction steps here.",
    });
    assert.equal(sentPayload.appSource, "Go-Seek");
    assert.equal(sentPayload.priority, "MEDIUM");
  });
});
