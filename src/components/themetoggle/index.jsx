import React, { useEffect, useState } from "react";
import { FiMoon, FiSun, FiCoffee } from "react-icons/fi";
import "./style.css";

const THEMES = ["dark", "light", "cream"];

const THEME_META = {
  dark: { label: "Dark · Stars", next: "Light (Snow)" },
  light: { label: "Light · Snow", next: "Cream (Autumn)" },
  cream: { label: "Cream · Autumn", next: "Dark (Stars)" },
};

const Themetoggle = () => {
  const [theme, setTheme] = useState(() => {
    const stored = localStorage.getItem("theme");
    return THEMES.includes(stored) ? stored : "dark";
  });

  const nextTheme = () => {
    const currentIndex = THEMES.indexOf(theme);
    const next = THEMES[(currentIndex + 1) % THEMES.length];
    setTheme(next);
  };

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.setAttribute("data-bs-theme", theme === "dark" ? "dark" : "light");
    localStorage.setItem("theme", theme);
    window.dispatchEvent(new CustomEvent("theme-change", { detail: theme }));
  }, [theme]);

  const getIcon = () => {
    switch (theme) {
      case "light":
        return <FiSun className="theme-icon light-icon" />;
      case "cream":
        return <FiCoffee className="theme-icon cream-icon" />;
      default:
        return <FiMoon className="theme-icon dark-icon" />;
    }
  };

  const info = THEME_META[theme] || THEME_META.dark;

  return (
    <button
      type="button"
      className="theme-toggle-btn nav_ac"
      onClick={nextTheme}
      aria-label={`Current theme: ${info.label}. Click to switch to ${info.next}.`}
      title={`Theme: ${info.label} (Click to switch to ${info.next})`}
    >
      <span className="theme-icon-wrap">{getIcon()}</span>
      <span className="theme-name d-none d-md-inline">{theme}</span>
    </button>
  );
};

export default Themetoggle;
