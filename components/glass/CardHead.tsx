import type { LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

export type CardHeadTone = "gold" | "indigo" | "cyan" | "emerald";

const TONE_VARS: Record<CardHeadTone, CSSProperties> = {
  gold: {
    "--pillar-tint": "rgb(232 192 72 / 0.24)",
    "--pillar-border": "rgb(255 235 175 / 0.36)",
    "--pillar-border-hover": "rgb(255 242 198 / 0.65)",
    "--pillar-glow": "rgb(224 184 62 / 0.28)",
    "--pillar-fg": "#f7dc84",
  } as CSSProperties,
  indigo: {
    "--pillar-tint": "rgb(112 138 255 / 0.26)",
    "--pillar-border": "rgb(168 188 255 / 0.38)",
    "--pillar-border-hover": "rgb(206 218 255 / 0.68)",
    "--pillar-glow": "rgb(104 128 255 / 0.3)",
    "--pillar-fg": "#c2d0ff",
  } as CSSProperties,
  cyan: {
    "--pillar-tint": "rgb(64 202 224 / 0.24)",
    "--pillar-border": "rgb(142 232 246 / 0.36)",
    "--pillar-border-hover": "rgb(192 244 252 / 0.65)",
    "--pillar-glow": "rgb(56 196 224 / 0.28)",
    "--pillar-fg": "#9de8f5",
  } as CSSProperties,
  emerald: {
    "--pillar-tint": "rgb(78 202 146 / 0.24)",
    "--pillar-border": "rgb(146 236 192 / 0.36)",
    "--pillar-border-hover": "rgb(194 246 220 / 0.65)",
    "--pillar-glow": "rgb(72 196 142 / 0.28)",
    "--pillar-fg": "#a2ecc8",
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
