import { Marquee } from "@/components/Marquee";

const ITEMS = [
  "Touvie",
  "Rotina",
  "Metas",
  "Tarefas",
  "Finanças",
  "Hábitos",
  "Diário",
  "Editorial · 2026",
];

export function Ticker() {
  return (
    <div className="ticker-glass mb-6 overflow-hidden rounded-full px-4 py-2.5">
      <Marquee
        duration={48}
        gap="2.5rem"
        className="eyebrow"
        style={{ color: "#f6dc84", "--marquee-fade": "48px" } as React.CSSProperties}
      >
        {ITEMS.map((label) => (
          <span key={label}>
            <span style={{ opacity: 0.5 }}>✦</span>&nbsp;&nbsp;{label}
          </span>
        ))}
      </Marquee>
    </div>
  );
}
