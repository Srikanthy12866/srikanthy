import React, { useEffect, useState } from "react";
import "./style.css";

const SKY_PIECES = [
  { id: "k1", top: "10%", left: "6%", size: 58, rotate: -16, delay: "0s", duration: "19s", variant: "kite" },
  { id: "p1", top: "18%", right: "8%", size: 52, rotate: -8, delay: "-3s", duration: "22s", variant: "plane" },
  { id: "p2", top: "48%", left: "3%", size: 42, rotate: 14, delay: "-8s", duration: "24s", variant: "plane" },
  { id: "k2", top: "62%", right: "6%", size: 64, rotate: 14, delay: "-5s", duration: "21s", variant: "kite" },
  { id: "p3", top: "78%", left: "14%", size: 46, rotate: -18, delay: "-11s", duration: "26s", variant: "plane" },
  { id: "k3", top: "36%", right: "18%", size: 44, rotate: -12, delay: "-6s", duration: "23s", variant: "kite" },
];

const PaperShape = ({ variant, size }) => {
  if (variant === "kite") {
    return (
      <svg width={size} height={size * 1.35} viewBox="0 0 64 88" fill="none" aria-hidden="true">
        {/* Kite diamond body */}
        <polygon points="32,4 54,28 32,52 10,28" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
        {/* Folded shading on right half */}
        <polygon points="32,4 54,28 32,28" fill="currentColor" fillOpacity="0.18" />
        <polygon points="32,28 54,28 32,52" fill="currentColor" fillOpacity="0.08" />
        {/* Cross spars */}
        <line x1="32" y1="4" x2="32" y2="52" stroke="currentColor" strokeWidth="1" strokeOpacity="0.65" />
        <line x1="10" y1="28" x2="54" y2="28" stroke="currentColor" strokeWidth="1" strokeOpacity="0.65" />
        {/* Flowing tail string */}
        <path d="M32 52 C24 62 40 70 30 84" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.6" strokeLinecap="round" />
        {/* Small paper bows on tail */}
        <polygon points="24,62 29,65 24,68" fill="currentColor" fillOpacity="0.45" />
        <polygon points="34,62 29,65 34,68" fill="currentColor" fillOpacity="0.45" />
        <polygon points="30,72 35,75 30,78" fill="currentColor" fillOpacity="0.4" />
        <polygon points="40,72 35,75 40,78" fill="currentColor" fillOpacity="0.4" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Upper wing */}
      <polygon points="4,32 60,10 26,38" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      {/* Center crease keel */}
      <polygon points="26,38 60,10 34,50 30,42" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
      {/* Lower wing */}
      <polygon points="34,50 60,10 46,44" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      {/* Subtle dashed flight trail */}
      <path d="M2 38 Q -8 44 -16 50" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.35" strokeDasharray="3 3" />
    </svg>
  );
};

const readActiveTheme = () => {
  if (typeof document === "undefined") return "dark";
  return (
    document.documentElement.getAttribute("data-theme") ||
    localStorage.getItem("theme") ||
    "dark"
  );
};

export const ThemeEffects = () => {
  const [theme, setTheme] = useState(readActiveTheme);

  useEffect(() => {
    const syncTheme = (event) => {
      const next = event?.detail || readActiveTheme();
      setTheme(next);
    };

    window.addEventListener("theme-change", syncTheme);
    window.addEventListener("storage", syncTheme);

    const observer = new MutationObserver(() => {
      setTheme(readActiveTheme());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => {
      window.removeEventListener("theme-change", syncTheme);
      window.removeEventListener("storage", syncTheme);
      observer.disconnect();
    };
  }, []);

  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  return (
    <>
      <div className={`theme-atmosphere theme-atmosphere-${theme}`} aria-hidden="true" />
      {!reduced && (
        <div className={`theme-effect-layer paper-sky-layer paper-sky-${theme}`} aria-hidden="true">
          {SKY_PIECES.map((piece) => (
            <span
              key={piece.id}
              className={`paper-sky-piece paper-sky-piece--${piece.variant}`}
              style={{
                top: piece.top,
                left: piece.left,
                right: piece.right,
                "--piece-rotate": `${piece.rotate}deg`,
                animationDelay: piece.delay,
                animationDuration: piece.duration,
              }}
            >
              <PaperShape variant={piece.variant} size={piece.size} />
            </span>
          ))}
        </div>
      )}
    </>
  );
};

export default ThemeEffects;
