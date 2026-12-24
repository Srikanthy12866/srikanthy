/**
 * Live package metadata fetcher, verified v1.0.0 API catalog, and Markdown scraper
 * for the `go-seek` npm package.
 *
 * - Baseline API signatures, parameters, return types, Browser (FE) compatibility,
 *   and OS Support (Node.js) are verified directly against `go-seek` v1.0.0
 *   (`types/index.d.ts`, `types/browser.d.ts`, `src/index.js`, `src/adapters/browser.js`).
 * - Live syncs with the npm registry and GitHub (`package.json`, `docs/API.md`,
 *   `docs/USER_MANUAL.md`, `README.md`, `CHANGELOG.md`) to surface latest versions,
 *   "What's New" highlights, and any newly added methods automatically.
 */

export const GO_SEEK_SOURCES = {
  packageName: "go-seek",
  npmRegistryUrl: "https://registry.npmjs.org/go-seek",
  npmPageUrl: "https://www.npmjs.com/package/go-seek",
  repoUrl: "https://github.com/Srikanthy12866/npm-go-seek",
  rawBaseUrl: "https://raw.githubusercontent.com/Srikanthy12866/npm-go-seek/main",
};

const CACHE_KEY = "goseek.npm.live.v4";
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

const FE_YES = {
  browserCompatible: "Yes — callable directly from browser FE frameworks (React, Vue, Angular) via go-seek/browser",
  browserShort: "✓ Yes (FE)",
  browserLevel: "yes",
};

const FE_LIMITED = {
  browserCompatible: "Limited FE — browser hints only via go-seek/browser; full host inventory requires Node.js backend",
  browserShort: "◐ Limited (FE)",
  browserLevel: "partial",
};

const FE_BACKEND_ONLY = {
  browserCompatible: "No — backend only (Node.js / Electron main or UtilityProcess); blocked by browser sandbox",
  browserShort: "✕ Backend Only",
  browserLevel: "no",
};

const OS_ALL = "Win · Linux · macOS";
const OS_BROWSER_ONLY = "N/A (Browser FE)";

/**
 * Verified canonical API & parameter catalog for `go-seek` v1.0.0 (`black-cat`).
 * Cross-checked against `types/index.d.ts`, `types/browser.d.ts`, `src/index.js`,
 * `src/core/GoSeek.js`, and `src/adapters/browser.js`.
 */
export const VERIFIED_GO_SEEK_APIS = [
  // 1. Client & Lifecycle
  {
    name: "createGoSeek()",
    category: "Client & Lifecycle",
    parameters: "None",
    returns: "GoSeek (Node/Electron) | BrowserGoSeek (Browser)",
    description: "Creates a function-based Go-Seek client. Conditional package exports automatically map to the browser adapter in frontend bundlers and the full native host adapter in Node.js/Electron.",
    ...FE_LIMITED,
    osSupport: OS_ALL,
  },
  {
    name: "GoSeek()",
    category: "Client & Lifecycle",
    parameters: "None",
    returns: "GoSeek",
    description: "Factory alias for createGoSeek() that works both with and without `new` in Node.js / Electron.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getCapabilities()",
    category: "Client & Lifecycle",
    parameters: "None",
    returns: "Promise<Record<string, unknown>>",
    description: "Returns runtime (`node`, `electron`, or `browser`), OS platform, architecture, `elevatedSnapshot` support, and available collector names.",
    ...FE_LIMITED,
    osSupport: OS_ALL,
  },
  {
    name: "dispose()",
    category: "Client & Lifecycle",
    parameters: "None",
    returns: "void",
    description: "Stops all active metric monitors, clears the elevated snapshot cache, and prevents further calls on the client instance (no-op in browser).",
    ...FE_YES,
    osSupport: OS_ALL,
  },

  // 2. Host Hardware & System
  {
    name: "getSystemInfo()",
    category: "Host Hardware & System",
    parameters: "None",
    returns: "Promise<unknown>",
    description: "Collects OS platform, distro/release, kernel version, hostname, architecture, and uptime (in browser: returns `{ platform, userAgent }`).",
    ...FE_LIMITED,
    osSupport: OS_ALL,
  },
  {
    name: "getCpuInfo()",
    category: "Host Hardware & System",
    parameters: "None",
    returns: "Promise<unknown>",
    description: "Collects CPU manufacturer, model, logical/physical core counts, clocks, flags, and cache info (in browser: returns `{ logicalCores }`).",
    ...FE_LIMITED,
    osSupport: OS_ALL,
  },
  {
    name: "getMemoryInfo()",
    category: "Host Hardware & System",
    parameters: "None",
    returns: "Promise<unknown>",
    description: "Collects total, free, used, and available RAM and swap statistics via native OS interfaces.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getMotherboardInfo()",
    category: "Host Hardware & System",
    parameters: "None",
    returns: "Promise<unknown>",
    description: "Collects baseboard manufacturer, model, version, and asset details exposed by OS/firmware.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getBiosInfo()",
    category: "Host Hardware & System",
    parameters: "None",
    returns: "Promise<unknown>",
    description: "Collects BIOS/UEFI vendor, version, release date, and firmware metadata when readable.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getGpuInfo()",
    category: "Host Hardware & System",
    parameters: "None",
    returns: "Promise<unknown>",
    description: "Collects `{ controllers, displays }` — detected graphics adapters and attached monitors.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getDiskInfo()",
    category: "Host Hardware & System",
    parameters: "None",
    returns: "Promise<unknown>",
    description: "Collects `{ layout, filesystems }` — physical storage devices and mounted filesystem capacities.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getNetworkInfo()",
    category: "Host Hardware & System",
    parameters: "None",
    returns: "Promise<unknown>",
    description: "Collects host network interfaces, link states, speeds, and interface metadata.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getUsbDevices()",
    category: "Host Hardware & System",
    parameters: "None",
    returns: "Promise<unknown>",
    description: "Enumerates connected USB controllers and peripheral devices from native OS registries.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getPciDevices()",
    category: "Host Hardware & System",
    parameters: "None",
    returns: "Promise<unknown>",
    description: "Enumerates PCI / PCIe bus hardware devices from the host operating system.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getInstalledSoftware()",
    category: "Host Hardware & System",
    parameters: "None",
    returns: "Promise<unknown>",
    description: "Best-effort list of installed applications and packages reported by the host OS.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },

  // 3. Snapshots & Elevated Diagnostics
  {
    name: "getSnapshot(options?)",
    category: "Snapshots & Elevated",
    parameters: "{ sections?: string[] }",
    returns: "Promise<GoSeekSnapshot>",
    description: "Collects requested sections concurrently, wrapping each in `{ available, data }` or `{ available: false, error }` envelopes (in browser: returns system, cpu, and approximate memory hints).",
    ...FE_LIMITED,
    osSupport: OS_ALL,
  },
  {
    name: "getElevatedSnapshot(options?)",
    category: "Snapshots & Elevated",
    parameters: "{ sections?, confirm?, reason?, timeout?, cache?, forceRefresh? }",
    returns: "Promise<GoSeekSnapshot>",
    description: "Opt-in one-time elevated hardware/firmware snapshot using the OS native permission prompt (UAC/pkexec/osascript), with in-memory caching per section set.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "clearElevatedCache()",
    category: "Snapshots & Elevated",
    parameters: "None",
    returns: "void",
    description: "Clears cached elevated snapshot results held in memory on the GoSeek client instance.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "ELEVATED_SECTIONS",
    category: "Snapshots & Elevated",
    parameters: "Readonly constant (string[])",
    returns: "readonly string[]",
    description: "Default list of elevated sections: system, bios, motherboard, cpu, memory, gpu, disks, usb, pci, and thermal.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },

  // 4. Live Metrics & Monitoring
  {
    name: "getMetrics()",
    category: "Live Metrics & Monitoring",
    parameters: "None",
    returns: "Promise<Record<string, unknown>>",
    description: "Collects current CPU load, memory, CPU frequency, CPU temperature, disk I/O, and network stats (in browser: returns browser metadata note envelope).",
    ...FE_LIMITED,
    osSupport: OS_ALL,
  },
  {
    name: "startMonitoring(options?)",
    category: "Live Metrics & Monitoring",
    parameters: "{ interval?: number = 2000 (min 500 ms) }",
    returns: "GoSeekMonitor (EventEmitter)",
    description: "Starts periodic metrics polling and returns a monitor emitting `started`, `metrics`, `error`, and `stopped` events.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "stopMonitoring()",
    category: "Live Metrics & Monitoring",
    parameters: "None",
    returns: "void",
    description: "Stops all active metric polling monitors started on the current GoSeek client instance.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "createGoSeekMonitor(options?)",
    category: "Live Metrics & Monitoring",
    parameters: "{ interval?: number = 2000 (min 500 ms) }",
    returns: "GoSeekMonitor (EventEmitter)",
    description: "Creates a standalone function-based EventEmitter monitor (`start()`, `stop()`, `dispose()`, `running`) for periodic metrics polling.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "GoSeekMonitor(options?)",
    category: "Live Metrics & Monitoring",
    parameters: "{ interval?: number = 2000 (min 500 ms) }",
    returns: "GoSeekMonitor (EventEmitter)",
    description: "Factory alias for createGoSeekMonitor() that works both with and without `new`.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },

  // 5. Network & DNS Diagnostics
  {
    name: "getBasicNetworkInfo()",
    category: "Network & DNS",
    parameters: "None",
    returns: "BasicNetworkInfo",
    description: "Synchronously returns hostname, OS metadata, arch, runtime (`node` | `electron`), and local network interfaces with IPv4/IPv6 addresses.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getIpAddresses(options?)",
    category: "Network & DNS",
    parameters: "{ family?: 'IPv4' | 'IPv6' | 'all', includeInternal?: boolean, interfaceName?: string }",
    returns: "IpAddressResult",
    description: "Synchronously extracts and filters local `{ ipv4, ipv6, all }` IP address entries across network interfaces.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "lookupDns(hostname, options?)",
    category: "Network & DNS",
    parameters: "hostname: string, { family?: 0 | 4 | 6, all?: boolean }",
    returns: "Promise<DnsLookupResult>",
    description: "Resolves a hostname to IPv4/IPv6 addresses using the host OS resolver.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getDnsRecords(hostname, options?)",
    category: "Network & DNS",
    parameters: "hostname: string, { types?: readonly string[] }",
    returns: "Promise<DnsRecordsResult>",
    description: "Queries DNS resource records (A, AAAA, MX, TXT, CNAME, NS, SOA, SRV, CAA, etc.) with per-type availability envelopes.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "reverseDnsLookup(ip)",
    category: "Network & DNS",
    parameters: "ip: string",
    returns: "Promise<ReverseDnsResult>",
    description: "Performs a reverse PTR DNS lookup for an IPv4 or IPv6 address and returns associated hostnames.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getDnsServers()",
    category: "Network & DNS",
    parameters: "None",
    returns: "string[]",
    description: "Synchronously returns the list of configured DNS resolver IP addresses used by Node.js.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "DNS_RECORD_TYPES",
    category: "Network & DNS",
    parameters: "Readonly constant (string[])",
    returns: "readonly string[]",
    description: "Supported DNS record type names accepted by `getDnsRecords(hostname, { types })`.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },

  // 6. Connectivity & Public Network
  {
    name: "checkTcpConnectivity(options)",
    category: "Connectivity & Public Network",
    parameters: "{ host: string, port: number, timeout?: number }",
    returns: "Promise<TcpConnectivityResult>",
    description: "Tests raw TCP socket reachability to a host and port, reporting `connected`, `status`, and `latencyMs`.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "checkPortAccessibility(host, port, options?)",
    category: "Connectivity & Public Network",
    parameters: "host: string, port: number, { timeout?: number }",
    returns: "Promise<PortAccessibilityResult>",
    description: "Checks whether a TCP port is open/reachable on a target host and returns `{ accessible, status, latencyMs }`.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "checkHttpConnectivity(options)",
    category: "Connectivity & Public Network",
    parameters: "{ url: string, method?: string, timeout?: number, headers?: Record<string, string> }",
    returns: "Promise<HttpConnectivityResult>",
    description: "Performs an HTTP connectivity probe and returns `connected`, `ok`, `statusCode`, `statusText`, and `latencyMs`.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "checkHttpsConnectivity(options)",
    category: "Connectivity & Public Network",
    parameters: "{ url: string, method?: string, timeout?: number, headers?: Record<string, string> }",
    returns: "Promise<HttpConnectivityResult>",
    description: "Performs an HTTPS connectivity probe with TLS verification and returns status code and latency.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getPublicIp(options?)",
    category: "Connectivity & Public Network",
    parameters: "{ family?: 'IPv4' | 'IPv6' | 'both', ipv4Url?, ipv6Url?, timeout? }",
    returns: "Promise<PublicIpResult>",
    description: "Opt-in outbound lookup of the host's public IPv4 and/or IPv6 address (supports custom endpoint URLs).",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getPublicNetworkInfo(options?)",
    category: "Connectivity & Public Network",
    parameters: "{ ipv4Url?, ipv6Url?, geoUrl?, includeIpv6?, includeGeo?, timeout? }",
    returns: "Promise<PublicNetworkInfoResult>",
    description: "Opt-in outbound lookup returning availability envelopes for `ipv4`, `ipv6`, `geolocation`, `isp`, `asn`, and `country`.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },

  // 7. Advanced Network Diagnostics
  {
    name: "getAdvancedNetworkInfo(options?)",
    category: "Advanced Network",
    parameters: "{ mode?: 'basic' | 'advanced', sections?: readonly string[] }",
    returns: "Promise<AdvancedNetworkInfoResult>",
    description: "Aggregates gateway, routes, DNS config, Wi-Fi, link speeds, adapters, stats — plus connections, listening ports, and firewall rules in `advanced` mode.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getDefaultGateway()",
    category: "Advanced Network",
    parameters: "None",
    returns: "Promise<Record<string, unknown>>",
    description: "Retrieves the host's default network gateway IP and interface from OS routing tables.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getRoutingTable()",
    category: "Advanced Network",
    parameters: "None",
    returns: "Promise<Array<Record<string, unknown>>>",
    description: "Reads the operating system's IP routing table entries.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getDnsConfig()",
    category: "Advanced Network",
    parameters: "None",
    returns: "Promise<{ servers: string[]; searchDomains: string[] }>",
    description: "Reads system DNS resolver servers and configured search domains from the host OS.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getWifiInfo()",
    category: "Advanced Network",
    parameters: "None",
    returns: "Promise<Record<string, unknown>>",
    description: "Collects active Wi-Fi SSID, signal strength, channel, and link details when available on the host.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getLinkSpeeds()",
    category: "Advanced Network",
    parameters: "None",
    returns: "Promise<Array<Record<string, unknown>>>",
    description: "Reads reported link speeds and operational status for host network interfaces.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getNetworkAdapters()",
    category: "Advanced Network",
    parameters: "None",
    returns: "Promise<Array<Record<string, unknown>>>",
    description: "Enumerates physical and virtual host network adapters with hardware and driver metadata.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getActiveConnections()",
    category: "Advanced Network",
    parameters: "None",
    returns: "Promise<Array<Record<string, unknown>>>",
    description: "Lists active TCP/UDP network sockets and connection states on the host OS.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getListeningPorts()",
    category: "Advanced Network",
    parameters: "None",
    returns: "Promise<Array<Record<string, unknown>>>",
    description: "Lists locally bound listening ports and protocols on the host OS.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getFirewallRules()",
    category: "Advanced Network",
    parameters: "None",
    returns: "Promise<Record<string, unknown>>",
    description: "Inspects OS firewall status and active rules (best-effort; may require elevated permissions).",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "BASIC_ADVANCED_NETWORK_SECTIONS",
    category: "Advanced Network",
    parameters: "Readonly constant (string[])",
    returns: "readonly string[]",
    description: "Default section list used by `getAdvancedNetworkInfo({ mode: 'basic' })`.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "ALL_ADVANCED_NETWORK_SECTIONS",
    category: "Advanced Network",
    parameters: "Readonly constant (string[])",
    returns: "readonly string[]",
    description: "Complete section list used by `getAdvancedNetworkInfo({ mode: 'advanced' })`.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },

  // 8. Browser Adapter (go-seek/browser)
  {
    name: "createBrowserGoSeek()",
    category: "Browser Adapter (FE)",
    parameters: "None",
    returns: "BrowserGoSeek",
    description: "Creates a browser-safe client from `go-seek/browser` exposing `getCapabilities`, `getSnapshot`, `getSystemInfo`, `getCpuInfo`, `getMetrics`, and `dispose` using standard Web APIs.",
    ...FE_YES,
    osSupport: OS_BROWSER_ONLY,
  },
  {
    name: "BrowserGoSeek()",
    category: "Browser Adapter (FE)",
    parameters: "None",
    returns: "BrowserGoSeek",
    description: "Factory alias for `createBrowserGoSeek()` in `go-seek/browser` that works both with and without `new`.",
    ...FE_YES,
    osSupport: OS_BROWSER_ONLY,
  },

  // 9. Error Handling
  {
    name: "createGoSeekError(message, options?)",
    category: "Error Handling",
    parameters: "message: string, { code?: string, cause?: unknown }",
    returns: "GoSeekError",
    description: "Creates a structured `GoSeekError` preserving both `instanceof GoSeekError` and `instanceof Error` with an error `code`.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "GoSeekError",
    category: "Error Handling",
    parameters: "message: string, { code?: string, cause?: unknown }",
    returns: "GoSeekError",
    description: "Structured error constructor (`PERMISSION_DENIED`, `UNSUPPORTED_PLATFORM`, `ELEVATED_COLLECTION_FAILED`, etc.).",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "isGoSeekError(value)",
    category: "Error Handling",
    parameters: "value: unknown",
    returns: "value is GoSeekError",
    description: "Type-guard helper to check whether a caught error is a structured `GoSeekError` instance.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
];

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

function compareSemver(a = "0.0.0", b = "0.0.0") {
  const pa = String(a).replace(/^v/, "").split("-")[0].split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/, "").split("-")[0].split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i += 1) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
}

/**
 * Infers Browser (Frontend framework) compatibility and OS Support (Backend Node.js
 * OS/firmware interface accessibility) for any newly scraped go-seek method.
 */
export function inferCompatibility(rawName, category = "") {
  const fnName = String(rawName || "").replace(/\(.*$/, "").trim();
  const cat = String(category || "").toLowerCase();

  const browserOnlyFns = new Set(["createBrowserGoSeek", "BrowserGoSeek"]);
  const browserFullFns = new Set(["dispose"]);
  const browserLimitedFns = new Set([
    "createGoSeek",
    "getCapabilities",
    "getSnapshot",
    "getSystemInfo",
    "getCpuInfo",
    "getMetrics",
  ]);

  if (browserOnlyFns.has(fnName) || cat.includes("browser")) {
    return { ...FE_YES, osSupport: OS_BROWSER_ONLY };
  }
  if (browserFullFns.has(fnName)) {
    return { ...FE_YES, osSupport: OS_ALL };
  }
  if (browserLimitedFns.has(fnName)) {
    return { ...FE_LIMITED, osSupport: OS_ALL };
  }
  return { ...FE_BACKEND_ONLY, osSupport: OS_ALL };
}

/**
 * Generates an idiomatic, runnable JS usage example for every verified or scraped go-seek method.
 */
export function buildMethodExample(rawName, category = "") {
  const fnName = String(rawName || "").replace(/\(.*$/, "").trim();
  const cat = String(category || "").toLowerCase();

  if (fnName === "createGoSeek" || fnName === "GoSeek") {
    return `import { ${fnName} } from "go-seek";\n\nconst goSeek = ${fnName}();\nconst caps = await goSeek.getCapabilities();\nconsole.log(caps);\ngoSeek.dispose();`;
  }
  if (fnName === "createBrowserGoSeek" || fnName === "BrowserGoSeek" || cat.includes("browser")) {
    return `import { ${fnName === "BrowserGoSeek" ? "BrowserGoSeek" : "createBrowserGoSeek"} } from "go-seek/browser";\n\nconst browserSeek = ${fnName === "BrowserGoSeek" ? "BrowserGoSeek" : "createBrowserGoSeek"}();\nconst snap = await browserSeek.getSnapshot();\nconsole.log(snap);\nbrowserSeek.dispose();`;
  }
  if (fnName === "getSnapshot") {
    return `import { createGoSeek } from "go-seek";\n\nconst goSeek = createGoSeek();\nconst snap = await goSeek.getSnapshot({\n  sections: ["system", "cpu", "memory", "disks", "network"],\n});\nif (snap.cpu?.available) console.log(snap.cpu.data);\ngoSeek.dispose();`;
  }
  if (fnName === "getElevatedSnapshot" || fnName === "ELEVATED_SECTIONS") {
    return `import { createGoSeek, ELEVATED_SECTIONS } from "go-seek";\n\nconst goSeek = createGoSeek();\nconst snap = await goSeek.getElevatedSnapshot({\n  sections: [...ELEVATED_SECTIONS],\n  reason: "Collect full SMBIOS and hardware diagnostics",\n  confirm: async () => true,\n  timeout: 120000,\n  cache: true,\n});\nconsole.log(snap);\ngoSeek.dispose();`;
  }
  if (fnName === "clearElevatedCache") {
    return `import { createGoSeek } from "go-seek";\n\nconst goSeek = createGoSeek();\ngoSeek.clearElevatedCache();\ngoSeek.dispose();`;
  }
  if (fnName === "startMonitoring") {
    return `import { createGoSeek } from "go-seek";\n\nconst goSeek = createGoSeek();\nconst monitor = goSeek.startMonitoring({ interval: 2000 }); // min 500 ms\nmonitor.on("metrics", (sample) => console.log(sample));\nmonitor.on("error", (err) => console.error(err));\n// Later:\nmonitor.stop();\ngoSeek.dispose();`;
  }
  if (fnName === "createGoSeekMonitor" || fnName === "GoSeekMonitor") {
    return `import { ${fnName} } from "go-seek";\n\nconst monitor = ${fnName}({ interval: 2000 });\nmonitor.on("metrics", (sample) => console.log(sample));\nmonitor.start();\n// Later:\nmonitor.stop();\nmonitor.dispose();`;
  }
  if (fnName === "stopMonitoring" || fnName === "dispose") {
    return `import { createGoSeek } from "go-seek";\n\nconst goSeek = createGoSeek();\ngoSeek.startMonitoring({ interval: 2000 });\n// Stop active monitors & release resources:\ngoSeek.stopMonitoring();\ngoSeek.dispose();`;
  }
  if (fnName === "DNS_RECORD_TYPES") {
    return `import { getDnsRecords, DNS_RECORD_TYPES } from "go-seek";\n\nconsole.log("Supported types:", DNS_RECORD_TYPES);\nconst res = await getDnsRecords("example.com", { types: DNS_RECORD_TYPES });\nconsole.log(res.records);`;
  }
  if (fnName === "BASIC_ADVANCED_NETWORK_SECTIONS" || fnName === "ALL_ADVANCED_NETWORK_SECTIONS") {
    return `import { getAdvancedNetworkInfo, ${fnName} } from "go-seek";\n\nconst report = await getAdvancedNetworkInfo({\n  sections: ${fnName},\n});\nconsole.log(report);`;
  }
  if (fnName === "lookupDns") {
    return `import { lookupDns } from "go-seek";\n\nconst result = await lookupDns("example.com", { family: 0, all: true });\nconsole.log(result.addresses);`;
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
    return `import { checkTcpConnectivity } from "go-seek";\n\nconst res = await checkTcpConnectivity({ host: "1.1.1.1", port: 443, timeout: 3000 });\nconsole.log(res.connected, res.status, res.latencyMs);`;
  }
  if (fnName === "checkPortAccessibility") {
    return `import { checkPortAccessibility } from "go-seek";\n\nconst res = await checkPortAccessibility("127.0.0.1", 5432, { timeout: 2000 });\nconsole.log(res.accessible, res.status, res.latencyMs);`;
  }
  if (fnName === "checkHttpConnectivity" || fnName === "checkHttpsConnectivity") {
    const scheme = fnName.includes("Https") ? "https" : "http";
    return `import { ${fnName} } from "go-seek";\n\nconst res = await ${fnName}({ url: "${scheme}://example.com", method: "GET", timeout: 4000 });\nconsole.log(res.statusCode, res.ok, res.latencyMs);`;
  }
  if (fnName === "getPublicIp") {
    return `import { getPublicIp } from "go-seek";\n\nconst pub = await getPublicIp({ family: "IPv4", timeout: 4000 });\nconsole.log(pub.ipv4);`;
  }
  if (fnName === "getPublicNetworkInfo") {
    return `import { getPublicNetworkInfo } from "go-seek";\n\nconst net = await getPublicNetworkInfo({ includeIpv6: false, includeGeo: true, timeout: 5000 });\nconsole.log(net.ipv4, net.isp, net.country);`;
  }
  if (fnName === "getAdvancedNetworkInfo") {
    return `import { getAdvancedNetworkInfo } from "go-seek";\n\n// mode: "basic" | "advanced"\nconst report = await getAdvancedNetworkInfo({ mode: "basic" });\nconsole.log(report.gateway, report.routes, report.wifi);`;
  }
  if (
    [
      "getDefaultGateway",
      "getRoutingTable",
      "getDnsConfig",
      "getWifiInfo",
      "getLinkSpeeds",
      "getNetworkAdapters",
      "getActiveConnections",
      "getListeningPorts",
      "getFirewallRules",
    ].includes(fnName)
  ) {
    return `import { ${fnName} } from "go-seek";\n\nconst data = await ${fnName}();\nconsole.log(data);`;
  }
  if (fnName === "GoSeekError" || fnName === "createGoSeekError" || fnName === "isGoSeekError") {
    return `import { createGoSeekError, isGoSeekError } from "go-seek";\n\nconst err = createGoSeekError("Access denied", { code: "PERMISSION_DENIED" });\nif (isGoSeekError(err)) {\n  console.error(\`[\${err.code}] \${err.message}\`);\n}`;
  }
  if (cat.includes("network") || cat.includes("dns") || cat.includes("connectivity")) {
    return `import { ${fnName} } from "go-seek";\n\nconst result = await ${fnName}();\nconsole.log(result);`;
  }
  return `import { createGoSeek } from "go-seek";\n\nconst goSeek = createGoSeek();\nconst data = await goSeek.${fnName}();\nconsole.log(data);\ngoSeek.dispose();`;
}

/**
 * Merges the verified v1.0.0 catalog with any newly added APIs discovered in live
 * GitHub / npm Markdown docs so the table is always accurate AND auto-updates on new releases.
 */
export function buildVerifiedParameters(liveMarkdown = "") {
  const items = new Map();

  // 1. Seed with verified canonical APIs from go-seek v1.0.0
  for (const api of VERIFIED_GO_SEEK_APIS) {
    const baseKey = api.name.replace(/\(.*$/, "").trim().toLowerCase();
    items.set(baseKey, {
      ...api,
      example: api.example || buildMethodExample(api.name, api.category),
    });
  }

  // 2. Discover any brand-new APIs added in future releases via live Markdown tables/headings
  if (liveMarkdown) {
    let currentCategory = "New Release APIs";
    let inCodeBlock = false;
    const lines = String(liveMarkdown).split(/\r?\n/);

    const addIfNew = (rawName, category, description) => {
      const cleaned = String(rawName || "").replace(/`/g, "").replace(/\*\*/g, "").trim();
      const baseName = cleaned.replace(/\(.*$/, "").trim();
      if (!baseName || baseName.length < 4 || baseName.length > 60) return;
      if (!/^[a-zA-Z_$][\w$]*$/.test(baseName)) return;
      // Only accept valid go-seek naming patterns so prose words aren't misparsed
      if (!/^(?:get|create|start|stop|clear|lookup|reverse|check|is|GoSeek|BrowserGoSeek|ELEVATED_|DNS_|BASIC_|ALL_)/.test(baseName)) {
        return;
      }
      const key = baseName.toLowerCase();
      if (items.has(key)) return;

      const compat = inferCompatibility(cleaned, category);
      items.set(key, {
        name: cleaned,
        category: category || "New Release APIs",
        parameters: "See example",
        returns: "Promise / JSON",
        description: String(description || "").replace(/`/g, "").replace(/\*\*/g, "").trim() || `Exported by go-seek (${category}).`,
        example: buildMethodExample(cleaned, category),
        ...compat,
      });
    };

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (line.trim().startsWith("```")) {
        inCodeBlock = !inCodeBlock;
        continue;
      }
      if (inCodeBlock) continue;

      const hMatch = line.match(/^#{2,3}\s+(?:\d+(?:\.\d+)?\.\s*)?(.+?)\s*$/);
      if (hMatch) {
        const headingText = hMatch[1].replace(/`/g, "").trim();
        const methodHeading = headingText.match(/^([a-zA-Z_$][\w$]*\([^)]*\))/);
        if (methodHeading) {
          let desc = "";
          for (let j = i + 1; j < Math.min(i + 4, lines.length); j += 1) {
            const nextLine = lines[j].trim();
            if (!nextLine || nextLine.startsWith("#") || nextLine.startsWith("```")) continue;
            desc = nextLine;
            break;
          }
          addIfNew(methodHeading[1], currentCategory, desc);
        } else if (!/table of contents|license|installation|troubleshooting/i.test(headingText)) {
          currentCategory = headingText;
        }
        continue;
      }

      if (line.trim().startsWith("|") && !/^\|\s*[-:]+/.test(line.trim())) {
        const cells = line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        if (cells.length >= 2) {
          const first = cells[0];
          const second = cells[1];
          if (/^(method|area|parameter|option|api|platform|field|property)$/i.test(first.replace(/\*/g, ""))) continue;
          if (/`?[a-zA-Z_$][\w$]*\([^)]*\)`?/.test(first)) {
            addIfNew(first, currentCategory, second);
          } else if (/`[a-zA-Z_$][\w$]*`/.test(second)) {
            const area = first.replace(/\*\*/g, "").trim();
            [...second.matchAll(/`([^`]+)`/g)].forEach((m) => {
              const fn = m[1];
              addIfNew(fn.includes("(") ? fn : `${fn}()`, area || currentCategory, `${area} API exported by go-seek.`);
            });
          }
        }
      }
    }
  }

  return Array.from(items.values());
}

/**
 * Extracts release highlights ("What's New" get-go) from CHANGELOG.md.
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
 * Fetches live package metadata from npm registry + GitHub (`package.json`, `docs/API.md`,
 * `docs/USER_MANUAL.md`, `README.md`, `CHANGELOG.md`) and merges with the verified v1.0.0 catalog.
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
  const [npmMeta, ghPkg, rawApi, rawManual, rawReadme, rawChangelog, localFallbackManual] = await Promise.all([
    fetchJsonSafe(GO_SEEK_SOURCES.npmRegistryUrl),
    fetchJsonSafe(`${GO_SEEK_SOURCES.rawBaseUrl}/package.json`),
    fetchTextSafe(`${GO_SEEK_SOURCES.rawBaseUrl}/docs/API.md`),
    fetchTextSafe(`${GO_SEEK_SOURCES.rawBaseUrl}/docs/USER_MANUAL.md`),
    fetchTextSafe(`${GO_SEEK_SOURCES.rawBaseUrl}/README.md`),
    fetchTextSafe(`${GO_SEEK_SOURCES.rawBaseUrl}/CHANGELOG.md`),
    fetchTextSafe(`${baseUrl}Go-Seek-User-Manual.md`),
  ]);

  const npmVersion = npmMeta?.["dist-tags"]?.latest || "";
  const ghVersion = ghPkg?.version || "1.0.0";
  const useGhAsLatest = !npmVersion || compareSemver(ghVersion, npmVersion) >= 0;
  const latestVersion = useGhAsLatest ? ghVersion : npmVersion;
  const latestPkg = useGhAsLatest ? (ghPkg || {}) : (npmMeta?.versions?.[npmVersion] || {});
  const publishedAt = npmMeta?.time?.[latestVersion] || npmMeta?.time?.[npmVersion] || npmMeta?.time?.modified || null;
  const versionSet = new Set([...(Object.keys(npmMeta?.versions || {})), ghVersion].filter(Boolean));
  const allVersions = Array.from(versionSet).sort((a, b) => compareSemver(b, a));

  const primaryMarkdown = rawManual || rawReadme || localFallbackManual || "";
  const combinedLiveDocs = [rawApi, rawManual, rawReadme].filter(Boolean).join("\n\n");

  const parameters = buildVerifiedParameters(combinedLiveDocs);
  const changelogReleases = parseChangelogReleases(rawChangelog || "");

  const latestRelease =
    changelogReleases.find((r) => r.version === latestVersion) ||
    (latestVersion === "1.0.0"
      ? {
          version: "1.0.0",
          summary: "v1.0.0 (black-cat) — Zero-dependency native OS collectors, full Network/DNS/Connectivity/Firewall diagnostics, opt-in elevated snapshots, and browser adapter.",
          highlights: [
            "Zero runtime dependencies — pure Node.js built-ins + native OS interfaces (/proc, /sys, PowerShell/WMI, sysctl)",
            "Full Network & DNS diagnostics (getBasicNetworkInfo, getIpAddresses, lookupDns, getDnsRecords, checkTcp/Port/Http/Https, getAdvancedNetworkInfo)",
            "Opt-in elevated snapshots (getElevatedSnapshot, ELEVATED_SECTIONS, clearElevatedCache)",
            "Dual-target exports: Node.js/Electron (`go-seek`) + Browser adapter (`go-seek/browser`)",
            "Bundled TypeScript definitions (`types/index.d.ts`, `types/browser.d.ts`)",
          ],
        }
      : changelogReleases[0] || {
          version: latestVersion,
          summary: latestPkg.description || "Latest release of go-seek.",
          highlights: [],
        });

  const depCount = Object.keys(latestPkg.dependencies || {}).length;
  const sourceLabel = rawApi || rawManual
    ? "Verified v1.0.0 + Live GitHub & npm"
    : npmMeta
      ? "Verified v1.0.0 + Live npm Registry"
      : "Verified v1.0.0 Offline Catalog";

  const data = {
    meta: {
      packageName: latestPkg.name || npmMeta?.name || GO_SEEK_SOURCES.packageName,
      version: latestVersion,
      npmPublishedVersion: npmVersion || null,
      codename: latestPkg.versionName || "black-cat",
      description:
        latestPkg.description ||
        npmMeta?.description ||
        "Cross-platform operating-system and hardware information utilities for Node.js, Electron, and browsers.",
      license: latestPkg.license || npmMeta?.license || "MIT",
      nodeRequirement: latestPkg.engines?.node || ">=20",
      runtimeDependencies: depCount,
      unpackedSizeBytes: npmMeta?.versions?.[npmVersion]?.dist?.unpackedSize || null,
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
    rawManualMarkdown: primaryMarkdown,
  };

  if (typeof window !== "undefined") {
    try {
      window.sessionStorage?.setItem(CACHE_KEY, JSON.stringify({ fetchedAt: Date.now(), data }));
    } catch (_) {}
  }

  return data;
}
