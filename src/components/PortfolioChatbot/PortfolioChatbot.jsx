import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiMessageSquare,
  FiX,
  FiSend,
  FiRefreshCw,
  FiArrowRight,
  FiDownload,
  FiCpu,
} from "react-icons/fi";
import {
  INITIAL_ASSISTANT_MESSAGE,
  askPortfolioAssistant,
} from "../../utils/chatbotKnowledge";
import { triggerResumeDownload } from "../../utils/getResume";
import "./style.css";

const STORAGE_KEY = "srikanth_ai_assistant_chat_v1";
const MAX_INPUT_LEN = 500;

export default function PortfolioChatbot() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {
      // ignore storage errors
    }
    return [INITIAL_ASSISTANT_MESSAGE];
  });
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [downloadingResume, setDownloadingResume] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-24)));
    } catch (_) {
      // ignore quota errors
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      const t = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [isOpen, messages, isTyping]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const sendQuestion = async (questionText) => {
    const trimmed = String(questionText || "").trim();
    if (!trimmed || isTyping) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed.slice(0, MAX_INPUT_LEN),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setIsTyping(true);

    try {
      const res = await askPortfolioAssistant(userMsg.content, nextHistory);
      const botMsg = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: res.reply,
        suggestedLinks: res.suggestedLinks || [],
        followUpQuestions: res.followUpQuestions || [],
        includeResumeAction: Boolean(res.includeResumeAction),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (_) {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-err-${Date.now()}`,
          role: "assistant",
          content:
            "I couldn’t process that request right now. Please try asking about Srikanth Yepalagunta, his skills, or Go Seeker!",
          suggestedLinks: [
            { label: "Explore Products", path: "/products" },
            { label: "Contact Srikanth", path: "/contact" },
          ],
          followUpQuestions: ["Who is Srikanth?", "What is Go Seeker?"],
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const handleResetChat = () => {
    setMessages([INITIAL_ASSISTANT_MESSAGE]);
    setInput("");
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch (_) {
      // ignore
    }
  };

  const handleNavigate = (path) => {
    if (!path) return;
    navigate(path);
  };

  const handleResumeDownload = async () => {
    if (downloadingResume) return;
    setDownloadingResume(true);
    try {
      await triggerResumeDownload("Srikanth_Yepalagunta_Resume.pdf");
    } finally {
      setTimeout(() => setDownloadingResume(false), 1200);
    }
  };

  const lastAssistantMsg = [...messages].reverse().find((m) => m.role === "assistant");
  const activeSuggestions =
    !isTyping && Array.isArray(lastAssistantMsg?.followUpQuestions)
      ? lastAssistantMsg.followUpQuestions.slice(0, 3)
      : [];

  return (
    <div className="sri-chatbot-root" aria-live="polite">
      {isOpen && (
        <section
          className="sri-chatbot-panel"
          role="dialog"
          aria-label="Srikanth Portfolio and Product AI Assistant"
        >
          {/* Header */}
          <header className="sri-chatbot-header">
            <div className="sri-chatbot-brand">
              <div className="sri-chatbot-avatar" aria-hidden="true">
                <FiCpu />
              </div>
              <div>
                <h4 className="sri-chatbot-title">Srikanth AI Assistant</h4>
                <div className="sri-chatbot-subtitle">
                  <span className="sri-chatbot-dot" aria-hidden="true" />
                  Profile &amp; Products Guide
                </div>
              </div>
            </div>
            <div className="sri-chatbot-header-actions">
              <button
                type="button"
                className="sri-chatbot-icon-btn"
                onClick={handleResetChat}
                title="Reset conversation"
                aria-label="Reset conversation"
              >
                <FiRefreshCw />
              </button>
              <button
                type="button"
                className="sri-chatbot-icon-btn"
                onClick={() => setIsOpen(false)}
                title="Minimize assistant"
                aria-label="Close assistant"
              >
                <FiX />
              </button>
            </div>
          </header>

          {/* Messages */}
          <div className="sri-chatbot-messages">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`sri-chatbot-row ${msg.role === "user" ? "is-user" : "is-assistant"}`}
              >
                <div className="sri-chatbot-bubble">
                  <div className="sri-chatbot-text">
                    {String(msg.content || "")
                      .split("\n")
                      .map((line, idx) => (
                        <p key={idx} className={line.trim() === "" ? "is-spacer" : ""}>
                          {line}
                        </p>
                      ))}
                  </div>

                  {msg.role === "assistant" &&
                    ((Array.isArray(msg.suggestedLinks) && msg.suggestedLinks.length > 0) ||
                      msg.includeResumeAction) && (
                      <div className="sri-chatbot-links">
                        {(msg.suggestedLinks || []).map((lnk, i) => (
                          <button
                            key={`${lnk.path}-${i}`}
                            type="button"
                            className="sri-chatbot-link-pill"
                            onClick={() => handleNavigate(lnk.path)}
                          >
                            <span>{lnk.label}</span>
                            <FiArrowRight />
                          </button>
                        ))}
                        {msg.includeResumeAction && (
                          <button
                            type="button"
                            className="sri-chatbot-link-pill is-resume"
                            onClick={handleResumeDownload}
                            disabled={downloadingResume}
                          >
                            <FiDownload />
                            <span>{downloadingResume ? "Downloading…" : "Download Resume PDF"}</span>
                          </button>
                        )}
                      </div>
                    )}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="sri-chatbot-row is-assistant">
                <div className="sri-chatbot-bubble is-typing" aria-label="Assistant is typing">
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Contextual Quick-Question Chips */}
          {activeSuggestions.length > 0 && (
            <div className="sri-chatbot-suggestions" aria-label="Suggested questions">
              {activeSuggestions.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="sri-chatbot-chip"
                  onClick={() => sendQuestion(q)}
                  disabled={isTyping}
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input Form */}
          <form className="sri-chatbot-form" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              className="sri-chatbot-input"
              placeholder="Ask about Srikanth, skills, or Go Seeker…"
              value={input}
              maxLength={MAX_INPUT_LEN}
              onChange={(e) => setInput(e.target.value)}
              disabled={isTyping}
              aria-label="Ask a question about Srikanth or his products"
            />
            <button
              type="submit"
              className="sri-chatbot-send-btn"
              disabled={isTyping || !input.trim()}
              aria-label="Send message"
            >
              <FiSend />
            </button>
          </form>
        </section>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        className={`sri-chatbot-fab ${isOpen ? "is-open" : ""}`}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close Srikanth AI Assistant" : "Open Srikanth AI Assistant"}
        title="Ask about Srikanth & Products"
      >
        {isOpen ? (
          <FiX className="sri-chatbot-fab-icon" />
        ) : (
          <>
            <FiMessageSquare className="sri-chatbot-fab-icon" />
            <span className="sri-chatbot-fab-label">Ask AI</span>
          </>
        )}
      </button>
    </div>
  );
}
