import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export interface LuminousTypeProps {
  children: ReactNode;
  className?: string;
}

/**
 * Título com sheen acetinado sutil e alta legibilidade. Fica estático e
 * nítido automaticamente em `data-quality="desempenho"` e
 * `prefers-reduced-motion`.
 */
export function LuminousType({ children, className }: LuminousTypeProps) {
  return <span className={cn("luminous-type", className)}>{children}</span>;
}
