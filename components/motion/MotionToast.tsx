"use client";

import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useEffect } from "react";
import { useMotionDisabled } from "./useMotionEnabled";

export type MotionToastVariant = "info" | "success" | "danger";

export interface MotionToastProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  variant?: MotionToastVariant;
  durationMs?: number;
  className?: string;
}

const VARIANT_BORDER: Record<MotionToastVariant, string> = {
  info: "border-[var(--color-accent)]/45",
  success: "border-[var(--color-success)]/55",
  danger: "border-[var(--color-danger)]/65",
};

export function MotionToast({
  open,
  onClose,
  title,
  description,
  variant = "info",
  durationMs,
  className,
}: MotionToastProps) {
  const disabledMotion = useMotionDisabled();

  useEffect(() => {
    if (!open || !durationMs || durationMs <= 0) return;
    const timer = window.setTimeout(onClose, durationMs);
    return () => window.clearTimeout(timer);
  }, [open, durationMs, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          role={variant === "danger" ? "alert" : "status"}
          aria-live={variant === "danger" ? "assertive" : "polite"}
          initial={disabledMotion ? false : { opacity: 0, y: 14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={disabledMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.97 }}
          transition={
            disabledMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 420, damping: 32, mass: 0.7 }
          }
          className={cn(
            "login-card-liquid flex max-w-sm items-start gap-3 rounded-2xl border px-4 py-3 text-sm text-[var(--color-fg)] shadow-xl",
            VARIANT_BORDER[variant],
            className,
          )}
        >
          <div className="min-w-0 flex-1">
            <p className="font-medium leading-snug">{title}</p>
            {description ? (
              <p className="mt-0.5 text-xs text-[var(--color-fg-muted)]">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar notificação"
            className="focus-gold -mr-1 -mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--color-fg-muted)] transition-colors hover:text-[var(--color-fg)]"
          >
            <X size={15} strokeWidth={2} aria-hidden="true" />
          </button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
