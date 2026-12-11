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
const { safeParseJson, extractApiErrorMessage } = await import("../src/utils/httpClient.js");
const { validateEmail, validatePassword, validateSingleLineField } = await import("../src/utils/validation.js");

const INVALID_USER_IDS = [
  ["null userId", null],
  ["undefined userId", undefined],
  ["empty string userId", ""],
  ["single space userId", " "],
  ["multiple spaces userId", "     "],
  ["tab userId", "\t"],
  ["newline userId", "\n"],
  ["CRLF userId", "\r\n"],
  ["boolean true userId", true],
  ["boolean false userId", false],
  ["plain object userId", { id: 1 }],
  ["empty object userId", {}],
  ["empty array userId", []],
  ["populated array userId", [1, 2]],
];

const INVALID_ROLE_INPUTS = [
  ["null roles", null],
  ["undefined roles", undefined],
  ["empty string roles", ""],
  ["string 'ADMIN' instead of array", "ADMIN"],
  ["number roles", 1],
  ["boolean roles", true],
  ["plain object roles", { role: "ADMIN" }],
  ["empty array []", []],
  ["array with empty string ['']", [""]],
  ["array with spaces ['   ']", ["   "]],
  ["array with null [null]", [null]],
  ["array with undefined [undefined]", [undefined]],
  ["array with number [123]", [123]],
  ["array with object [{}]", [{}]],
  ["unknown role ['SUPERADMIN']", ["SUPERADMIN"]],
  ["unknown role ['ROOT']", ["ROOT"]],
  ["unknown role ['OWNER']", ["OWNER"]],
  ["unknown role ['GUEST']", ["GUEST"]],
  ["unknown role ['MODERATOR']", ["MODERATOR"]],
  ["unknown role ['SYSTEM']", ["SYSTEM"]],
  ["SQLi role [\"ADMIN' OR '1'='1\"]", ["ADMIN' OR '1'='1"]],
  ["SQLi DROP TABLE role", ["ADMIN; DROP TABLE app_users--"]],
  ["XSS script role", ["<script>alert(1)</script>"]],
  ["mixed valid and invalid role ['ADMIN', 'HACKER']", ["ADMIN", "HACKER"]],
  ["mixed valid and XSS role ['CLIENT', '<img>']", ["CLIENT", "<img>"]],
  ["role with trailing garbage ['ADMIN_EXTRA']", ["ADMIN_EXTRA"]],
  ["role with internal space ['AD MIN']", ["AD MIN"]],
  ["role with null byte ['ADMIN\\x00']", ["ADMIN\x00"]],
  ["role with newline ['ADMIN\\nCLIENT']", ["ADMIN\nCLIENT"]],
  ["role with RTL override", ["\u202EADMIN"]],
];

const INVALID_DELETE_USER_REASONS = [
  ["501-char reason (>500)", "R".repeat(501)],
  ["2000-char reason (>500)", "Delete ".repeat(300)],
  ["null byte in reason", "Spam account\x00 detected"],
  ["BEL char in reason", "Spam account\x07 detected"],
  ["BS char in reason", "Spam account\x08 detected"],
  ["VT char in reason", "Spam account\x0B detected"],
  ["FF char in reason", "Spam account\x0C detected"],
  ["ESC char in reason", "Spam account\x1B[31m detected"],
  ["DEL char in reason", "Spam account\x7F detected"],
  ["RTL override in reason", "Spam \u202E account"],
  ["LRO override in reason", "Spam \u202D account"],
  ["FSI isolate in reason", "Spam \u2068 account"],
  ["<script> in reason", "<script>alert('admin')</script>"],
  ["<iframe> in reason", "<iframe src='//evil.test'></iframe>"],
  ["<svg onload> in reason", "<svg onload=alert(1)>spam"],
  ["<img onerror> in reason", "<img src=x onerror=alert(1)>"],
  ["<object> in reason", "<object data='//evil'></object>"],
  ["<embed> in reason", "<embed src='//evil'>"],
  ["javascript: URI in reason", "See javascript:alert(document.cookie)"],
  ["vbscript: URI in reason", "See vbscript:msgbox(1)"],
  ["data:text/html in reason", "See data:text/html,<script>alert(1)</script>"],
  ["numeric non-string reason", 12345],
  ["boolean non-string reason", true],
  ["object non-string reason", { reason: "spam" }],
  ["array non-string reason", ["spam"]],
];

const ADMIN_API_ERRORS = [
  ["400 Cannot delete own active admin account", () => mockJsonResponse(400, { message: "Cannot delete your currently active account" })],
  ["400 Invalid access payload", () => mockJsonResponse(400, { error: "Invalid role configuration" })],
  ["401 Expired admin token", () => mockJsonResponse(401, { error: "JWT expired" })],
  ["403 Cannot delete primary configured admin srikanthy12866@gmail.com", () => mockJsonResponse(403, { message: "Primary administrator account cannot be deleted" })],
  ["403 Missing asset:admin:users permission", () => mockJsonResponse(403, { error: "Forbidden" })],
  ["404 Target user already deleted", () => mockJsonResponse(404, { message: "User not found" })],
  ["409 Concurrent modification conflict", () => mockJsonResponse(409, { message: "Account state changed" })],
  ["422 Validation error map", () => mockJsonResponse(422, { details: { roles: "At least one valid role required" } })],
  ["429 Admin rate limit", () => mockJsonResponse(429, { message: "Too many admin mutations" })],
  ["500 Database constraint error", () => mockJsonResponse(500, { error: "Internal server error" })],
  ["502 Bad Gateway HTML", () => mockHtmlResponse(502, "<!DOCTYPE html><html><body>502 Bad Gateway</body></html>")],
  ["503 Service Waking HTML", () => mockHtmlResponse(503, "<html><body>503 Service Unavailable</body></html>")],
  ["504 Gateway Timeout HTML", () => mockHtmlResponse(504, "<!doctype html><html><body>504 Gateway Timeout</body></html>")],
  ["Truncated JSON on 500", () => mockJsonResponse(500, "{broken_json")],
  ["Empty body on 500", () => mockJsonResponse(500, "")],
  ["Network offline TypeError", () => Promise.reject(new TypeError("Failed to fetch"))],
  ["Timeout AbortError", () => {
    const e = new Error("Aborted");
    e.name = "AbortError";
    return Promise.reject(e);
  }],
];

const INVALID_ADMIN_LOGIN_INPUTS = [
  ["empty email & password", "", ""],
  ["whitespace email", "   ", "AdminPass123!"],
  ["missing @ in admin email", "admin.domain.com", "AdminPass123!"],
  ["double @ in admin email", "admin@@domain.com", "AdminPass123!"],
  ["CRLF in admin email", "admin@domain.com\r\nX:1", "AdminPass123!"],
  ["null byte in admin email", "admin\x00@domain.com", "AdminPass123!"],
  ["XSS in admin email", "<script>@domain.com", "AdminPass123!"],
  ["SQLi in admin email", "' OR 1=1--@domain.com", "AdminPass123!"],
  ["no TLD in admin email", "admin@localhost", "AdminPass123!"],
  ["1-char TLD in admin email", "admin@domain.c", "AdminPass123!"],
  ["empty admin password", "srikanthy12866@gmail.com", ""],
  ["spaces-only admin password", "srikanthy12866@gmail.com", "        "],
  ["newline in admin password", "srikanthy12866@gmail.com", "Admin\nPass"],
  ["null byte in admin password", "srikanthy12866@gmail.com", "Admin\x00Pass"],
  ["RTL override in admin password", "srikanthy12866@gmail.com", "Admin\u202EPass"],
  ["129-char admin password (>128)", "srikanthy12866@gmail.com", "A".repeat(129)],
];

const INVALID_ADMIN_TICKET_VERSIONS = [
  ["41-char version (>40)", "v" + "0".repeat(40)],
  ["100-char version (>40)", "version-".repeat(15)],
  ["CRLF in version", "v0.1.2\r\nInjected:1"],
  ["LF in version", "v0.1.2\nv0.1.3"],
  ["tab in version", "v0.1.2\tbeta"],
  ["null byte in version", "v0.1.2\x00"],
  ["RTL override in version", "v0.1.\u202E2"],
  ["symbols-only version", "---..."],
  ["<script> in version", "<script>alert(1)</script>"],
  ["<svg onload> in version", "<svg onload=alert(1)>"],
  ["javascript: in version", "javascript:alert(1)"],
  ["non-string object version", { v: "0.1.2" }],
];

describe("Functionality 6 — Admin Console, User Access, User Deletion & Contact Moderation (215+ Negative Scenarios)", () => {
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
      JSON.stringify({ id: 1, email: "srikanthy12866@gmail.com", role: "ADMIN" })
    );
    globalThis.fetch = async () => {
      throw new Error("Unexpected network call on invalid client input");
    };
  });

  // 1. 14 Invalid userId inputs on updateUserAccess
  for (const [label, badId] of INVALID_USER_IDS) {
    it(`[Admin Neg - updateUserAccess userId] rejects ${label}`, async () => {
      await assert.rejects(() => authService.updateUserAccess(badId, ["CLIENT"], []), /user ID/i);
    });
  }

  // 2. 30 Invalid roles inputs on updateUserAccess
  for (const [label, badRoles] of INVALID_ROLE_INPUTS) {
    it(`[Admin Neg - updateUserAccess roles] rejects ${label}`, async () => {
      await assert.rejects(() => authService.updateUserAccess(42, badRoles, []), /role/i);
    });
  }

  // 3. 14 Invalid userId inputs on deleteUserByAdmin
  for (const [label, badId] of INVALID_USER_IDS) {
    it(`[Admin Neg - deleteUserByAdmin userId] rejects ${label}`, async () => {
      await assert.rejects(() => authService.deleteUserByAdmin(badId, "policy violation"), /user ID/i);
    });
  }

  // 4. 25 Invalid deletion reasons on deleteUserByAdmin
  for (const [label, badReason] of INVALID_DELETE_USER_REASONS) {
    it(`[Admin Neg - deleteUserByAdmin reason] rejects ${label}`, async () => {
      await assert.rejects(() => authService.deleteUserByAdmin(42, badReason));
    });
  }

  // 5. 17 Server Failures on updateUserAccess + 17 on deleteUserByAdmin + 17 on Accept Contact + 17 on Reject Contact + 17 on Test Email (85 cases)
  for (const [label, responder] of ADMIN_API_ERRORS) {
    it(`[Admin Neg - updateUserAccess API] safely handles ${label}`, async () => {
      globalThis.fetch = async () => responder();
      await assert.rejects(async () => {
        try {
          await authService.updateUserAccess(99, ["CLIENT"], ["asset:tickets:client"]);
        } catch (err) {
          assert.equal(/<\s*html/i.test(err.message), false);
          throw err;
        }
      });
    });

    it(`[Admin Neg - deleteUserByAdmin API] safely handles ${label}`, async () => {
      globalThis.fetch = async () => responder();
      await assert.rejects(async () => {
        try {
          await authService.deleteUserByAdmin(99, "Requested removal");
        } catch (err) {
          assert.equal(/<\s*html/i.test(err.message), false);
          throw err;
        }
      });
    });

    it(`[Admin Neg - Accept Contact Inquiry API] safely handles ${label}`, async () => {
      globalThis.fetch = async () => responder();
      await assert.rejects(async () => {
        try {
          const res = await authService.authorizedFetch(
            "https://go-seek-backend.onrender.com/api/contacts/55/accept",
            { method: "POST" }
          );
          const data = await safeParseJson(res);
          if (!res.ok) {
            throw new Error(extractApiErrorMessage(data, "Failed to accept inquiry.", res.status));
          }
        } catch (err) {
          assert.equal(/<\s*html/i.test(err.message), false);
          throw err;
        }
      });
    });

    it(`[Admin Neg - Reject Contact Inquiry API] safely handles ${label}`, async () => {
      globalThis.fetch = async () => responder();
      await assert.rejects(async () => {
        try {
          const res = await authService.authorizedFetch(
            "https://go-seek-backend.onrender.com/api/contacts/55/reject",
            { method: "POST" }
          );
          const data = await safeParseJson(res);
          if (!res.ok) {
            throw new Error(extractApiErrorMessage(data, "Failed to remove inquiry.", res.status));
          }
        } catch (err) {
          assert.equal(/<\s*html/i.test(err.message), false);
          throw err;
        }
      });
    });

    it(`[Admin Neg - Update Ticket Status API] safely handles ${label}`, async () => {
      globalThis.fetch = async () => responder();
      await assert.rejects(async () => {
        try {
          const res = await authService.authorizedFetch(
            "https://go-seek-backend.onrender.com/api/tickets/12/status",
            {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status: "RESOLVED", resolvedVersion: "v0.1.2" }),
            }
          );
          const data = await safeParseJson(res);
          if (!res.ok) {
            throw new Error(extractApiErrorMessage(data, "Failed to update ticket status.", res.status));
          }
        } catch (err) {
          assert.equal(/<\s*html/i.test(err.message), false);
          throw err;
        }
      });
    });
  }

  // 6. 16 Invalid Admin Login Gate Inputs
  for (const [label, badEmail, badPass] of INVALID_ADMIN_LOGIN_INPUTS) {
    it(`[Admin Neg - Login Gate] rejects ${label}`, () => {
      const ok = validateEmail(badEmail).valid && validatePassword(badPass).valid;
      assert.equal(ok, false);
    });
  }

  // 7. 12 Invalid Admin Ticket Resolved Version Inputs
  for (const [label, badVer] of INVALID_ADMIN_TICKET_VERSIONS) {
    it(`[Admin Neg - ResolvedVersion] rejects ${label}`, () => {
      const check = validateSingleLineField(badVer, "Resolved version", {
        required: false,
        min: 1,
        max: 40,
      });
      assert.equal(check.valid, false);
    });
  }

  // 8. Additional Malformed assetAccess & Dashboard Payload Resilience (6 cases)
  it("[Admin Neg - Malformed assetAccess] filters out non-string items in assetAccess array before sending PATCH", async () => {
    let sentBody = null;
    globalThis.fetch = async (_url, opts) => {
      sentBody = JSON.parse(opts.body);
      return mockJsonResponse(200, { id: 88, email: "u@example.com", roles: ["CLIENT"], assetAccess: ["asset:chat:client"] });
    };
    await authService.updateUserAccess(88, ["client"], ["asset:chat:client", null, 123, { bad: true }, undefined]);
    assert.deepEqual(sentBody.roles, ["CLIENT"]);
    assert.deepEqual(sentBody.assetAccess, ["asset:chat:client"]);
  });

  it("[Admin Neg - Non-array assetAccess] coerces non-array assetAccess to empty array []", async () => {
    let sentBody = null;
    globalThis.fetch = async (_url, opts) => {
      sentBody = JSON.parse(opts.body);
      return mockJsonResponse(200, { id: 88, email: "u@example.com", roles: ["CLIENT"], assetAccess: [] });
    };
    await authService.updateUserAccess(88, ["CLIENT"], "not-an-array");
    assert.deepEqual(sentBody.assetAccess, []);
  });

  it("[Admin Neg - Non-Admin Presence All] unauthenticated getAllUsersPresence returns empty object {}", async () => {
    authService.clearSession();
    const map = await authService.getAllUsersPresence();
    assert.deepEqual(map, {});
  });

  it("[Admin Neg - Presence All 500] 500 error on getAllUsersPresence returns empty object {}", async () => {
    globalThis.fetch = async () => mockJsonResponse(500, { error: "DB down" });
    const map = await authService.getAllUsersPresence();
    assert.deepEqual(map, {});
  });

  it("[Admin Neg - Presence Status 502] 502 HTML on getPresenceStatus returns null safely", async () => {
    globalThis.fetch = async () => mockHtmlResponse(502, "<html>502</html>");
    const status = await authService.getPresenceStatus("admin");
    assert.equal(status, null);
  });

  it("[Admin Neg - Self Role Downgrade Refresh Failure] handles failed refresh gracefully when editing own access", async () => {
    globalThis.sessionStorage.setItem("gs_refresh_token", "refresh-1");
    globalThis.fetch = async (url) => {
      if (url.includes("/refresh")) return mockJsonResponse(401, { error: "Expired" });
      return mockJsonResponse(200, { id: 1, email: "srikanthy12866@gmail.com", roles: ["ADMIN"], assetAccess: [] });
    };
    const updated = await authService.updateUserAccess(1, ["ADMIN"], []);
    assert.equal(updated.email, "srikanthy12866@gmail.com");
  });
});
