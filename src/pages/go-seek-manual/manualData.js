/**
 * Live package metadata fetcher, verified v1.2.0 API catalog, and Markdown scraper
 * for the `go-seek` npm package.
 *
 * - Baseline API signatures, parameters, return types, Browser (FE) compatibility,
 *   and OS Support (Node.js) are verified directly against `go-seek` v1.2.0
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

const CACHE_KEY = "goseek.npm.live.v8";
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
 * Verified canonical API & parameter catalog for `go-seek` v1.2.0 (`black-cat`).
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
    description: "Collects `{ layout, filesystems }` — physical storage devices and all local mounted `/dev/` filesystems (Linux `/proc/mounts`, macOS `df -kP`, Windows logical disks).",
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
  {
    name: "getBatteryInfo()",
    category: "Host Hardware & System",
    parameters: "None",
    returns: "Promise<BatteryInfo>",
    description: "Collects cross-platform battery and AC power status (charge percent, charging state, cycle count, health percent) via Linux `/sys/class/power_supply`, macOS `pmset`, or Windows `Win32_Battery`.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getEnvironmentInfo()",
    category: "Host Hardware & System",
    parameters: "None",
    returns: "Promise<EnvironmentInfo>",
    description: "Detects containers (Docker, Kubernetes, Podman, LXC, containerd), WSL 1/2, VM hypervisors, CI providers, privilege elevation, shell, timezone, and locale.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getProcesses()",
    category: "Host Hardware & System",
    parameters: "None",
    returns: "Promise<ProcessEntry[]>",
    description: "Lists running host processes (`pid`, `ppid`, `cpuPercent`, `memPercent`, `memoryBytes`, `state`, `user`, `name`) on Linux, macOS, and Windows.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getTopProcesses(options?)",
    category: "Host Hardware & System",
    parameters: "{ sortBy?: 'cpu' | 'memory', limit?: number }",
    returns: "Promise<ProcessEntry[]>",
    description: "Returns top running processes sorted by CPU or memory usage with strict input validation and limit control.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },

  // 3. Snapshots & Elevated Diagnostics
  {
    name: "getSnapshot(options?)",
    category: "Snapshots & Elevated",
    parameters: "{ sections?: string[], redact?: boolean | RedactOptions }",
    returns: "Promise<GoSeekSnapshot>",
    description: "Collects requested sections concurrently (including optional `software`, `battery`, `environment`, `processes`) with `{ available, data }` envelopes and optional privacy redaction (in browser: returns system, cpu, and memory hints).",
    ...FE_LIMITED,
    osSupport: OS_ALL,
  },
  {
    name: "redactSnapshot(value, options?)",
    category: "Snapshots & Elevated",
    parameters: "value: T, { replacement?, hash?, fields?, redactIps?, redactMacs?, redactSerials?, redactHostnames?, redactUsers? }",
    returns: "T",
    description: "Pure-JS deep redaction helper (Node, Electron, and Browser) that masks or deterministically hashes (`hash: true`) IPs, MACs, serials, hostnames, usernames, and custom fields safely.",
    ...FE_YES,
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
    parameters: "{ interval?: number = 2000 (min 500 ms), thresholds?: { cpu?, memory?, temperature? }, alertCooldownMs?: number }",
    returns: "GoSeekMonitor (EventEmitter)",
    description: "Starts periodic metrics polling and returns a monitor emitting `started`, `metrics`, `alert`, `error`, and `stopped` events with optional cooldown-protected threshold alerts.",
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
    parameters: "{ interval?: number = 2000 (min 500 ms), thresholds?: { cpu?, memory?, temperature? }, alertCooldownMs?: number }",
    returns: "GoSeekMonitor (EventEmitter)",
    description: "Creates a standalone function-based EventEmitter monitor (`start()`, `stop()`, `dispose()`, `running`) with optional threshold alerts (`cpu`, `memory`, `temperature`).",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "GoSeekMonitor(options?)",
    category: "Live Metrics & Monitoring",
    parameters: "{ interval?: number = 2000 (min 500 ms), thresholds?: { cpu?, memory?, temperature? }, alertCooldownMs?: number }",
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
    description: "Queries DNS resource records (A, AAAA, MX, TXT, NS, CNAME, SOA, SRV) with per-type availability envelopes.",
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
    name: "measureTcpLatency(options)",
    category: "Connectivity & Public Network",
    parameters: "{ host: string, port: number, count?: number, timeout?: number, intervalMs?: number }",
    returns: "Promise<TcpLatencyResult>",
    description: "Runs repeated TCP probes and computes `minMs`, `maxMs`, `avgMs`, `jitterMs`, `lossPercent`, and per-sample outcomes.",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getTlsCertificate(options)",
    category: "Connectivity & Public Network",
    parameters: "{ host: string, port?: number, servername?: string, timeout?: number, rejectUnauthorized?: boolean }",
    returns: "Promise<TlsCertificateResult>",
    description: "Inspects a remote TLS/SSL peer certificate via `node:tls` (subject, issuer, SANs, validity dates, `daysRemaining`, `expired`, protocol, cipher, fingerprint256).",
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
    description: "Aggregates gateway, routes, DNS config, Wi-Fi, link speeds, adapters, stats, connections, listening ports, `proxy`, and `vpn` in `basic` mode — plus `firewall` rules in `advanced` mode.",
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
    description: "Collects active Wi-Fi connection status, interface, SSID, signal strength, and link speed (Mbps) when available on the host.",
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
    name: "getProxyConfig()",
    category: "Advanced Network",
    parameters: "None",
    returns: "Promise<ProxyConfig>",
    description: "Reads system/environment HTTP, HTTPS, SOCKS, and `NO_PROXY` configuration (env vars, macOS `scutil --proxy`, Windows registry).",
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "getVpnInterfaces()",
    category: "Advanced Network",
    parameters: "None",
    returns: "Promise<VpnInfo>",
    description: "Detects active VPN/tunnel interfaces (e.g., `tun`, `tap`, `wg`, `utun`, `ppp`, `tailscale`, `zt`) and their assigned IP addresses.",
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
    description: "Creates a browser-safe client from `go-seek/browser` exposing `getCapabilities`, `getSnapshot({ redact })`, `getSystemInfo`, `getCpuInfo`, `getMetrics`, `redactSnapshot`, and `dispose` using standard Web APIs.",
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
    description: "Structured error constructor (`INVALID_INPUT`, `PERMISSION_DENIED`, `UNSUPPORTED_PLATFORM`, `ELEVATED_COLLECTION_FAILED`, `PUBLIC_NETWORK_ERROR`).",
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

  // 10. CLI (npx go-seek)
  {
    name: "go-seek snapshot",
    category: "CLI (npx go-seek)",
    parameters: "--sections <list>, --redact, --json",
    returns: "JSON stdout · exit 0 | 1",
    description: "CLI command that collects requested host snapshot sections with optional privacy redaction (`npx go-seek snapshot`).",
    example: `# Collect selected host snapshot sections
npx go-seek snapshot --sections system,cpu,memory,network --redact

# Or with global install:
npm install -g go-seek
go-seek snapshot --sections system,battery --json

# Exit codes: 0 on success, 1 on error`,
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "go-seek metrics",
    category: "CLI (npx go-seek)",
    parameters: "--watch, --interval <ms>, --redact, --json",
    returns: "JSON / NDJSON stdout · exit 0 | 1",
    description: "CLI command that prints live CPU, memory, temp, disk I/O, and network metrics, or streams continuously with `--watch` (min `500` ms interval).",
    example: `# One-shot metrics snapshot
npx go-seek metrics

# Continuous newline-delimited JSON stream every 1 second
npx go-seek metrics --watch --interval 1000 --redact

# Exit codes: 0 on success/SIGINT/SIGTERM, 1 on invalid options or error`,
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "go-seek network",
    category: "CLI (npx go-seek)",
    parameters: "--mode basic | advanced, --redact, --json",
    returns: "JSON stdout · exit 0 | 1",
    description: "CLI command that collects advanced network diagnostics (gateway, routes, DNS, Wi-Fi, proxy, VPN, plus firewall in `advanced` mode). Invalid `--mode` exits `1`.",
    example: `# Basic advanced network diagnostics
npx go-seek network --mode basic

# Include firewall inspection (best-effort) with redacted identifiers
npx go-seek network --mode advanced --redact

# Exit codes: 0 on success, 1 on invalid --mode or error`,
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "go-seek battery",
    category: "CLI (npx go-seek)",
    parameters: "--redact, --json",
    returns: "JSON stdout · exit 0 | 1",
    description: "CLI command that reports cross-platform battery and AC power status (charge %, charging state, cycle count, health %).",
    example: `# Inspect battery and AC adapter status
npx go-seek battery
npx go-seek battery --redact --json

# Exit codes: 0 on success, 1 on error`,
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "go-seek env",
    category: "CLI (npx go-seek)",
    parameters: "--redact, --json",
    returns: "JSON stdout · exit 0 | 1",
    description: "CLI command that detects container runtimes, WSL 1/2, VM/hypervisor, CI provider, privilege elevation, shell, timezone, and locale.",
    example: `# Detect runtime environment
npx go-seek env
npx go-seek env --redact --json

# Exit codes: 0 on success, 1 on error`,
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "go-seek processes",
    category: "CLI (npx go-seek)",
    parameters: "--sort cpu | memory, --limit <n>, --redact, --json",
    returns: "JSON stdout · exit 0 | 1",
    description: "CLI command that lists top running processes sorted by CPU or memory usage. Invalid `--sort` or `--limit` exits `1`.",
    example: `# Top 10 CPU consumers (default)
npx go-seek processes

# Top 5 memory consumers with usernames redacted
npx go-seek processes --sort memory --limit 5 --redact

# Exit codes: 0 on success, 1 on invalid --sort/--limit or error`,
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "go-seek tls <host>",
    category: "CLI (npx go-seek)",
    parameters: "--port <n>, --timeout <ms>, --redact, --json",
    returns: "JSON stdout · exit 0 | 1",
    description: "CLI command that inspects a remote TLS/SSL peer certificate (supports hostnames and IPv4/IPv6 literals; default port `443`, timeout `5000` ms).",
    example: `# Inspect HTTPS certificate on default port 443
npx go-seek tls example.com

# Inspect custom port / IP literal with timeout
npx go-seek tls example.com --port 8443 --timeout 5000
npx go-seek tls 127.0.0.1 --port 8443 --redact

# Exit codes: 0 on success, 1 on missing host, timeout, or TLS error`,
    ...FE_BACKEND_ONLY,
    osSupport: OS_ALL,
  },
  {
    name: "go-seek check <target>",
    category: "CLI (npx go-seek)",
    parameters: "--timeout <ms>, --redact, --json",
    returns: "JSON stdout · exit 0 (reachable) | 1",
    description: "CLI command that checks reachability for an HTTP(S) URL, `host:port`, or bracketed `[ipv6]:port` target (supports `--redact`).",
    example: `# HTTP / HTTPS check
npx go-seek check https://example.com --timeout 5000

# TCP port check (IPv4/hostname and bracketed IPv6)
npx go-seek check 127.0.0.1:5432 --redact
npx go-seek check [::1]:8080 --timeout 2000

# Exit codes: 0 if reachable, 1 if unreachable, invalid target, or error`,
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
  const browserFullFns = new Set(["dispose", "redactSnapshot"]);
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
    return `import { ${fnName} } from "go-seek";

const goSeek = ${fnName}();
const caps = await goSeek.getCapabilities();
console.log(caps);
// Output (Node.js / Electron):
// {
//   runtime: "node",             // "node" | "electron" (or "browser" in FE bundlers)
//   platform: "linux",           // "win32" | "linux" | "darwin"
//   architecture: "x64",         // "x64" | "arm64" | ...
//   sections: ["system", "cpu", "memory", "motherboard", "bios", "gpu", "disks", "network", "usb", "pci"],
//   optionalSections: ["software", "battery", "environment", "processes"],
//   metrics: ["cpu", "memory", "cpuFrequency", "cpuTemperature", "diskIO", "network"],
//   elevatedSnapshot: true,      // boolean
//   notes: string[]
// }
goSeek.dispose();`;
  }
  if (fnName === "getCapabilities") {
    return `import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const caps = await goSeek.getCapabilities();
console.log(caps);
// Output (Node.js / Electron):
// {
//   runtime: "node",             // "node" | "electron"
//   platform: "linux",           // "win32" | "linux" | "darwin"
//   architecture: "x64",         // process.arch
//   sections: ["system", "cpu", "memory", "motherboard", "bios", "gpu", "disks", "network", "usb", "pci"],
//   optionalSections: ["software", "battery", "environment", "processes"],
//   metrics: ["cpu", "memory", "cpuFrequency", "cpuTemperature", "diskIO", "network"],
//   elevatedSnapshot: true,      // boolean
//   notes: string[]
// }
// Output (Browser via go-seek/browser):
// {
//   runtime: "browser",
//   sections: ["system", "cpu"],
//   unsupported: ["motherboard", "bios", "gpuInventory", "diskInventory", "usb", "pci"],
//   hints: { userAgentData: boolean, deviceMemory: boolean, hardwareConcurrency: boolean }
// }
goSeek.dispose();`;
  }
  if (fnName === "createBrowserGoSeek" || fnName === "BrowserGoSeek" || cat.includes("browser")) {
    const entry = fnName === "BrowserGoSeek" ? "BrowserGoSeek" : "createBrowserGoSeek";
    return `import { ${entry} } from "go-seek/browser";

const browserSeek = ${entry}();
const snap = await browserSeek.getSnapshot();
console.log(snap);
// Output:
// {
//   system: {
//     available: true,
//     data: {
//       platform: "Windows",     // string | null
//       userAgent: "Mozilla/5.0 ..." // string | null
//     }
//   },
//   cpu: {
//     available: true,
//     data: { logicalCores: 8 }  // number | null
//   },
//   memory: {
//     available: true,           // false if navigator.deviceMemory unsupported
//     data: { approximateDeviceMemoryGB: 8 } // number | null
//   },
//   metadata: { runtime: "browser", collectedAt: "2026-01-01T00:00:00.000Z" }
// }
browserSeek.dispose();`;
  }
  if (fnName === "getSystemInfo") {
    return `import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const data = await goSeek.getSystemInfo();
console.log(data);
// Output (Node.js / Electron):
// {
//   platform: "linux",           // "win32" | "linux" | "darwin"
//   distro: "Ubuntu 24.04 LTS",  // OS distro / name
//   release: "24.04",            // OS release version
//   codename: "noble",           // distro codename (empty string if unavailable)
//   kernel: "6.8.0-generic",     // kernel release
//   arch: "x64",                 // CPU architecture
//   hostname: "workstation",     // machine hostname
//   fqdn: "workstation",         // fully qualified domain name
//   build: "#40-Ubuntu SMP ...", // OS build string
//   uptime: 18423.5              // uptime in seconds
// }
// Output (Browser via go-seek/browser):
// { platform: string | null, userAgent: string | null }
goSeek.dispose();`;
  }
  if (fnName === "getCpuInfo") {
    return `import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const data = await goSeek.getCpuInfo();
console.log(data);
// Output (Node.js / Electron):
// {
//   manufacturer: "GenuineIntel", // vendor_id / manufacturer
//   brand: "Intel(R) Core(TM) i7-12700H", // CPU model name
//   speed: 2.3,                   // base clock in GHz
//   speedMin: 2.3,                // min clock in GHz
//   speedMax: 2.3,                // max clock in GHz
//   cores: 16,                    // logical core count
//   physicalCores: 14,            // physical core count
//   processors: 1                 // physical CPU socket count
// }
// Output (Browser via go-seek/browser):
// { logicalCores: number | null }
goSeek.dispose();`;
  }
  if (fnName === "getMemoryInfo") {
    return `import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const data = await goSeek.getMemoryInfo();
console.log(data);
// Output (all values in bytes):
// {
//   total: 17179869184,          // total physical RAM
//   free: 6442450944,            // free RAM
//   used: 10737418240,           // total - free
//   active: 8589934592,          // active memory in use
//   available: 8589934592,       // memory available for new apps
//   buffcache: 2147483648,       // buffers + cached
//   buffers: 536870912,          // kernel buffers
//   cached: 1610612736,          // page cache
//   swaptotal: 2147483648,       // total swap space
//   swapused: 0,                 // used swap space
//   swapfree: 2147483648         // free swap space
// }
goSeek.dispose();`;
  }
  if (fnName === "getMotherboardInfo") {
    return `import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const data = await goSeek.getMotherboardInfo();
console.log(data);
// Output:
// {
//   manufacturer: "Dell Inc.",   // board vendor
//   model: "0X1234",             // board name / product
//   version: "A00",              // board version
//   serial: "CN1234567890",      // serial (may be empty without elevation)
//   assetTag: ""                 // asset tag (may be empty)
// }
goSeek.dispose();`;
  }
  if (fnName === "getBiosInfo") {
    return `import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const data = await goSeek.getBiosInfo();
console.log(data);
// Output:
// {
//   vendor: "American Megatrends Inc.", // BIOS/UEFI vendor
//   version: "1.14.0",                  // firmware version
//   releaseDate: "05/12/2025",          // release date string
//   revision: "5.24",                   // firmware revision
//   serial: ""                          // serial (may be empty without elevation)
// }
goSeek.dispose();`;
  }
  if (fnName === "getGpuInfo") {
    return `import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const data = await goSeek.getGpuInfo();
console.log(data);
// Output:
// {
//   controllers: [
//     {
//       vendor: "NVIDIA Corporation", // GPU vendor
//       model: "RTX 4060",            // GPU model / device ID
//       bus: "01:00.0",               // PCI bus address
//       vram: null,                   // VRAM in MB (or null if unavailable)
//       vramDynamic: false            // boolean
//     }
//   ],
//   displays: []                      // attached display descriptors (OS-dependent)
// }
goSeek.dispose();`;
  }
  if (fnName === "getDiskInfo") {
    return `import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const data = await goSeek.getDiskInfo();
console.log(data);
// Output:
// {
//   layout: [
//     {
//       device: "/dev/nvme0n1",  // device path
//       name: "Samsung SSD 980", // disk model
//       serialNum: "S649...",    // serial number
//       size: 512110190592,      // size in bytes
//       interfaceType: "nvme",   // "nvme" | "sata" | "usb" | ...
//       type: "disk"             // "disk" | "SSD" | "HDD"
//     }
//   ],
//   filesystems: [
//     {
//       fs: "/",                 // filesystem source
//       mount: "/",              // mount point
//       type: "",                // filesystem type (when exposed)
//       size: 500000000000,      // total bytes
//       used: 180000000000,      // used bytes
//       available: 320000000000, // free bytes available
//       use: 36,                 // usage percentage (0-100)
//       rw: true                 // read-write flag
//     }
//   ]
// }
goSeek.dispose();`;
  }
  if (fnName === "getNetworkInfo") {
    return `import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const data = await goSeek.getNetworkInfo();
console.log(data);
// Output (Array of interfaces):
// [
//   {
//     iface: "eth0",             // interface name
//     ifaceName: "eth0",         // display name
//     ip4: "192.168.1.42",       // IPv4 address (empty string if none)
//     ip4subnet: "255.255.255.0",// IPv4 netmask
//     ip6: "fe80::1",            // IPv6 address (empty string if none)
//     ip6subnet: "ffff:ffff:ffff:ffff::",
//     mac: "aa:bb:cc:dd:ee:ff",  // MAC address
//     internal: false,           // true for loopback
//     operstate: "up",           // "up" | "unknown"
//     virtual: false,            // boolean
//     type: ""                   // interface type
//   }
// ]
goSeek.dispose();`;
  }
  if (fnName === "getUsbDevices") {
    return `import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const data = await goSeek.getUsbDevices();
console.log(data);
// Output (Array of USB devices; fields vary slightly by OS tool):
// [
//   {
//     bus: 1,                    // USB bus number (from lsusb)
//     deviceId: 4,               // USB device number
//     id: "046d:c52b",           // vendorId:productId
//     name: "Logitech Unifying Receiver",
//     manufacturer: "Logitech"   // present when read from sysfs
//   }
// ]
goSeek.dispose();`;
  }
  if (fnName === "getPciDevices") {
    return `import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const data = await goSeek.getPciDevices();
console.log(data);
// Output (Array of PCI/PCIe devices):
// [
//   {
//     bus: "00:02.0",            // PCI bus slot address
//     type: "VGA compatible controller", // device class or hex class ID
//     vendor: "Intel Corporation",       // vendor name or hex vendor ID
//     model: "Alder Lake-P GT2"          // model name (or deviceId from sysfs)
//   }
// ]
goSeek.dispose();`;
  }
  if (fnName === "getInstalledSoftware") {
    return `import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const data = await goSeek.getInstalledSoftware();
console.log(data);
// Output (Array of installed packages; best-effort per OS):
// [
//   {
//     name: "curl",              // package / app name
//     version: "8.5.0-2ubuntu10",// installed version string
//     arch: "amd64"              // package architecture
//   }
// ]
goSeek.dispose();`;
  }
  if (fnName === "getSnapshot") {
    return `import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const snap = await goSeek.getSnapshot({
  sections: ["system", "cpu", "memory", "disks", "network"],
});
if (snap.cpu?.available) console.log(snap.cpu.data);
// Output:
// {
//   system:  { available: true,  data: { platform, distro, release, kernel, arch, hostname, uptime, ... } },
//   cpu:     { available: true,  data: { manufacturer, brand, speed, cores, physicalCores, processors, ... } },
//   memory:  { available: true,  data: { total, free, used, active, available, swaptotal, swapfree, ... } },
//   disks:   { available: true,  data: { layout: [...], filesystems: [...] } },
//   network: { available: false, error: "..." }, // when a section fails
//   metadata: {
//     collectedAt: "2026-01-01T00:00:00.000Z",
//     runtime: "node",           // "node" | "electron" | "browser"
//     platform: "linux",
//     architecture: "x64"
//   }
// }
goSeek.dispose();`;
  }
  if (fnName === "getElevatedSnapshot" || fnName === "ELEVATED_SECTIONS") {
    return `import { createGoSeek, ELEVATED_SECTIONS } from "go-seek";
// ELEVATED_SECTIONS = [
//   "system", "bios", "motherboard", "cpu", "memory",
//   "gpu", "disks", "usb", "pci", "thermal"
// ]

const goSeek = createGoSeek();
const snap = await goSeek.getElevatedSnapshot({
  sections: [...ELEVATED_SECTIONS],
  reason: "Collect full SMBIOS and hardware diagnostics",
  confirm: async () => true,
  timeout: 120000,
  cache: true,
});
console.log(snap);
// Output (each requested section wrapped in { available, data } or { available: false, error }):
// {
//   system:      { available: true, data: { ... } },
//   bios:        { available: true, data: { ... } },
//   motherboard: { available: true, data: { ... } },
//   cpu:         { available: true, data: { ... } },
//   memory:      { available: true, data: { ... } },
//   gpu:         { available: true, data: { ... } },
//   disks:       { available: true, data: { ... } },
//   usb:         { available: true, data: { ... } },
//   pci:         { available: true, data: { ... } },
//   thermal:     { available: true, data: { ... } },
//   metadata: {
//     collectedAt: "2026-01-01T00:00:00.000Z",
//     runtime: "node",
//     platform: "linux",
//     architecture: "x64",
//     elevated: true
//   }
// }
goSeek.dispose();`;
  }
  if (fnName === "clearElevatedCache") {
    return `import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
goSeek.clearElevatedCache();
// Returns: undefined (void)
// Side effect: clears in-memory cached results from getElevatedSnapshot().
goSeek.dispose();`;
  }
  if (fnName === "getMetrics") {
    return `import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const metrics = await goSeek.getMetrics();
console.log(metrics);
// Output (each metric wrapped in { available, data } or { available: false, error }):
// {
//   cpu:            { available: true, data: { avgLoad: 0.42, currentLoad: 18.5, cpus: [{ load: 12.1 }] } },
//   memory:         { available: true, data: { total, free, used, active, available, swaptotal, swapfree } },
//   cpuFrequency:   { available: true, data: { min: 1.8, max: 3.4, avg: 2.6, cores: [2.4, 2.8] } },
//   cpuTemperature: { available: true, data: { main: 54.0, cores: [54.0, 52.0], max: 54.0 } },
//   diskIO:         { available: true, data: { rIO: 12450, wIO: 8320, tIO: 20770, rIO_sec: 12.5, wIO_sec: 4.2 } },
//   network:        { available: true, data: [{ iface: "eth0", rx_bytes: 981234, tx_bytes: 412908, rx_sec: 2048, tx_sec: 512 }] },
//   metadata:       { collectedAt: "2026-01-01T00:00:00.000Z" }
// }
goSeek.dispose();`;
  }
  if (fnName === "startMonitoring") {
    return `import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const monitor = goSeek.startMonitoring({
  interval: 2000, // min 500 ms
  thresholds: { cpu: 85, memory: 90, temperature: 80 },
  alertCooldownMs: 30000,
});
// monitor: GoSeekMonitor (EventEmitter) { running: true, start(), stop(), dispose() }

monitor.on("started", ({ interval }) => console.log("Started:", interval));
monitor.on("metrics", (sample) => console.log(sample));
monitor.on("alert", (alert) => console.warn(alert));
// "alert" payload: { metric: "cpu" | "memory" | "temperature", value: 91.2, threshold: 85, timestamp: "..." }
monitor.on("error", (err) => console.error(err));

// Later:
monitor.stop();
goSeek.dispose();`;
  }
  if (fnName === "createGoSeekMonitor" || fnName === "GoSeekMonitor") {
    return `import { ${fnName} } from "go-seek";

const monitor = ${fnName}({
  interval: 2000, // min 500 ms
  thresholds: { cpu: 85, memory: 90, temperature: 80 },
  alertCooldownMs: 30000,
});
// Returns GoSeekMonitor (EventEmitter) { running: boolean, start(), stop(), dispose() }

monitor.on("started", ({ interval }) => console.log("Started:", interval));
monitor.on("metrics", (sample) => console.log(sample));
monitor.on("alert", (alert) => console.warn(alert));
// alert: { metric: "cpu" | "memory" | "temperature", value, threshold, timestamp }
monitor.on("stopped", () => console.log("Monitor stopped"));

monitor.start();
// Later:
monitor.stop();
monitor.dispose();`;
  }
  if (fnName === "stopMonitoring" || fnName === "dispose") {
    return `import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
goSeek.startMonitoring({ interval: 2000 });
// Stop active monitors & release resources:
goSeek.stopMonitoring(); // returns undefined (void)
goSeek.dispose();        // returns undefined (void); clears elevated cache & prevents further calls`;
  }
  if (fnName === "DNS_RECORD_TYPES") {
    return `import { getDnsRecords, DNS_RECORD_TYPES } from "go-seek";

console.log("Supported types:", DNS_RECORD_TYPES);
// Output:
// ["A", "AAAA", "MX", "TXT", "NS", "CNAME", "SOA", "SRV"]

const res = await getDnsRecords("example.com", { types: DNS_RECORD_TYPES });
console.log(res.records);
// res: { hostname: "example.com", records: { A: { available, data }, AAAA, MX, TXT, NS, CNAME, SOA, SRV }, metadata: { collectedAt } }`;
  }
  if (fnName === "BASIC_ADVANCED_NETWORK_SECTIONS" || fnName === "ALL_ADVANCED_NETWORK_SECTIONS") {
    const listComment = fnName === "ALL_ADVANCED_NETWORK_SECTIONS"
      ? `["gateway", "routes", "dnsConfig", "wifi", "linkSpeeds", "adapters", "stats", "connections", "listeningPorts", "proxy", "vpn", "firewall"]`
      : `["gateway", "routes", "dnsConfig", "wifi", "linkSpeeds", "adapters", "stats", "connections", "listeningPorts", "proxy", "vpn"]`;
    return `import { getAdvancedNetworkInfo, ${fnName} } from "go-seek";

console.log(${fnName});
// Output:
// ${listComment}

const report = await getAdvancedNetworkInfo({
  sections: ${fnName},
});
console.log(report);
// report: each selected section as { available: true, data } or { available: false, error }, plus metadata`;
  }
  if (fnName === "lookupDns") {
    return `import { lookupDns } from "go-seek";

const result = await lookupDns("example.com", { family: 0, all: true });
console.log(result);
// Output:
// {
//   hostname: "example.com",
//   addresses: [
//     { address: "93.184.216.34", family: "IPv4" },
//     { address: "2606:2800:220:1:248:1893:25c8:1946", family: "IPv6" }
//   ]
// }`;
  }
  if (fnName === "getDnsRecords") {
    return `import { getDnsRecords } from "go-seek";

const res = await getDnsRecords("example.com", { types: ["A", "AAAA", "MX", "TXT"] });
console.log(res);
// Output:
// {
//   hostname: "example.com",
//   records: {
//     A:    { available: true,  data: ["93.184.216.34"] },
//     AAAA: { available: true,  data: ["2606:2800:220:1:248:1893:25c8:1946"] },
//     MX:   { available: true,  data: [{ exchange: "mail.example.com", priority: 10 }] },
//     TXT:  { available: false, error: "..." }
//   },
//   metadata: { collectedAt: "2026-01-01T00:00:00.000Z" }
// }`;
  }
  if (fnName === "reverseDnsLookup") {
    return `import { reverseDnsLookup } from "go-seek";

const ptr = await reverseDnsLookup("1.1.1.1");
console.log(ptr);
// Output:
// {
//   ip: "1.1.1.1",
//   family: "IPv4",              // "IPv4" | "IPv6"
//   hostnames: ["one.one.one.one"]
// }`;
  }
  if (fnName === "getIpAddresses") {
    return `import { getIpAddresses } from "go-seek";

const ips = getIpAddresses({ family: "all", includeInternal: false });
console.log(ips);
// Output:
// {
//   ipv4: [
//     {
//       interface: "eth0",
//       mac: "aa:bb:cc:dd:ee:ff",
//       address: "192.168.1.42",
//       family: "IPv4",
//       netmask: "255.255.255.0",
//       cidr: "192.168.1.42/24", // string | null
//       internal: false,
//       scopeid: null            // number | null
//     }
//   ],
//   ipv6: [ /* IpAddressEntry[] */ ],
//   all:  [ /* combined IPv4 + IPv6 entries */ ]
// }`;
  }
  if (fnName === "getBasicNetworkInfo") {
    return `import { getBasicNetworkInfo } from "go-seek";

const info = getBasicNetworkInfo();
console.log(info);
// Output (synchronous):
// {
//   hostname: "workstation",
//   os: { platform: "linux", type: "Linux", release: "6.8.0-generic", version: "#40-Ubuntu..." },
//   arch: "x64",
//   runtime: "node",             // "node" | "electron"
//   interfaces: [
//     {
//       name: "eth0",
//       mac: "aa:bb:cc:dd:ee:ff",
//       internal: false,
//       ipv4: [ /* IpAddressEntry[] */ ],
//       ipv6: [ /* IpAddressEntry[] */ ],
//       addresses: [ /* IpAddressEntry[] */ ]
//     }
//   ]
// }`;
  }
  if (fnName === "getDnsServers") {
    return `import { getDnsServers } from "go-seek";

const servers = getDnsServers();
console.log(servers);
// Output (synchronous string[]):
// ["1.1.1.1", "8.8.8.8"]`;
  }
  if (fnName === "checkTcpConnectivity") {
    return `import { checkTcpConnectivity } from "go-seek";

const res = await checkTcpConnectivity({ host: "1.1.1.1", port: 443, timeout: 3000 });
console.log(res);
// Output:
// {
//   host: "1.1.1.1",
//   port: 443,
//   protocol: "tcp",
//   connected: true,             // boolean
//   status: "reachable",         // "reachable" | "timeout" | "unreachable"
//   latencyMs: 14,               // number (ms)
//   timeoutMs: 3000,             // number (ms)
//   error: undefined             // string (present on failure)
// }`;
  }
  if (fnName === "checkPortAccessibility") {
    return `import { checkPortAccessibility } from "go-seek";

const res = await checkPortAccessibility("127.0.0.1", 5432, { timeout: 2000 });
console.log(res);
// Output:
// {
//   host: "127.0.0.1",
//   port: 5432,
//   accessible: true,            // boolean
//   status: "reachable",         // "reachable" | "timeout" | "unreachable"
//   latencyMs: 2,                // number (ms)
//   timeoutMs: 2000,             // number (ms)
//   error: undefined             // string (present on failure)
// }`;
  }
  if (fnName === "checkHttpConnectivity" || fnName === "checkHttpsConnectivity") {
    const scheme = fnName.includes("Https") ? "https" : "http";
    return `import { ${fnName} } from "go-seek";

const res = await ${fnName}({ url: "${scheme}://example.com", method: "GET", timeout: 4000 });
console.log(res);
// Output:
// {
//   url: "${scheme}://example.com",
//   protocol: "${scheme}",
//   connected: true,             // boolean
//   ok: true,                    // true for 2xx responses
//   status: "reachable",         // "reachable" | "timeout" | "unreachable"
//   statusCode: 200,             // number | null
//   statusText: "OK",            // string
//   latencyMs: 85,               // number (ms)
//   timeoutMs: 4000,             // number (ms)
//   error: undefined             // string (present on failure)
// }`;
  }
  if (fnName === "getPublicIp") {
    return `import { getPublicIp } from "go-seek";

const pub = await getPublicIp({ family: "IPv4", timeout: 4000 });
console.log(pub);
// Output:
// {
//   ipv4: { available: true, data: "203.0.113.10" } // omitted if family === "IPv6"
//   // ipv6: { available: true, data: "2001:db8::1" } // included for "IPv6" | "both"
// }`;
  }
  if (fnName === "getPublicNetworkInfo") {
    return `import { getPublicNetworkInfo } from "go-seek";

const net = await getPublicNetworkInfo({ includeIpv6: false, includeGeo: true, timeout: 5000 });
console.log(net);
// Output (each field wrapped in { available, data } or { available: false, error }):
// {
//   ipv4:        { available: true,  data: "203.0.113.10" },
//   ipv6:        { available: false, error: "IPv6 lookup skipped." },
//   geolocation: { available: true,  data: { ip, city, region, country, countryCode, postal, latitude, longitude, timezone } },
//   isp:         { available: true,  data: { name, organization, domain } },
//   asn:         { available: true,  data: { number, organization } },
//   country:     { available: true,  data: { name, code, continent, continentCode } },
//   metadata:    { collectedAt: "2026-01-01T00:00:00.000Z" }
// }`;
  }
  if (fnName === "getAdvancedNetworkInfo") {
    return `import { getAdvancedNetworkInfo } from "go-seek";

// mode: "basic" | "advanced"
const report = await getAdvancedNetworkInfo({ mode: "basic" });
console.log(report);
// Output (each section wrapped in { available, data } or { available: false, error }):
// {
//   gateway:        { available: true, data: { gateway, interface, metric } },
//   routes:         { available: true, data: [{ interface, destination, gateway, mask, metric, isDefault }] },
//   dnsConfig:      { available: true, data: { servers: string[], searchDomains: string[] } },
//   wifi:           { available: true, data: { connected, interface, ssid, signalStrength, linkSpeedMbps } },
//   linkSpeeds:     { available: true, data: [{ interface, type, status, linkSpeedMbps }] },
//   adapters:       { available: true, data: [{ interface, mac, manufacturer, deviceId, driver, linkSpeedMbps }] },
//   stats:          { available: true, data: [{ iface, rx_bytes, tx_bytes }] },
//   connections:    { available: true, data: [ /* active sockets */ ] },
//   listeningPorts: { available: true, data: [{ protocol, state, localAddress, localPort, remoteAddress, remotePort }] },
//   proxy:          { available: true, data: { enabled, httpProxy, httpsProxy, socksProxy, noProxy, source } },
//   vpn:            { available: true, data: { active, interfaces: [{ name, addresses, type }] } },
//   // firewall:    { available: true, data: { backend, raw | globalState & apps | rules } }, // included in mode: "advanced"
//   metadata: { mode: "basic", runtime: "node", platform: "linux", architecture: "x64", collectedAt: "..." }
// }`;
  }
  if (fnName === "getDefaultGateway") {
    return `import { getDefaultGateway } from "go-seek";

const data = await getDefaultGateway();
console.log(data);
// Output:
// {
//   gateway: "192.168.1.1",      // default gateway IP (or null)
//   interface: "eth0",           // egress interface name
//   metric: 100                  // route metric (when available)
// }`;
  }
  if (fnName === "getRoutingTable") {
    return `import { getRoutingTable } from "go-seek";

const data = await getRoutingTable();
console.log(data);
// Output (Array of route entries):
// [
//   {
//     interface: "eth0",         // interface name
//     destination: "0.0.0.0",    // destination network
//     gateway: "192.168.1.1",    // next-hop gateway IP
//     mask: "0.0.0.0",           // subnet mask
//     metric: 100,               // route metric
//     isDefault: true            // true for default route
//   }
// ]`;
  }
  if (fnName === "getDnsConfig") {
    return `import { getDnsConfig } from "go-seek";

const data = await getDnsConfig();
console.log(data);
// Output:
// {
//   servers: ["1.1.1.1", "8.8.8.8"], // configured DNS resolver IPs
//   searchDomains: ["local.lan"]     // DNS search domains
// }`;
  }
  if (fnName === "getWifiInfo") {
    return `import { getWifiInfo } from "go-seek";

const data = await getWifiInfo();
console.log(data);
// Output (OS-dependent; null fields when unavailable/disconnected):
// {
//   connected: true,             // boolean
//   interface: "wlan0",          // interface name | null
//   ssid: "Office-WiFi",         // connected network name | null
//   signalStrength: 82,          // % (Linux/Windows) or dBm (macOS) | null
//   linkSpeedMbps: 866           // link speed in Mbps | null
// }`;
  }
  if (fnName === "getLinkSpeeds") {
    return `import { getLinkSpeeds } from "go-seek";

const data = await getLinkSpeeds();
console.log(data);
// Output (Array of interface link speeds):
// [
//   {
//     interface: "eth0",         // interface name
//     type: "ethernet",          // "ethernet" | "wifi" | "loopback" | "unknown"
//     status: "up",              // "up" | "down" | "unknown"
//     linkSpeedMbps: 1000        // link speed in Mbps | null
//   }
// ]`;
  }
  if (fnName === "getNetworkAdapters") {
    return `import { getNetworkAdapters } from "go-seek";

const data = await getNetworkAdapters();
console.log(data);
// Output (Array of physical/virtual adapters; extra driver/status fields vary by OS):
// [
//   {
//     interface: "eth0",         // adapter/interface name
//     mac: "aa:bb:cc:dd:ee:ff",  // hardware MAC address
//     manufacturer: "0x8086",    // vendor ID or provider | null
//     deviceId: "0x15b7",        // PCI device ID (Linux)
//     driver: "e1000e",          // kernel/OS driver name | null
//     linkSpeedMbps: 1000        // link speed in Mbps | null (Linux)
//   }
// ]`;
  }
  if (fnName === "getActiveConnections") {
    return `import { getActiveConnections } from "go-seek";

const data = await getActiveConnections();
console.log(data);
// Output (Array of active sockets; OS-dependent):
// [
//   {
//     protocol: "tcp",           // "tcp" | "udp"
//     localAddress: "192.168.1.42",
//     localPort: 54321,
//     remoteAddress: "93.184.216.34",
//     remotePort: 443,
//     state: "ESTABLISHED"       // socket state
//   }
// ]`;
  }
  if (fnName === "getListeningPorts") {
    return `import { getListeningPorts } from "go-seek";

const data = await getListeningPorts();
console.log(data);
// Output (Array of locally bound listening ports):
// [
//   {
//     protocol: "tcp",           // "tcp" | "udp" | "tcp4" | ...
//     state: "LISTEN",           // socket state ("LISTEN" / "LISTENING")
//     localAddress: "0.0.0.0",   // bound IP address
//     localPort: 3000,           // listening port number | null
//     remoteAddress: "0.0.0.0",  // remote wildcard/address
//     remotePort: null           // remote port number | null
//   }
// ]`;
  }
  if (fnName === "getFirewallRules") {
    return `import { getFirewallRules } from "go-seek";

const data = await getFirewallRules();
console.log(data);
// Output (best-effort; shape varies by OS and may require elevated permissions):
// Linux:   { backend: "ufw" | "nftables" | "iptables", raw: "..." }
// macOS:   { backend: "socketfilterfw", globalState: "Firewall is enabled.", apps: "..." }
// Windows: { backend: "windows-firewall", rules: [{ name, direction, action, profile }] }`;
  }
  if (fnName === "getBatteryInfo") {
    return `import { getBatteryInfo } from "go-seek";

const data = await getBatteryInfo();
console.log(data);
// Output:
// {
//   hasBattery: true,
//   isCharging: false,
//   acConnected: false,
//   percent: 82,
//   status: "discharging",
//   cycleCount: 140,
//   healthPercent: 94.5,
//   batteries: [{ name: "BAT0", status: "discharging", isCharging: false, percent: 82, cycleCount: 140, maxCapacity: null, designCapacity: null, currentCapacity: null, healthPercent: 94.5, voltage: 11.4, manufacturer: "SMP", model: "L20M4" }]
// }`;
  }
  if (fnName === "getEnvironmentInfo") {
    return `import { getEnvironmentInfo } from "go-seek";

const data = await getEnvironmentInfo();
console.log(data);
// Output:
// {
//   isContainer: false,
//   containerRuntime: null,      // "docker" | "kubernetes" | "podman" | "lxc" | "containerd" | null
//   isWsl: false,
//   wslVersion: null,            // 1 | 2 | null
//   isVm: false,
//   hypervisor: null,            // "vmware" | "virtualbox" | "kvm" | "qemu" | "hyper-v" | ... | null
//   isCi: false,
//   ciProvider: null,
//   runtime: "node",             // "node" | "electron"
//   nodeVersion: "22.12.0",
//   platform: "linux",
//   arch: "x64",
//   isElevated: false,
//   shell: "/bin/bash",
//   timezone: "Asia/Kolkata",
//   locale: "en-IN",
//   user: "alice"
// }`;
  }
  if (fnName === "getProcesses") {
    return `import { getProcesses } from "go-seek";

const list = await getProcesses();
console.log(list.slice(0, 2));
// Output (Array<ProcessEntry>):
// [
//   {
//     pid: 1234,
//     ppid: 1,
//     cpuPercent: 12.5,
//     memPercent: 1.8,
//     memoryBytes: 157286400,
//     state: "S",
//     user: "alice",
//     name: "node"
//   }
// ]`;
  }
  if (fnName === "getTopProcesses") {
    return `import { getTopProcesses } from "go-seek";

const top = await getTopProcesses({ sortBy: "memory", limit: 5 });
console.log(top);
// Output (sorted Array<ProcessEntry>, capped at limit):
// [{ pid: 1234, ppid: 1, cpuPercent: 12.5, memPercent: 4.2, memoryBytes: 335544320, state: "S", user: "alice", name: "node" }]`;
  }
  if (fnName === "redactSnapshot") {
    return `import { createGoSeek, redactSnapshot } from "go-seek";

const goSeek = createGoSeek();
const raw = await goSeek.getSnapshot({ sections: ["system", "network"] });
const safe = redactSnapshot(raw, { hash: true });
console.log(safe);
// Works identically in Node.js, Electron, and Browser (go-seek/browser).
// Options: { replacement?: "[REDACTED]", hash?: boolean, fields?: string[], redactIps?, redactMacs?, redactSerials?, redactHostnames?, redactUsers? }
goSeek.dispose();`;
  }
  if (fnName === "measureTcpLatency") {
    return `import { measureTcpLatency } from "go-seek";

const result = await measureTcpLatency({ host: "1.1.1.1", port: 443, count: 4, timeout: 2000, intervalMs: 100 });
console.log(result);
// Output:
// {
//   host: "1.1.1.1",
//   port: 443,
//   count: 4,
//   succeeded: 4,
//   failed: 0,
//   lossPercent: 0,
//   minMs: 10.2,
//   maxMs: 14.8,
//   avgMs: 12.1,
//   jitterMs: 1.5,
//   samples: [ /* TcpConnectivityResult[] */ ]
// }`;
  }
  if (fnName === "getTlsCertificate") {
    return `import { getTlsCertificate } from "go-seek";

const cert = await getTlsCertificate({ host: "example.com", port: 443, timeout: 5000 });
console.log(cert);
// Output:
// {
//   host: "example.com",
//   port: 443,
//   subject: { CN: "example.com" },
//   issuer: { CN: "DigiCert Global G2 TLS RSA SHA256 2020 CA1" },
//   subjectAltNames: ["DNS:example.com", "DNS:www.example.com"],
//   validFrom: "2026-01-01T00:00:00.000Z",
//   validTo: "2027-01-01T00:00:00.000Z",
//   daysRemaining: 215,
//   expired: false,
//   authorized: true,
//   authorizationError: null,
//   protocol: "TLSv1.3",
//   cipher: "TLS_AES_256_GCM_SHA384",
//   fingerprint256: "AA:BB:...",
//   serialNumber: "0123..."
// }`;
  }
  if (fnName === "getProxyConfig") {
    return `import { getProxyConfig } from "go-seek";

const proxy = await getProxyConfig();
console.log(proxy);
// Output:
// {
//   enabled: false,
//   httpProxy: null,
//   httpsProxy: null,
//   socksProxy: null,
//   noProxy: null,
//   source: "none"               // "env" | "scutil" | "windows-registry" | "none"
// }`;
  }
  if (fnName === "getVpnInterfaces") {
    return `import { getVpnInterfaces } from "go-seek";

const vpn = await getVpnInterfaces();
console.log(vpn);
// Output:
// {
//   active: true,
//   interfaces: [
//     { name: "wg0", addresses: ["10.8.0.2"], type: "wireguard" }
//   ]
// }`;
  }
  if (fnName === "GoSeekError" || fnName === "createGoSeekError" || fnName === "isGoSeekError") {
    return `import { createGoSeekError, isGoSeekError } from "go-seek";

const err = createGoSeekError("Access denied", { code: "PERMISSION_DENIED" });
// err: GoSeekError (extends Error)
// {
//   name: "GoSeekError",
//   message: "Access denied",
//   code: "PERMISSION_DENIED",   // "INVALID_INPUT" | "PERMISSION_DENIED" | "UNSUPPORTED_PLATFORM" | "ELEVATED_COLLECTION_FAILED" | "PUBLIC_NETWORK_ERROR"
//   cause: undefined             // optional underlying error
// }

if (isGoSeekError(err)) {
  // isGoSeekError(value) returns boolean (type guard: value is GoSeekError)
  console.error(\`[\${err.code}] \${err.message}\`);
}`;
  }
  if (cat.includes("network") || cat.includes("dns") || cat.includes("connectivity")) {
    return `import { ${fnName} } from "go-seek";

const result = await ${fnName}();
console.log(result);
// Returns structured JSON result (fields depend on the specific network collector).`;
  }
  return `import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const data = await goSeek.${fnName}();
console.log(data);
// Returns structured JSON telemetry object from the host OS.
goSeek.dispose();`;
}

/**
 * Merges the verified v1.2.0 catalog with any newly added APIs discovered in live
 * GitHub / npm Markdown docs so the table is always accurate AND auto-updates on new releases.
 */
export function buildVerifiedParameters(liveMarkdown = "") {
  const items = new Map();

  // 1. Seed with verified canonical APIs from go-seek v1.2.0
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
      if (!/^(?:get|create|start|stop|clear|lookup|reverse|check|measure|redact|is|GoSeek|BrowserGoSeek|ELEVATED_|DNS_|BASIC_|ALL_)/.test(baseName)) {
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
 * `docs/USER_MANUAL.md`, `README.md`, `CHANGELOG.md`) and merges with the verified v1.2.0 catalog.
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
  const ghVersion = ghPkg?.version || "1.2.0";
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
    (latestVersion === "1.2.0"
      ? {
          version: "1.2.0",
          summary: "v1.2.0 (black-cat) — Diagnostics suite expansion: CLI (`npx go-seek`), TLS certificate inspector, battery/power, environment/container/WSL/VM detection, processes, privacy redaction, monitor threshold alerts, live rates, TCP latency/jitter, proxy/VPN detection, and multi-mount filesystems.",
          highlights: [
            "Zero-dependency CLI (`npx go-seek` — snapshot, metrics --watch, network, battery, env, processes, tls, check, --redact, --json)",
            "TLS/SSL certificate inspector (`getTlsCertificate`) & TCP latency/jitter probes (`measureTcpLatency`)",
            "Battery/power (`getBatteryInfo`), environment/container/WSL/VM detection (`getEnvironmentInfo`), and process listing (`getProcesses`, `getTopProcesses`)",
            "Privacy redaction (`redactSnapshot`, `getSnapshot({ redact })`) available in Node.js, Electron, and Browser",
            "Monitor threshold alerts (`thresholds`, `alertCooldownMs`, `\"alert\"` event) & live `rx_sec`/`tx_sec`/`rIO_sec`/`wIO_sec` rates",
            "Proxy & VPN detection (`getProxyConfig`, `getVpnInterfaces`) and multi-mount filesystems on Linux (`/proc/mounts`) & macOS (`df -kP`)",
          ],
        }
      : changelogReleases[0] || {
          version: latestVersion,
          summary: latestPkg.description || "Latest release of go-seek.",
          highlights: [],
        });

  const depCount = Object.keys(latestPkg.dependencies || {}).length;
  const sourceLabel = rawApi || rawManual
    ? "Verified v1.2.0 + Live GitHub & npm"
    : npmMeta
      ? "Verified v1.2.0 + Live npm Registry"
      : "Verified v1.2.0 Offline Catalog";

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
