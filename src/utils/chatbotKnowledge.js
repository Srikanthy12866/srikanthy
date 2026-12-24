import {
  introdata,
  dataabout,
  worktimeline,
  skills,
  skillGroups,
  services,
  products,
  contactConfig,
  socialprofils,
} from "../content_option";

import { AI_AGENT_URL } from "./serviceUrls.js";

const AI_AGENT_BASE_URL = AI_AGENT_URL;

export const ASSISTANT_ENDPOINT = `${AI_AGENT_BASE_URL.replace(/\/+$/, "")}/api/public/assistant/chat`;

export const STARTER_QUESTIONS = [
  "Who is Srikanth Yepalagunta?",
  "What is Go Seeker?",
  "What are Srikanth's core skills?",
  "How can I download Go-Seek?",
  "How can I hire or contact Srikanth?",
];

export const INITIAL_ASSISTANT_MESSAGE = {
  id: "welcome-msg",
  role: "assistant",
  content:
    "Hi! I’m Srikanth’s AI Assistant. Ask me anything about Yepalagunta Srikanth — his engineering experience, skills, services, or his products like Go Seeker!",
  suggestedLinks: [
    { label: "Explore Products", path: "/products" },
    { label: "About Srikanth", path: "/about" },
    { label: "Hire / Contact", path: "/contact?type=hire" },
  ],
  followUpQuestions: STARTER_QUESTIONS.slice(0, 3),
  includeResumeAction: false,
};

/**
 * Queries the live Gemini-powered portfolio assistant API first, and falls back
 * seamlessly to the local verified content_option.js knowledge engine if offline.
 */
export async function askPortfolioAssistant(message, history = []) {
  const cleanMessage = String(message || "").trim().slice(0, 500);
  if (!cleanMessage) {
    throw new Error("Please enter a question.");
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 18000);

  try {
    const compactHistory = (Array.isArray(history) ? history : [])
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && m.content)
      .slice(-6)
      .map((m) => ({
        role: m.role,
        content: String(m.content).slice(0, 600),
      }));

    const res = await fetch(ASSISTANT_ENDPOINT, {
      method: "POST",
      mode: "cors",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        message: cleanMessage,
        history: compactHistory,
      }),
      signal: controller.signal,
    });

    if (res.status === 429) {
      return {
        ...buildLocalAnswer(cleanMessage),
        source: "local-fallback",
      };
    }

    if (res.ok) {
      const data = await res.json();
      if (data && typeof data.reply === "string" && data.reply.trim()) {
        const lowerQ = cleanMessage.toLowerCase();
        const wantsResume =
          lowerQ.includes("resume") || lowerQ.includes("cv") || lowerQ.includes("curriculum");
        return {
          reply: data.reply.trim(),
          suggestedLinks: Array.isArray(data.suggestedLinks) ? data.suggestedLinks : [],
          followUpQuestions: Array.isArray(data.followUpQuestions) ? data.followUpQuestions : [],
          includeResumeAction: wantsResume,
          source: data.source || "gemini",
        };
      }
    }
  } catch (_) {
    // Fall through to deterministic local knowledge engine when offline or waking
  } finally {
    clearTimeout(timeoutId);
  }

  return buildLocalAnswer(cleanMessage);
}

/**
 * Deterministic client-side knowledge engine synced directly with content_option.js
 */
export function buildLocalAnswer(rawQuery) {
  const q = String(rawQuery || "").toLowerCase().trim();
  const flagship = products[0] || {};

  if (q.includes("resume") || q.includes("cv") || (q.includes("pdf") && !q.includes("go seek"))) {
    return {
      reply:
        "You can download Yepalagunta Srikanth’s latest PDF resume right away using the button below (or anytime from the right-hand quick action dock).",
      suggestedLinks: [
        { label: "About Srikanth", path: "/about" },
        { label: "Hire Srikanth", path: "/contact?type=hire" },
      ],
      followUpQuestions: [
        "What is Srikanth's work experience?",
        "What are Srikanth's top technical skills?",
        "How can I contact Srikanth?",
      ],
      includeResumeAction: true,
      source: "local",
    };
  }

  if (
    q.includes("download") ||
    q.includes("install") ||
    q.includes("deb") ||
    q.includes("appimage") ||
    q.includes("ubuntu") ||
    q.includes("linux") ||
    q.includes("raspberry")
  ) {
    return {
      reply:
        `${flagship.title || "Go Seeker"} is packaged natively for Ubuntu and Linux (x86_64 amd64 & ARM64 / Raspberry Pi).\n` +
        `• Download standalone .deb or .AppImage packages directly from the Products page.\n` +
        `• Or run from source (${flagship.github || "https://github.com/Srikanthy12866/Go-Seek"}) with Node.js >= 18 using 'npm run desktop'.`,
      suggestedLinks: [
        { label: "Open Download Center", path: "/products" },
        { label: "Report an Issue", path: "/contact?tab=ticket" },
      ],
      followUpQuestions: [
        "What hardware metrics does Go Seeker inspect?",
        "How is Go Seeker architected?",
        "Who built Go Seeker?",
      ],
      includeResumeAction: false,
      source: "local",
    };
  }

  if (
    q.includes("go seek") ||
    q.includes("go-seek") ||
    q.includes("goseek") ||
    q.includes("product") ||
    q.includes("project") ||
    q.includes("telemetry") ||
    q.includes("hardware") ||
    q.includes("sysfs")
  ) {
    const topFeatures = (flagship.features || []).slice(0, 4).map((f) => `• ${f}`).join("\n");
    return {
      reply:
        `${flagship.title || "Go Seeker"} — ${flagship.tagline || "Deep Hardware Diagnostic & Real-Time Host Telemetry Suite"}.\n` +
        `${topFeatures}\n` +
        `Tech stack: ${(flagship.techStack || []).join(", ")}.\n` +
        `Alongside Go Seeker, Srikanth also engineered this distributed portfolio & support ecosystem (Spring Boot microservices for Auth/OTP, Ticketing & Encrypted Chat, Email, and an Autonomous AI Ticket Agent).`,
      suggestedLinks: [
        { label: "View Products", path: "/products" },
        { label: "Share a Suggestion", path: "/suggestion" },
      ],
      followUpQuestions: [
        "How can I download Go Seeker for Ubuntu?",
        "What tech stack does Srikanth use?",
        "How can I report a bug or feature suggestion?",
      ],
      includeResumeAction: false,
      source: "local",
    };
  }

  if (
    q.includes("experience") ||
    q.includes("work") ||
    q.includes("career") ||
    q.includes("company") ||
    q.includes("vyshnavi") ||
    q.includes("job") ||
    q.includes("wms")
  ) {
    const timelineLines = worktimeline
      .map((w) => `• ${w.jobtitle} at ${w.where} (${w.date})`)
      .join("\n");
    return {
      reply:
        `Here is Srikanth’s professional experience:\n${timelineLines}\n\n` +
        `${dataabout.aboutme}`,
      suggestedLinks: [
        { label: "Full About Page", path: "/about" },
        { label: "Hire / Consult", path: "/contact?type=hire" },
      ],
      followUpQuestions: [
        "Can I download Srikanth's resume?",
        "What services does Srikanth offer?",
        "What products has Srikanth built?",
      ],
      includeResumeAction: true,
      source: "local",
    };
  }

  if (
    q.includes("skill") ||
    q.includes("tech") ||
    q.includes("stack") ||
    q.includes("java") ||
    q.includes("spring") ||
    q.includes("react") ||
    q.includes("backend") ||
    q.includes("frontend") ||
    q.includes("database") ||
    q.includes("microservice")
  ) {
    const topSkills = skills.slice(0, 8).map((s) => s.name).join(", ");
    return {
      reply:
        `Srikanth’s core technical stack includes: ${topSkills}.\n` +
        `• Backend: ${(skillGroups.Backend || []).join(", ")}\n` +
        `• Frontend & Desktop: ${(skillGroups.Frontend || []).join(", ")}\n` +
        `• Databases & DevOps: ${(skillGroups.DatabasesAndDevOps || []).join(", ")}\n` +
        `• Domains: ${(skillGroups.Domains || []).join(", ")}`,
      suggestedLinks: [
        { label: "Skills & Services", path: "/about" },
        { label: "Explore Products", path: "/products" },
      ],
      followUpQuestions: [
        "What services does Srikanth provide?",
        "Tell me about Go Seeker",
        "How can I hire Srikanth?",
      ],
      includeResumeAction: false,
      source: "local",
    };
  }

  if (q.includes("service") || q.includes("offer") || q.includes("build for") || q.includes("freelance") || q.includes("consult")) {
    const serviceList = services.slice(0, 5).map((s) => `• ${s.title}`).join("\n");
    return {
      reply:
        `Srikanth offers end-to-end engineering and architecture services:\n${serviceList}\n` +
        `You can send a collaboration or hiring inquiry directly from the Contact page.`,
      suggestedLinks: [
        { label: "Hire Srikanth", path: "/contact?type=hire" },
        { label: "View All Services", path: "/about" },
      ],
      followUpQuestions: [
        "How do I contact Srikanth?",
        "What is Srikanth's work experience?",
        "Can I see his products?",
      ],
      includeResumeAction: false,
      source: "local",
    };
  }

  if (
    q.includes("contact") ||
    q.includes("hire") ||
    q.includes("email") ||
    q.includes("reach") ||
    q.includes("linkedin") ||
    q.includes("github") ||
    q.includes("social")
  ) {
    return {
      reply:
        `You can connect with Yepalagunta Srikanth anytime:\n` +
        `• Email: ${contactConfig.YOUR_EMAIL}\n` +
        `• GitHub: ${socialprofils.github}\n` +
        `• LinkedIn: ${socialprofils.linkedin}\n` +
        `• Direct Portal Contact / Hire Form: /contact (registered users also get encrypted 1-on-1 Direct Chat!).`,
      suggestedLinks: [
        { label: "Hire / Contact Form", path: "/contact?type=hire" },
        { label: "Report Product Issue", path: "/contact?tab=ticket" },
      ],
      followUpQuestions: [
        "Can I download Srikanth's resume?",
        "What products has Srikanth built?",
        "How can I support Srikanth's work?",
      ],
      includeResumeAction: true,
      source: "local",
    };
  }

  if (q.includes("donat") || q.includes("support") || q.includes("upi") || q.includes("sponsor") || q.includes("phonepe")) {
    return {
      reply:
        "You can support Srikanth’s open-source and product development on the Developer Sponsorship page (/sponsor) with 0% platform fees — either via GitHub Sponsors (github.com/sponsors/Srikanthy12866, one-time or monthly with automatic verification) or UPI / PhonePe PG (from ₹1 upwards).",
      suggestedLinks: [{ label: "Support / Sponsor", path: "/sponsor" }],
      followUpQuestions: [
        "What products has Srikanth built?",
        "Who is Srikanth Yepalagunta?",
      ],
      includeResumeAction: false,
      source: "local",
    };
  }

  if (
    q.includes("who") ||
    q.includes("srikanth") ||
    q.includes("about") ||
    q.includes("intro") ||
    q.includes("yourself") ||
    q.includes("language") ||
    q.includes("hello") ||
    q.includes("hi")
  ) {
    return {
      reply:
        `Yepalagunta Srikanth is a ${introdata.subtitle} currently working as a Software Engineer at Vyshnavi Information Technologies Pvt Ltd.\n` +
        `${introdata.description}\n` +
        `Spoken languages: English, Telugu, and Hindi.`,
      suggestedLinks: [
        { label: "About Srikanth", path: "/about" },
        { label: "Explore Products", path: "/products" },
        { label: "Hire / Contact", path: "/contact?type=hire" },
      ],
      followUpQuestions: [
        "What is Go Seeker?",
        "What are Srikanth's core technical skills?",
        "Can I download Srikanth's resume?",
      ],
      includeResumeAction: true,
      source: "local",
    };
  }

  return {
    reply:
      `I’m Srikanth Yepalagunta’s Portfolio & Product Assistant! I can help you with:\n` +
      `• Srikanth’s background, work experience, and PDF resume\n` +
      `• Technical skills (Java, Spring Boot Microservices, React.js, Electron, WMS, MySQL)\n` +
      `• Go Seeker (Ubuntu/Linux hardware diagnostics & real-time telemetry suite)\n` +
      `• Hiring, collaboration, issue reporting, or developer support.`,
    suggestedLinks: [
      { label: "Explore Products", path: "/products" },
      { label: "About Srikanth", path: "/about" },
      { label: "Contact / Hire", path: "/contact" },
    ],
    followUpQuestions: STARTER_QUESTIONS.slice(0, 3),
    includeResumeAction: false,
    source: "local",
  };
}
