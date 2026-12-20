"use client";

import { useMotionDisabled } from "@/components/motion";
import { motion } from "motion/react";
import type { ReactNode } from "react";

const PAGE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Transição suave de entrada em toda troca de página do app logado.
 * Respeita `prefers-reduced-motion` e `:root[data-quality="desempenho"]`.
 */
export default function AppTemplate({ children }: { children: ReactNode }) {
  const disabled = useMotionDisabled();

  if (disabled) {
    return <>{children}</>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: PAGE_EASE }}
    >
      {children}
    </motion.div>
  );
}
