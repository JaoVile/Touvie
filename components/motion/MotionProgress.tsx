"use client";

import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import { useMotionDisabled } from "./useMotionEnabled";

export interface MotionProgressProps {
  value: number;
  max?: number;
  color?: string;
  ariaLabel?: string;
  className?: string;
  barClassName?: string;
}

export function MotionProgress({
  value,
  max = 100,
  color = "var(--color-accent, #e0b83e)",
  ariaLabel,
  className,
  barClassName,
}: MotionProgressProps) {
  const disabledMotion = useMotionDisabled();
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(safeMax, Math.max(0, value));
  const ratio = clamped / safeMax;

  return (
    // biome-ignore lint/a11y/useFocusableInteractive: progressbar is read-only and should not enter tab order
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-label={ariaLabel}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-[var(--color-border)]", className)}
    >
      <motion.div
        initial={disabledMotion ? false : { scaleX: 0 }}
        animate={{ scaleX: ratio }}
        transition={disabledMotion ? { duration: 0 } : { duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        style={{ background: color, transformOrigin: "left center" }}
        className={cn("h-full w-full rounded-full", barClassName)}
      />
    </div>
  );
}
