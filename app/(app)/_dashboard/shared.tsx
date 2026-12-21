import { Magnetic } from "@/components/Magnetic";
import { addDaysISO } from "@/lib/datetime";
import { Plus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function CardLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <div className="mt-auto flex justify-end pt-2 sm:pt-4">
      <Magnetic strength={0.35} radius={70}>
        <Link
          href={href}
          className="focus-gold dashboard-card-link group/lnk inline-flex min-h-[34px] items-center gap-1 rounded-full px-2.5 py-1 text-eyebrow font-semibold uppercase tracking-[0.11em] sm:min-h-0"
          style={{ color: "#f0e4b0" }}
        >
          <span className="link-underline">{children}</span>
          <span className="transition-transform group-hover/lnk:translate-x-0.5">→</span>
        </Link>
      </Magnetic>
    </div>
  );
}

export function EmptyState({
  href,
  label,
  centered = false,
  children,
}: {
  href: string;
  label: string;
  centered?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5${centered ? " sm:justify-center" : ""}`}
    >
      <p
        className="text-[13px] leading-snug sm:text-sm"
        style={{ color: "rgb(245 242 234 / 0.88)" }}
      >
        {children}
      </p>
      <Link className="focus-gold empty-cta-chip" href={href}>
        <Plus size={13} strokeWidth={2.2} aria-hidden="true" />
        <span>{label}</span>
      </Link>
    </div>
  );
}

export function computeStreak(dates: Set<string>, today: string): number {
  let current = today;
  let streak = 0;
  if (!dates.has(current)) current = addDaysISO(current, -1);
  while (dates.has(current)) {
    streak++;
    current = addDaysISO(current, -1);
  }
  return streak;
}

export function scoreColor(score: number): string {
  if (score >= 70) return "var(--color-success)";
  if (score >= 40) return "var(--color-accent)";
  return "var(--color-danger)";
}
