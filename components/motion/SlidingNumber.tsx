"use client";

import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "motion/react";
import type { CSSProperties } from "react";
import { useMotionDisabled } from "./useMotionEnabled";

export interface SlidingNumberProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  locale?: string;
  /** Trata `value` como centavos de BRL (compatível com AnimatedCounter). */
  currency?: boolean;
  delay?: number;
  className?: string;
  style?: CSSProperties;
}

function formatNumber(
  value: number,
  {
    decimals = 0,
    prefix = "",
    suffix = "",
    locale = "pt-BR",
    currency = false,
  }: Omit<SlidingNumberProps, "value" | "delay" | "className" | "style">,
): string {
  if (currency) {
    return new Intl.NumberFormat(locale, { style: "currency", currency: "BRL" }).format(
      value / 100,
    );
  }
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
  return `${prefix}${formatted}${suffix}`;
}

export function SlidingNumber({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  locale = "pt-BR",
  currency = false,
  delay = 0,
  className,
  style,
}: SlidingNumberProps) {
  const disabledMotion = useMotionDisabled();
  const formatted = formatNumber(value, { decimals, prefix, suffix, locale, currency });

  if (disabledMotion) {
    return (
      <span className={cn("inline-flex items-baseline tabular-nums", className)} style={style}>
        {formatted}
      </span>
    );
  }

  const chars = Array.from(formatted);
  return (
    <span
      className={cn("inline-flex items-baseline tabular-nums", className)}
      style={style}
      aria-label={formatted}
    >
      {chars.map((char, index) => {
        const isDigit = char >= "0" && char <= "9";
        const keyPos = `${chars.length - index}`;
        if (!isDigit) {
          return (
            <span key={`sep-${keyPos}-${char}`} aria-hidden="true" className="whitespace-pre">
              {char}
            </span>
          );
        }
        return (
          <span
            key={`slot-${keyPos}`}
            aria-hidden="true"
            className="relative inline-flex h-[1.15em] overflow-hidden leading-[1.15]"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={char}
                initial={{ y: "85%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                exit={{ y: "-85%", opacity: 0 }}
                transition={{
                  type: "spring",
                  stiffness: 340,
                  damping: 30,
                  mass: 0.7,
                  delay: Math.min(delay / 1000, 0.35),
                }}
                className="inline-block"
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}
