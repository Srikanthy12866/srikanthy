/**
 * Shared Browser & HTTP Mock Environment for Node 26 Automated Negative Test Suites.
 * Provides deterministic sessionStorage, window/document stubs, JWT builders, and fetch mocks.
 */

export function createMemoryStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(String(key)) ? store.get(String(key)) : null;
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
    removeItem(key) {
      store.delete(String(key));
    },
    clear() {
      store.clear();
    },
    get length() {
      return store.size;
    },
  };
}

export function installBrowserGlobals() {
  const sessionStorage = createMemoryStorage();
  const localStorage = createMemoryStorage();
  const openedUrls = [];
  const createdLinks = [];

  globalThis.sessionStorage = sessionStorage;
  globalThis.localStorage = localStorage;

  globalThis.window = {
    sessionStorage,
    localStorage,
    location: { href: "https://srikanthy12866.github.io/srikanthy/", search: "", hash: "" },
    screen: { width: 1920, height: 1080 },
    URL: {
      createObjectURL: () => "blob:https://srikanthy12866.github.io/mock-blob-id",
      revokeObjectURL: () => {},
    },
    open: (url, target, features) => {
      openedUrls.push({ url, target, features });
      return null;
    },
    matchMedia: () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  };

  globalThis.document = {
    visibilityState: "visible",
    documentElement: { setAttribute: () => {}, getAttribute: () => "dark" },
    body: {
      appendChild: (el) => createdLinks.push(el),
    },
    createElement: (tag) => {
      const attrs = {};
      return {
        tagName: tag.toUpperCase(),
        href: "",
        clicked: false,
        removed: false,
        setAttribute(k, v) {
          attrs[k] = v;
        },
        getAttribute(k) {
          return attrs[k];
        },
        click() {
          this.clicked = true;
        },
        remove() {
          this.removed = true;
        },
      };
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  return { sessionStorage, localStorage, openedUrls, createdLinks };
}

function toBase64Url(str) {
  return Buffer.from(str, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function buildTestJwt(payloadObj, headerObj = { alg: "HS256", typ: "JWT" }) {
  const h = toBase64Url(JSON.stringify(headerObj));
  const p = toBase64Url(JSON.stringify(payloadObj));
  return `${h}.${p}.mock_signature_bytes_12345`;
}

export function mockJsonResponse(status, bodyObj, extraHeaders = {}) {
  const textBody = typeof bodyObj === "string" ? bodyObj : JSON.stringify(bodyObj);
  const headerMap = new Map(
    Object.entries({ "content-type": "application/json", ...extraHeaders }).map(([k, v]) => [
      k.toLowerCase(),
      v,
    ])
  );
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get: (name) => headerMap.get(String(name).toLowerCase()) ?? null,
    },
    text: async () => textBody,
    json: async () => JSON.parse(textBody),
    blob: async () => new Blob([textBody], { type: headerMap.get("content-type") || "application/octet-stream" }),
  };
}

export function mockHtmlResponse(status, htmlString) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get: (name) => (String(name).toLowerCase() === "content-type" ? "text/html" : null),
    },
    text: async () => htmlString,
    json: async () => {
      throw new SyntaxError("Unexpected token '<', \"<!DOCTYPE \"... is not valid JSON");
    },
  };
}
