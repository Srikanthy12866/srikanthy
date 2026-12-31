var e={packageName:`go-seek`,npmRegistryUrl:`https://registry.npmjs.org/go-seek`,npmPageUrl:`https://www.npmjs.com/package/go-seek`,repoUrl:`https://github.com/Srikanthy12866/npm-go-seek`,rawBaseUrl:`https://raw.githubusercontent.com/Srikanthy12866/npm-go-seek/main`},t=`goseek.npm.live.v8`,n=6e5,r={browserCompatible:`Yes — callable directly from browser FE frameworks (React, Vue, Angular) via go-seek/browser`,browserShort:`✓ Yes (FE)`,browserLevel:`yes`},i={browserCompatible:`Limited FE — browser hints only via go-seek/browser; full host inventory requires Node.js backend`,browserShort:`◐ Limited (FE)`,browserLevel:`partial`},a={browserCompatible:`No — backend only (Node.js / Electron main or UtilityProcess); blocked by browser sandbox`,browserShort:`✕ Backend Only`,browserLevel:`no`},o=`Win · Linux · macOS`,s=`N/A (Browser FE)`,c=[{name:`createGoSeek()`,category:`Client & Lifecycle`,parameters:`None`,returns:`GoSeek (Node/Electron) | BrowserGoSeek (Browser)`,description:`Creates a function-based Go-Seek client. Conditional package exports automatically map to the browser adapter in frontend bundlers and the full native host adapter in Node.js/Electron.`,...i,osSupport:o},{name:`GoSeek()`,category:`Client & Lifecycle`,parameters:`None`,returns:`GoSeek`,description:"Factory alias for createGoSeek() that works both with and without `new` in Node.js / Electron.",...a,osSupport:o},{name:`getCapabilities()`,category:`Client & Lifecycle`,parameters:`None`,returns:`Promise<Record<string, unknown>>`,description:"Returns runtime (`node`, `electron`, or `browser`), OS platform, architecture, `elevatedSnapshot` support, and available collector names.",...i,osSupport:o},{name:`dispose()`,category:`Client & Lifecycle`,parameters:`None`,returns:`void`,description:`Stops all active metric monitors, clears the elevated snapshot cache, and prevents further calls on the client instance (no-op in browser).`,...r,osSupport:o},{name:`getSystemInfo()`,category:`Host Hardware & System`,parameters:`None`,returns:`Promise<unknown>`,description:"Collects OS platform, distro/release, kernel version, hostname, architecture, and uptime (in browser: returns `{ platform, userAgent }`).",...i,osSupport:o},{name:`getCpuInfo()`,category:`Host Hardware & System`,parameters:`None`,returns:`Promise<unknown>`,description:"Collects CPU manufacturer, model, logical/physical core counts, clocks, flags, and cache info (in browser: returns `{ logicalCores }`).",...i,osSupport:o},{name:`getMemoryInfo()`,category:`Host Hardware & System`,parameters:`None`,returns:`Promise<unknown>`,description:`Collects total, free, used, and available RAM and swap statistics via native OS interfaces.`,...a,osSupport:o},{name:`getMotherboardInfo()`,category:`Host Hardware & System`,parameters:`None`,returns:`Promise<unknown>`,description:`Collects baseboard manufacturer, model, version, and asset details exposed by OS/firmware.`,...a,osSupport:o},{name:`getBiosInfo()`,category:`Host Hardware & System`,parameters:`None`,returns:`Promise<unknown>`,description:`Collects BIOS/UEFI vendor, version, release date, and firmware metadata when readable.`,...a,osSupport:o},{name:`getGpuInfo()`,category:`Host Hardware & System`,parameters:`None`,returns:`Promise<unknown>`,description:"Collects `{ controllers, displays }` — detected graphics adapters and attached monitors.",...a,osSupport:o},{name:`getDiskInfo()`,category:`Host Hardware & System`,parameters:`None`,returns:`Promise<unknown>`,description:"Collects `{ layout, filesystems }` — physical storage devices and all local mounted `/dev/` filesystems (Linux `/proc/mounts`, macOS `df -kP`, Windows logical disks).",...a,osSupport:o},{name:`getNetworkInfo()`,category:`Host Hardware & System`,parameters:`None`,returns:`Promise<unknown>`,description:`Collects host network interfaces, link states, speeds, and interface metadata.`,...a,osSupport:o},{name:`getUsbDevices()`,category:`Host Hardware & System`,parameters:`None`,returns:`Promise<unknown>`,description:`Enumerates connected USB controllers and peripheral devices from native OS registries.`,...a,osSupport:o},{name:`getPciDevices()`,category:`Host Hardware & System`,parameters:`None`,returns:`Promise<unknown>`,description:`Enumerates PCI / PCIe bus hardware devices from the host operating system.`,...a,osSupport:o},{name:`getInstalledSoftware()`,category:`Host Hardware & System`,parameters:`None`,returns:`Promise<unknown>`,description:`Best-effort list of installed applications and packages reported by the host OS.`,...a,osSupport:o},{name:`getBatteryInfo()`,category:`Host Hardware & System`,parameters:`None`,returns:`Promise<BatteryInfo>`,description:"Collects cross-platform battery and AC power status (charge percent, charging state, cycle count, health percent) via Linux `/sys/class/power_supply`, macOS `pmset`, or Windows `Win32_Battery`.",...a,osSupport:o},{name:`getEnvironmentInfo()`,category:`Host Hardware & System`,parameters:`None`,returns:`Promise<EnvironmentInfo>`,description:`Detects containers (Docker, Kubernetes, Podman, LXC, containerd), WSL 1/2, VM hypervisors, CI providers, privilege elevation, shell, timezone, and locale.`,...a,osSupport:o},{name:`getProcesses()`,category:`Host Hardware & System`,parameters:`None`,returns:`Promise<ProcessEntry[]>`,description:"Lists running host processes (`pid`, `ppid`, `cpuPercent`, `memPercent`, `memoryBytes`, `state`, `user`, `name`) on Linux, macOS, and Windows.",...a,osSupport:o},{name:`getTopProcesses(options?)`,category:`Host Hardware & System`,parameters:`{ sortBy?: 'cpu' | 'memory', limit?: number }`,returns:`Promise<ProcessEntry[]>`,description:`Returns top running processes sorted by CPU or memory usage with strict input validation and limit control.`,...a,osSupport:o},{name:`getSnapshot(options?)`,category:`Snapshots & Elevated`,parameters:`{ sections?: string[], redact?: boolean | RedactOptions }`,returns:`Promise<GoSeekSnapshot>`,description:"Collects requested sections concurrently (including optional `software`, `battery`, `environment`, `processes`) with `{ available, data }` envelopes and optional privacy redaction (in browser: returns system, cpu, and memory hints).",...i,osSupport:o},{name:`redactSnapshot(value, options?)`,category:`Snapshots & Elevated`,parameters:`value: T, { replacement?, hash?, fields?, redactIps?, redactMacs?, redactSerials?, redactHostnames?, redactUsers? }`,returns:`T`,description:"Pure-JS deep redaction helper (Node, Electron, and Browser) that masks or deterministically hashes (`hash: true`) IPs, MACs, serials, hostnames, usernames, and custom fields safely.",...r,osSupport:o},{name:`getElevatedSnapshot(options?)`,category:`Snapshots & Elevated`,parameters:`{ sections?, confirm?, reason?, timeout?, cache?, forceRefresh? }`,returns:`Promise<GoSeekSnapshot>`,description:`Opt-in one-time elevated hardware/firmware snapshot using the OS native permission prompt (UAC/pkexec/osascript), with in-memory caching per section set.`,...a,osSupport:o},{name:`clearElevatedCache()`,category:`Snapshots & Elevated`,parameters:`None`,returns:`void`,description:`Clears cached elevated snapshot results held in memory on the GoSeek client instance.`,...a,osSupport:o},{name:`ELEVATED_SECTIONS`,category:`Snapshots & Elevated`,parameters:`Readonly constant (string[])`,returns:`readonly string[]`,description:`Default list of elevated sections: system, bios, motherboard, cpu, memory, gpu, disks, usb, pci, and thermal.`,...a,osSupport:o},{name:`getMetrics()`,category:`Live Metrics & Monitoring`,parameters:`None`,returns:`Promise<Record<string, unknown>>`,description:`Collects current CPU load, memory, CPU frequency, CPU temperature, disk I/O, and network stats (in browser: returns browser metadata note envelope).`,...i,osSupport:o},{name:`startMonitoring(options?)`,category:`Live Metrics & Monitoring`,parameters:`{ interval?: number = 2000 (min 500 ms), thresholds?: { cpu?, memory?, temperature? }, alertCooldownMs?: number }`,returns:`GoSeekMonitor (EventEmitter)`,description:"Starts periodic metrics polling and returns a monitor emitting `started`, `metrics`, `alert`, `error`, and `stopped` events with optional cooldown-protected threshold alerts.",...a,osSupport:o},{name:`stopMonitoring()`,category:`Live Metrics & Monitoring`,parameters:`None`,returns:`void`,description:`Stops all active metric polling monitors started on the current GoSeek client instance.`,...a,osSupport:o},{name:`createGoSeekMonitor(options?)`,category:`Live Metrics & Monitoring`,parameters:`{ interval?: number = 2000 (min 500 ms), thresholds?: { cpu?, memory?, temperature? }, alertCooldownMs?: number }`,returns:`GoSeekMonitor (EventEmitter)`,description:"Creates a standalone function-based EventEmitter monitor (`start()`, `stop()`, `dispose()`, `running`) with optional threshold alerts (`cpu`, `memory`, `temperature`).",...a,osSupport:o},{name:`GoSeekMonitor(options?)`,category:`Live Metrics & Monitoring`,parameters:`{ interval?: number = 2000 (min 500 ms), thresholds?: { cpu?, memory?, temperature? }, alertCooldownMs?: number }`,returns:`GoSeekMonitor (EventEmitter)`,description:"Factory alias for createGoSeekMonitor() that works both with and without `new`.",...a,osSupport:o},{name:`getBasicNetworkInfo()`,category:`Network & DNS`,parameters:`None`,returns:`BasicNetworkInfo`,description:"Synchronously returns hostname, OS metadata, arch, runtime (`node` | `electron`), and local network interfaces with IPv4/IPv6 addresses.",...a,osSupport:o},{name:`getIpAddresses(options?)`,category:`Network & DNS`,parameters:`{ family?: 'IPv4' | 'IPv6' | 'all', includeInternal?: boolean, interfaceName?: string }`,returns:`IpAddressResult`,description:"Synchronously extracts and filters local `{ ipv4, ipv6, all }` IP address entries across network interfaces.",...a,osSupport:o},{name:`lookupDns(hostname, options?)`,category:`Network & DNS`,parameters:`hostname: string, { family?: 0 | 4 | 6, all?: boolean }`,returns:`Promise<DnsLookupResult>`,description:`Resolves a hostname to IPv4/IPv6 addresses using the host OS resolver.`,...a,osSupport:o},{name:`getDnsRecords(hostname, options?)`,category:`Network & DNS`,parameters:`hostname: string, { types?: readonly string[] }`,returns:`Promise<DnsRecordsResult>`,description:`Queries DNS resource records (A, AAAA, MX, TXT, NS, CNAME, SOA, SRV) with per-type availability envelopes.`,...a,osSupport:o},{name:`reverseDnsLookup(ip)`,category:`Network & DNS`,parameters:`ip: string`,returns:`Promise<ReverseDnsResult>`,description:`Performs a reverse PTR DNS lookup for an IPv4 or IPv6 address and returns associated hostnames.`,...a,osSupport:o},{name:`getDnsServers()`,category:`Network & DNS`,parameters:`None`,returns:`string[]`,description:`Synchronously returns the list of configured DNS resolver IP addresses used by Node.js.`,...a,osSupport:o},{name:`DNS_RECORD_TYPES`,category:`Network & DNS`,parameters:`Readonly constant (string[])`,returns:`readonly string[]`,description:"Supported DNS record type names accepted by `getDnsRecords(hostname, { types })`.",...a,osSupport:o},{name:`checkTcpConnectivity(options)`,category:`Connectivity & Public Network`,parameters:`{ host: string, port: number, timeout?: number }`,returns:`Promise<TcpConnectivityResult>`,description:"Tests raw TCP socket reachability to a host and port, reporting `connected`, `status`, and `latencyMs`.",...a,osSupport:o},{name:`checkPortAccessibility(host, port, options?)`,category:`Connectivity & Public Network`,parameters:`host: string, port: number, { timeout?: number }`,returns:`Promise<PortAccessibilityResult>`,description:"Checks whether a TCP port is open/reachable on a target host and returns `{ accessible, status, latencyMs }`.",...a,osSupport:o},{name:`checkHttpConnectivity(options)`,category:`Connectivity & Public Network`,parameters:`{ url: string, method?: string, timeout?: number, headers?: Record<string, string> }`,returns:`Promise<HttpConnectivityResult>`,description:"Performs an HTTP connectivity probe and returns `connected`, `ok`, `statusCode`, `statusText`, and `latencyMs`.",...a,osSupport:o},{name:`checkHttpsConnectivity(options)`,category:`Connectivity & Public Network`,parameters:`{ url: string, method?: string, timeout?: number, headers?: Record<string, string> }`,returns:`Promise<HttpConnectivityResult>`,description:`Performs an HTTPS connectivity probe with TLS verification and returns status code and latency.`,...a,osSupport:o},{name:`measureTcpLatency(options)`,category:`Connectivity & Public Network`,parameters:`{ host: string, port: number, count?: number, timeout?: number, intervalMs?: number }`,returns:`Promise<TcpLatencyResult>`,description:"Runs repeated TCP probes and computes `minMs`, `maxMs`, `avgMs`, `jitterMs`, `lossPercent`, and per-sample outcomes.",...a,osSupport:o},{name:`getTlsCertificate(options)`,category:`Connectivity & Public Network`,parameters:`{ host: string, port?: number, servername?: string, timeout?: number, rejectUnauthorized?: boolean }`,returns:`Promise<TlsCertificateResult>`,description:"Inspects a remote TLS/SSL peer certificate via `node:tls` (subject, issuer, SANs, validity dates, `daysRemaining`, `expired`, protocol, cipher, fingerprint256).",...a,osSupport:o},{name:`getPublicIp(options?)`,category:`Connectivity & Public Network`,parameters:`{ family?: 'IPv4' | 'IPv6' | 'both', ipv4Url?, ipv6Url?, timeout? }`,returns:`Promise<PublicIpResult>`,description:`Opt-in outbound lookup of the host's public IPv4 and/or IPv6 address (supports custom endpoint URLs).`,...a,osSupport:o},{name:`getPublicNetworkInfo(options?)`,category:`Connectivity & Public Network`,parameters:`{ ipv4Url?, ipv6Url?, geoUrl?, includeIpv6?, includeGeo?, timeout? }`,returns:`Promise<PublicNetworkInfoResult>`,description:"Opt-in outbound lookup returning availability envelopes for `ipv4`, `ipv6`, `geolocation`, `isp`, `asn`, and `country`.",...a,osSupport:o},{name:`getAdvancedNetworkInfo(options?)`,category:`Advanced Network`,parameters:`{ mode?: 'basic' | 'advanced', sections?: readonly string[] }`,returns:`Promise<AdvancedNetworkInfoResult>`,description:"Aggregates gateway, routes, DNS config, Wi-Fi, link speeds, adapters, stats, connections, listening ports, `proxy`, and `vpn` in `basic` mode — plus `firewall` rules in `advanced` mode.",...a,osSupport:o},{name:`getDefaultGateway()`,category:`Advanced Network`,parameters:`None`,returns:`Promise<Record<string, unknown>>`,description:`Retrieves the host's default network gateway IP and interface from OS routing tables.`,...a,osSupport:o},{name:`getRoutingTable()`,category:`Advanced Network`,parameters:`None`,returns:`Promise<Array<Record<string, unknown>>>`,description:`Reads the operating system's IP routing table entries.`,...a,osSupport:o},{name:`getDnsConfig()`,category:`Advanced Network`,parameters:`None`,returns:`Promise<{ servers: string[]; searchDomains: string[] }>`,description:`Reads system DNS resolver servers and configured search domains from the host OS.`,...a,osSupport:o},{name:`getWifiInfo()`,category:`Advanced Network`,parameters:`None`,returns:`Promise<Record<string, unknown>>`,description:`Collects active Wi-Fi connection status, interface, SSID, signal strength, and link speed (Mbps) when available on the host.`,...a,osSupport:o},{name:`getLinkSpeeds()`,category:`Advanced Network`,parameters:`None`,returns:`Promise<Array<Record<string, unknown>>>`,description:`Reads reported link speeds and operational status for host network interfaces.`,...a,osSupport:o},{name:`getNetworkAdapters()`,category:`Advanced Network`,parameters:`None`,returns:`Promise<Array<Record<string, unknown>>>`,description:`Enumerates physical and virtual host network adapters with hardware and driver metadata.`,...a,osSupport:o},{name:`getActiveConnections()`,category:`Advanced Network`,parameters:`None`,returns:`Promise<Array<Record<string, unknown>>>`,description:`Lists active TCP/UDP network sockets and connection states on the host OS.`,...a,osSupport:o},{name:`getListeningPorts()`,category:`Advanced Network`,parameters:`None`,returns:`Promise<Array<Record<string, unknown>>>`,description:`Lists locally bound listening ports and protocols on the host OS.`,...a,osSupport:o},{name:`getFirewallRules()`,category:`Advanced Network`,parameters:`None`,returns:`Promise<Record<string, unknown>>`,description:`Inspects OS firewall status and active rules (best-effort; may require elevated permissions).`,...a,osSupport:o},{name:`getProxyConfig()`,category:`Advanced Network`,parameters:`None`,returns:`Promise<ProxyConfig>`,description:"Reads system/environment HTTP, HTTPS, SOCKS, and `NO_PROXY` configuration (env vars, macOS `scutil --proxy`, Windows registry).",...a,osSupport:o},{name:`getVpnInterfaces()`,category:`Advanced Network`,parameters:`None`,returns:`Promise<VpnInfo>`,description:"Detects active VPN/tunnel interfaces (e.g., `tun`, `tap`, `wg`, `utun`, `ppp`, `tailscale`, `zt`) and their assigned IP addresses.",...a,osSupport:o},{name:`BASIC_ADVANCED_NETWORK_SECTIONS`,category:`Advanced Network`,parameters:`Readonly constant (string[])`,returns:`readonly string[]`,description:"Default section list used by `getAdvancedNetworkInfo({ mode: 'basic' })`.",...a,osSupport:o},{name:`ALL_ADVANCED_NETWORK_SECTIONS`,category:`Advanced Network`,parameters:`Readonly constant (string[])`,returns:`readonly string[]`,description:"Complete section list used by `getAdvancedNetworkInfo({ mode: 'advanced' })`.",...a,osSupport:o},{name:`createBrowserGoSeek()`,category:`Browser Adapter (FE)`,parameters:`None`,returns:`BrowserGoSeek`,description:"Creates a browser-safe client from `go-seek/browser` exposing `getCapabilities`, `getSnapshot({ redact })`, `getSystemInfo`, `getCpuInfo`, `getMetrics`, `redactSnapshot`, and `dispose` using standard Web APIs.",...r,osSupport:s},{name:`BrowserGoSeek()`,category:`Browser Adapter (FE)`,parameters:`None`,returns:`BrowserGoSeek`,description:"Factory alias for `createBrowserGoSeek()` in `go-seek/browser` that works both with and without `new`.",...r,osSupport:s},{name:`createGoSeekError(message, options?)`,category:`Error Handling`,parameters:`message: string, { code?: string, cause?: unknown }`,returns:`GoSeekError`,description:"Creates a structured `GoSeekError` preserving both `instanceof GoSeekError` and `instanceof Error` with an error `code`.",...a,osSupport:o},{name:`GoSeekError`,category:`Error Handling`,parameters:`message: string, { code?: string, cause?: unknown }`,returns:`GoSeekError`,description:"Structured error constructor (`INVALID_INPUT`, `PERMISSION_DENIED`, `UNSUPPORTED_PLATFORM`, `ELEVATED_COLLECTION_FAILED`, `PUBLIC_NETWORK_ERROR`).",...a,osSupport:o},{name:`isGoSeekError(value)`,category:`Error Handling`,parameters:`value: unknown`,returns:`value is GoSeekError`,description:"Type-guard helper to check whether a caught error is a structured `GoSeekError` instance.",...a,osSupport:o},{name:`go-seek snapshot`,category:`CLI (npx go-seek)`,parameters:`--sections <list>, --redact, --json`,returns:`JSON stdout · exit 0 | 1`,description:"CLI command that collects requested host snapshot sections with optional privacy redaction (`npx go-seek snapshot`).",example:`# Collect selected host snapshot sections
npx go-seek snapshot --sections system,cpu,memory,network --redact

# Or with global install:
npm install -g go-seek
go-seek snapshot --sections system,battery --json

# Exit codes: 0 on success, 1 on error`,...a,osSupport:o},{name:`go-seek metrics`,category:`CLI (npx go-seek)`,parameters:`--watch, --interval <ms>, --redact, --json`,returns:`JSON / NDJSON stdout · exit 0 | 1`,description:"CLI command that prints live CPU, memory, temp, disk I/O, and network metrics, or streams continuously with `--watch` (min `500` ms interval).",example:`# One-shot metrics snapshot
npx go-seek metrics

# Continuous newline-delimited JSON stream every 1 second
npx go-seek metrics --watch --interval 1000 --redact

# Exit codes: 0 on success/SIGINT/SIGTERM, 1 on invalid options or error`,...a,osSupport:o},{name:`go-seek network`,category:`CLI (npx go-seek)`,parameters:`--mode basic | advanced, --redact, --json`,returns:`JSON stdout · exit 0 | 1`,description:"CLI command that collects advanced network diagnostics (gateway, routes, DNS, Wi-Fi, proxy, VPN, plus firewall in `advanced` mode). Invalid `--mode` exits `1`.",example:`# Basic advanced network diagnostics
npx go-seek network --mode basic

# Include firewall inspection (best-effort) with redacted identifiers
npx go-seek network --mode advanced --redact

# Exit codes: 0 on success, 1 on invalid --mode or error`,...a,osSupport:o},{name:`go-seek battery`,category:`CLI (npx go-seek)`,parameters:`--redact, --json`,returns:`JSON stdout · exit 0 | 1`,description:`CLI command that reports cross-platform battery and AC power status (charge %, charging state, cycle count, health %).`,example:`# Inspect battery and AC adapter status
npx go-seek battery
npx go-seek battery --redact --json

# Exit codes: 0 on success, 1 on error`,...a,osSupport:o},{name:`go-seek env`,category:`CLI (npx go-seek)`,parameters:`--redact, --json`,returns:`JSON stdout · exit 0 | 1`,description:`CLI command that detects container runtimes, WSL 1/2, VM/hypervisor, CI provider, privilege elevation, shell, timezone, and locale.`,example:`# Detect runtime environment
npx go-seek env
npx go-seek env --redact --json

# Exit codes: 0 on success, 1 on error`,...a,osSupport:o},{name:`go-seek processes`,category:`CLI (npx go-seek)`,parameters:`--sort cpu | memory, --limit <n>, --redact, --json`,returns:`JSON stdout · exit 0 | 1`,description:"CLI command that lists top running processes sorted by CPU or memory usage. Invalid `--sort` or `--limit` exits `1`.",example:`# Top 10 CPU consumers (default)
npx go-seek processes

# Top 5 memory consumers with usernames redacted
npx go-seek processes --sort memory --limit 5 --redact

# Exit codes: 0 on success, 1 on invalid --sort/--limit or error`,...a,osSupport:o},{name:`go-seek tls <host>`,category:`CLI (npx go-seek)`,parameters:`--port <n>, --timeout <ms>, --redact, --json`,returns:`JSON stdout · exit 0 | 1`,description:"CLI command that inspects a remote TLS/SSL peer certificate (supports hostnames and IPv4/IPv6 literals; default port `443`, timeout `5000` ms).",example:`# Inspect HTTPS certificate on default port 443
npx go-seek tls example.com

# Inspect custom port / IP literal with timeout
npx go-seek tls example.com --port 8443 --timeout 5000
npx go-seek tls 127.0.0.1 --port 8443 --redact

# Exit codes: 0 on success, 1 on missing host, timeout, or TLS error`,...a,osSupport:o},{name:`go-seek check <target>`,category:`CLI (npx go-seek)`,parameters:`--timeout <ms>, --redact, --json`,returns:`JSON stdout · exit 0 (reachable) | 1`,description:"CLI command that checks reachability for an HTTP(S) URL, `host:port`, or bracketed `[ipv6]:port` target (supports `--redact`).",example:`# HTTP / HTTPS check
npx go-seek check https://example.com --timeout 5000

# TCP port check (IPv4/hostname and bracketed IPv6)
npx go-seek check 127.0.0.1:5432 --redact
npx go-seek check [::1]:8080 --timeout 2000

# Exit codes: 0 if reachable, 1 if unreachable, invalid target, or error`,...a,osSupport:o}];async function l(e,t=8e3){let n=new AbortController,r=setTimeout(()=>n.abort(),t);try{let t=await fetch(e,{signal:n.signal,cache:`no-store`});return t.ok?await t.text():null}catch{return null}finally{clearTimeout(r)}}async function u(e,t=8e3){let n=new AbortController,r=setTimeout(()=>n.abort(),t);try{let t=await fetch(e,{signal:n.signal,headers:{Accept:`application/json`}});return t.ok?await t.json():null}catch{return null}finally{clearTimeout(r)}}function d(e=`0.0.0`,t=`0.0.0`){let n=String(e).replace(/^v/,``).split(`-`)[0].split(`.`).map(e=>parseInt(e,10)||0),r=String(t).replace(/^v/,``).split(`-`)[0].split(`.`).map(e=>parseInt(e,10)||0);for(let e=0;e<3;e+=1)if((n[e]||0)!==(r[e]||0))return(n[e]||0)-(r[e]||0);return 0}function f(e,t=``){let n=String(e||``).replace(/\(.*$/,``).trim(),c=String(t||``).toLowerCase(),l=new Set([`createBrowserGoSeek`,`BrowserGoSeek`]),u=new Set([`dispose`,`redactSnapshot`]),d=new Set([`createGoSeek`,`getCapabilities`,`getSnapshot`,`getSystemInfo`,`getCpuInfo`,`getMetrics`]);return l.has(n)||c.includes(`browser`)?{...r,osSupport:s}:u.has(n)?{...r,osSupport:o}:d.has(n)?{...i,osSupport:o}:{...a,osSupport:o}}function p(e,t=``){let n=String(e||``).replace(/\(.*$/,``).trim(),r=String(t||``).toLowerCase();if(n===`createGoSeek`||n===`GoSeek`)return`import { ${n} } from "go-seek";

const goSeek = ${n}();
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
goSeek.dispose();`;if(n===`getCapabilities`)return`import { createGoSeek } from "go-seek";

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
goSeek.dispose();`;if(n===`createBrowserGoSeek`||n===`BrowserGoSeek`||r.includes(`browser`)){let e=n===`BrowserGoSeek`?`BrowserGoSeek`:`createBrowserGoSeek`;return`import { ${e} } from "go-seek/browser";

const browserSeek = ${e}();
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
browserSeek.dispose();`}if(n===`getSystemInfo`)return`import { createGoSeek } from "go-seek";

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
goSeek.dispose();`;if(n===`getCpuInfo`)return`import { createGoSeek } from "go-seek";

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
goSeek.dispose();`;if(n===`getMemoryInfo`)return`import { createGoSeek } from "go-seek";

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
goSeek.dispose();`;if(n===`getMotherboardInfo`)return`import { createGoSeek } from "go-seek";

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
goSeek.dispose();`;if(n===`getBiosInfo`)return`import { createGoSeek } from "go-seek";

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
goSeek.dispose();`;if(n===`getGpuInfo`)return`import { createGoSeek } from "go-seek";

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
goSeek.dispose();`;if(n===`getDiskInfo`)return`import { createGoSeek } from "go-seek";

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
goSeek.dispose();`;if(n===`getNetworkInfo`)return`import { createGoSeek } from "go-seek";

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
goSeek.dispose();`;if(n===`getUsbDevices`)return`import { createGoSeek } from "go-seek";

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
goSeek.dispose();`;if(n===`getPciDevices`)return`import { createGoSeek } from "go-seek";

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
goSeek.dispose();`;if(n===`getInstalledSoftware`)return`import { createGoSeek } from "go-seek";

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
goSeek.dispose();`;if(n===`getSnapshot`)return`import { createGoSeek } from "go-seek";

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
goSeek.dispose();`;if(n===`getElevatedSnapshot`||n===`ELEVATED_SECTIONS`)return`import { createGoSeek, ELEVATED_SECTIONS } from "go-seek";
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
goSeek.dispose();`;if(n===`clearElevatedCache`)return`import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
goSeek.clearElevatedCache();
// Returns: undefined (void)
// Side effect: clears in-memory cached results from getElevatedSnapshot().
goSeek.dispose();`;if(n===`getMetrics`)return`import { createGoSeek } from "go-seek";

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
goSeek.dispose();`;if(n===`startMonitoring`)return`import { createGoSeek } from "go-seek";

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
goSeek.dispose();`;if(n===`createGoSeekMonitor`||n===`GoSeekMonitor`)return`import { ${n} } from "go-seek";

const monitor = ${n}({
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
monitor.dispose();`;if(n===`stopMonitoring`||n===`dispose`)return`import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
goSeek.startMonitoring({ interval: 2000 });
// Stop active monitors & release resources:
goSeek.stopMonitoring(); // returns undefined (void)
goSeek.dispose();        // returns undefined (void); clears elevated cache & prevents further calls`;if(n===`DNS_RECORD_TYPES`)return`import { getDnsRecords, DNS_RECORD_TYPES } from "go-seek";

console.log("Supported types:", DNS_RECORD_TYPES);
// Output:
// ["A", "AAAA", "MX", "TXT", "NS", "CNAME", "SOA", "SRV"]

const res = await getDnsRecords("example.com", { types: DNS_RECORD_TYPES });
console.log(res.records);
// res: { hostname: "example.com", records: { A: { available, data }, AAAA, MX, TXT, NS, CNAME, SOA, SRV }, metadata: { collectedAt } }`;if(n===`BASIC_ADVANCED_NETWORK_SECTIONS`||n===`ALL_ADVANCED_NETWORK_SECTIONS`)return`import { getAdvancedNetworkInfo, ${n} } from "go-seek";

console.log(${n});
// Output:
// ${n===`ALL_ADVANCED_NETWORK_SECTIONS`?`["gateway", "routes", "dnsConfig", "wifi", "linkSpeeds", "adapters", "stats", "connections", "listeningPorts", "proxy", "vpn", "firewall"]`:`["gateway", "routes", "dnsConfig", "wifi", "linkSpeeds", "adapters", "stats", "connections", "listeningPorts", "proxy", "vpn"]`}

const report = await getAdvancedNetworkInfo({
  sections: ${n},
});
console.log(report);
// report: each selected section as { available: true, data } or { available: false, error }, plus metadata`;if(n===`lookupDns`)return`import { lookupDns } from "go-seek";

const result = await lookupDns("example.com", { family: 0, all: true });
console.log(result);
// Output:
// {
//   hostname: "example.com",
//   addresses: [
//     { address: "93.184.216.34", family: "IPv4" },
//     { address: "2606:2800:220:1:248:1893:25c8:1946", family: "IPv6" }
//   ]
// }`;if(n===`getDnsRecords`)return`import { getDnsRecords } from "go-seek";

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
// }`;if(n===`reverseDnsLookup`)return`import { reverseDnsLookup } from "go-seek";

const ptr = await reverseDnsLookup("1.1.1.1");
console.log(ptr);
// Output:
// {
//   ip: "1.1.1.1",
//   family: "IPv4",              // "IPv4" | "IPv6"
//   hostnames: ["one.one.one.one"]
// }`;if(n===`getIpAddresses`)return`import { getIpAddresses } from "go-seek";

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
// }`;if(n===`getBasicNetworkInfo`)return`import { getBasicNetworkInfo } from "go-seek";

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
// }`;if(n===`getDnsServers`)return`import { getDnsServers } from "go-seek";

const servers = getDnsServers();
console.log(servers);
// Output (synchronous string[]):
// ["1.1.1.1", "8.8.8.8"]`;if(n===`checkTcpConnectivity`)return`import { checkTcpConnectivity } from "go-seek";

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
// }`;if(n===`checkPortAccessibility`)return`import { checkPortAccessibility } from "go-seek";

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
// }`;if(n===`checkHttpConnectivity`||n===`checkHttpsConnectivity`){let e=n.includes(`Https`)?`https`:`http`;return`import { ${n} } from "go-seek";

const res = await ${n}({ url: "${e}://example.com", method: "GET", timeout: 4000 });
console.log(res);
// Output:
// {
//   url: "${e}://example.com",
//   protocol: "${e}",
//   connected: true,             // boolean
//   ok: true,                    // true for 2xx responses
//   status: "reachable",         // "reachable" | "timeout" | "unreachable"
//   statusCode: 200,             // number | null
//   statusText: "OK",            // string
//   latencyMs: 85,               // number (ms)
//   timeoutMs: 4000,             // number (ms)
//   error: undefined             // string (present on failure)
// }`}return n===`getPublicIp`?`import { getPublicIp } from "go-seek";

const pub = await getPublicIp({ family: "IPv4", timeout: 4000 });
console.log(pub);
// Output:
// {
//   ipv4: { available: true, data: "203.0.113.10" } // omitted if family === "IPv6"
//   // ipv6: { available: true, data: "2001:db8::1" } // included for "IPv6" | "both"
// }`:n===`getPublicNetworkInfo`?`import { getPublicNetworkInfo } from "go-seek";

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
// }`:n===`getAdvancedNetworkInfo`?`import { getAdvancedNetworkInfo } from "go-seek";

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
// }`:n===`getDefaultGateway`?`import { getDefaultGateway } from "go-seek";

const data = await getDefaultGateway();
console.log(data);
// Output:
// {
//   gateway: "192.168.1.1",      // default gateway IP (or null)
//   interface: "eth0",           // egress interface name
//   metric: 100                  // route metric (when available)
// }`:n===`getRoutingTable`?`import { getRoutingTable } from "go-seek";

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
// ]`:n===`getDnsConfig`?`import { getDnsConfig } from "go-seek";

const data = await getDnsConfig();
console.log(data);
// Output:
// {
//   servers: ["1.1.1.1", "8.8.8.8"], // configured DNS resolver IPs
//   searchDomains: ["local.lan"]     // DNS search domains
// }`:n===`getWifiInfo`?`import { getWifiInfo } from "go-seek";

const data = await getWifiInfo();
console.log(data);
// Output (OS-dependent; null fields when unavailable/disconnected):
// {
//   connected: true,             // boolean
//   interface: "wlan0",          // interface name | null
//   ssid: "Office-WiFi",         // connected network name | null
//   signalStrength: 82,          // % (Linux/Windows) or dBm (macOS) | null
//   linkSpeedMbps: 866           // link speed in Mbps | null
// }`:n===`getLinkSpeeds`?`import { getLinkSpeeds } from "go-seek";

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
// ]`:n===`getNetworkAdapters`?`import { getNetworkAdapters } from "go-seek";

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
// ]`:n===`getActiveConnections`?`import { getActiveConnections } from "go-seek";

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
// ]`:n===`getListeningPorts`?`import { getListeningPorts } from "go-seek";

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
// ]`:n===`getFirewallRules`?`import { getFirewallRules } from "go-seek";

const data = await getFirewallRules();
console.log(data);
// Output (best-effort; shape varies by OS and may require elevated permissions):
// Linux:   { backend: "ufw" | "nftables" | "iptables", raw: "..." }
// macOS:   { backend: "socketfilterfw", globalState: "Firewall is enabled.", apps: "..." }
// Windows: { backend: "windows-firewall", rules: [{ name, direction, action, profile }] }`:n===`getBatteryInfo`?`import { getBatteryInfo } from "go-seek";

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
// }`:n===`getEnvironmentInfo`?`import { getEnvironmentInfo } from "go-seek";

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
// }`:n===`getProcesses`?`import { getProcesses } from "go-seek";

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
// ]`:n===`getTopProcesses`?`import { getTopProcesses } from "go-seek";

const top = await getTopProcesses({ sortBy: "memory", limit: 5 });
console.log(top);
// Output (sorted Array<ProcessEntry>, capped at limit):
// [{ pid: 1234, ppid: 1, cpuPercent: 12.5, memPercent: 4.2, memoryBytes: 335544320, state: "S", user: "alice", name: "node" }]`:n===`redactSnapshot`?`import { createGoSeek, redactSnapshot } from "go-seek";

const goSeek = createGoSeek();
const raw = await goSeek.getSnapshot({ sections: ["system", "network"] });
const safe = redactSnapshot(raw, { hash: true });
console.log(safe);
// Works identically in Node.js, Electron, and Browser (go-seek/browser).
// Options: { replacement?: "[REDACTED]", hash?: boolean, fields?: string[], redactIps?, redactMacs?, redactSerials?, redactHostnames?, redactUsers? }
goSeek.dispose();`:n===`measureTcpLatency`?`import { measureTcpLatency } from "go-seek";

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
// }`:n===`getTlsCertificate`?`import { getTlsCertificate } from "go-seek";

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
// }`:n===`getProxyConfig`?`import { getProxyConfig } from "go-seek";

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
// }`:n===`getVpnInterfaces`?`import { getVpnInterfaces } from "go-seek";

const vpn = await getVpnInterfaces();
console.log(vpn);
// Output:
// {
//   active: true,
//   interfaces: [
//     { name: "wg0", addresses: ["10.8.0.2"], type: "wireguard" }
//   ]
// }`:n===`GoSeekError`||n===`createGoSeekError`||n===`isGoSeekError`?`import { createGoSeekError, isGoSeekError } from "go-seek";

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
}`:r.includes(`network`)||r.includes(`dns`)||r.includes(`connectivity`)?`import { ${n} } from "go-seek";

const result = await ${n}();
console.log(result);
// Returns structured JSON result (fields depend on the specific network collector).`:`import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const data = await goSeek.${n}();
console.log(data);
// Returns structured JSON telemetry object from the host OS.
goSeek.dispose();`}function m(e=``){let t=new Map;for(let e of c){let n=e.name.replace(/\(.*$/,``).trim().toLowerCase();t.set(n,{...e,example:e.example||p(e.name,e.category)})}if(e){let n=`New Release APIs`,r=!1,i=String(e).split(/\r?\n/),a=(e,n,r)=>{let i=String(e||``).replace(/`/g,``).replace(/\*\*/g,``).trim(),a=i.replace(/\(.*$/,``).trim();if(!a||a.length<4||a.length>60||!/^[a-zA-Z_$][\w$]*$/.test(a)||!/^(?:get|create|start|stop|clear|lookup|reverse|check|measure|redact|is|GoSeek|BrowserGoSeek|ELEVATED_|DNS_|BASIC_|ALL_)/.test(a))return;let o=a.toLowerCase();if(t.has(o))return;let s=f(i,n);t.set(o,{name:i,category:n||`New Release APIs`,parameters:`See example`,returns:`Promise / JSON`,description:String(r||``).replace(/`/g,``).replace(/\*\*/g,``).trim()||`Exported by go-seek (${n}).`,example:p(i,n),...s})};for(let e=0;e<i.length;e+=1){let t=i[e];if(t.trim().startsWith("```")){r=!r;continue}if(r)continue;let o=t.match(/^#{2,3}\s+(?:\d+(?:\.\d+)?\.\s*)?(.+?)\s*$/);if(o){let t=o[1].replace(/`/g,``).trim(),r=t.match(/^([a-zA-Z_$][\w$]*\([^)]*\))/);if(r){let t=``;for(let n=e+1;n<Math.min(e+4,i.length);n+=1){let e=i[n].trim();if(!(!e||e.startsWith(`#`)||e.startsWith("```"))){t=e;break}}a(r[1],n,t)}else/table of contents|license|installation|troubleshooting/i.test(t)||(n=t);continue}if(t.trim().startsWith(`|`)&&!/^\|\s*[-:]+/.test(t.trim())){let e=t.trim().replace(/^\||\|$/g,``).split(`|`).map(e=>e.trim());if(e.length>=2){let t=e[0],r=e[1];if(/^(method|area|parameter|option|api|platform|field|property)$/i.test(t.replace(/\*/g,``)))continue;if(/`?[a-zA-Z_$][\w$]*\([^)]*\)`?/.test(t))a(t,n,r);else if(/`[a-zA-Z_$][\w$]*`/.test(r)){let e=t.replace(/\*\*/g,``).trim();[...r.matchAll(/`([^`]+)`/g)].forEach(t=>{let r=t[1];a(r.includes(`(`)?r:`${r}()`,e||n,`${e} API exported by go-seek.`)})}}}}}return Array.from(t.values())}function h(e=``){if(!e)return[];let t=String(e).split(/\n(?=##\s+)/),n=[];for(let e of t){let t=e.split(/\r?\n/),r=t[0]?.match(/^##\s+\[?v?([\d.]+(?:-[\w.]+)?)\]?/i);if(!r)continue;let i=r[1],a=``,o=[];for(let e=1;e<t.length;e+=1){let n=t[e].trim();!a&&n.startsWith(`>`)&&!n.includes(`[!`)?a=n.replace(/^>\s*/,``).replace(/\*\*/g,``):/^\+\s+/.test(n)?o.push(n.replace(/^\+\s+/,``)):/^-\s+/.test(n)&&o.push(n.replace(/^-\s+/,``))}n.push({version:i,summary:a||o[0]||`Release v${i}`,highlights:o.slice(0,10)})}return n}async function g({bypassCache:r=!1}={}){if(!r&&typeof window<`u`)try{let e=JSON.parse(window.sessionStorage?.getItem(t)||`null`);if(e&&Date.now()-e.fetchedAt<n)return e.data}catch{}let[i,a,o,s,c,f,p]=await Promise.all([u(e.npmRegistryUrl),u(`${e.rawBaseUrl}/package.json`),l(`${e.rawBaseUrl}/docs/API.md`),l(`${e.rawBaseUrl}/docs/USER_MANUAL.md`),l(`${e.rawBaseUrl}/README.md`),l(`${e.rawBaseUrl}/CHANGELOG.md`),l(`/srikanthy/Go-Seek-User-Manual.md`)]),g=i?.[`dist-tags`]?.latest||``,_=a?.version||`1.2.0`,v=!g||d(_,g)>=0,y=v?_:g,b=v?a||{}:i?.versions?.[g]||{},x=i?.time?.[y]||i?.time?.[g]||i?.time?.modified||null,S=new Set([...Object.keys(i?.versions||{}),_].filter(Boolean)),C=Array.from(S).sort((e,t)=>d(t,e)),w=s||c||p||``,T=m([o,s,c].filter(Boolean).join(`

`)),E=h(f||``),D=E.find(e=>e.version===y)||(y===`1.2.0`?{version:`1.2.0`,summary:"v1.2.0 (black-cat) — Diagnostics suite expansion: CLI (`npx go-seek`), TLS certificate inspector, battery/power, environment/container/WSL/VM detection, processes, privacy redaction, monitor threshold alerts, live rates, TCP latency/jitter, proxy/VPN detection, and multi-mount filesystems.",highlights:["Zero-dependency CLI (`npx go-seek` — snapshot, metrics --watch, network, battery, env, processes, tls, check, --redact, --json)","TLS/SSL certificate inspector (`getTlsCertificate`) & TCP latency/jitter probes (`measureTcpLatency`)","Battery/power (`getBatteryInfo`), environment/container/WSL/VM detection (`getEnvironmentInfo`), and process listing (`getProcesses`, `getTopProcesses`)","Privacy redaction (`redactSnapshot`, `getSnapshot({ redact })`) available in Node.js, Electron, and Browser",'Monitor threshold alerts (`thresholds`, `alertCooldownMs`, `"alert"` event) & live `rx_sec`/`tx_sec`/`rIO_sec`/`wIO_sec` rates',"Proxy & VPN detection (`getProxyConfig`, `getVpnInterfaces`) and multi-mount filesystems on Linux (`/proc/mounts`) & macOS (`df -kP`)"]}:E[0]||{version:y,summary:b.description||`Latest release of go-seek.`,highlights:[]}),O=Object.keys(b.dependencies||{}).length,k=o||s?`Verified v1.2.0 + Live GitHub & npm`:i?`Verified v1.2.0 + Live npm Registry`:`Verified v1.2.0 Offline Catalog`,A={meta:{packageName:b.name||i?.name||e.packageName,version:y,npmPublishedVersion:g||null,codename:b.versionName||`black-cat`,description:b.description||i?.description||`Cross-platform operating-system and hardware information utilities for Node.js, Electron, and browsers.`,license:b.license||i?.license||`MIT`,nodeRequirement:b.engines?.node||`>=20`,runtimeDependencies:O,unpackedSizeBytes:i?.versions?.[g]?.dist?.unpackedSize||null,publishedAt:x,allVersions:C,npmUrl:e.npmPageUrl,repoUrl:e.repoUrl,sourceLabel:k,fetchedAt:new Date().toISOString()},latestRelease:D,changelogReleases:E,parameters:T,rawManualMarkdown:w};if(typeof window<`u`)try{window.sessionStorage?.setItem(t,JSON.stringify({fetchedAt:Date.now(),data:A}))}catch{}return A}export{g as n,e as t};