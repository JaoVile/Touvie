"use client";

import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { useMotionDisabled } from "./useMotionEnabled";

export interface MotionSwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: ReactNode;
  description?: ReactNode;
  ariaLabel?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

export function MotionSwitch({
  checked,
  onCheckedChange,
  label,
  description,
  ariaLabel,
  disabled = false,
  id,
  className,
}: MotionSwitchProps) {
  const disabledMotion = useMotionDisabled();

  return (
    <div className={cn("flex items-center justify-between gap-4", className)}>
      {label || description ? (
        <div className="min-w-0">
          {label ? (
            <label
              htmlFor={id}
              className="block cursor-pointer text-sm font-medium text-[var(--color-fg)]"
            >
              {label}
            </label>
          ) : null}
          {description ? (
            <p className="mt-0.5 text-xs text-[var(--color-fg-muted)]">{description}</p>
          ) : null}
        </div>
      ) : null}
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          "focus-gold relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border p-0.5 transition-colors disabled:cursor-not-allowed disabled:opacity-50",
          checked
            ? "border-[#fff4ce]/65 bg-gradient-to-b from-[#f7db80] via-[#e0b83e] to-[#ba9224] shadow-[0_4px_14px_rgb(224_184_62/0.32)]"
            : "border-[var(--color-border)] bg-[rgb(22_31_74/0.7)] shadow-[inset_0_1px_2px_rgb(0_0_0/0.35)]",
        )}
      >
        <motion.span
          layout
          transition={
            disabledMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 520, damping: 32, mass: 0.65 }
          }
          className={cn(
            "block h-5.5 w-5.5 rounded-full shadow-md",
            checked
              ? "ml-auto bg-[#08112e]"
              : "mr-auto bg-[#eef2fa] shadow-[inset_0_1px_0_rgb(255_255_255/0.8),0_2px_6px_rgb(0_0_0/0.4)]",
          )}
        />
      </button>
    </div>
  );
}
