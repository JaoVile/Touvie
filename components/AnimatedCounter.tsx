"use client";

import { SlidingNumber, useMotionDisabled } from "@/components/motion";
import { type CSSProperties, useEffect, useRef, useState } from "react";

/**
 * Editorial counter that rolls vertically via `SlidingNumber` once it enters
 * the viewport. Preserves all legacy props (`to`, `delay`, `prefix`, `suffix`,
 * `decimals`, `currency`, `className`, `style`).
 */
const CONFIG = {
  threshold: 0.4,
  rootMargin: "0px 0px -10% 0px",
} as const;

type Props = {
  to: number;
  /** Override duration in ms (kept for caller compatibility). */
  duration?: number;
  /** Wait before starting (lets siblings stagger). */
  delay?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  /** Treat `to` as BRL cents and format with Intl currency. */
  currency?: boolean;
  className?: string;
  style?: CSSProperties;
};

export function AnimatedCounter(props: Props) {
  const { to, delay = 0, prefix, suffix, decimals = 0, currency, className, style } = props;
  const disabledMotion = useMotionDisabled();
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (disabledMotion) {
      setShown(to);
      return;
    }
    const el = ref.current;
    if (!el) return;

    let timeout: ReturnType<typeof setTimeout> | null = null;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          io.disconnect();
          timeout = setTimeout(() => setShown(to), delay);
        }
      },
      { threshold: CONFIG.threshold, rootMargin: CONFIG.rootMargin },
    );
    io.observe(el);

    return () => {
      io.disconnect();
      if (timeout) clearTimeout(timeout);
    };
  }, [to, delay, disabledMotion]);

  return (
    <span ref={ref} className={className} style={style}>
      <SlidingNumber
        value={disabledMotion ? to : shown}
        decimals={decimals}
        prefix={prefix}
        suffix={suffix}
        currency={currency}
      />
    </span>
  );
}
