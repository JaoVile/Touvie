import type { LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

export type CardHeadTone = "gold" | "indigo" | "cyan" | "emerald";

const TONE_VARS: Record<CardHeadTone, CSSProperties> = {
  gold: {
    "--pillar-tint": "rgb(240 228 176 / 0.14)",
    "--pillar-border": "rgb(240 228 176 / 0.34)",
    "--pillar-border-hover": "rgb(255 246 214 / 0.56)",
    "--pillar-glow": "rgb(240 228 176 / 0.16)",
    "--pillar-fg": "#f0e4b0",
  } as CSSProperties,
  indigo: {
    "--pillar-tint": "rgb(90 150 214 / 0.18)",
    "--pillar-border": "rgb(143 192 230 / 0.32)",
    "--pillar-border-hover": "rgb(240 228 176 / 0.44)",
    "--pillar-glow": "rgb(90 150 214 / 0.18)",
    "--pillar-fg": "#b8d7f0",
  } as CSSProperties,
  cyan: {
    "--pillar-tint": "rgb(143 192 230 / 0.16)",
    "--pillar-border": "rgb(143 192 230 / 0.32)",
    "--pillar-border-hover": "rgb(240 228 176 / 0.44)",
    "--pillar-glow": "rgb(143 192 230 / 0.16)",
    "--pillar-fg": "#c2def4",
  } as CSSProperties,
  emerald: {
    "--pillar-tint": "rgb(130 196 168 / 0.15)",
    "--pillar-border": "rgb(168 214 196 / 0.3)",
    "--pillar-border-hover": "rgb(200 234 218 / 0.48)",
    "--pillar-glow": "rgb(130 196 168 / 0.15)",
    "--pillar-fg": "#a2d6bf",
  } as CSSProperties,
};

interface CardHeadProps {
  icon: LucideIcon;
  title: string;
  badge?: ReactNode;
  as?: "h2" | "h3";
  tone?: CardHeadTone;
}

/**
 * Section header inside a card — circular glass icon badge + tracked uppercase
 * label, with an optional trailing badge and pillar color tone.
 */
export function CardHead({ icon: Icon, title, badge, as = "h2", tone = "gold" }: CardHeadProps) {
  const Heading = as;
  const vars = TONE_VARS[tone];
  return (
    <div className="card-head mb-4 flex items-center gap-2.5">
      <span
        className="card-head__icon grid h-8 w-8 shrink-0 place-items-center rounded-full"
        style={vars}
      >
        <Icon
          size={15}
          strokeWidth={1.85}
          aria-hidden="true"
          style={{ color: "var(--pillar-fg, var(--color-accent))" }}
        />
      </span>
      <Heading
        className="text-label font-bold uppercase tracking-[0.13em]"
        style={{ color: "rgb(248 242 222 / 0.88)" }}
      >
        {title}
      </Heading>
      {badge}
    </div>
  );
}
