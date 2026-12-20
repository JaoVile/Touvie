"use client";

import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import { type KeyboardEvent, type ReactNode, useRef, useState } from "react";
import { useMotionDisabled } from "./useMotionEnabled";

export const MOTION_TAB_SPRING = {
  type: "spring" as const,
  stiffness: 420,
  damping: 34,
  mass: 0.7,
};

export interface MotionTabItem {
  value: string;
  label: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface MotionTabsProps {
  items: MotionTabItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  layoutId?: string;
  ariaLabel?: string;
  className?: string;
  tabClassName?: string;
}

export function MotionTabs({
  items,
  value,
  defaultValue,
  onValueChange,
  layoutId = "motion-tabs-pill",
  ariaLabel,
  className,
  tabClassName,
}: MotionTabsProps) {
  const disabledMotion = useMotionDisabled();
  const [internal, setInternal] = useState(defaultValue ?? items[0]?.value ?? "");
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeValue = value ?? internal;

  function select(next: string) {
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const enabled = items.map((item, i) => ({ item, i })).filter(({ item }) => !item.disabled);
    const pos = enabled.findIndex(({ i }) => i === index);
    if (pos === -1) return;

    let target = -1;
    if (e.key === "ArrowRight") target = enabled[(pos + 1) % enabled.length].i;
    else if (e.key === "ArrowLeft") target = enabled[(pos - 1 + enabled.length) % enabled.length].i;
    else if (e.key === "Home") target = enabled[0].i;
    else if (e.key === "End") target = enabled[enabled.length - 1].i;
    else return;

    e.preventDefault();
    refs.current[target]?.focus();
    select(items[target].value);
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center gap-1 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)] p-1",
        className,
      )}
    >
      {items.map((item, index) => {
        const active = item.value === activeValue;
        return (
          <button
            key={item.value}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            disabled={item.disabled}
            onClick={() => select(item.value)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={cn(
              "focus-gold relative flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none sm:px-4 sm:text-sm",
              active
                ? "text-[#08112e]"
                : "text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]",
              tabClassName,
            )}
          >
            {active ? (
              disabledMotion ? (
                <span
                  aria-hidden="true"
                  className="btn-liquid-primary pointer-events-none absolute inset-0 rounded-xl"
                />
              ) : (
                <motion.span
                  layoutId={layoutId}
                  transition={MOTION_TAB_SPRING}
                  aria-hidden="true"
                  className="btn-liquid-primary pointer-events-none absolute inset-0 rounded-xl"
                />
              )
            ) : null}
            <span className="relative z-10 inline-flex min-w-0 items-center gap-1.5">
              {item.icon}
              <span className="truncate">{item.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
