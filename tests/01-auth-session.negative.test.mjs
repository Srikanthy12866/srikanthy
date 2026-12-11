import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  installBrowserGlobals,
  buildTestJwt,
  mockJsonResponse,
  mockHtmlResponse,
} from "./helpers/testEnv.mjs";

installBrowserGlobals();
const { authService } = await import("../src/utils/authService.js");

const INVALID_AUTH_EMAILS = [
  ["null email", null],
  ["undefined email", undefined],
  ["numeric email", 12345],
  ["boolean true email", true],
  ["boolean false email", false],
  ["object email", { email: "a@b.com" }],
  ["array email", ["a@b.com"]],
  ["empty string", ""],
  ["single space", " "],
  ["multiple spaces", "     "],
  ["tab character", "\t"],
  ["newline character", "\n"],
  ["CRLF injection", "user@example.com\r\nBcc:admin@example.com"],
  ["null byte in email", "user\x00@example.com"],
  ["bell control char", "user\x07@example.com"],
  ["escape control char", "user\x1B@example.com"],
  ["DEL char 0x7F", "user\x7F@example.com"],
  ["missing @ symbol", "userexample.com"],
  ["only @ symbol", "@"],
  ["leading @ missing local", "@example.com"],
  ["trailing @ missing domain", "user@"],
  ["double @ symbol", "user@@example.com"],
  ["triple @ symbol", "a@b@c.com"],
  ["internal space in local", "user name@example.com"],
  ["internal space in domain", "user@exam ple.com"],
  ["non-breaking space in email", "user\u00A0name@example.com"],
  ["zero-width space in local", "user\u200B@example.com"],
  ["RTL override in email", "user\u202E@example.com"],
  ["leading dot in local", ".user@example.com"],
  ["trailing dot in local", "user.@example.com"],
  ["consecutive dots in local", "us..er@example.com"],
  ["consecutive dots in domain", "user@example..com"],
  ["leading dot in domain", "user@.example.com"],
  ["trailing dot in domain", "user@example.com."],
  ["domain without TLD", "user@localhost"],
  ["single-char TLD", "user@example.c"],
  ["numeric-only TLD", "user@example.123"],
  ["leading hyphen domain label", "user@-example.com"],
  ["trailing hyphen domain label", "user@example-.com"],
  ["leading hyphen TLD", "user@example.-com"],
  ["65-char local part (>64)", `${"a".repeat(65)}@example.com`],
  ["255-char total email (>254)", `${"a".repeat(64)}@${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(58)}.com`],
  ["64-char domain label (>63)", `user@${"d".repeat(64)}.com`],
  ["SQLi quote in domain", "user@exam'ple.com"],
  ["SQLi OR payload", "' OR '1'='1@example.com"],
  ["XSS script tag as email", "<script>alert(1)</script>@example.com"],
  ["angle brackets display format", "Srikanth <user@example.com>"],
  ["semicolon in local", "user;drop@example.com"],
  ["colon in local", "mailto:user@example.com"],
  ["comma in email", "user1,user2@example.com"],
  ["parentheses comment in local", "user(comment)@example.com"],
  ["square bracket IP literal", "user@[127.0.0.1]"],
  ["backslash escape in local", "user\\name@example.com"],
  ["double quotes in local", '"user"@example.com'],
  ["Cyrillic homoglyph in domain", "user@exаmple.com"],
  ["emoji in local", "user🔥@example.com"],
  ["emoji in domain", "user@🔥.com"],
  ["underscore in domain", "user@ex_ample.com"],
  ["slash in domain", "user@example.com/admin"],
  ["question mark in domain", "user@example.com?admin=1"],
];

const INVALID_LOGIN_PASSWORDS = [
  ["null password", null],
  ["undefined password", undefined],
  ["number password", 12345678],
  ["boolean password", true],
  ["object password", {}],
  ["array password", ["ValidPass123"]],
  ["empty password", ""],
  ["single space password", " "],
  ["8 spaces password", "        "],
  ["tabs only password", "\t\t\t\t\t\t\t\t"],
  ["newline in password", "ValidPass\n123"],
  ["carriage return in password", "ValidPass\r123"],
  ["CRLF in password", "ValidPass\r\n123"],
  ["null byte in password", "Valid\x00Pass123"],
  ["tab inside password", "Valid\tPass123"],
  ["ESC char in password", "Valid\x1BPass123"],
  ["DEL char in password", "Valid\x7FPass123"],
  ["zero-width spaces only", "\u200B\u200B\u200B\u200B\u200B\u200B\u200B\u200B"],
  ["FEFF BOM only", "\uFEFF\uFEFF\uFEFF\uFEFF\uFEFF\uFEFF\uFEFF\uFEFF"],
  ["RTL override in password", "Valid\u202EPass123"],
  ["LRI bidi isolate in password", "Valid\u2066Pass123"],
  ["129-char password (>128)", "P".repeat(129)],
  ["256-char password (>128)", "A1!".repeat(90)],
  ["5000-char DoS password", "X".repeat(5000)],
];

const INVALID_REGISTER_PASSWORDS = [
  ["1-char password", "a"],
  ["2-char password", "ab"],
  ["3-char password", "abc"],
  ["4-char password", "abcd"],
  ["5-char password", "abcde"],
  ["6-char password", "abcdef"],
  ["7-char password", "abcdefg"],
  ["7-char complex password", "Ab1!xyz"],
  ["8 spaces on register", "        "],
  ["null byte 10-char on register", "Abcd1234\x00!"],
  ["newline 10-char on register", "Abcd1234\n!"],
  ["130-char password on register", "Z".repeat(130)],
];

const INVALID_REGISTER_NAMES = [
  ["null name", null],
  ["undefined name", undefined],
  ["number name", 42],
  ["boolean name", false],
  ["object name", { name: "Test" }],
  ["array name", ["Test"]],
  ["empty name", ""],
  ["spaces-only name", "    "],
  ["1-char name", "S"],
  ["1-char digit", "7"],
  ["101-char name (>100)", "A".repeat(101)],
  ["300-char name (>100)", "Srikanth ".repeat(35)],
  ["hyphens-only name", "----"],
  ["dots-only name", "...."],
  ["underscores-only name", "____"],
  ["punctuation-only name", "!@#$%^&*()"],
  ["emoji-only name", "🚀🔥✨"],
  ["zero-width-only name", "\u200B\u200C\u200D"],
  ["newline in name", "John\nDoe"],
  ["CRLF in name", "John\r\nDoe"],
  ["null byte in name", "John\x00Doe"],
  ["RTL override in name", "John\u202EDoe"],
  ["XSS script tag in name", "<script>alert(1)</script>"],
  ["HTML bold tag in name", "<b>John Doe</b>"],
  ["angle bracket in name", "John <Admin>"],
  ["img onerror in name", "John img onerror=alert(1)"],
  ["javascript URI in name", "javascript:alert(1)"],
  ["vbscript URI in name", "vbscript:msgbox(1)"],
];

const MALFORMED_SERVER_TOKENS = [
  ["missing token field (empty object)", {}],
  ["null token", { token: null }],
  ["numeric token", { token: 123456 }],
  ["array token", { token: ["a.b.c"] }],
  ["object token", { token: { jwt: "a.b.c" } }],
  ["empty string token", { token: "" }],
  ["whitespace token", { token: "   " }],
  ["1-part token", { token: "onlyonepart" }],
  ["2-part token", { token: "header.payload" }],
  ["4-part token", { token: "a.b.c.d" }],
  ["empty payload segment", { token: "header..signature" }],
  ["empty header segment", { token: ".payload.signature" }],
  ["empty signature segment", { token: "header.payload." }],
  ["non-base64 payload", { token: "eyJhbGciOiJIUzI1NiJ9.%%%invalid%%%.sig" }],
  ["non-JSON payload", { token: `eyJhbGciOiJIUzI1NiJ9.${Buffer.from("not-json").toString("base64url")}.sig` }],
  ["JSON array payload", { token: `eyJhbGciOiJIUzI1NiJ9.${Buffer.from("[1,2,3]").toString("base64url")}.sig` }],
  ["JSON string payload", { token: `eyJhbGciOiJIUzI1NiJ9.${Buffer.from('"hello"').toString("base64url")}.sig` }],
  ["JSON number payload", { token: `eyJhbGciOiJIUzI1NiJ9.${Buffer.from("42").toString("base64url")}.sig` }],
  ["JSON null payload", { token: `eyJhbGciOiJIUzI1NiJ9.${Buffer.from("null").toString("base64url")}.sig` }],
  [
    "already expired JWT (1970)",
    { token: buildTestJwt({ sub: "user@example.com", role: "CLIENT", exp: 1000 }) },
  ],
  [
    "just expired JWT (5s ago)",
    { token: buildTestJwt({ sub: "user@example.com", role: "CLIENT", exp: Math.floor(Date.now() / 1000) - 5 }) },
  ],
  [
    "exp within 10s skew window",
    { token: buildTestJwt({ sub: "user@example.com", role: "CLIENT", exp: Math.floor(Date.now() / 1000) + 3 }) },
  ],
  [
    "exp = 0",
    { token: buildTestJwt({ sub: "user@example.com", role: "CLIENT", exp: 0 }) },
  ],
  [
    "negative exp",
    { token: buildTestJwt({ sub: "user@example.com", role: "CLIENT", exp: -99999 }) },
  ],
  [
    "string exp claim",
    { token: buildTestJwt({ sub: "user@example.com", role: "CLIENT", exp: "invalid-exp" }) },
  ],
];

const SERVER_ERROR_RESPONSES = [
  ["HTTP 400 Bad Request", () => mockJsonResponse(400, { message: "Invalid request body" })],
  ["HTTP 401 Invalid credentials", () => mockJsonResponse(401, { error: "Invalid email or password" })],
  ["HTTP 403 Account disabled", () => mockJsonResponse(403, { message: "Account disabled" })],
  ["HTTP 404 Endpoint missing", () => mockJsonResponse(404, { error: "Not Found" })],
  ["HTTP 409 Duplicate account", () => mockJsonResponse(409, { message: "Email already registered" })],
  ["HTTP 422 Unprocessable", () => mockJsonResponse(422, { details: { email: "Invalid domain" } })],
  ["HTTP 423 Account locked", () => mockJsonResponse(423, { message: "Account temporarily locked" })],
  ["HTTP 429 Too Many Requests", () => mockJsonResponse(429, { error: "Rate limit exceeded" })],
  ["HTTP 500 Internal Server Error", () => mockJsonResponse(500, { error: "Database connection failed" })],
  ["HTTP 502 Bad Gateway raw HTML", () => mockHtmlResponse(502, "<!DOCTYPE html><html><body><h1>502 Bad Gateway</h1></body></html>")],
  ["HTTP 503 Render cold-start HTML", () => mockHtmlResponse(503, "<html><head><title>503</title></head><body>Service Unavailable</body></html>")],
  ["HTTP 504 Gateway Timeout HTML", () => mockHtmlResponse(504, "<!doctype html><html><body>Gateway Timeout</body></html>")],
  ["HTTP 500 truncated JSON", () => mockJsonResponse(500, "{broken_json_response")],
  ["HTTP 401 empty body", () => mockJsonResponse(401, "")],
  ["Network offline TypeError", () => Promise.reject(new TypeError("Failed to fetch"))],
  ["AbortError request timeout", () => {
    const err = new Error("The operation was aborted");
    err.name = "AbortError";
    return Promise.reject(err);
  }],
];

describe("Functionality 1 — Authentication, JWT, RBAC & Account Deletion (220+ Negative Scenarios)", () => {
  beforeEach(() => {
    installBrowserGlobals();
    authService.clearSession();
  });

  // 1. 60 Invalid Email negative cases on login
  for (const [label, badEmail] of INVALID_AUTH_EMAILS) {
    it(`[Auth Neg - Login Email] rejects ${label}`, async () => {
      let networkCalled = false;
      globalThis.fetch = async () => {
        networkCalled = true;
        return mockJsonResponse(200, {});
      };
      await assert.rejects(() => authService.login(badEmail, "ValidPass123!"), /email|required|control|spaces|exceed/i);
      assert.equal(networkCalled, false, "Should reject client-side without calling fetch");
      assert.equal(authService.getSession().isAuthenticated, false);
    });
  }

  // 2. 24 Invalid Password negative cases on login
  for (const [label, badPass] of INVALID_LOGIN_PASSWORDS) {
    it(`[Auth Neg - Login Password] rejects ${label}`, async () => {
      let networkCalled = false;
      globalThis.fetch = async () => {
        networkCalled = true;
        return mockJsonResponse(200, {});
      };
      await assert.rejects(() => authService.login("valid.user@example.com", badPass), /password/i);
      assert.equal(networkCalled, false);
    });
  }

  // 3. 12 Short / invalid Password negative cases on register
  for (const [label, badPass] of INVALID_REGISTER_PASSWORDS) {
    it(`[Auth Neg - Register Password] rejects ${label}`, async () => {
      globalThis.fetch = async () => {
        throw new Error("Should not hit network");
      };
      await assert.rejects(
        () => authService.register("Srikanth Test", "valid.user@example.com", badPass),
        /password/i
      );
    });
  }

  // 4. 28 Invalid Name negative cases on register
  for (const [label, badName] of INVALID_REGISTER_NAMES) {
    it(`[Auth Neg - Register Name] rejects ${label}`, async () => {
      globalThis.fetch = async () => {
        throw new Error("Should not hit network");
      };
      await assert.rejects(
        () => authService.register(badName, "valid.user@example.com", "StrongPass123!"),
        /name|characters|disallowed|letters/i
      );
    });
  }

  // 5. 25 Malformed / Expired Server JWT payloads on 200 OK login
  for (const [label, payload] of MALFORMED_SERVER_TOKENS) {
    it(`[Auth Neg - Malformed Login Token] rejects 200 OK with ${label}`, async () => {
      globalThis.fetch = async () => mockJsonResponse(200, payload);
      await assert.rejects(
        () => authService.login("valid.user@example.com", "StrongPass123!"),
        /invalid|expired/i
      );
      assert.equal(authService.getSession().isAuthenticated, false);
    });
  }

  // 6. 25 Malformed / Expired Server JWT payloads on 200 OK register
  for (const [label, payload] of MALFORMED_SERVER_TOKENS) {
    it(`[Auth Neg - Malformed Register Token] rejects 200 OK with ${label}`, async () => {
      globalThis.fetch = async () => mockJsonResponse(200, payload);
      await assert.rejects(
        () => authService.register("Valid User", "valid.user@example.com", "StrongPass123!"),
        /invalid|expired/i
      );
      assert.equal(authService.getSession().isAuthenticated, false);
    });
  }

  // 7. 16 Upstream HTTP / HTML / Timeout negative responses on login
  for (const [label, responder] of SERVER_ERROR_RESPONSES) {
    it(`[Auth Neg - Login Server Failure] safely handles ${label} without leaking raw HTML`, async () => {
      globalThis.fetch = async () => responder();
      await assert.rejects(async () => {
        try {
          await authService.login("valid.user@example.com", "StrongPass123!");
        } catch (err) {
          assert.equal(/<\s*html/i.test(err.message), false, "Must never leak raw HTML into UI error");
          throw err;
        }
      });
      assert.equal(authService.getSession().isAuthenticated, false);
    });
  }

  // 8. 16 Upstream HTTP / HTML / Timeout negative responses on register
  for (const [label, responder] of SERVER_ERROR_RESPONSES) {
    it(`[Auth Neg - Register Server Failure] safely handles ${label} without leaking raw HTML`, async () => {
      globalThis.fetch = async () => responder();
      await assert.rejects(async () => {
        try {
          await authService.register("Valid User", "valid.user@example.com", "StrongPass123!");
        } catch (err) {
          assert.equal(/<\s*html/i.test(err.message), false);
          throw err;
        }
      });
    });
  }

  // 9. RBAC Tampering, Privilege Escalation, Refresh Failures & Self-Deletion Negative Cases (20 cases)
  it("[Auth Neg - RBAC] loginAsAdmin rejects valid CLIENT account and immediately clears session", async () => {
    const clientJwt = buildTestJwt({
      sub: "client@example.com",
      role: "CLIENT",
      roles: ["CLIENT"],
      assetAccess: ["asset:tickets:client"],
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    globalThis.fetch = async (url) => {
      if (url.endsWith("/logout")) return mockJsonResponse(200, { ok: true });
      return mockJsonResponse(200, { token: clientJwt, email: "client@example.com", role: "CLIENT" });
    };
    await assert.rejects(
      () => authService.loginAsAdmin("client@example.com", "StrongPass123!"),
      /Administrator privileges/i
    );
    assert.equal(authService.getSession().isAuthenticated, false);
    assert.equal(authService.getSession().isAdmin, false);
  });

  it("[Auth Neg - RBAC Tamper] sessionStorage role='ADMIN' cannot escalate a signed CLIENT JWT", () => {
    const clientJwt = buildTestJwt({
      sub: "attacker@example.com",
      role: "CLIENT",
      roles: ["CLIENT"],
      assetAccess: ["asset:tickets:client"],
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    globalThis.sessionStorage.setItem("gs_auth_token", clientJwt);
    globalThis.sessionStorage.setItem(
      "gs_auth_user",
      JSON.stringify({
        email: "attacker@example.com",
        role: "ADMIN",
        roles: ["ADMIN"],
        assetAccess: ["asset:admin:users", "asset:admin:dashboard"],
      })
    );
    const session = authService.getSession();
    assert.equal(session.isAdmin, false);
    assert.equal(session.hasAdminAccess, false);
    assert.equal(session.hasAssetAccess("asset:admin:users"), false);
  });

  it("[Auth Neg - Storage Corruption] corrupted JSON in gs_auth_user fails closed to unauthenticated", () => {
    globalThis.sessionStorage.setItem("gs_auth_token", "not-a-jwt");
    globalThis.sessionStorage.setItem("gs_auth_user", "{corrupted_json!!!");
    const session = authService.getSession();
    assert.equal(session.isAuthenticated, false);
    assert.equal(session.isAdmin, false);
  });

  it("[Auth Neg - Storage Corruption] array stored in gs_auth_user fails safely without TypeError", () => {
    const jwt = buildTestJwt({ sub: "u@example.com", role: "CLIENT", exp: Math.floor(Date.now() / 1000) + 3600 });
    globalThis.sessionStorage.setItem("gs_auth_token", jwt);
    globalThis.sessionStorage.setItem("gs_auth_user", "[1, 2, 3]");
    const session = authService.getSession();
    assert.equal(session.user.email, "u@example.com");
    assert.equal(session.isAdmin, false);
  });

  it("[Auth Neg - Type Confusion] numeric claims.role and numeric claims.sub in JWT do not throw TypeError", () => {
    const weirdJwt = buildTestJwt({ sub: 99999, role: 12345, exp: Math.floor(Date.now() / 1000) + 3600 });
    globalThis.sessionStorage.setItem("gs_auth_token", weirdJwt);
    globalThis.sessionStorage.setItem("gs_auth_user", JSON.stringify({ email: "" }));
    const session = authService.getSession();
    assert.equal(session.isAuthenticated, false);
    assert.equal(session.isAdmin, false);
  });

  it("[Auth Neg - Expired Token] expired JWT in sessionStorage without refreshToken marks session unauthenticated", () => {
    const expiredJwt = buildTestJwt({
      sub: "user@example.com",
      role: "ADMIN",
      exp: Math.floor(Date.now() / 1000) - 60,
    });
    globalThis.sessionStorage.setItem("gs_auth_token", expiredJwt);
    globalThis.sessionStorage.setItem("gs_auth_user", JSON.stringify({ email: "user@example.com", role: "ADMIN" }));
    const session = authService.getSession();
    assert.equal(session.isAuthenticated, false);
    assert.equal(session.isAdmin, false);
    assert.deepEqual(session.roles, []);
  });

  it("[Auth Neg - Refresh] refreshSession returns null and clears session when server returns 401", async () => {
    const jwt = buildTestJwt({ sub: "user@example.com", role: "CLIENT", exp: Math.floor(Date.now() / 1000) + 3600 });
    globalThis.sessionStorage.setItem("gs_auth_token", jwt);
    globalThis.sessionStorage.setItem("gs_refresh_token", "expired-refresh-token");
    globalThis.sessionStorage.setItem("gs_auth_user", JSON.stringify({ email: "user@example.com" }));
    globalThis.fetch = async () => mockJsonResponse(401, { error: "Refresh token revoked" });

    const renewed = await authService.refreshSession();
    assert.equal(renewed, null);
    assert.equal(authService.getSession().isAuthenticated, false);
  });

  it("[Auth Neg - Refresh] refreshSession clears session when server returns already-expired JWT", async () => {
    const jwt = buildTestJwt({ sub: "user@example.com", role: "CLIENT", exp: Math.floor(Date.now() / 1000) + 3600 });
    globalThis.sessionStorage.setItem("gs_auth_token", jwt);
    globalThis.sessionStorage.setItem("gs_refresh_token", "valid-refresh");
    globalThis.sessionStorage.setItem("gs_auth_user", JSON.stringify({ email: "user@example.com" }));
    globalThis.fetch = async () =>
      mockJsonResponse(200, {
        accessToken: buildTestJwt({ sub: "user@example.com", exp: 500 }),
        refreshToken: "next-refresh",
      });

    const renewed = await authService.refreshSession();
    assert.equal(renewed, null);
    assert.equal(authService.getSession().isAuthenticated, false);
  });

  it("[Auth Neg - VerifySession] 404 (user deleted by admin) immediately logs user out", async () => {
    const jwt = buildTestJwt({ sub: "deleted@example.com", role: "CLIENT", exp: Math.floor(Date.now() / 1000) + 3600 });
    globalThis.sessionStorage.setItem("gs_auth_token", jwt);
    globalThis.sessionStorage.setItem("gs_auth_user", JSON.stringify({ email: "deleted@example.com" }));
    globalThis.fetch = async () => mockJsonResponse(404, { error: "User not found" });

    const res = await authService.verifySession();
    assert.equal(res, null);
    assert.equal(authService.getSession().isAuthenticated, false);
  });

  it("[Auth Neg - VerifySession] 401 unauthorized clears session immediately", async () => {
    const jwt = buildTestJwt({ sub: "u@example.com", role: "CLIENT", exp: Math.floor(Date.now() / 1000) + 3600 });
    globalThis.sessionStorage.setItem("gs_auth_token", jwt);
    globalThis.sessionStorage.setItem("gs_auth_user", JSON.stringify({ email: "u@example.com" }));
    globalThis.fetch = async () => mockJsonResponse(401, { error: "Unauthorized" });

    const res = await authService.verifySession();
    assert.equal(res, null);
    assert.equal(authService.getSession().isAuthenticated, false);
  });

  it("[Auth Neg - PresenceHeartbeat] 404 on heartbeat clears session for deleted user", async () => {
    const jwt = buildTestJwt({ sub: "gone@example.com", role: "CLIENT", exp: Math.floor(Date.now() / 1000) + 3600 });
    globalThis.sessionStorage.setItem("gs_auth_token", jwt);
    globalThis.sessionStorage.setItem("gs_auth_user", JSON.stringify({ email: "gone@example.com" }));
    globalThis.fetch = async () => mockJsonResponse(404, { error: "User no longer exists" });

    const res = await authService.sendPresenceHeartbeat();
    assert.equal(res, null);
    assert.equal(authService.getSession().isAuthenticated, false);
  });

  it("[Auth Neg - DeleteMyAccount] blocks unauthenticated self-deletion", async () => {
    authService.clearSession();
    await assert.rejects(() => authService.deleteMyAccountAndData("leaving"), /signed in/i);
  });

  it("[Auth Neg - DeleteMyAccount] blocks XSS script tag in deletion reason", async () => {
    const jwt = buildTestJwt({ sub: "u@example.com", role: "CLIENT", exp: Math.floor(Date.now() / 1000) + 3600 });
    globalThis.sessionStorage.setItem("gs_auth_token", jwt);
    await assert.rejects(
      () => authService.deleteMyAccountAndData("<script>alert(1)</script>"),
      /disallowed/i
    );
  });

  it("[Auth Neg - DeleteMyAccount] blocks >500-char deletion reason", async () => {
    const jwt = buildTestJwt({ sub: "u@example.com", role: "CLIENT", exp: Math.floor(Date.now() / 1000) + 3600 });
    globalThis.sessionStorage.setItem("gs_auth_token", jwt);
    await assert.rejects(() => authService.deleteMyAccountAndData("R".repeat(501)), /exceed 500/i);
  });

  it("[Auth Neg - DeleteMyAccount] blocks null-byte in deletion reason", async () => {
    const jwt = buildTestJwt({ sub: "u@example.com", role: "CLIENT", exp: Math.floor(Date.now() / 1000) + 3600 });
    globalThis.sessionStorage.setItem("gs_auth_token", jwt);
    await assert.rejects(() => authService.deleteMyAccountAndData("bye\x00world"), /control/i);
  });

  it("[Auth Neg - DeleteMyAccount] 404 response clears local session so deleted user is not stuck signed in", async () => {
    const jwt = buildTestJwt({ sub: "u@example.com", role: "CLIENT", exp: Math.floor(Date.now() / 1000) + 3600 });
    globalThis.sessionStorage.setItem("gs_auth_token", jwt);
    globalThis.sessionStorage.setItem("gs_auth_user", JSON.stringify({ email: "u@example.com" }));
    globalThis.fetch = async () => mockJsonResponse(404, { message: "User not found" });

    await assert.rejects(() => authService.deleteMyAccountAndData("cleanup"), /User not found/i);
    assert.equal(authService.getSession().isAuthenticated, false);
  });
});
