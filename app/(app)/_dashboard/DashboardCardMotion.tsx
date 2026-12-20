"use client";

import { useMotionDisabled } from "@/components/motion";
import { motion } from "motion/react";
import type { ReactNode } from "react";

const CARD_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Entrada escalonada (stagger) suave para os cards do dashboard.
 * Respeita `prefers-reduced-motion` e `:root[data-quality="desempenho"]`.
 */
export function DashboardCardMotion({
  children,
  delay = 0,
}: {
  children: ReactNode;
  delay?: number;
}) {
  const disabled = useMotionDisabled();

  if (disabled) {
    return <div className="h-full">{children}</div>;
  }

  return (
    <motion.div
      className="h-full"
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.42, delay, ease: CARD_EASE }}
    >
      {children}
    </motion.div>
  );
}
