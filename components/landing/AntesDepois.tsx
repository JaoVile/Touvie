"use client";

import { Reveal } from "@/components/Reveal";
import { TouvieEmblem } from "@/components/brand/TouvieEmblem";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Dumbbell,
  type LucideIcon,
  NotebookPen,
  Sparkles,
  StickyNote,
  Target,
  Wallet,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type ReactNode, useEffect, useState } from "react";
import {
  MiniDiario,
  MiniFinancas,
  MiniLembretes,
  MiniMetas,
  MiniNotas,
  MiniRotina,
  MiniTreino,
  MiniVie,
} from "./MiniScreens";
import { SectionHeading } from "./SectionHeading";

/**
 * Seção 02 — Antes & depois. À esquerda os apps soltos (8 chips únicos com
 * pílula deslizante via `motion`); à direita o selo, tudo junto. Hover fica
 * restrito a dispositivos com mouse real (`(hover: hover) and (pointer: fine)`).
 */
type AppChip = { icon: LucideIcon; label: string; rot: number; preview: ReactNode };

const SCATTERED: AppChip[] = [
  { icon: CalendarDays, label: "rotina", rot: -4, preview: <MiniRotina /> },
  { icon: Wallet, label: "gastos", rot: 3, preview: <MiniFinancas /> },
  { icon: Dumbbell, label: "treino", rot: -2, preview: <MiniTreino /> },
  { icon: Target, label: "metas", rot: 3, preview: <MiniMetas /> },
  { icon: StickyNote, label: "notas", rot: -3, preview: <MiniNotas /> },
  { icon: NotebookPen, label: "diário", rot: 2, preview: <MiniDiario /> },
  { icon: Bell, label: "lembretes", rot: -3, preview: <MiniLembretes /> },
  { icon: Sparkles, label: "Vie", rot: 3, preview: <MiniVie /> },
];

const PILL_SPRING = {
  type: "spring" as const,
  stiffness: 460,
  damping: 36,
  mass: 0.8,
};

function canHoverPointer(): boolean {
  return (
    typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );
}

export function AntesDepois() {
  const [active, setActive] = useState<string | null>(null); // fixado por clique
  const [hover, setHover] = useState<string | null>(null); // temporário (mouse/foco)

  // Clicar fora dos chips/palco ou apertar Escape volta pro emblema.
  useEffect(() => {
    if (!active && !hover) return;
    const onDoc = (e: MouseEvent) => {
      if (!active) return;
      const t = e.target as HTMLElement | null;
      if (t && !t.closest("[data-ad-keep]")) setActive(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActive(null);
        setHover(null);
      }
    };
    document.addEventListener("click", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [active, hover]);

  const shownLabel = hover ?? active;
  const shown = SCATTERED.find((a) => a.label === shownLabel) ?? null;

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="antes-depois"
        aria-labelledby="antes-depois-title"
        className="mx-auto w-full max-w-6xl scroll-mt-[72px] px-6 py-12 sm:py-16"
      >
        <SectionHeading
          index="02"
          eyebrow="Antes & depois"
          titleId="antes-depois-title"
          title={
            <>
              Toque num app solto e veja{" "}
              <span className="display-i gradient-text sm:whitespace-nowrap">
                como fica no Touvie
              </span>
              .
            </>
          }
        />

        <span className="sr-only" aria-live="polite">
          {shown ? `Prévia de ${shown.label} no Touvie` : "Tudo junto no Touvie"}
        </span>

        <div className="mt-8 grid items-start gap-6 sm:mt-10 sm:grid-cols-[1fr_auto_1fr] sm:gap-6">
          {/* Antes — os apps soltos, exploráveis */}
          <Reveal delay={90}>
            <p className="eyebrow mb-4 sm:mb-5" style={{ color: "var(--color-fg-subtle)" }}>
              antes
            </p>
            <div className="flex flex-wrap gap-2 sm:gap-3">
              {SCATTERED.map((a) => {
                const Icon = a.icon;
                const on = shownLabel === a.label;
                return (
                  <button
                    key={a.label}
                    type="button"
                    data-ad-keep
                    onMouseEnter={() => {
                      if (canHoverPointer()) setHover(a.label);
                    }}
                    onMouseLeave={() => {
                      if (canHoverPointer()) setHover((v) => (v === a.label ? null : v));
                    }}
                    onFocus={() => setHover(a.label)}
                    onBlur={() => setHover((v) => (v === a.label ? null : v))}
                    onClick={() => {
                      if (active === a.label) {
                        setActive(null);
                        setHover(null);
                      } else {
                        setActive(a.label);
                      }
                    }}
                    aria-pressed={active === a.label}
                    className="ad-chip chip-liquid-glass inline-flex cursor-pointer items-center rounded-full border px-3 py-2 text-sm sm:px-4 sm:py-2.5 sm:text-[15px]"
                    style={{
                      transform: `rotate(${a.rot}deg)`,
                      color: on ? "var(--color-accent)" : "var(--color-fg-muted)",
                      ...(on ? { borderColor: "transparent" } : {}),
                    }}
                  >
                    <AnimatePresence initial={false}>
                      {on ? (
                        <motion.span
                          key="pill"
                          layoutId="ad-chip-pill"
                          aria-hidden="true"
                          className="pointer-events-none absolute -inset-px rounded-full border"
                          transition={PILL_SPRING}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          style={{
                            borderColor: "color-mix(in srgb, var(--color-accent) 65%, transparent)",
                            background: "color-mix(in srgb, var(--color-accent) 12%, transparent)",
                            boxShadow: "inset 0 1px 0 rgb(238 242 250 / 0.14)",
                          }}
                        />
                      ) : null}
                    </AnimatePresence>
                    <span className="relative z-10 inline-flex items-center gap-1.5 sm:gap-2">
                      <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
                      {a.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </Reveal>

          {/* A virada */}
          <Reveal delay={120} className="flex justify-center sm:self-center sm:pt-7">
            <ArrowRight
              aria-hidden="true"
              className="rotate-90 sm:rotate-0"
              size={28}
              strokeWidth={1.25}
              style={{ color: "var(--color-accent)" }}
            />
          </Reveal>

          {/* Agora — o palco: emblema, ou o preview da tela escolhida no lugar dele */}
          <Reveal delay={150}>
            <p
              className="eyebrow mb-4 text-center sm:mb-5"
              style={{ color: "var(--color-accent)" }}
            >
              agora
            </p>
            <div
              data-ad-keep
              className="flex min-h-[250px] flex-col items-center justify-center gap-2"
            >
              <div
                key={shown ? shown.label : "emblema"}
                className="ad-stage-in flex w-full flex-col items-center gap-3"
              >
                {shown ? (
                  <div className="w-full max-w-[20rem]">{shown.preview}</div>
                ) : (
                  <TouvieEmblem size={240} alt="" />
                )}
                <p className="text-sm" style={{ color: "var(--color-fg-muted)" }}>
                  {shown ? "no seu Touvie" : "tudo junto"}
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </MotionConfig>
  );
}
