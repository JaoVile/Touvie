import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface CardHeadProps {
  icon: LucideIcon;
  title: string;
  badge?: ReactNode;
  as?: "h2" | "h3";
}

/**
 * Section header inside a card — line icon chip + tracked uppercase
 * label, with an optional trailing badge. The dashboard's card
 * language, shared so internal pages read the same way.
 */
export function CardHead({ icon: Icon, title, badge, as = "h2" }: CardHeadProps) {
  const Heading = as;
  return (
    <div className="card-head mb-4 flex items-center gap-2.5">
      <span className="card-head__icon grid h-8 w-8 shrink-0 place-items-center rounded-[0.6rem]">
        <Icon
          size={15}
          strokeWidth={1.75}
          aria-hidden="true"
          style={{ color: "var(--color-accent)" }}
        />
      </span>
      <Heading
        className="text-label font-bold uppercase tracking-[0.13em]"
        style={{ color: "var(--color-fg-muted)" }}
      >
        {title}
      </Heading>
      {badge}
    </div>
  );
}
