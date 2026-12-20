"use client";

import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { useMotionDisabled } from "./useMotionEnabled";

export interface MotionCheckboxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: ReactNode;
  ariaLabel?: string;
  disabled?: boolean;
  id?: string;
  name?: string;
  className?: string;
  labelClassName?: string;
  strikethrough?: boolean;
}

export function MotionCheckbox({
  checked,
  onCheckedChange,
  label,
  ariaLabel,
  disabled = false,
  id,
  name,
  className,
  labelClassName,
  strikethrough = true,
}: MotionCheckboxProps) {
  const disabledMotion = useMotionDisabled();

  return (
    <button
      id={id}
      type="button"
      // biome-ignore lint/a11y/useSemanticElements: custom animated checkbox button preserving .focus-gold outline
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "focus-gold group inline-flex min-w-0 cursor-pointer items-center gap-2.5 rounded-md text-left disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
    >
      {name ? <input type="hidden" name={name} value={checked ? "on" : ""} /> : null}
      <span
        aria-hidden="true"
        className={cn(
          "relative flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
          checked
            ? "border-[#fff4ce]/70 bg-[#e0b83e] text-[#08112e] shadow-[0_2px_10px_rgb(224_184_62/0.35)]"
            : "border-[var(--color-border)] bg-[var(--color-card)] group-hover:border-[var(--color-accent)]/60",
        )}
      >
        <motion.span
          initial={false}
          animate={checked ? { scale: 1, opacity: 1 } : { scale: 0.4, opacity: 0 }}
          transition={
            disabledMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 520, damping: 28, mass: 0.6 }
          }
          className="flex items-center justify-center"
        >
          <Check size={13} strokeWidth={2.75} />
        </motion.span>
      </span>
      {label !== undefined ? (
        <span
          className={cn(
            "relative min-w-0 truncate transition-colors",
            checked ? "text-[var(--color-fg-subtle)]" : "text-[var(--color-fg)]",
            labelClassName,
          )}
        >
          {label}
          {strikethrough ? (
            <motion.span
              aria-hidden="true"
              initial={false}
              animate={{ scaleX: checked ? 1 : 0, opacity: checked ? 0.85 : 0 }}
              transition={
                disabledMotion ? { duration: 0 } : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
              }
              style={{ transformOrigin: "left center" }}
              className="pointer-events-none absolute inset-x-0 top-1/2 h-[1.5px] rounded-full bg-current"
            />
          ) : null}
        </span>
      ) : null}
    </button>
  );
}
