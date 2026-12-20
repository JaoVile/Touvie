"use client";

import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { useMotionDisabled } from "./useMotionEnabled";

export type MotionIconPreset = "bell" | "settings" | "star" | "check" | "pop";

export interface MotionIconProps {
  children: ReactNode;
  preset?: MotionIconPreset;
  active?: boolean;
  className?: string;
}

const PRESET_HOVER: Record<MotionIconPreset, Record<string, number | number[]>> = {
  bell: { rotate: [0, -14, 12, -6, 0] },
  settings: { rotate: 45 },
  star: { scale: 1.12, rotate: -10 },
  check: { scale: 1.12 },
  pop: { scale: 1.1 },
};

const PRESET_ACTIVE: Record<MotionIconPreset, Record<string, number>> = {
  bell: { rotate: 0, scale: 1.04 },
  settings: { rotate: 30, scale: 1.02 },
  star: { scale: 1.06, rotate: 0 },
  check: { scale: 1.04 },
  pop: { scale: 1.03 },
};

export function MotionIcon({
  children,
  preset = "pop",
  active = false,
  className,
}: MotionIconProps) {
  const disabledMotion = useMotionDisabled();

  if (disabledMotion) {
    return (
      <span className={cn("inline-flex shrink-0 items-center justify-center", className)}>
        {children}
      </span>
    );
  }

  return (
    <motion.span
      animate={active ? PRESET_ACTIVE[preset] : { scale: 1, rotate: 0 }}
      whileHover={PRESET_HOVER[preset]}
      whileTap={{ scale: 0.92 }}
      transition={
        preset === "bell"
          ? { duration: 0.38, ease: [0.22, 1, 0.36, 1] }
          : { type: "spring", stiffness: 460, damping: 26, mass: 0.6 }
      }
      className={cn("inline-flex shrink-0 items-center justify-center", className)}
    >
      {children}
    </motion.span>
  );
}
