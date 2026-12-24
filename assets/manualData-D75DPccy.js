var e={packageName:`go-seek`,npmRegistryUrl:`https://registry.npmjs.org/go-seek`,npmPageUrl:`https://www.npmjs.com/package/go-seek`,repoUrl:`https://github.com/Srikanthy12866/npm-go-seek`,rawBaseUrl:`https://raw.githubusercontent.com/Srikanthy12866/npm-go-seek/main`},t=`goseek.npm.live.v3`,n=6e5;async function r(e,t=8e3){let n=new AbortController,r=setTimeout(()=>n.abort(),t);try{let t=await fetch(e,{signal:n.signal,cache:`no-store`});return t.ok?await t.text():null}catch{return null}finally{clearTimeout(r)}}async function i(e,t=8e3){let n=new AbortController,r=setTimeout(()=>n.abort(),t);try{let t=await fetch(e,{signal:n.signal,headers:{Accept:`application/json`}});return t.ok?await t.json():null}catch{return null}finally{clearTimeout(r)}}function a(e,t=``){let n=String(e||``).replace(/\(.*$/,``).trim(),r=String(t||``).toLowerCase(),i=new Set([`createBrowserGoSeek`,`BrowserGoSeek`]),a=new Set([`createGoSeek`,`getCapabilities`,`getSnapshot`,`getSystemInfo`,`getCpuInfo`,`getMetrics`,`dispose`,`GoSeekError`,`createGoSeekError`,`isGoSeekError`]);if(i.has(n)||r.includes(`browser`))return{browserCompatible:`Yes — callable directly from browser FE frameworks (React, Vue, Angular) via go-seek/browser`,browserShort:`✓ Yes (FE)`,browserLevel:`yes`,osSupport:`N/A (Browser FE)`};if(a.has(n)){let e=n.includes(`Error`);return{browserCompatible:e?`Yes — works in browser FE frameworks and Node.js backend`:`Limited FE — browser hints only via go-seek/browser; full host data requires Node.js backend`,browserShort:e?`✓ Yes (FE)`:`◐ Limited (FE)`,browserLevel:e?`yes`:`partial`,osSupport:`Win · Linux · macOS`}}return{browserCompatible:`No — backend only (Node.js / Electron main or UtilityProcess); blocked by browser sandbox`,browserShort:`✕ Backend Only`,browserLevel:`no`,osSupport:`Win · Linux · macOS`}}function o(e,t=``){let n=String(e||``).replace(/\(.*$/,``).trim(),r=String(t||``).toLowerCase();return n===`createGoSeek`||n===`GoSeek`?`import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const caps = await goSeek.getCapabilities();
console.log(caps);
goSeek.dispose();`:n===`createBrowserGoSeek`||n===`BrowserGoSeek`||r.includes(`browser`)?`import { createBrowserGoSeek } from "go-seek/browser";

const browserSeek = createBrowserGoSeek();
const snap = await browserSeek.getSnapshot();
console.log(snap);
browserSeek.dispose();`:n===`getSnapshot`?`import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const snap = await goSeek.getSnapshot({ sections: ["system", "cpu", "memory", "network"] });
if (snap.cpu?.available) console.log(snap.cpu.data);
goSeek.dispose();`:n===`getElevatedSnapshot`?`import { createGoSeek, ELEVATED_SECTIONS } from "go-seek";

const goSeek = createGoSeek();
const snap = await goSeek.getElevatedSnapshot({
  sections: [...ELEVATED_SECTIONS],
  reason: "Collect full SMBIOS and hardware diagnostics",
  confirm: async () => true,
});
console.log(snap);
goSeek.dispose();`:n===`clearElevatedCache`?`import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
goSeek.clearElevatedCache();`:n===`startMonitoring`||n===`createGoSeekMonitor`||n===`GoSeekMonitor`?`import { createGoSeek } from "go-seek";

const goSeek = createGoSeek();
const monitor = goSeek.startMonitoring({ interval: 2000 });
monitor.on("metrics", (sample) => console.log(sample));
// Later:
monitor.stop();
goSeek.dispose();`:n===`stopMonitoring`||n===`dispose`?`const goSeek = createGoSeek();
// Stop active monitors & release resources
goSeek.stopMonitoring();
goSeek.dispose();`:n===`lookupDns`?`import { lookupDns } from "go-seek";

const result = await lookupDns("example.com", { all: true });
console.log(result.addresses);`:n===`getDnsRecords`?`import { getDnsRecords } from "go-seek";

const res = await getDnsRecords("example.com", { types: ["A", "AAAA", "MX", "TXT"] });
console.log(res.records);`:n===`reverseDnsLookup`?`import { reverseDnsLookup } from "go-seek";

const ptr = await reverseDnsLookup("1.1.1.1");
console.log(ptr.hostnames);`:n===`getIpAddresses`?`import { getIpAddresses } from "go-seek";

const ips = getIpAddresses({ family: "all", includeInternal: false });
console.log(ips.ipv4, ips.ipv6);`:n===`getBasicNetworkInfo`||n===`getDnsServers`?`import { ${n} } from "go-seek";\n\nconst info = ${n}();\nconsole.log(info);`:n===`checkTcpConnectivity`?`import { checkTcpConnectivity } from "go-seek";

const res = await checkTcpConnectivity({ host: "1.1.1.1", port: 443, timeout: 3000 });
console.log(res.connected, res.latencyMs);`:n===`checkPortAccessibility`?`import { checkPortAccessibility } from "go-seek";

const res = await checkPortAccessibility("127.0.0.1", 5432, { timeout: 2000 });
console.log(res.accessible, res.status);`:n===`checkHttpConnectivity`||n===`checkHttpsConnectivity`?`import { ${n} } from "go-seek";\n\nconst res = await ${n}({ url: "${n.includes(`Https`)?`https`:`http`}://example.com", timeout: 4000 });\nconsole.log(res.statusCode, res.ok, res.latencyMs);`:n===`getPublicIp`?`import { getPublicIp } from "go-seek";

const pub = await getPublicIp({ family: "IPv4", timeout: 4000 });
console.log(pub.ipv4);`:n===`getPublicNetworkInfo`?`import { getPublicNetworkInfo } from "go-seek";

const net = await getPublicNetworkInfo({ includeIpv6: false, includeGeo: true });
console.log(net.ipv4, net.isp, net.country);`:n===`getAdvancedNetworkInfo`?`import { getAdvancedNetworkInfo } from "go-seek";

const report = await getAdvancedNetworkInfo({ mode: "basic" });
console.log(report.gateway, report.routes, report.wifi);`:n===`GoSeekError`||n===`createGoSeekError`||n===`isGoSeekError`?`import { createGoSeek, isGoSeekError } from "go-seek";

try {
  const goSeek = createGoSeek();
  goSeek.dispose();
  await goSeek.getCpuInfo();
} catch (err) {
  if (isGoSeekError(err)) console.error(err.code, err.message);
}`:r.includes(`network`)||r.includes(`dns`)||r.includes(`connectivity`)?`import { ${n} } from "go-seek";\n\nconst result = await ${n}();\nconsole.log(result);`:`import { createGoSeek } from "go-seek";\n\nconst goSeek = createGoSeek();\nconst data = await goSeek.${n}();\nconsole.log(data);\ngoSeek.dispose();`}function s(e=``){if(!e)return[];let t=new Map,n=`General`,r=!1,i=String(e).split(/\r?\n/),s=(e,n,r,i=``,s=``)=>{let c=String(e||``).replace(/`/g,``).replace(/\*\*/g,``).trim();if(!c||c.length<3||c.length>90)return;let l=c.toLowerCase(),u=t.get(l);if(u){!u.description&&r&&(u.description=r),!u.parameters&&i&&(u.parameters=i),!u.returns&&s&&(u.returns=s);return}let d=a(c,n);t.set(l,{name:c,category:n||`General`,parameters:i||`See example`,returns:s||`JSON / Promise`,description:String(r||``).replace(/`/g,``).replace(/\*\*/g,``).trim(),example:o(c,n),browserCompatible:d.browserCompatible,browserShort:d.browserShort,browserLevel:d.browserLevel,osSupport:d.osSupport})};for(let e=0;e<i.length;e+=1){let a=i[e];if(a.trim().startsWith("```")){r=!r;continue}if(r)[...a.matchAll(/\b((?:get|create|start|stop|clear|lookup|reverse|check|is)[A-Z][a-zA-Z0-9_]*)\s*\(([^)]*)\)/g)].forEach(e=>{let r=`${e[1]}(${e[2].trim()?`options`:``})`;!t.has(r.toLowerCase())&&!t.has(`${e[1]}()`.toLowerCase())&&s(r,n,`Documented in "${n}"`)});else{let t=a.match(/^#{2,3}\s+(?:\d+(?:\.\d+)?\.\s*)?(.+?)\s*$/);if(t){let r=t[1].replace(/`/g,``).trim(),a=r.match(/^([a-zA-Z_$][\w$.]*\([^)]*\))/);if(a){let t=``;for(let n=e+1;n<Math.min(e+5,i.length);n+=1){let e=i[n].trim();if(!(!e||e.startsWith(`#`)||e.startsWith("```"))){t=e;break}}s(a[1],n,t)}else/table of contents|license|installation|troubleshooting/i.test(r)||(n=r);continue}if(a.trim().startsWith(`|`)&&!/^\|\s*[-:]+/.test(a.trim())){let e=a.trim().replace(/^\||\|$/g,``).split(`|`).map(e=>e.trim());if(e.length>=2){let t=e[0],r=e[1];if(/^(method|area|parameter|option|api|platform|field|property)$/i.test(t.replace(/\*/g,``)))continue;if(/`?[a-zA-Z_$][\w$.]*\([^)]*\)`?/.test(t))s(t,n,r,e[2]||``,e[3]||``);else if(/`[a-zA-Z_$][\w$]*`/.test(r)){let e=t.replace(/\*\*/g,``).trim();[...r.matchAll(/`([^`]+)`/g)].map(e=>e[1]).forEach(t=>{s(t.includes(`(`)?t:`${t}()`,e||n,`${e} API exported by go-seek.`)})}}continue}let r=a.match(/^\s*[-*]\s+\*\*([^*]+)\*\*:?\s*(.+)$/);if(r){let e=r[1].trim();[...r[2].matchAll(/`([a-zA-Z_$][\w$.]*\([^)]*\))`/g)].map(e=>e[1]).forEach(t=>s(t,n,e))}}}return Array.from(t.values())}function c(e=``){if(!e)return[];let t=String(e).split(/\n(?=##\s+)/),n=[];for(let e of t){let t=e.split(/\r?\n/),r=t[0]?.match(/^##\s+(.+)$/);if(!r)continue;let i=r[1].trim();if(/^table of contents$/i.test(i))continue;let a=[],o=[],s=[],c=!1,l=``,u=[];for(let e=1;e<t.length;e+=1){let n=t[e];if(n.trim().startsWith("```")){c?(c=!1,s.push({lang:l,code:u.join(`
`).trim()})):(c=!0,l=n.trim().slice(3).trim(),u=[]);continue}if(c){u.push(n);continue}let r=n.trim();r&&r!==`---`&&!r.startsWith(`|`)&&(/^[-*]\s+/.test(r)?o.push(r.replace(/^[-*]\s+/,``).replace(/\*\*/g,``)):r.startsWith(`#`)||a.push(r.replace(/^>\s*/,``).replace(/\[![A-Z]+\]\s*/g,``).replace(/\*\*/g,``)))}n.push({id:i.toLowerCase().replace(/[^a-z0-9]+/g,`-`),title:i,paragraphs:a.slice(0,4),bullets:o.slice(0,12),codeBlocks:s.slice(0,3)})}return n}function l(e=``){if(!e)return[];let t=String(e).split(/\n(?=##\s+)/),n=[];for(let e of t){let t=e.split(/\r?\n/),r=t[0]?.match(/^##\s+\[?v?([\d.]+(?:-[\w.]+)?)\]?/i);if(!r)continue;let i=r[1],a=``,o=[];for(let e=1;e<t.length;e+=1){let n=t[e].trim();!a&&n.startsWith(`>`)&&!n.includes(`[!`)?a=n.replace(/^>\s*/,``).replace(/\*\*/g,``):/^\+\s+/.test(n)?o.push(n.replace(/^\+\s+/,``)):/^-\s+/.test(n)&&o.push(n.replace(/^-\s+/,``))}n.push({version:i,summary:a||o[0]||`Release v${i}`,highlights:o.slice(0,10)})}return n}async function u({bypassCache:a=!1}={}){if(!a&&typeof window<`u`)try{let e=JSON.parse(window.sessionStorage?.getItem(t)||`null`);if(e&&Date.now()-e.fetchedAt<n)return e.data}catch{}let[o,u,d,f,p]=await Promise.all([i(e.npmRegistryUrl),r(`${e.rawBaseUrl}/docs/USER_MANUAL.md`),r(`${e.rawBaseUrl}/README.md`),r(`${e.rawBaseUrl}/CHANGELOG.md`),r(`/srikanthy/Go-Seek-User-Manual.md`)]),m=o?.[`dist-tags`]?.latest||`latest`,h=o?.versions?.[m]||{},g=o?.time?.[m]||o?.time?.modified||null,_=Object.keys(o?.versions||{}).reverse(),v=u||d||o?.readme||p||``,y=s([u,d||o?.readme,p].filter(Boolean).join(`

`)),b=c(v),x=l(f||``),S=x.find(e=>e.version===m)||x[0]||{version:m,summary:h.description||`Latest published release on npm.`,highlights:[]},C=Object.keys(h.dependencies||{}).length,w=u?`Live GitHub (USER_MANUAL.md) + npm Registry`:d?`Live GitHub (README.md) + npm Registry`:o?.readme?`Live npm Registry`:`Bundled Offline Fallback`,T={meta:{packageName:o?.name||e.packageName,version:m,codename:h.versionName||``,description:h.description||o?.description||`Cross-platform operating-system and hardware information utilities for Node.js, Electron, and browsers.`,license:h.license||o?.license||`MIT`,nodeRequirement:h.engines?.node||`>=20`,runtimeDependencies:C,unpackedSizeBytes:h.dist?.unpackedSize||null,publishedAt:g,allVersions:_,npmUrl:e.npmPageUrl,repoUrl:e.repoUrl,sourceLabel:w,fetchedAt:new Date().toISOString()},latestRelease:S,changelogReleases:x,parameters:y,sections:b,rawManualMarkdown:v};if(typeof window<`u`)try{window.sessionStorage?.setItem(t,JSON.stringify({fetchedAt:Date.now(),data:T}))}catch{}return T}export{u as n,e as t};