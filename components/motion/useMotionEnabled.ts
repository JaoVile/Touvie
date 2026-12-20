"use client";

import { QUALITY_EVENT } from "@/lib/quality";
import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

/**
 * Desliga micro-motions quando o usuário prefere movimento reduzido
 * (`prefers-reduced-motion: reduce`) ou ativa `:root[data-quality="desempenho"]`.
 */
export function useMotionDisabled(): boolean {
  const reduced = useReducedMotion();
  const [lowQuality, setLowQuality] = useState(false);

  useEffect(() => {
    const sync = () => {
      setLowQuality(document.documentElement.dataset.quality === "desempenho");
    };
    sync();
    window.addEventListener(QUALITY_EVENT, sync);
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-quality"] });
    return () => {
      window.removeEventListener(QUALITY_EVENT, sync);
      mo.disconnect();
    };
  }, []);

  return Boolean(reduced) || lowQuality;
}
