import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer as createViteServer } from "vite";
import {
  installBrowserGlobals,
  buildTestJwt,
  mockJsonResponse,
  mockHtmlResponse,
} from "./helpers/testEnv.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

installBrowserGlobals();
const {
  sanitizeResumeFilename,
  fetchResumeBlob,
  triggerResumeDownload,
} = await import("../src/utils/getResume.js");
const {
  fetchWithTimeout,
  safeParseJson,
  sanitizeServerText,
  extractApiErrorMessage,
} = await import("../src/utils/httpClient.js");
const {
  parseGithubRepo,
  formatBytes,
  timeAgo,
  formatArtifactFileName,
  fetchGithubRepoDetails,
} = await import("../src/utils/githubService.js");

function collectSourceFiles(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectSourceFiles(full, acc);
    } else if (/\.(js|jsx|css|html)$/.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

const MALICIOUS_FILENAMES = [
  ["null filename", null],
  ["undefined filename", undefined],
  ["number filename", 12345],
  ["object filename", { name: "a.pdf" }],
  ["array filename", ["a.pdf"]],
  ["empty string", ""],
  ["spaces only", "      "],
  ["single dot '.'", "."],
  ["double dot '..'", ".."],
  ["triple dot '...'", "..."],
  ["underscores only '____'", "____"],
  ["dots and underscores '._._.'", "._._."],
  ["Unix traversal ../../etc/passwd", "../../etc/passwd"],
  ["deep Unix traversal ../../../../etc/shadow", "../../../../etc/shadow"],
  ["Windows traversal ..\\..\\Windows\\System32\\cmd.exe", "..\\..\\Windows\\System32\\cmd.exe"],
  ["absolute Unix path /etc/passwd", "/etc/passwd"],
  ["absolute Windows path C:\\boot.ini", "C:\\boot.ini"],
  ["UNC network path \\\\evil\\share\\pwn.exe", "\\\\evil\\share\\pwn.exe"],
  ["null byte truncation resume.pdf\\x00.exe", "resume.pdf\x00.exe"],
  ["CRLF header injection in filename", "resume.pdf\r\nContent-Type: text/html"],
  ["LF newline in filename", "resume\n.pdf"],
  ["tab in filename", "resume\t.pdf"],
  ["ESC ANSI sequence in filename", "resume\x1B[31m.pdf"],
  ["DEL 0x7F in filename", "resume\x7F.pdf"],
  ["RTL override extension spoof (exe disguised as pdf)", "Srikanth_\u202Efdp.exe"],
  ["LRO override in filename", "Srikanth_\u202Dresume.pdf"],
  ["FSI bidi isolate in filename", "Srikanth_\u2068resume.pdf"],
  ["XSS <script> tag in filename", "<script>alert(1)</script>.pdf"],
  ["XSS <img onerror> in filename", "<img src=x onerror=alert(1)>.pdf"],
  ["Windows reserved < > chars", "resume<admin>.pdf"],
  ["Windows reserved : colon (ADS stream)", "resume.pdf:Zone.Identifier"],
  ["Windows reserved | pipe", "resume|calc.pdf"],
  ["Windows reserved ? question mark", "resume?.pdf"],
  ["Windows reserved * wildcard", "*.pdf"],
  ["double quotes around traversal", '"../../../etc/hosts"'],
  ["single quotes around traversal", "'../../../etc/hosts'"],
  ["300-char oversized filename (>120)", `${"A".repeat(296)}.pdf`],
  ["1000-char DoS filename (>120)", `${"X".repeat(996)}.pdf`],
];

const RESUME_HTTP_FAILURES = [
  ["400 Bad Request", () => mockJsonResponse(400, { error: "Bad Request" })],
  ["401 Unauthorized", () => mockJsonResponse(401, { error: "Unauthorized" })],
  ["403 Forbidden", () => mockJsonResponse(403, { error: "Forbidden" })],
  ["404 Resume Not Found", () => mockJsonResponse(404, { error: "Resume missing" })],
  ["410 Gone", () => mockJsonResponse(410, { error: "Gone" })],
  ["429 Too Many Downloads", () => mockJsonResponse(429, { error: "Rate limit" })],
  ["500 Storage Failure", () => mockJsonResponse(500, { error: "S3 failure" })],
  ["502 Bad Gateway HTML", () => mockHtmlResponse(502, "<!DOCTYPE html><html><body>502</body></html>")],
  ["503 Service Waking HTML", () => mockHtmlResponse(503, "<html><body>503</body></html>")],
  ["504 Gateway Timeout HTML", () => mockHtmlResponse(504, "<html><body>504</body></html>")],
  ["200 OK with 0-byte empty Blob", () => ({
    ok: true,
    status: 200,
    headers: { get: () => null },
    blob: async () => new Blob([]),
  })],
  ["200 OK with null Blob", () => ({
    ok: true,
    status: 200,
    headers: { get: () => null },
    blob: async () => null,
  })],
  ["200 OK with rejected blob() stream", () => ({
    ok: true,
    status: 200,
    headers: { get: () => null },
    blob: async () => {
      throw new Error("Stream reset");
    },
  })],
  ["Network failure TypeError", () => Promise.reject(new TypeError("Failed to fetch"))],
  ["Timeout AbortError", () => {
    const e = new Error("Aborted");
    e.name = "AbortError";
    return Promise.reject(e);
  }],
];

const INVALID_HTTP_URLS = [
  ["null URL", null],
  ["undefined URL", undefined],
  ["empty string URL", ""],
  ["number URL", 8080],
  ["boolean URL", false],
  ["object URL", { url: "https://example.com" }],
  ["array URL", ["https://example.com"]],
];

const MALFORMED_HTTP_BODIES = [
  ["null response object", null, 0],
  ["empty string body", mockJsonResponse(500, ""), 500],
  ["whitespace-only body", mockJsonResponse(500, "   \n\t  "), 500],
  ["truncated JSON object", mockJsonResponse(500, '{"message": "oops'), 500],
  ["truncated JSON array", mockJsonResponse(500, "[1, 2,"), 500],
  ["plain text error", mockJsonResponse(500, "Internal Proxy Failure"), 500],
  ["502 Nginx HTML page", mockHtmlResponse(502, "<!DOCTYPE html><html><head><title>502</title></head><body><h1>502 Bad Gateway</h1></body></html>"), 502],
  ["503 Render HTML page", mockHtmlResponse(503, "<html><body>Service Unavailable</body></html>"), 503],
  ["504 Cloudflare HTML page", mockHtmlResponse(504, "<!doctype html><html><body>504 Gateway Timeout</body></html>"), 504],
  ["404 Express HTML page", mockHtmlResponse(404, "<!DOCTYPE html><html><body>Cannot GET /api/unknown</body></html>"), 404],
  ["429 Cloudflare HTML page", mockHtmlResponse(429, "<html><body>Error 1015 You are being rate limited</body></html>"), 429],
  ["500 Spring whitelabel HTML", mockHtmlResponse(500, "<html><body><h1>Whitelabel Error Page</h1></body></html>"), 500],
  ["inline XSS inside plain error message", mockJsonResponse(400, { message: "Invalid input <script>alert(1)</script> value" }), 400],
  ["oversized 5000-char stack trace error", mockJsonResponse(500, { error: "StackTrace: " + "at App.run() ".repeat(450) }), 500],
  ["JSON null literal", mockJsonResponse(200, "null"), 200],
  ["JSON number literal", mockJsonResponse(200, "42"), 200],
  ["JSON boolean literal", mockJsonResponse(200, "false"), 200],
  ["JSON string literal", mockJsonResponse(200, '"ok"'), 200],
  ["response.text() throwing stream error", { status: 500, text: async () => { throw new Error("Socket hang up"); } }, 500],
];

const MALFORMED_GITHUB_INPUTS = [
  ["null repoUrl", null],
  ["undefined repoUrl", undefined],
  ["empty repoUrl", ""],
  ["trailing slash only '/'", "/"],
  ["double slash '//'", "//"],
  [".git only", ".git"],
  ["number as repoUrl", 12345],
  ["object as repoUrl", {}],
  ["malformed URL without slashes", "just-a-string"],
  ["git URL with .git suffix", "https://github.com/Srikanthy12866/Go-Seek.git"],
];

describe("Functionality 7 — Downloads, HTTP Resilience, Loaders, Popups & UI Security Standards (220+ Negative Scenarios)", () => {
  let viteServer;

  after(async () => {
    if (viteServer) {
      await viteServer.close();
    }
  });

  beforeEach(() => {
    installBrowserGlobals();
  });

  // 1. 38 Malicious / Traversal / Spoofed Resume Filenames sanitized directly & via Content-Disposition (76 cases: 38 direct + 38 Content-Disposition)
  for (const [label, badName] of MALICIOUS_FILENAMES) {
    it(`[Download Neg - sanitizeResumeFilename] neutralizes ${label}`, () => {
      const safe = sanitizeResumeFilename(badName);
      assert.ok(safe.length > 0 && safe.length <= 120);
      assert.equal(/[/\\<>:"|?*\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(safe), false);
      assert.equal(safe.includes(".."), false);
      assert.equal(/^[._]+$/.test(safe), false);
    });

    if (typeof badName === "string") {
      it(`[Download Neg - Content-Disposition Header] neutralizes server header with ${label}`, async () => {
        const { createdLinks } = installBrowserGlobals();
        globalThis.fetch = async () => ({
          ok: true,
          status: 200,
          headers: {
            get: (k) => (k.toLowerCase() === "content-disposition" ? `attachment; filename="${badName}"` : null),
          },
          blob: async () => new Blob(["%PDF-1.7 mock content"], { type: "application/pdf" }),
        });

        const result = await triggerResumeDownload();
        assert.equal(result.downloaded, true);
        assert.equal(result.filename.includes(".."), false);
        assert.equal(/[/\\<>:"|?*\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(result.filename), false);
        assert.ok(createdLinks.length === 1 && createdLinks[0].clicked && createdLinks[0].removed);
      });
    } else {
      it(`[Download Neg - Non-string defaultFilename] falls back safely when defaultFilename is ${label}`, async () => {
        installBrowserGlobals();
        globalThis.fetch = async () => ({
          ok: true,
          status: 200,
          headers: { get: () => null },
          blob: async () => new Blob(["%PDF-1.7"], { type: "application/pdf" }),
        });
        const result = await triggerResumeDownload(badName);
        assert.equal(result.downloaded, true);
        assert.equal(result.filename, "Srikanth_Yepalagunta_Resume.pdf");
      });
    }
  }

  // 2. 15 Resume HTTP / Empty-Blob / Timeout Failures on fetchResumeBlob + 15 on triggerResumeDownload fallback (30 cases)
  for (const [label, responder] of RESUME_HTTP_FAILURES) {
    if (!label.startsWith("200 OK")) {
      it(`[Download Neg - fetchResumeBlob] rejects on ${label}`, async () => {
        globalThis.fetch = async () => responder();
        await assert.rejects(() => fetchResumeBlob());
      });
    } else {
      it(`[Download Neg - triggerResumeDownload Empty/Broken Stream] triggers safe noopener fallback on ${label}`, async () => {
        const { openedUrls } = installBrowserGlobals();
        globalThis.fetch = async () => responder();
        const res = await triggerResumeDownload();
        assert.equal(res.downloaded, false);
        assert.equal(res.fallback, true);
        assert.equal(openedUrls.length, 1);
        assert.equal(openedUrls[0].features, "noopener,noreferrer");
      });
    }

    it(`[Download Neg - triggerResumeDownload Fallback] opens safe noopener,noreferrer stream on ${label}`, async () => {
      const { openedUrls } = installBrowserGlobals();
      globalThis.fetch = async () => responder();
      const res = await triggerResumeDownload();
      assert.equal(res.downloaded, false);
      assert.equal(res.fallback, true);
      assert.equal(openedUrls.length, 1);
      assert.equal(openedUrls[0].target, "_blank");
      assert.equal(openedUrls[0].features, "noopener,noreferrer");
    });
  }

  // 3. 7 Invalid fetchWithTimeout URLs + 3 Timeout / Pre-Aborted Signal Cases (10 cases)
  for (const [label, badUrl] of INVALID_HTTP_URLS) {
    it(`[HTTP Client Neg - URL] fetchWithTimeout rejects ${label}`, async () => {
      await assert.rejects(() => fetchWithTimeout(badUrl), /Invalid request URL/i);
    });
  }

  it("[HTTP Client Neg - Timeout] fetchWithTimeout aborts hung request and throws friendly timeout error", async () => {
    globalThis.fetch = (_url, { signal }) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener("abort", () => {
          const err = new Error("Aborted");
          err.name = "AbortError";
          reject(err);
        });
      });
    await assert.rejects(() => fetchWithTimeout("https://example.com/api", {}, 30), /timed out/i);
  });

  it("[HTTP Client Neg - Pre-Aborted Signal] fetchWithTimeout immediately aborts when external signal is already aborted", async () => {
    const external = new AbortController();
    external.abort();
    globalThis.fetch = async (_url, { signal }) => {
      if (signal.aborted) {
        const err = new Error("Aborted");
        err.name = "AbortError";
        throw err;
      }
      return mockJsonResponse(200, {});
    };
    await assert.rejects(() => fetchWithTimeout("https://example.com/api", { signal: external.signal }, 5000), /timed out/i);
  });

  it("[HTTP Client Neg - Sanitize Text] sanitizeServerText truncates >260 chars and strips HTML tags", () => {
    const out = sanitizeServerText(`<div><b>Error:</b> ${"X".repeat(400)}</div>`, 400);
    assert.equal(out.includes("<div>"), false);
    assert.equal(out.includes("<b>"), false);
    assert.ok(out.length <= 261);
  });

  // 4. 19 Malformed HTTP / HTML / Truncated JSON Responses in safeParseJson & extractApiErrorMessage (38 cases)
  for (const [label, mockRes, status] of MALFORMED_HTTP_BODIES) {
    it(`[HTTP Client Neg - safeParseJson] never throws SyntaxError on ${label}`, async () => {
      const parsed = await safeParseJson(mockRes);
      assert.equal(typeof parsed, "object");
      assert.notEqual(parsed, null);
    });

    it(`[HTTP Client Neg - extractApiErrorMessage] produces clean HTML-free message on ${label}`, async () => {
      const parsed = await safeParseJson(mockRes);
      const msg = extractApiErrorMessage(parsed, "Fallback message.", status);
      assert.equal(typeof msg, "string");
      assert.ok(msg.length > 0 && msg.length <= 265);
      assert.equal(/<\s*(?:!doctype|html|body|script|div|h1)/i.test(msg), false);
    });
  }

  // 5. 25 GitHub Download Service Negative Cases (parseGithubRepo, formatBytes, timeAgo, fetchGithubRepoDetails rate-limit/500/HTML)
  for (const [label, badRepoUrl] of MALFORMED_GITHUB_INPUTS) {
    it(`[GitHub Service Neg - parseGithubRepo] safely defaults on ${label}`, () => {
      const parsed = parseGithubRepo(badRepoUrl);
      assert.equal(typeof parsed.owner, "string");
      assert.equal(typeof parsed.repo, "string");
      assert.ok(parsed.owner.length > 0 && parsed.repo.length > 0);
    });
  }

  for (const [label, badBytes] of [
    ["0 bytes", 0],
    ["null bytes", null],
    ["undefined bytes", undefined],
    ["NaN bytes", Number.NaN],
    ["negative decimals", 1048576],
  ]) {
    it(`[GitHub Service Neg - formatBytes] safely formats ${label}`, () => {
      const res = formatBytes(badBytes, -3);
      assert.equal(typeof res, "string");
      assert.ok(res.length > 0);
    });
  }

  for (const [label, badDate] of [
    ["null date", null],
    ["undefined date", undefined],
    ["empty date", ""],
    ["recent 5s ago", new Date(Date.now() - 5000).toISOString()],
  ]) {
    it(`[GitHub Service Neg - timeAgo] safely handles ${label}`, () => {
      const res = timeAgo(badDate);
      assert.equal(typeof res, "string");
    });
  }

  it("[GitHub Service Neg - formatArtifactFileName] handles null template & missing fields gracefully", () => {
    const name = formatArtifactFileName(null, { productName: null, packageName: null, version: null, arch: "amd64", ext: "deb" });
    assert.equal(name, "go-seek-0.1.1-amd64.deb");
  });

  it("[GitHub Service Neg - Rate Limit 403] falls back to DEFAULT_GO_SEEK_VERSIONS when GitHub API returns 403", async () => {
    globalThis.fetch = async () => mockJsonResponse(403, { message: "API rate limit exceeded" });
    const data = await fetchGithubRepoDetails("https://github.com/RateLimitedOwner/Go-Seek");
    assert.equal(data.rateLimited, true);
    assert.ok(Array.isArray(data.versionPackages) && data.versionPackages.length >= 3);
  });

  it("[GitHub Service Neg - 502 HTML] falls back cleanly when GitHub returns 502 HTML instead of JSON", async () => {
    globalThis.fetch = async () => mockHtmlResponse(502, "<!DOCTYPE html><html>502</html>");
    const data = await fetchGithubRepoDetails("https://github.com/HtmlErrorOwner/Go-Seek");
    assert.ok(Array.isArray(data.versionPackages) && data.versionPackages.length >= 3);
  });

  it("[GitHub Service Neg - Non-Array Releases JSON] ignores non-array object returned from /releases", async () => {
    globalThis.fetch = async () => mockJsonResponse(200, { unexpected: "object" });
    const data = await fetchGithubRepoDetails("https://github.com/WeirdJsonOwner/Go-Seek");
    assert.ok(Array.isArray(data.releases));
    assert.ok(data.versionPackages.length >= 1);
  });

  it("[GitHub Service Neg - Network Offline] returns curated fallback packages when offline", async () => {
    globalThis.fetch = async () => Promise.reject(new TypeError("Offline"));
    const data = await fetchGithubRepoDetails("https://github.com/OfflineOwner/Go-Seek");
    assert.ok(Array.isArray(data.versionPackages) && data.versionPackages.length >= 3);
  });

  // 6. 42 Loaders, Modal Popups, ErrorBoundary Rendering & Architectural/Security UI Audits!
  const allSrcFiles = collectSourceFiles(path.join(PROJECT_ROOT, "src"));

  it("[Popup Audit 1] zero blocking native window.confirm() calls exist anywhere in src/", () => {
    for (const file of allSrcFiles) {
      const code = fs.readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
      assert.equal(/\bwindow\.confirm\s*\(/.test(code), false, `Found window.confirm in ${file}`);
    }
  });

  it("[Popup Audit 2] zero blocking native window.prompt() calls exist anywhere in src/", () => {
    for (const file of allSrcFiles) {
      const code = fs.readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
      assert.equal(/\bwindow\.prompt\s*\(/.test(code), false, `Found window.prompt in ${file}`);
    }
  });

  it("[Popup Audit 3] zero blocking native window.alert() calls exist anywhere in src/", () => {
    for (const file of allSrcFiles) {
      const code = fs.readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
      assert.equal(/\bwindow\.alert\s*\(/.test(code), false, `Found window.alert in ${file}`);
    }
  });

  const modalVerificationCases = [
    [
      "ContactUs — Grievance Required Details Modal locks backdrop/keyboard/closeButton while collecting",
      "src/pages/contact/index.jsx",
      [
        "show={showGrievanceDetailsModal}",
        "onHide={() => !grievanceMeta.collecting && setShowGrievanceDetailsModal(false)}",
        'backdrop={grievanceMeta.collecting ? "static" : true}',
        "keyboard={!grievanceMeta.collecting}",
        "closeButton={!grievanceMeta.collecting}",
      ],
    ],
    [
      "ContactUs — Delete My Data Modal locks backdrop/keyboard/closeButton while deletingAccount",
      "src/pages/contact/index.jsx",
      [
        "show={showDeleteDataModal}",
        "onHide={() => !deletingAccount && setShowDeleteDataModal(false)}",
        'backdrop={deletingAccount ? "static" : true}',
        "keyboard={!deletingAccount}",
        "closeButton={!deletingAccount}",
      ],
    ],
    [
      "ContactUs — Login / Register Modal locks backdrop/keyboard/closeButton while authSubmitting",
      "src/pages/contact/index.jsx",
      [
        "show={showLoginModal}",
        "onHide={() => !authSubmitting && setShowLoginModal(false)}",
        'backdrop={authSubmitting ? "static" : true}',
        "keyboard={!authSubmitting}",
        "closeButton={!authSubmitting}",
      ],
    ],
    [
      "EncryptedChatPanel — Delete Conversation Modal locks backdrop/keyboard/closeButton while deletingThread",
      "src/pages/chat/index.jsx",
      [
        "show={Boolean(confirmDeleteThread)}",
        "onHide={() => !deletingThread && setConfirmDeleteThread(null)}",
        'backdrop={deletingThread ? "static" : true}',
        "keyboard={!deletingThread}",
        "closeButton={!deletingThread}",
      ],
    ],
    [
      "AdminDashboard — Reject Contact Inquiry Modal locks backdrop/keyboard/closeButton while busyContactId",
      "src/pages/admin/index.jsx",
      [
        "show={Boolean(confirmRejectContact)}",
        "onHide={() => !busyContactId && setConfirmRejectContact(null)}",
        'backdrop={busyContactId ? "static" : true}',
        "keyboard={!busyContactId}",
        "closeButton={!busyContactId}",
      ],
    ],
    [
      "AdminDashboard — Delete User Modal locks backdrop/keyboard/closeButton while busyUserId",
      "src/pages/admin/index.jsx",
      [
        "show={Boolean(confirmDeleteUser)}",
        "onHide={() => !busyUserId && setConfirmDeleteUser(null)}",
        'backdrop={busyUserId ? "static" : true}',
        "keyboard={!busyUserId}",
        "closeButton={!busyUserId}",
      ],
    ],
  ];

  for (const [label, relFile, snippets] of modalVerificationCases) {
    it(`[Popup Guard] ${label}`, () => {
      const content = fs.readFileSync(path.join(PROJECT_ROOT, relFile), "utf8");
      for (const snippet of snippets) {
        assert.ok(content.includes(snippet), `Expected "${snippet}" in ${relFile}`);
      }
    });
  }

  const loaderVerificationFiles = [
    ["Home page async resume & form loaders", "src/pages/home/index.jsx", "<Spinner"],
    ["ContactUs 5 tabs & 3 modals loaders", "src/pages/contact/index.jsx", "<Spinner"],
    ["EncryptedChatPanel message, thread & delete loaders", "src/pages/chat/index.jsx", "<Spinner"],
    ["AdminDashboard telemetry, ticket, user, contact & grievance loaders", "src/pages/admin/index.jsx", "<Spinner"],
    ["ProfilePage session refresh loader", "src/pages/profile/index.jsx", "<Spinner"],
    ["SuggestionBox submit loader", "src/pages/suggestion/index.jsx", "<Spinner"],
    ["TicketTracker lookup loader", "src/components/TicketTracker/TicketTracker.jsx", "<Spinner"],
    ["HighlightedTickets fetch & refresh loader", "src/components/HighlightedTickets/HighlightedTickets.jsx", "<Spinner"],
    ["RightActionDock resume download loader", "src/components/RightActionDock/RightActionDock.jsx", "<Spinner"],
    ["Lazy route Suspense page transition loader", "src/app/routes.jsx", "<Spinner"],
  ];

  for (const [label, relFile, token] of loaderVerificationFiles) {
    it(`[Loader Audit] verifies Spinner loader in ${label}`, () => {
      const content = fs.readFileSync(path.join(PROJECT_ROOT, relFile), "utf8");
      assert.ok(content.includes(token), `Missing ${token} in ${relFile}`);
    });
  }

  const forbiddenUiLeaks = [
    ["removed legacy email sonicc12866@gmail.com", "sonicc12866@gmail.com"],
    ["AES-256-GCM encryption leak", "AES-256"],
    ["SHA-256 hash leak", "SHA-256"],
    ["Key Fingerprint leak", "Key Fingerprint"],
    ["Ciphertext leak", "Ciphertext"],
    ["internal DB table deregistered_users in UI", "deregistered_users"],
    ["internal DB name app_db in UI", "app_db"],
    ["internal DB name auth_db in UI", "auth_db"],
    ["hardcoded closeVariant='white' light-theme bug", 'closeVariant="white"'],
  ];

  for (const [label, forbidden] of forbiddenUiLeaks) {
    it(`[Security & UI Leak Audit] ensures zero occurrences of ${label} across src/`, () => {
      for (const file of allSrcFiles) {
        const content = fs.readFileSync(file, "utf8");
        assert.equal(content.includes(forbidden), false, `Forbidden string "${forbidden}" found in ${file}`);
      }
    });
  }

  it("[System Email Audit] verifies srikanthy12866@gmail.com is configured in content_option.js", () => {
    const content = fs.readFileSync(path.join(PROJECT_ROOT, "src/content_option.js"), "utf8");
    assert.ok(content.includes('YOUR_EMAIL: "srikanthy12866@gmail.com"'));
  });

  it("[CSP & Security Headers Audit] verifies Content-Security-Policy and strict-origin-when-cross-origin in index.html", () => {
    const html = fs.readFileSync(path.join(PROJECT_ROOT, "index.html"), "utf8");
    assert.ok(html.includes('http-equiv="Content-Security-Policy"'));
    assert.ok(html.includes("object-src 'none'"));
    assert.ok(html.includes('content="strict-origin-when-cross-origin"'));
  });

  it("[Accessibility Audit] verifies skip-to-content link, main#main-content landmark, and focus-visible styles", () => {
    const appJsx = fs.readFileSync(path.join(PROJECT_ROOT, "src/app/App.jsx"), "utf8");
    const indexCss = fs.readFileSync(path.join(PROJECT_ROOT, "src/index.css"), "utf8");
    assert.ok(appJsx.includes('className="skip-to-content"'));
    assert.ok(appJsx.includes('id="main-content"'));
    assert.ok(indexCss.includes(":focus-visible"));
    assert.ok(indexCss.includes("prefers-reduced-motion: reduce"));
  });

  it("[React Component SSR Negative Test 1] ErrorBoundary catches crashed child and renders safe fallback without stack trace leak", async () => {
    viteServer = await createViteServer({
      root: PROJECT_ROOT,
      server: { middlewareMode: true },
      appType: "custom",
      logLevel: "silent",
      ssr: {
        external: [
          "react",
          "react-dom",
          "react-router-dom",
          "react-bootstrap",
          "react-helmet-async",
          "react-i18next",
          "i18next",
          "i18next-browser-languagedetector",
          "react-icons",
        ],
      },
    });
    const { ErrorBoundary } = await viteServer.ssrLoadModule("/src/components/ErrorBoundary.jsx");

    // Simulate ErrorBoundary state after getDerivedStateFromError catches an explosive render failure
    const secretStackError = new Error("INTERNAL_SQL_SECRET_CONNECTION_STRING_LEAK");
    const derivedState = ErrorBoundary.getDerivedStateFromError(secretStackError);
    assert.deepEqual(derivedState, { hasError: true });

    const instance = new ErrorBoundary({ children: null });
    instance.state = derivedState;
    const html = renderToStaticMarkup(instance.render());
    assert.ok(html.includes("Something went wrong"));
    assert.ok(html.includes("Reload Page"));
    assert.equal(html.includes("INTERNAL_SQL_SECRET_CONNECTION_STRING_LEAK"), false);
  });

  it("[React Component SSR Negative Test 2] ProfilePage renders unauthenticated Sign-In guard without crashing when user is null", async () => {
    const { ProfilePage } = await viteServer.ssrLoadModule("/src/pages/profile/index.jsx");
    const html = renderToStaticMarkup(
      React.createElement(MemoryRouter, { initialEntries: ["/profile"] }, React.createElement(ProfilePage))
    );
    assert.ok(html.includes("Sign In to View Your Profile"));
    assert.equal(html.includes("asset:"), false);
    assert.equal(html.includes("auth-service"), false);
  });

  it("[React Component SSR Negative Test 3] ProfilePage renders clean 'User' role for authenticated user with zero asset:* or architectural leaks", async () => {
    const { authService } = await viteServer.ssrLoadModule("/src/utils/authService.js");
    const userJwt = buildTestJwt({
      sub: "member@example.com",
      name: "Test Member",
      role: "CLIENT",
      roles: ["CLIENT"],
      assetAccess: ["asset:tickets:client", "asset:chat:client"],
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    globalThis.sessionStorage.setItem("gs_auth_token", userJwt);
    globalThis.sessionStorage.setItem(
      "gs_auth_user",
      JSON.stringify({ id: 7, name: "Test Member", email: "member@example.com", role: "CLIENT" })
    );
    assert.equal(authService.getSession().isAuthenticated, true);

    const { ProfilePage } = await viteServer.ssrLoadModule("/src/pages/profile/index.jsx");
    const html = renderToStaticMarkup(
      React.createElement(MemoryRouter, { initialEntries: ["/profile"] }, React.createElement(ProfilePage))
    );
    assert.ok(html.includes("Test Member"));
    assert.ok(html.includes("User"));
    assert.equal(html.includes("asset:tickets:client"), false);
    assert.equal(html.includes("Granted API Access"), false);
    assert.equal(html.includes("auth-service"), false);
    authService.clearSession();
  });

  it("[React Component SSR Negative Test 4] AdminDashboard blocks unauthenticated & non-admin users behind Administrator Login Gate", async () => {
    const { authService } = await viteServer.ssrLoadModule("/src/utils/authService.js");
    const clientJwt = buildTestJwt({
      sub: "standard@example.com",
      role: "CLIENT",
      roles: ["CLIENT"],
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    globalThis.sessionStorage.setItem("gs_auth_token", clientJwt);
    globalThis.sessionStorage.setItem(
      "gs_auth_user",
      JSON.stringify({ email: "standard@example.com", role: "CLIENT" })
    );

    const { AdminDashboard } = await viteServer.ssrLoadModule("/src/pages/admin/index.jsx");
    const html = renderToStaticMarkup(
      React.createElement(MemoryRouter, { initialEntries: ["/admin"] }, React.createElement(AdminDashboard))
    );
    assert.ok(html.includes("Login as Administrator"));
    assert.ok(html.includes("Currently signed in as standard user"));
    assert.equal(html.includes("Registered Users &amp; Role Management"), false);
    authService.clearSession();
  });

  it("[React Component SSR Negative Test 5] ContactUs hides Direct Message, Commercial Collaboration, and File Grievance tabs when Admin is signed in", async () => {
    const { authService } = await viteServer.ssrLoadModule("/src/utils/authService.js");
    const adminJwt = buildTestJwt({
      sub: "srikanthy12866@gmail.com",
      role: "ADMIN",
      roles: ["ADMIN"],
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    globalThis.sessionStorage.setItem("gs_auth_token", adminJwt);
    globalThis.sessionStorage.setItem(
      "gs_auth_user",
      JSON.stringify({ email: "srikanthy12866@gmail.com", role: "ADMIN" })
    );

    await viteServer.ssrLoadModule("/src/i18n.js");
    const { ContactUs } = await viteServer.ssrLoadModule("/src/pages/contact/index.jsx");
    const html = renderToStaticMarkup(
      React.createElement(MemoryRouter, { initialEntries: ["/contact"] }, React.createElement(ContactUs))
    );
    assert.ok(html.includes("Submit Ticket"));
    assert.ok(html.includes("All Tickets &amp; Status"));
    assert.equal(html.includes("<span>Direct Message</span>"), false);
    assert.equal(html.includes("<span>Commercial Collaboration</span>"), false);
    assert.equal(html.includes("<span>File Grievance</span>"), false);
    authService.clearSession();
  });

  it("[React Component SSR Negative Test 6] EncryptedChatPanel blocks unauthenticated access behind Direct Chat Sign-In Gate", async () => {
    const { authService } = await viteServer.ssrLoadModule("/src/utils/authService.js");
    authService.clearSession();
    const { EncryptedChatPanel } = await viteServer.ssrLoadModule("/src/pages/chat/index.jsx");
    const html = renderToStaticMarkup(React.createElement(EncryptedChatPanel));
    assert.ok(html.includes("Direct Chat with Srikanth"));
    assert.ok(html.includes("Sign In &amp; Open Chat"));
    assert.equal(html.includes("AES-256"), false);
  });
});
