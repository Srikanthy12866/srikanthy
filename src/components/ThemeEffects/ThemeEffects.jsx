import React, { useEffect, useMemo, useState } from "react";
import { Particles, ParticlesProvider } from "@tsparticles/react";
import { loadSlim } from "@tsparticles/slim";
import { createFallingSnow } from "@fluritheme/falling-snow";
import { FallingLeaves } from "falling-leaves/react";
import "./style.css";

// Stable module-level initializer required by @tsparticles/react v4 ParticlesProvider
const initParticlesEngine = async (engine) => {
  await loadSlim(engine);
};

const DARK_PARTICLES_OPTIONS = {
  fullScreen: { enable: false },
  fpsLimit: 60,
  detectRetina: true,
  background: {
    color: { value: "transparent" },
  },
  interactivity: {
    detectsOn: "window",
    events: {
      onHover: {
        enable: true,
        mode: "grab",
      },
      resize: { enable: true },
    },
    modes: {
      grab: {
        distance: 150,
        links: {
          opacity: 0.35,
          color: "#38bdf8",
        },
      },
    },
  },
  particles: {
    number: {
      value: 58,
      density: {
        enable: true,
        width: 1280,
        height: 800,
      },
    },
    color: {
      value: ["#38bdf8", "#818cf8", "#e2e8f0"],
    },
    shape: {
      type: "circle",
    },
    opacity: {
      value: { min: 0.18, max: 0.65 },
      animation: {
        enable: true,
        speed: 0.6,
        sync: false,
      },
    },
    size: {
      value: { min: 1, max: 2.8 },
    },
    links: {
      enable: true,
      distance: 135,
      color: "#38bdf8",
      opacity: 0.14,
      width: 1,
    },
    move: {
      enable: true,
      speed: 0.65,
      direction: "none",
      random: true,
      straight: false,
      outModes: {
        default: "out",
      },
    },
  },
};

const LEAF_SHAPES = ["maple", "ginkgo", "oak", "birch"];
const LEAF_COLORS = ["#c2593f", "#d97706", "#b45309", "#92400e", "#ca8a04", "#a16207"];

const readActiveTheme = () => {
  if (typeof document === "undefined") return "dark";
  return (
    document.documentElement.getAttribute("data-theme") ||
    localStorage.getItem("theme") ||
    "dark"
  );
};

const DarkConstellation = () => {
  const options = useMemo(() => DARK_PARTICLES_OPTIONS, []);
  return (
    <div className="theme-effect-layer theme-effect-dark" aria-hidden="true">
      <ParticlesProvider init={initParticlesEngine}>
        <Particles id="dark-theme-particles" className="dark-particles-canvas" options={options} />
      </ParticlesProvider>
    </div>
  );
};

const LightSnowfall = () => {
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) return undefined;

    const snow = createFallingSnow({
      amount: 0.75,
      size: 0.9,
      speed: 0.85,
      wind: 0.15,
      style: "mixed",
      color: "#bae6fd",
      settle: true,
      surfaces: "h1, h2, .content-card, .product-card, .hero-photo-frame",
      depth: 10,
      ground: true,
      melt: 60,
      interactive: true,
      zIndex: 3,
    });

    return () => {
      try {
        snow.destroy();
      } catch {
        // Ignore cleanup errors on fast switches
      }
    };
  }, []);

  return null;
};

const CreamAutumnLeaves = () => {
  return (
    <div className="theme-effect-layer theme-effect-cream" aria-hidden="true">
      <FallingLeaves
        fullScreen
        count={24}
        size={[14, 26]}
        speed={[0.5, 1.15]}
        wind={[-0.25, 0.55]}
        sway={[0.5, 1.25]}
        rotationSpeed={[-1.2, 1.2]}
        shapes={LEAF_SHAPES}
        colors={LEAF_COLORS}
        opacity={0.68}
        zIndex={3}
        respectReducedMotion
      />
    </div>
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

  return (
    <>
      {/* Subtle theme-matched atmospheric backdrop vignette */}
      <div className={`theme-atmosphere theme-atmosphere-${theme}`} aria-hidden="true" />

      {theme === "dark" && <DarkConstellation />}
      {/* {theme === "light" && <LightSnowfall />} */}
      {theme === "cream" && <CreamAutumnLeaves />}
    </>
  );
};

export default ThemeEffects;
