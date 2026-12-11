import React, { useEffect, useRef, useState } from "react";

const CLICKABLE_SELECTOR =
  'a, button, input, select, textarea, label[for], [role="button"], .link';

/**
 * Lightweight, leak-free pointer halo accent.
 * - Preserves the native OS cursor for accessibility and crisp form/text usability
 * - Zero React state updates on mousemove (pure requestAnimationFrame + refs)
 * - Uses single delegated document listeners (no per-element listener leaks)
 * - Automatically disabled on touch/coarse pointers and when prefers-reduced-motion is enabled
 */
function AnimatedCursor({
  color = "56, 189, 248",
  outerAlpha = 0.25,
  outerSize = 24,
  outerScale = 1.65,
  trailingSpeed = 7,
}) {
  const [enabled, setEnabled] = useState(false);
  const outerRef = useRef(null);
  const targetRef = useRef({ x: -100, y: -100 });
  const currentRef = useRef({ x: -100, y: -100 });
  const scaleRef = useRef(1);
  const visibleRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const finePointer = window.matchMedia?.("(pointer: fine)");
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");

    const updateEnabled = () => {
      const isFine = finePointer ? finePointer.matches : true;
      const isReduced = reducedMotion ? reducedMotion.matches : false;
      setEnabled(isFine && !isReduced);
    };

    updateEnabled();
    finePointer?.addEventListener?.("change", updateEnabled);
    reducedMotion?.addEventListener?.("change", updateEnabled);
    return () => {
      finePointer?.removeEventListener?.("change", updateEnabled);
      reducedMotion?.removeEventListener?.("change", updateEnabled);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;

    let rafId = null;

    const onMouseMove = (e) => {
      targetRef.current.x = e.clientX;
      targetRef.current.y = e.clientY;
      if (!visibleRef.current) {
        visibleRef.current = true;
        currentRef.current.x = e.clientX;
        currentRef.current.y = e.clientY;
        if (outerRef.current) outerRef.current.style.opacity = "1";
      }
      const isInteractive = Boolean(e.target?.closest?.(CLICKABLE_SELECTOR));
      scaleRef.current = isInteractive ? outerScale : 1;
    };

    const onMouseDown = () => {
      scaleRef.current = 0.85;
    };

    const onMouseUp = (e) => {
      const isInteractive = Boolean(e.target?.closest?.(CLICKABLE_SELECTOR));
      scaleRef.current = isInteractive ? outerScale : 1;
    };

    const onMouseLeave = () => {
      visibleRef.current = false;
      if (outerRef.current) outerRef.current.style.opacity = "0";
    };

    const tick = () => {
      const cur = currentRef.current;
      const tgt = targetRef.current;
      cur.x += (tgt.x - cur.x) / trailingSpeed;
      cur.y += (tgt.y - cur.y) / trailingSpeed;
      if (outerRef.current) {
        outerRef.current.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0) translate(-50%, -50%) scale(${scaleRef.current})`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    document.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mousedown", onMouseDown, { passive: true });
    document.addEventListener("mouseup", onMouseUp, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("mouseup", onMouseUp);
      document.removeEventListener("mouseleave", onMouseLeave);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [enabled, outerScale, trailingSpeed]);

  if (!enabled) return null;

  return (
    <div
      ref={outerRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: `${outerSize}px`,
        height: `${outerSize}px`,
        borderRadius: "50%",
        pointerEvents: "none",
        zIndex: 2147483646,
        opacity: 0,
        border: `1.5px solid rgba(${color}, 0.55)`,
        backgroundColor: `rgba(${color}, ${outerAlpha})`,
        transition: "opacity 0.2s ease, background-color 0.25s ease, border-color 0.25s ease",
        willChange: "transform",
      }}
    />
  );
}

export default AnimatedCursor;
