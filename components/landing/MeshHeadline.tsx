"use client";

import { useMotionDisabled } from "@/components/motion";
import { type ReactNode, useEffect, useRef } from "react";

/**
 * Versão leve e própria inspirada em Mesh Lettering: aplica brisa/ondulação
 * acetinada sutil reativa ao ponteiro no headline do hero via CSS custom props
 * (`--mesh-x`/`--mesh-y`) e `rAF`. Fica congelada em pose elegante quando
 * `prefers-reduced-motion` ou `data-quality="desempenho"`.
 */
export function MeshHeadline({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const disabled = useMotionDisabled();

  useEffect(() => {
    const el = ref.current;
    if (!el || disabled) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let rafId = 0;
    let targetX = 50;
    let targetY = 40;

    const flush = () => {
      rafId = 0;
      el.style.setProperty("--mesh-x", `${targetX.toFixed(1)}%`);
      el.style.setProperty("--mesh-y", `${targetY.toFixed(1)}%`);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      targetX = Math.max(0, Math.min(100, (e.clientX / window.innerWidth) * 100));
      targetY = Math.max(0, Math.min(100, (e.clientY / Math.max(window.innerHeight, 1)) * 100));
      if (!rafId) rafId = window.requestAnimationFrame(flush);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [disabled]);

  return (
    <h1 ref={ref} className="oh-h1 mesh-headline">
      {children}
    </h1>
  );
}
