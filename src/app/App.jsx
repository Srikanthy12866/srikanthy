import React, { useEffect, useState } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import { BrowserRouter as Router, useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import AppRoutes from "./routes";
import Headermain from "../header";
import AnimatedCursor from "../hooks/AnimatedCursor";
import ThemeEffects from "../components/ThemeEffects/ThemeEffects";
import ErrorBoundary from "../components/ErrorBoundary";
import LegalFooter from "../components/LegalFooter/LegalFooter";
import PortfolioChatbot from "../components/PortfolioChatbot/PortfolioChatbot";
import { startMicroserviceKeepAlive } from "../utils/healthCheck";
import { authService } from "../utils/authService";
import "./App.css";

const BASE_NAME = import.meta.env.BASE_URL;

const CURSOR_COLORS = {
  dark: "56, 189, 248",
  light: "2, 132, 199",
};

function ScrollToTop(props) {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return props.children;
}

export default function App() {
  const [activeTheme, setActiveTheme] = useState(() => {
    const stored = localStorage.getItem("theme");
    return stored && CURSOR_COLORS[stored] ? stored : "dark";
  });
  const [isAdmin, setIsAdmin] = useState(() => authService.getSession().isAdmin);

  useEffect(() => {
    const unsubscribe = authService.subscribe((next) => {
      setIsAdmin(Boolean(next?.isAdmin));
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    // Handle hash route redirection safely (e.g. #/products -> /products)
    if (window.location.hash && window.location.hash.startsWith("#/")) {
      const hashPath = window.location.hash.slice(2);
      if (hashPath && !hashPath.startsWith("/") && !hashPath.includes("..") && !/^[a-zA-Z]+:/.test(hashPath)) {
        const cleanBase = (BASE_NAME || "/").replace(/\/$/, "");
        window.history.replaceState(null, null, `${cleanBase}/${hashPath}`);
      }
    }

    // Trigger immediate wakeup & repeat health checks every 10 minutes across all Render microservices
    const stopKeepAlive = startMicroserviceKeepAlive();

    const onThemeChange = (e) => {
      setActiveTheme(e?.detail || document.documentElement.getAttribute("data-theme") || "dark");
    };
    window.addEventListener("theme-change", onThemeChange);
    return () => {
      stopKeepAlive();
      window.removeEventListener("theme-change", onThemeChange);
    };
  }, []);

  const cursorColor = CURSOR_COLORS[activeTheme] || CURSOR_COLORS.dark;

  return (
    <HelmetProvider>
      <ErrorBoundary>
        <Router basename={BASE_NAME}>
          <a href="#main-content" className="skip-to-content">
            Skip to main content
          </a>
          <ThemeEffects />
          <ScrollToTop>
            <Headermain />
            <main id="main-content" tabIndex={-1}>
              <AppRoutes />
            </main>
            <LegalFooter />
          </ScrollToTop>
          {!isAdmin && <PortfolioChatbot />}
          <AnimatedCursor color={cursorColor} outerAlpha={0.18} outerSize={26} outerScale={1.6} />
        </Router>
      </ErrorBoundary>
    </HelmetProvider>
  );
}
