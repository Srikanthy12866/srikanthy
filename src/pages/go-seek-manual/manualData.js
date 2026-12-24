/**
 * Live package metadata fetcher & Markdown scraper for the `go-seek` npm package.
 * Dynamically reads the latest version from the npm registry and scrapes
 * parameters, usage sections, and "What's New" release highlights directly
 * from the package's README.md, docs/USER_MANUAL.md, and CHANGELOG.md.
 */

export const GO_SEEK_SOURCES = {
  packageName: "go-seek",
  npmRegistryUrl: "https://registry.npmjs.org/go-seek",
  npmPageUrl: "https://www.npmjs.com/package/go-seek",
  repoUrl: "https://github.com/Srikanthy12866/npm-go-seek",
  rawBaseUrl: "https://raw.githubusercontent.com/Srikanthy12866/npm-go-seek/main",
};

const CACHE_KEY = "goseek.npm.live.v3";
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

async function fetchTextSafe(url, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
    if (!res.ok) return null;
    return await res.text();
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJsonSafe(url, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Infers Browser (Frontend framework) compatibility and OS Support (Backend Node.js
 * OS/firmware interface accessibility) for any scraped go-seek method.
 */
export function inferCompatibility(rawName, category = "") {
  const fnName = String(rawName || "").replace(/\(.*$/, "").trim();
  const cat = String(category || "").toLowerCase();

  const browserOnlyFns = new Set(["createBrowserGoSeek", "BrowserGoSeek"]);
  const dualRuntimeFns = new Set([
    "createGoSeek",
    "getCapabilities",
    "getSnapshot",
    "getSystemInfo",
    "getCpuInfo",
    "getMetrics",
    "dispose",
    "GoSeekError",
    "createGoSeekError",
    "isGoSeekError",
  ]);

  if (browserOnlyFns.has(fnName) || cat.includes("browser")) {
    return {
      browserCompatible: "Yes — callable directly from browser FE frameworks (React, Vue, Angular) via go-seek/browser",
      browserShort: "✓ Yes (FE)",
      browserLevel: "yes",
      osSupport: "N/A (Browser FE)",
    };
  }

  if (dualRuntimeFns.has(fnName)) {
    const isErrorUtil = fnName.includes("Error");
    return {
      browserCompatible: isErrorUtil
        ? "Yes — works in browser FE frameworks and Node.js backend"
        : "Limited FE — browser hints only via go-seek/browser; full host data requires Node.js backend",
      browserShort: isErrorUtil ? "✓ Yes (FE)" : "◐ Limited (FE)",
      browserLevel: isErrorUtil ? "yes" : "partial",
      osSupport: "Win · Linux · macOS",
    };
  }

  return {
    browserCompatible: "No — backend only (Node.js / Electron main or UtilityProcess); blocked by browser sandbox",
    browserShort: "✕ Backend Only",
    browserLevel: "no",
    osSupport: "Win · Linux · macOS",
  };
}

/**
 * Generates an idiomatic, runnable JS usage example for any scraped go-seek method
 * so every row in the API table shows exactly how the method works.
 */
export function buildMethodExample(rawName, category = "") {
  const fnName = String(rawName || "").replace(/\(.*$/, "").trim();
  const cat = String(category || "").toLowerCase();

  if (fnName === "createGoSeek" || fnName === "GoSeek") {
    return `import { createGoSeek } from "go-seek";\n\nconst goSeek = createGoSeek();\nconst caps = await goSeek.getCapabilities();\nconsole.log(caps);\ngoSeek.dispose();`;
  }
  if (fnName === "createBrowserGoSeek" || fnName === "BrowserGoSeek" || cat.includes("browser")) {
    return `import { createBrowserGoSeek } from "go-seek/browser";\n\nconst browserSeek = createBrowserGoSeek();\nconst snap = await browserSeek.getSnapshot();\nconsole.log(snap);\nbrowserSeek.dispose();`;
  }
  if (fnName === "getSnapshot") {
    return `import { createGoSeek } from "go-seek";\n\nconst goSeek = createGoSeek();\nconst snap = await goSeek.getSnapshot({ sections: ["system", "cpu", "memory", "network"] });\nif (snap.cpu?.available) console.log(snap.cpu.data);\ngoSeek.dispose();`;
  }
  if (fnName === "getElevatedSnapshot") {
    return `import { createGoSeek, ELEVATED_SECTIONS } from "go-seek";\n\nconst goSeek = createGoSeek();\nconst snap = await goSeek.getElevatedSnapshot({\n  sections: [...ELEVATED_SECTIONS],\n  reason: "Collect full SMBIOS and hardware diagnostics",\n  confirm: async () => true,\n});\nconsole.log(snap);\ngoSeek.dispose();`;
  }
  if (fnName === "clearElevatedCache") {
    return `import { createGoSeek } from "go-seek";\n\nconst goSeek = createGoSeek();\ngoSeek.clearElevatedCache();`;
  }
  if (fnName === "startMonitoring" || fnName === "createGoSeekMonitor" || fnName === "GoSeekMonitor") {
    return `import { createGoSeek } from "go-seek";\n\nconst goSeek = createGoSeek();\nconst monitor = goSeek.startMonitoring({ interval: 2000 });\nmonitor.on("metrics", (sample) => console.log(sample));\n// Later:\nmonitor.stop();\ngoSeek.dispose();`;
  }
  if (fnName === "stopMonitoring" || fnName === "dispose") {
    return `const goSeek = createGoSeek();\n// Stop active monitors & release resources\ngoSeek.stopMonitoring();\ngoSeek.dispose();`;
  }
  if (fnName === "lookupDns") {
    return `import { lookupDns } from "go-seek";\n\nconst result = await lookupDns("example.com", { all: true });\nconsole.log(result.addresses);`;
  }
  if (fnName === "getDnsRecords") {
    return `import { getDnsRecords } from "go-seek";\n\nconst res = await getDnsRecords("example.com", { types: ["A", "AAAA", "MX", "TXT"] });\nconsole.log(res.records);`;
  }
  if (fnName === "reverseDnsLookup") {
    return `import { reverseDnsLookup } from "go-seek";\n\nconst ptr = await reverseDnsLookup("1.1.1.1");\nconsole.log(ptr.hostnames);`;
  }
  if (fnName === "getIpAddresses") {
    return `import { getIpAddresses } from "go-seek";\n\nconst ips = getIpAddresses({ family: "all", includeInternal: false });\nconsole.log(ips.ipv4, ips.ipv6);`;
  }
  if (fnName === "getBasicNetworkInfo" || fnName === "getDnsServers") {
    return `import { ${fnName} } from "go-seek";\n\nconst info = ${fnName}();\nconsole.log(info);`;
  }
  if (fnName === "checkTcpConnectivity") {
    return `import { checkTcpConnectivity } from "go-seek";\n\nconst res = await checkTcpConnectivity({ host: "1.1.1.1", port: 443, timeout: 3000 });\nconsole.log(res.connected, res.latencyMs);`;
  }
  if (fnName === "checkPortAccessibility") {
    return `import { checkPortAccessibility } from "go-seek";\n\nconst res = await checkPortAccessibility("127.0.0.1", 5432, { timeout: 2000 });\nconsole.log(res.accessible, res.status);`;
  }
  if (fnName === "checkHttpConnectivity" || fnName === "checkHttpsConnectivity") {
    const scheme = fnName.includes("Https") ? "https" : "http";
    return `import { ${fnName} } from "go-seek";\n\nconst res = await ${fnName}({ url: "${scheme}://example.com", timeout: 4000 });\nconsole.log(res.statusCode, res.ok, res.latencyMs);`;
  }
  if (fnName === "getPublicIp") {
    return `import { getPublicIp } from "go-seek";\n\nconst pub = await getPublicIp({ family: "IPv4", timeout: 4000 });\nconsole.log(pub.ipv4);`;
  }
  if (fnName === "getPublicNetworkInfo") {
    return `import { getPublicNetworkInfo } from "go-seek";\n\nconst net = await getPublicNetworkInfo({ includeIpv6: false, includeGeo: true });\nconsole.log(net.ipv4, net.isp, net.country);`;
  }
  if (fnName === "getAdvancedNetworkInfo") {
    return `import { getAdvancedNetworkInfo } from "go-seek";\n\nconst report = await getAdvancedNetworkInfo({ mode: "basic" });\nconsole.log(report.gateway, report.routes, report.wifi);`;
  }
  if (fnName === "GoSeekError" || fnName === "createGoSeekError" || fnName === "isGoSeekError") {
    return `import { createGoSeek, isGoSeekError } from "go-seek";\n\ntry {\n  const goSeek = createGoSeek();\n  goSeek.dispose();\n  await goSeek.getCpuInfo();\n} catch (err) {\n  if (isGoSeekError(err)) console.error(err.code, err.message);\n}`;
  }
  if (cat.includes("network") || cat.includes("dns") || cat.includes("connectivity")) {
    return `import { ${fnName} } from "go-seek";\n\nconst result = await ${fnName}();\nconsole.log(result);`;
  }
  return `import { createGoSeek } from "go-seek";\n\nconst goSeek = createGoSeek();\nconst data = await goSeek.${fnName}();\nconsole.log(data);\ngoSeek.dispose();`;
}

/**
 * Parses API methods and parameters dynamically from Markdown tables,
 * headings, and code snippets in USER_MANUAL.md / README.md.
 */
export function parseParametersFromMarkdown(markdown = "") {
  if (!markdown) return [];

  const items = new Map();
  let currentCategory = "General";
  let inCodeBlock = false;
  const lines = String(markdown).split(/\r?\n/);

  const addItem = (rawName, category, description, parameters = "", returns = "") => {
    const cleaned = String(rawName || "")
      .replace(/`/g, "")
      .replace(/\*\*/g, "")
      .trim();
    if (!cleaned || cleaned.length < 3 || cleaned.length > 90) return;
    const key = cleaned.toLowerCase();
    const existing = items.get(key);
    if (existing) {
      if (!existing.description && description) existing.description = description;
      if (!existing.parameters && parameters) existing.parameters = parameters;
      if (!existing.returns && returns) existing.returns = returns;
      return;
    }
    const compat = inferCompatibility(cleaned, category);
    items.set(key, {
      name: cleaned,
      category: category || "General",
      parameters: parameters || "See example",
      returns: returns || "JSON / Promise",
      description: String(description || "").replace(/`/g, "").replace(/\*\*/g, "").trim(),
      example: buildMethodExample(cleaned, category),
      browserCompatible: compat.browserCompatible,
      browserShort: compat.browserShort,
      browserLevel: compat.browserLevel,
      osSupport: compat.osSupport,
    });
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.trim().startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }

    // Track section heading as category
    if (!inCodeBlock) {
      const hMatch = line.match(/^#{2,3}\s+(?:\d+(?:\.\d+)?\.\s*)?(.+?)\s*$/);
      if (hMatch) {
        const headingText = hMatch[1].replace(/`/g, "").trim();
        // If heading itself is a method signature like `getCpuInfo()` or `createGoSeek()`
        const methodHeading = headingText.match(/^([a-zA-Z_$][\w$.]*\([^)]*\))/);
        if (methodHeading) {
          // Peek next non-empty line as description
          let desc = "";
          for (let j = i + 1; j < Math.min(i + 5, lines.length); j += 1) {
            const nextLine = lines[j].trim();
            if (!nextLine || nextLine.startsWith("#") || nextLine.startsWith("```")) continue;
            desc = nextLine;
            break;
          }
          addItem(methodHeading[1], currentCategory, desc);
        } else if (!/table of contents|license|installation|troubleshooting/i.test(headingText)) {
          currentCategory = headingText;
        }
        continue;
      }

      // Parse Markdown tables: | `method()` | description | ...
      if (line.trim().startsWith("|") && !/^\|\s*[-:]+/.test(line.trim())) {
        const cells = line
          .trim()
          .replace(/^\||\|$/g, "")
          .split("|")
          .map((c) => c.trim());
        if (cells.length >= 2) {
          const first = cells[0];
          const second = cells[1];
          // Skip header rows
          if (/^(method|area|parameter|option|api|platform|field|property)$/i.test(first.replace(/\*/g, ""))) {
            continue;
          }
          // Case A: | `getCpuInfo()` | Description |
          if (/`?[a-zA-Z_$][\w$.]*\([^)]*\)`?/.test(first)) {
            addItem(first, currentCategory, second, cells[2] || "", cells[3] || "");
          } else if (/`[a-zA-Z_$][\w$]*`/.test(second)) {
            // Case B: | **Host Inventory** | `getSnapshot`, `getCpuInfo`, ... |
            const area = first.replace(/\*\*/g, "").trim();
            const backtickNames = [...second.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
            backtickNames.forEach((fn) => {
              addItem(fn.includes("(") ? fn : `${fn}()`, area || currentCategory, `${area} API exported by go-seek.`);
            });
          }
        }
        continue;
      }

      // Parse bullet lines referencing APIs: - **Label:** `fn1()`, `fn2()`
      const bulletMatch = line.match(/^\s*[-*]\s+\*\*([^*]+)\*\*:?\s*(.+)$/);
      if (bulletMatch) {
        const label = bulletMatch[1].trim();
        const rest = bulletMatch[2];
        const fns = [...rest.matchAll(/`([a-zA-Z_$][\w$.]*\([^)]*\))`/g)].map((m) => m[1]);
        fns.forEach((fn) => addItem(fn, currentCategory, label));
      }
    } else {
      // Inside code blocks: detect named imports from "go-seek" or "go-seek/browser"
      const callMatches = [...line.matchAll(/\b((?:get|create|start|stop|clear|lookup|reverse|check|is)[A-Z][a-zA-Z0-9_]*)\s*\(([^)]*)\)/g)];
      callMatches.forEach((m) => {
        const sig = `${m[1]}(${m[2].trim() ? "options" : ""})`;
        if (!items.has(sig.toLowerCase()) && !items.has(`${m[1]}()`.toLowerCase())) {
          addItem(sig, currentCategory, `Documented in "${currentCategory}"`);
        }
      });
    }
  }

  return Array.from(items.values());
}

/**
 * Splits a Markdown manual into structured sections (title, paragraphs, code blocks, bullets).
 */
export function parseManualSections(markdown = "") {
  if (!markdown) return [];
  const rawSections = String(markdown).split(/\n(?=##\s+)/);
  const sections = [];

  for (const chunk of rawSections) {
    const lines = chunk.split(/\r?\n/);
    const headingMatch = lines[0]?.match(/^##\s+(.+)$/);
    if (!headingMatch) continue;
    const title = headingMatch[1].trim();
    if (/^table of contents$/i.test(title)) continue;

    const paragraphs = [];
    const bullets = [];
    const codeBlocks = [];
    let inCode = false;
    let codeLang = "";
    let codeBuf = [];

    for (let i = 1; i < lines.length; i += 1) {
      const line = lines[i];
      if (line.trim().startsWith("```")) {
        if (!inCode) {
          inCode = true;
          codeLang = line.trim().slice(3).trim();
          codeBuf = [];
        } else {
          inCode = false;
          codeBlocks.push({ lang: codeLang, code: codeBuf.join("\n").trim() });
        }
        continue;
      }
      if (inCode) {
        codeBuf.push(line);
        continue;
      }
      const trimmed = line.trim();
      if (!trimmed || trimmed === "---" || trimmed.startsWith("|")) continue;
      if (/^[-*]\s+/.test(trimmed)) {
        bullets.push(trimmed.replace(/^[-*]\s+/, "").replace(/\*\*/g, ""));
      } else if (!trimmed.startsWith("#")) {
        paragraphs.push(trimmed.replace(/^>\s*/, "").replace(/\[![A-Z]+\]\s*/g, "").replace(/\*\*/g, ""));
      }
    }

    sections.push({
      id: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title,
      paragraphs: paragraphs.slice(0, 4),
      bullets: bullets.slice(0, 12),
      codeBlocks: codeBlocks.slice(0, 3),
    });
  }

  return sections;
}

/**
 * Extracts the latest release highlights ("What's New" get-go) from CHANGELOG.md.
 */
export function parseChangelogReleases(changelogMd = "") {
  if (!changelogMd) return [];
  const chunks = String(changelogMd).split(/\n(?=##\s+)/);
  const releases = [];

  for (const chunk of chunks) {
    const lines = chunk.split(/\r?\n/);
    const match = lines[0]?.match(/^##\s+\[?v?([\d.]+(?:-[\w.]+)?)\]?/i);
    if (!match) continue;
    const version = match[1];
    let summary = "";
    const highlights = [];

    for (let i = 1; i < lines.length; i += 1) {
      const trimmed = lines[i].trim();
      if (!summary && trimmed.startsWith(">") && !trimmed.includes("[!")) {
        summary = trimmed.replace(/^>\s*/, "").replace(/\*\*/g, "");
      } else if (/^\+\s+/.test(trimmed)) {
        highlights.push(trimmed.replace(/^\+\s+/, ""));
      } else if (/^-\s+/.test(trimmed)) {
        highlights.push(trimmed.replace(/^-\s+/, ""));
      }
    }

    releases.push({
      version,
      summary: summary || highlights[0] || `Release v${version}`,
      highlights: highlights.slice(0, 10),
    });
  }

  return releases;
}

/**
 * Fetches live package metadata from npm registry + latest README/USER_MANUAL/CHANGELOG
 * from GitHub, with graceful fallback to the bundled `public/Go-Seek-User-Manual.md`.
 */
export async function fetchLiveGoSeekData({ bypassCache = false } = {}) {
  if (!bypassCache && typeof window !== "undefined") {
    try {
      const cached = JSON.parse(window.sessionStorage?.getItem(CACHE_KEY) || "null");
      if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
        return cached.data;
      }
    } catch (_) {}
  }

  const baseUrl = import.meta.env.BASE_URL || "/";
  const [npmMeta, rawManual, rawReadme, rawChangelog, localFallbackManual] = await Promise.all([
    fetchJsonSafe(GO_SEEK_SOURCES.npmRegistryUrl),
    fetchTextSafe(`${GO_SEEK_SOURCES.rawBaseUrl}/docs/USER_MANUAL.md`),
    fetchTextSafe(`${GO_SEEK_SOURCES.rawBaseUrl}/README.md`),
    fetchTextSafe(`${GO_SEEK_SOURCES.rawBaseUrl}/CHANGELOG.md`),
    fetchTextSafe(`${baseUrl}Go-Seek-User-Manual.md`),
  ]);

  const latestVersion = npmMeta?.["dist-tags"]?.latest || "latest";
  const latestPkg = npmMeta?.versions?.[latestVersion] || {};
  const publishedAt = npmMeta?.time?.[latestVersion] || npmMeta?.time?.modified || null;
  const allVersions = Object.keys(npmMeta?.versions || {}).reverse();

  // Prefer live GitHub USER_MANUAL.md -> live GitHub README.md -> npm registry README -> local fallback
  const primaryMarkdown = rawManual || rawReadme || npmMeta?.readme || localFallbackManual || "";
  const combinedForParams = [rawManual, rawReadme || npmMeta?.readme, localFallbackManual]
    .filter(Boolean)
    .join("\n\n");

  const parameters = parseParametersFromMarkdown(combinedForParams);
  const sections = parseManualSections(primaryMarkdown);
  const changelogReleases = parseChangelogReleases(rawChangelog || "");

  // Match latest release highlights from CHANGELOG (or synthesize from npm metadata if changelog hasn't caught up)
  const latestRelease = changelogReleases.find((r) => r.version === latestVersion) || changelogReleases[0] || {
    version: latestVersion,
    summary: latestPkg.description || "Latest published release on npm.",
    highlights: [],
  };

  const depCount = Object.keys(latestPkg.dependencies || {}).length;
  const sourceLabel = rawManual
    ? "Live GitHub (USER_MANUAL.md) + npm Registry"
    : rawReadme
      ? "Live GitHub (README.md) + npm Registry"
      : npmMeta?.readme
        ? "Live npm Registry"
        : "Bundled Offline Fallback";

  const data = {
    meta: {
      packageName: npmMeta?.name || GO_SEEK_SOURCES.packageName,
      version: latestVersion,
      codename: latestPkg.versionName || "",
      description: latestPkg.description || npmMeta?.description || "Cross-platform operating-system and hardware information utilities for Node.js, Electron, and browsers.",
      license: latestPkg.license || npmMeta?.license || "MIT",
      nodeRequirement: latestPkg.engines?.node || ">=20",
      runtimeDependencies: depCount,
      unpackedSizeBytes: latestPkg.dist?.unpackedSize || null,
      publishedAt,
      allVersions,
      npmUrl: GO_SEEK_SOURCES.npmPageUrl,
      repoUrl: GO_SEEK_SOURCES.repoUrl,
      sourceLabel,
      fetchedAt: new Date().toISOString(),
    },
    latestRelease,
    changelogReleases,
    parameters,
    sections,
    rawManualMarkdown: primaryMarkdown,
  };

  if (typeof window !== "undefined") {
    try {
      window.sessionStorage?.setItem(CACHE_KEY, JSON.stringify({ fetchedAt: Date.now(), data }));
    } catch (_) {}
  }

  return data;
}
