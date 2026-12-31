import { getActiveServiceUrls } from "./utils/serviceUrls";

const logotext = "Srikanth";
const meta = {
    title: "Yepalagunta Srikanth | Full-Stack & Distributed Systems Engineer",
    description: "Software Engineer specializing in Distributed Systems, Spring Boot Microservices, and Modern React Applications. Building high-performance, resilient software.",
};

const introdata = {
    title: "I’m Yepalagunta Srikanth",
    subtitle: "Software Engineer & Distributed Systems Architect",
    animated: {
        first: "Full-Stack Software Engineer",
        second: "Spring Boot Microservices Architect",
        third: "Distributed Systems & REST APIs",
        fourth: "Full-Stack Enterprise Architect",
        fifth: "High-Performance React Architectures",
    },
    description: "Engineering scalable Spring Boot microservices, robust REST APIs, and high-performance React applications. Experienced in Warehouse Management Systems (WMS), Linux kernel sysfs telemetry, and resilient enterprise architectures.",
    your_img_url: "https://images.unsplash.com/photo-1514790193030-c89d266d5a9d",
    highlights: [
        { label: "Core Focus", val: "Microservices & Distributed Systems" },
        { label: "Backend", val: "Spring Boot 3, Java 17, MySQL" },
        { label: "Frontend", val: "React.js, Redux, Electron" },
        { label: "Domains", val: "WMS, Host Telemetry, Enterprise Systems" },
    ]
};

const dataabout = {
    title: "a bit about myself",
    aboutme: "Software Engineer with deep experience in Warehouse Management Systems (WMS), Inventory & Order Management, and Distributed Enterprise Systems. Skilled in architecting microservices and RESTful APIs with Java and Spring Boot, and responsive frontends using React.js and Redux. Passionate about distributed computing, database optimization with MySQL, and building reliable systems across the SDLC.",
};

const worktimeline = [
    {
        jobtitle: "Software Engineer",
        where: "Vyshnavi Information Technologies Pvt Ltd",
        date: "January 2024 – Present",
    },
    {
        jobtitle: "Software Engineer Trainee",
        where: "Vyshnavi Information Technologies Pvt Ltd",
        date: "July 2023 – December 2023",
    },
];

const skills = [
    { name: "Distributed Microservices", value: 95 },
    { name: "Microservices", value: 90 },
    { name: "Java 17", value: 92 },
    { name: "Spring Boot", value: 90 },
    { name: "Spring Security & JWT", value: 88 },
    { name: "Spring Data JPA", value: 88 },
    { name: "RESTful APIs", value: 95 },
    { name: "MySQL & Database Optimization", value: 85 },
    { name: "React.js", value: 90 },
    { name: "Redux", value: 82 },
    { name: "JavaScript (ES6+)", value: 90 },
    { name: "Electron & Linux sysfs", value: 85 },
    { name: "WMS (Warehouse Management Systems)", value: 92 },
    { name: "Inventory & Order Management", value: 90 },
    { name: "Docker & Containerization", value: 80 },
    { name: "Git & CI/CD", value: 85 },
];

const skillGroups = {
    Core: ["Distributed Systems", "Microservices", "Java", "Spring Boot", "React.js", "SQL", "Git"],
    Backend: ["Spring Boot 3", "Spring Security (JWT)", "Spring Data JPA", "Hibernate", "RESTful APIs", "Microservices Architecture"],
    Frontend: ["React.js", "Redux", "Bootstrap", "Material UI", "Electron IPC", "HTML5 & CSS3"],
    DatabasesAndDevOps: ["MySQL", "Docker", "PostgreSQL", "Git", "Maven"],
    Tools: ["Maven", "IntelliJ IDEA", "VS Code", "GitHub Actions", "Postman"],
    Domains: ["Warehouse Management Systems (WMS)", "Inventory & Order Logistics", "Host Diagnostics Telemetry", "SDLC"],
};

const services = [
    {
        title: "Distributed Microservices & Backend Systems",
        description:
            "Design and build resilient, distributed backend microservices with Java and Spring Boot, secure JWT authentication, and high-throughput RESTful endpoints.",
    },
    {
        title: "Microservices & Distributed Architecture",
        description:
            "Architect and implement decoupled microservices using Java and Spring Boot, including stateless JWT security, inter-service communication, and independent database models.",
    },
    {
        title: "Robust Backend & REST APIs",
        description:
            "Build robust, production-ready RESTful APIs with Spring Boot, Spring Security, Spring Data JPA, and Hibernate, optimized for high throughput and security.",
    },
    {
        title: "Modern Responsive Frontends",
        description:
            "Develop single-page applications and desktop tools with React.js, Redux, and Electron, featuring responsive mobile-first layouts, accessible UI, and real-time state sync.",
    },
    {
        title: "WMS & Supply Chain Solutions",
        description:
            "Engineer end-to-end warehouse management workflows including inventory receiving, put-away, wave picking, packing, shipping, and order dispatching.",
    },
    {
        title: "Database Design & Optimization",
        description:
            "Design relational schemas, optimize indexing strategies and complex queries with MySQL, and manage automated schema evolutions across microservice databases.",
    },
];

const products = [
    {
        id: "go-seeker",
        title: "Go Seeker",
        tagline: "Deep Hardware Diagnostic & Real-Time Host Telemetry Suite for Ubuntu / Linux",
        category: "Ubuntu & System Diagnostics",
        badge: "Ubuntu / Linux Native",
        status: "Production Ready",
        img: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80",
        description: "An advanced desktop hardware diagnostic and real-time host inspection tool engineered specifically for Ubuntu and Linux. Directly reads authentic hardware telemetry from the host by querying Linux kernel sysfs (/sys), native OS drivers, and system interfaces—delivering per-core CPU clock speeds, memory module topologies, GPU controllers, motherboard, and BIOS specifications with zero browser-level approximations.",
        architecture: "Sandboxed Electron IPC bridge architecture (nodeIntegration: false, contextIsolation: true) exposing a secure read-only window.deviceHardware.getSnapshot() contract. Gathers authentic host metrics via systeminformation and kernel sysfs on Linux, paired with a React interface running a 1-second real-time telemetry polling loop.",
        techStack: [
            "Ubuntu",
            "Linux Kernel",
            "Electron",
            "React.js",
            "systeminformation",
            "Node.js",
            "IPC Bridge",
        ],
        features: [
            "Deep hardware inspection via Linux kernel sysfs (/sys) & native OS interfaces",
            "Real-time 1-second telemetry polling for per-core CPU clock frequencies and memory load",
            "Granular memory module layout, RAM timings, and DIMM slot topology",
            "Motherboard, BIOS version, GPU graphics controllers, and OS build telemetry",
            "Packaged for Ubuntu (DEB & AppImage) and Linux ARM64 (Raspberry Pi)",
            "Strict zero-guesswork design: reports authentic host metrics without fabricated fallbacks",
            "Exportable hardware snapshot reports for system benchmarking & audit compliance",
        ],
        link: "https://github.com/Srikanthy12866/Go-Seek",
        github: "https://github.com/Srikanthy12866/Go-Seek",
        stats: {
            targetOS: "Ubuntu (DEB / AppImage)",
            telemetry: "1s Real-Time Polling",
            architecture: "Sandboxed Electron IPC",
            accuracy: "Kernel Native (/sys)",
        },
    },
    {
        id: "npm-go-seek",
        title: "go-seek (npm Package)",
        tagline: "Zero-Dependency Cross-Platform OS, Hardware & Network Diagnostics for Node.js, Electron & Browsers",
        category: "Open-Source npm Packages",
        badge: "npm • v1.2.0 • MIT",
        status: "Published",
        img: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80",
        description: "A zero-dependency, dual-target npm library and CLI (npm install go-seek / npx go-seek) providing cross-platform OS/hardware inventory, battery/process/environment detection, live metrics with threshold alerts, TLS inspection, privacy redaction, opt-in elevated snapshots, and full network/DNS/proxy/VPN diagnostics for Node.js, Electron, and browsers.",
        architecture: "Zero-runtime-dependency pure-ESM package publishing src/ directly with zero bundler overhead and verified via Node.js built-in node:test. Ships conditional package exports (node vs. browser), bundled .d.ts type declarations, an interactive User Manual, and a createGoSeek() lifecycle contract with explicit dispose() cleanup.",
        techStack: [
            "Node.js (>=20)",
            "npm",
            "ESM",
            "Electron",
            "TypeScript (.d.ts)",
            "node:test",
        ],
        features: [
            "Zero runtime dependencies — pure Node.js built-ins and native OS collectors",
            "Simple install via npm install go-seek with bundled TypeScript declarations (.d.ts)",
            "Dual-target conditional exports for Node.js / Electron and browser runtimes (go-seek/browser)",
            "Structured availability envelopes for getSnapshot(), getElevatedSnapshot(), getMetrics(), and getCapabilities()",
            "Built-in DNS, TCP/Port/HTTP/HTTPS connectivity, TLS cert inspection, latency/jitter, Wi-Fi, routing, proxy, VPN, and firewall diagnostics",
            "CLI (npx go-seek), battery/power, running processes, container/WSL/VM detection, privacy redaction, and monitor threshold alerts",
            "Complete downloadable User Manual and searchable API parameter reference",
        ],
        link: "https://www.npmjs.com/package/go-seek",
        github: "https://github.com/Srikanthy12866/npm-go-seek",
        manualRoute: "/products/go-seek-manual",
        manualDownloadPath: "Go-Seek-User-Manual.md",
        stats: {
            version: "v1.2.0 (black-cat)",
            runtime: "Node >=20 / Browser",
            dependencies: "0 Runtime Deps",
            testing: "node:test (153 tests)",
        },
    },
];

const dataportfolio = products.map((p) => ({
    img: p.img,
    description: p.title + " - " + p.tagline,
    link: p.link,
}));

// Backend API configuration for Contact & Tickets (Auto-rotates Days 1–15 / Days 16–31 on Render)
const activeServiceUrls = getActiveServiceUrls();
const BACKEND_BASE_URL = activeServiceUrls.backendUrl;
const AUTH_BASE_URL = activeServiceUrls.authUrl;

const contactConfig = {
    YOUR_EMAIL: "srikanthy12866@gmail.com",
    description: "Feel free to reach out for collaborations, architecture discussions, or enterprise projects.",
    backendBaseUrl: BACKEND_BASE_URL,
    authBaseUrl: AUTH_BASE_URL,
    authEndpoint: `${AUTH_BASE_URL}/api/auth/login`,
    authRegisterEndpoint: `${AUTH_BASE_URL}/api/auth/register`,
    apiEndpoint: `${BACKEND_BASE_URL}/api/contact`,
    ticketEndpoint: `${BACKEND_BASE_URL}/api/tickets`,
    myTicketsEndpoint: `${BACKEND_BASE_URL}/api/tickets/my`,
    adminTicketsEndpoint: `${BACKEND_BASE_URL}/api/tickets/admin/all`,
    highlightedTicketsEndpoint: `${BACKEND_BASE_URL}/api/tickets/highlighted`,
    adminDashboardEndpoint: `${BACKEND_BASE_URL}/api/admin/dashboard`,
    adminTestNotificationEndpoint: `${BACKEND_BASE_URL}/api/admin/notifications/test`,
    adminAuthOverviewEndpoint: `${AUTH_BASE_URL}/api/auth/admin/overview`,
    chatBaseEndpoint: `${BACKEND_BASE_URL}/api/chat`,
    grievancesEndpoint: `${BACKEND_BASE_URL}/api/grievances`,
    myGrievancesEndpoint: `${BACKEND_BASE_URL}/api/grievances/my`,
    adminGrievancesEndpoint: `${BACKEND_BASE_URL}/api/grievances/admin/all`,
    donationsEndpoint: `${BACKEND_BASE_URL}/api/donations`,
    adminAiEndpoint: `${BACKEND_BASE_URL}/api/admin/ai`,
};

const socialprofils = {
    github: "https://github.com/Srikanthy12866?tab=repositories",
    facebook: "https://www.facebook.com/srikanth12866/?locale=en_GB",
    linkedin: "https://www.linkedin.com/in/sri12866/",
    instagram: "https://www.instagram.com/sri.12866/"
};

// Resume URL routed securely through backend proxy (Goal 5: no exposed API keys)
const resume = `${BACKEND_BASE_URL}/api/resume/download`;

export {
    meta,
    dataabout,
    dataportfolio,
    products,
    worktimeline,
    skills,
    services,
    introdata,
    contactConfig,
    socialprofils,
    logotext,
    resume,
    skillGroups,
    BACKEND_BASE_URL,
};
