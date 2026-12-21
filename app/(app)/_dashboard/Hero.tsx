import { Reveal } from "@/components/Reveal";
import { ScrollFade } from "@/components/ScrollFade";
import { LuminousType } from "@/components/motion/LuminousType";
import { formatDateBRT, greetingForHour } from "@/lib/datetime";
import type { ReactNode } from "react";

type Stat = { label: string; node: ReactNode; color: string; glow?: string };

export function Hero({ heroName, stats, now }: { heroName: string; stats: Stat[]; now: Date }) {
  return (
    <ScrollFade>
      <Reveal>
        <header className="mb-3.5 flex flex-col gap-3 md:mb-6 md:flex-row md:items-end md:justify-between md:gap-6">
          <div className="min-w-0">
            <p
              className="text-[11px] font-medium uppercase tracking-[0.14em]"
              style={{ color: "var(--color-fg-muted)" }}
            >
              <span>{greetingForHour()}</span>
              <span aria-hidden="true" className="mx-2 opacity-40">
                ·
              </span>
              <span className="normal-case first-letter:uppercase">{formatDateBRT(now)}</span>
            </p>
            <h1 className="display mt-1 text-[1.75rem] leading-[1.08] tracking-tight md:mt-1.5 md:text-[2.25rem]">
              <LuminousType className="display-i">{heroName}</LuminousType>
            </h1>
          </div>

          <dl className="glass kpi-bar-glass flex w-full overflow-hidden rounded-2xl md:w-auto md:min-w-[396px] md:shrink-0">
            {stats.map((s, i) => (
              <div
                key={s.label}
                className="flex min-w-0 flex-1 flex-col justify-between px-3 py-2.5 sm:px-5 sm:py-3"
                style={i > 0 ? { borderLeft: "1px solid rgb(255 255 255 / 0.12)" } : undefined}
              >
                <dt
                  className="whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.12em] sm:tracking-[0.14em]"
                  style={{ color: "rgb(252 246 228 / 0.78)" }}
                >
                  {s.label}
                </dt>
                <dd
                  className="mt-1 whitespace-nowrap font-mono text-base font-semibold leading-none tracking-tight tabular-nums sm:text-lg"
                  style={{
                    color: s.color,
                    textShadow: s.glow,
                  }}
                >
                  {s.node}
                </dd>
              </div>
            ))}
          </dl>
        </header>
      </Reveal>
    </ScrollFade>
  );
}
