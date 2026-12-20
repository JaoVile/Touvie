"use client";

import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useId, useState } from "react";
import { useMotionDisabled } from "./useMotionEnabled";

export interface MotionAccordionProps {
  title: ReactNode;
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  triggerClassName?: string;
  contentClassName?: string;
}

export function MotionAccordion({
  title,
  children,
  open,
  defaultOpen = false,
  onOpenChange,
  className,
  triggerClassName,
  contentClassName,
}: MotionAccordionProps) {
  const disabledMotion = useMotionDisabled();
  const [internal, setInternal] = useState(defaultOpen);
  const contentId = useId();
  const isOpen = open ?? internal;

  function toggle() {
    const next = !isOpen;
    if (open === undefined) setInternal(next);
    onOpenChange?.(next);
  }

  return (
    <div className={cn("w-full", className)}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={toggle}
        className={cn(
          "focus-gold flex w-full cursor-pointer items-center justify-between gap-2 rounded-md py-1 text-left text-xs text-[var(--color-fg-subtle)] transition-colors hover:text-[var(--color-fg-muted)]",
          triggerClassName,
        )}
      >
        <span className="min-w-0 truncate">{title}</span>
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={
            disabledMotion ? { duration: 0 } : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
          }
          className="inline-flex shrink-0"
        >
          <ChevronDown size={14} strokeWidth={2} />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {isOpen ? (
          <motion.section
            id={contentId}
            initial={disabledMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={disabledMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={
              disabledMotion ? { duration: 0 } : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
            }
            className="overflow-hidden"
          >
            <div className={cn("pt-2", contentClassName)}>{children}</div>
          </motion.section>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
