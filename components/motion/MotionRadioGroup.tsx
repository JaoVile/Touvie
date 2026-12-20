"use client";

import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import { type KeyboardEvent, type ReactNode, useRef } from "react";
import { useMotionDisabled } from "./useMotionEnabled";

export interface MotionRadioOption<T extends string = string> {
  value: T;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

export interface MotionRadioGroupProps<T extends string = string> {
  options: MotionRadioOption<T>[];
  value: T | null;
  onValueChange: (value: T) => void;
  ariaLabel?: string;
  layoutId?: string;
  className?: string;
}

export function MotionRadioGroup<T extends string = string>({
  options,
  value,
  onValueChange,
  ariaLabel,
  layoutId = "motion-radio-indicator",
  className,
}: MotionRadioGroupProps<T>) {
  const disabledMotion = useMotionDisabled();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const enabled = options.map((opt, i) => ({ opt, i })).filter(({ opt }) => !opt.disabled);
    const pos = enabled.findIndex(({ i }) => i === index);
    if (pos === -1) return;

    let target = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      target = enabled[(pos + 1) % enabled.length].i;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      target = enabled[(pos - 1 + enabled.length) % enabled.length].i;
    } else return;

    e.preventDefault();
    refs.current[target]?.focus();
    onValueChange(options[target].value);
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn("grid gap-3 sm:grid-cols-2", className)}
    >
      {options.map((opt, index) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            // biome-ignore lint/a11y/useSemanticElements: custom animated radio card preserving .focus-gold outline
            role="radio"
            aria-checked={active}
            tabIndex={active || (value === null && index === 0) ? 0 : -1}
            disabled={opt.disabled}
            onClick={() => onValueChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={cn(
              "focus-gold relative rounded-xl border bg-[var(--color-card)] p-3.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50",
              active
                ? "border-[var(--color-accent)]"
                : "border-[var(--color-border)] hover:border-[var(--color-accent)]/45",
            )}
          >
            {active ? (
              disabledMotion ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-[var(--color-accent)]"
                />
              ) : (
                <motion.span
                  layoutId={layoutId}
                  transition={{ type: "spring", stiffness: 420, damping: 34, mass: 0.7 }}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-[var(--color-accent)]"
                />
              )
            ) : null}
            <div className="relative flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                  active ? "border-[var(--color-accent)]" : "border-[var(--color-fg-subtle)]",
                )}
              >
                <motion.span
                  initial={false}
                  animate={active ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
                  transition={
                    disabledMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 520, damping: 28 }
                  }
                  className="h-2 w-2 rounded-full bg-[var(--color-accent)]"
                />
              </span>
              <div className="min-w-0">
                <span className="block font-semibold text-[var(--color-fg)]">{opt.label}</span>
                {opt.description ? (
                  <p className="mt-1 text-xs text-[var(--color-fg-muted)]">{opt.description}</p>
                ) : null}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
