"use client";

import { useMotionDisabled } from "@/components/motion/useMotionEnabled";
import { useEffect } from "react";

const TARGET_SELECTOR = ".fold-card__body, .kpi-bar-glass, .glass";

/**
 * Atualiza `--spot-x` / `--spot-y` e `data-spot="1"` nos cards e barras de
 * vidro sob o cursor (somente mouse fino + motion ativo + via rAF).
 */
export function GlassSpotlight() {
  const disabled = useMotionDisabled();

  useEffect(() => {
    if (disabled) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let activeEl: HTMLElement | null = null;
    let rafId = 0;
    let lastX = 0;
    let lastY = 0;
    let lastTarget: HTMLElement | null = null;

    const clearActive = () => {
      if (activeEl) {
        delete activeEl.dataset.spot;
        activeEl = null;
      }
    };

    const flush = () => {
      rafId = 0;
      const el = lastTarget;
      if (!el) {
        clearActive();
        return;
      }
      if (activeEl !== el) {
        clearActive();
        activeEl = el;
        activeEl.dataset.spot = "1";
      }
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--spot-x", `${Math.round(lastX - rect.left)}px`);
      el.style.setProperty("--spot-y", `${Math.round(lastY - rect.top)}px`);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const target =
        (e.target as HTMLElement | null)?.closest<HTMLElement>(TARGET_SELECTOR) ?? null;
      lastX = e.clientX;
      lastY = e.clientY;
      lastTarget = target;
      if (!rafId) rafId = window.requestAnimationFrame(flush);
    };

    const onLeave = () => {
      lastTarget = null;
      clearActive();
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
      clearActive();
    };
  }, [disabled]);

  return null;
}
