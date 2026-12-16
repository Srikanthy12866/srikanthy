import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer as createViteServer } from "vite";
import { installBrowserGlobals, mockJsonResponse } from "./helpers/testEnv.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

installBrowserGlobals();
const vite = await createViteServer({
  root: PROJECT_ROOT,
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "silent",
});

after(async () => {
  await vite.close();
});

const {
  buildLocalAnswer,
  askPortfolioAssistant,
  INITIAL_ASSISTANT_MESSAGE,
} = await vite.ssrLoadModule("/src/utils/chatbotKnowledge.js");
const { default: PortfolioChatbot } = await vite.ssrLoadModule(
  "/src/components/PortfolioChatbot/PortfolioChatbot.jsx"
);

describe("Portfolio & Products AI Assistant Chatbot", () => {
  beforeEach(() => {
    installBrowserGlobals();
  });

  it("renders floating Ask AI launcher button cleanly for all users", () => {
    const html = renderToStaticMarkup(
      React.createElement(MemoryRouter, null, React.createElement(PortfolioChatbot))
    );
    assert.ok(html.includes("Ask AI"));
    assert.ok(html.includes("sri-chatbot-fab"));
  });

  it("exposes an accurate initial welcome message with valid internal routes", () => {
    assert.equal(INITIAL_ASSISTANT_MESSAGE.role, "assistant");
    assert.ok(INITIAL_ASSISTANT_MESSAGE.content.includes("Srikanth"));
    assert.ok(INITIAL_ASSISTANT_MESSAGE.suggestedLinks.some((l) => l.path === "/products"));
    assert.ok(INITIAL_ASSISTANT_MESSAGE.suggestedLinks.some((l) => l.path === "/about"));
  });

  it("answers queries about Srikanth's profile, experience, skills, contact, and Go Seeker locally", () => {
    const bio = buildLocalAnswer("Who is Srikanth Yepalagunta?");
    assert.ok(bio.reply.includes("Yepalagunta Srikanth"));
    assert.ok(bio.reply.includes("Vyshnavi"));

    const product = buildLocalAnswer("Tell me about Go Seeker hardware telemetry");
    assert.ok(product.reply.includes("Go Seeker"));
    assert.ok(product.suggestedLinks.some((l) => l.path === "/products"));

    const download = buildLocalAnswer("How can I download Go-Seek on Ubuntu Linux?");
    assert.ok(download.reply.includes(".deb"));
    assert.ok(download.reply.includes(".AppImage"));

    const skills = buildLocalAnswer("What is Srikanth's Spring Boot and React tech stack?");
    assert.ok(skills.reply.includes("Spring Boot"));
    assert.ok(skills.reply.includes("React"));

    const contact = buildLocalAnswer("How do I hire or email Srikanth?");
    assert.ok(contact.reply.includes("srikanthy12866@gmail.com"));

    const resume = buildLocalAnswer("Can I download his resume PDF?");
    assert.equal(resume.includeResumeAction, true);
  });

  it("uses live Gemini assistant response when API succeeds and falls back cleanly on network error", async () => {
    globalThis.fetch = async () =>
      mockJsonResponse(200, {
        reply: "Srikanth Yepalagunta built Go Seeker for real-time Ubuntu kernel sysfs diagnostics.",
        suggestedLinks: [{ label: "Explore Go Seeker", path: "/products" }],
        followUpQuestions: ["How do I install Go Seeker?"],
        source: "gemini",
      });

    const live = await askPortfolioAssistant("What did Srikanth build?");
    assert.equal(live.source, "gemini");
    assert.ok(live.reply.includes("Go Seeker"));
    assert.equal(live.suggestedLinks[0].path, "/products");

    // Simulate network failure -> seamless local knowledge fallback
    globalThis.fetch = async () => {
      throw new Error("Network offline");
    };
    const fallback = await askPortfolioAssistant("What is Go Seeker?");
    assert.equal(fallback.source, "local");
    assert.ok(fallback.reply.includes("Go Seeker"));
  });

  it("rejects blank messages safely", async () => {
    await assert.rejects(() => askPortfolioAssistant("   "), /Please enter a question/);
  });
});
