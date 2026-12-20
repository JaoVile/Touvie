"use client";

import { useMotionDisabled } from "@/components/motion/useMotionEnabled";
import { motion } from "motion/react";
import type { ReactNode } from "react";

const LIST_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export interface AnimatedListProps {
  children: ReactNode;
  className?: string;
}

/**
 * Lista com entrada escalonada leve e GPU-only (`transform`/`opacity`).
 * Respeita `prefers-reduced-motion` e `data-quality="desempenho"`.
 */
export function AnimatedList({ children, className }: AnimatedListProps) {
  return <ul className={className}>{children}</ul>;
}

export interface AnimatedListItemProps {
  children: ReactNode;
  index?: number;
  className?: string;
}

export function AnimatedListItem({ children, index = 0, className }: AnimatedListItemProps) {
  const disabled = useMotionDisabled();
  const delay = Math.min(index * 0.045, 0.36);

  if (disabled) {
    return <li className={className}>{children}</li>;
  }

  return (
    <motion.li
      className={className}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay, ease: LIST_EASE }}
    >
      {children}
    </motion.li>
  );
}
