import { CardHead } from "@/components/glass/CardHead";
import { FoldCard } from "@/components/glass/FoldCard";
import { GlassCard } from "@/components/glass/GlassCard";
import { Col, Grid } from "@/components/grid/Grid";
import {
  CalendarDays,
  Dumbbell,
  House,
  type LucideIcon,
  NotebookPen,
  Search,
  Settings,
  Sparkles,
  Wallet,
} from "lucide-react";
import type { CSSProperties } from "react";
import { SectionHeading } from "./SectionHeading";

type PillarTone = {
  chipBg: string;
  chipFg: string;
  glow: string;
};

type PillarItem = {
  icon: LucideIcon;
  title: string;
  desc: string;
  subTabs?: string[];
  tone: PillarTone;
};

const PILLARS: PillarItem[] = [
  {
    icon: House,
    title: "Hoje",
    desc: "Rotina do dia, metas ativas, próximas tarefas e resumo do mês.",
    tone: {
      chipBg: "linear-gradient(150deg, #fce8a2, #d4a32c)",
      chipFg: "#0b122b",
      glow: "#fce8a2",
    },
  },
  {
    icon: CalendarDays,
    title: "Plano",
    desc: "Rotina em blocos, hábitos, metas com prazo e tarefas pendentes.",
    subTabs: ["Rotina", "Metas"],
    tone: {
      chipBg: "linear-gradient(150deg, #b8f2d0, #59b389)",
      chipFg: "#0b122b",
      glow: "#b8f2d0",
    },
  },
  {
    icon: Wallet,
    title: "Finanças",
    desc: "Lançamentos, contas a pagar, caixinhas, recorrentes e gráficos.",
    tone: {
      chipBg: "linear-gradient(150deg, #d7ccff, #8b74e8)",
      chipFg: "#0b122b",
      glow: "#d7ccff",
    },
  },
  {
    icon: Dumbbell,
    title: "Corpo",
    desc: "Treinos com séries e carga, refeições e macros da dieta.",
    subTabs: ["Treino", "Dieta"],
    tone: {
      chipBg: "linear-gradient(150deg, #b4ceff, #547fe0)",
      chipFg: "#0b122b",
      glow: "#b4ceff",
    },
  },
  {
    icon: NotebookPen,
    title: "Caderno",
    desc: "Notas fixáveis, livros em PDF e diário protegido por PIN.",
    subTabs: ["Notas", "Leitura", "Diário"],
    tone: {
      chipBg: "linear-gradient(150deg, #aaf0e2, #3bb4a0)",
      chipFg: "#0b122b",
      glow: "#aaf0e2",
    },
  },
  {
    icon: Settings,
    title: "Ajustes",
    desc: "Temas, barra de navegação, lembretes no Telegram e notificações.",
    subTabs: ["Config", "Notificações"],
    tone: {
      chipBg: "linear-gradient(150deg, #f3dc9a, #b88a2e)",
      chipFg: "#0b122b",
      glow: "#f3dc9a",
    },
  },
];

const SHORTCUTS: Omit<PillarItem, "subTabs">[] = [
  {
    icon: Search,
    title: "Busca",
    desc: "Atalho para achar transações, notas e entradas do diário.",
    tone: {
      chipBg: "color-mix(in srgb, var(--color-fg-muted) 16%, transparent)",
      chipFg: "var(--color-fg-muted)",
      glow: "#9db0d1",
    },
  },
  {
    icon: Sparkles,
    title: "Vie",
    desc: "IA que conhece seu mundo e registra direto no app.",
    tone: {
      chipBg: "linear-gradient(150deg, #ffd0dc, #df7293)",
      chipFg: "#0b122b",
      glow: "#ffd0dc",
    },
  },
];

function toneVars(tone: PillarTone): CSSProperties {
  return {
    "--modulos-chip-bg": tone.chipBg,
    "--modulos-chip-fg": tone.chipFg,
    "--modulos-glow": tone.glow,
  } as CSSProperties;
}

/**
 * Seção 03 — Os Módulos. Arquitetura real do app em 6 pilares (3×2 desktop)
 * e 2 atalhos rápidos (2×1 desktop), com micro-acentos cromáticos por pilar
 * e superfície glass unificada na paleta Híbrida.
 */
export function Modulos() {
  return (
    <section
      id="modulos"
      aria-labelledby="modulos-title"
      className="mx-auto w-full max-w-6xl scroll-mt-[72px] px-6 py-12 sm:py-16"
    >
      <SectionHeading
        index="03"
        eyebrow="Os módulos"
        titleId="modulos-title"
        title={
          <>
            Tudo num <span className="display-i gradient-text">painel só</span>.
          </>
        }
        lead="Seis pilares do seu dia a dia e dois atalhos rápidos, sem trocar de app."
      />

      <Grid className="modulos-grid mt-8 sm:mt-10">
        {PILLARS.map((m, i) => (
          <Col key={m.title} span={4} spanSm={3} reveal delay={i * 55}>
            <FoldCard className="modulos-card h-full" style={toneVars(m.tone)}>
              <CardHead
                as="h3"
                icon={m.icon}
                title={m.title}
                badge={
                  <span
                    className="ml-auto font-mono text-[0.72rem] tracking-[0.14em]"
                    aria-hidden="true"
                    style={{ color: "var(--modulos-index-color)" }}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                }
              />
              <p className="text-sm leading-relaxed" style={{ color: "var(--color-fg-muted)" }}>
                {m.desc}
              </p>
              {m.subTabs ? (
                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  {m.subTabs.map((tab) => (
                    <span key={tab} className="modulos-subtab">
                      {tab}
                    </span>
                  ))}
                </div>
              ) : null}
            </FoldCard>
          </Col>
        ))}
      </Grid>

      <div className="mt-8 flex items-center gap-3">
        <span className="eyebrow shrink-0" style={{ color: "var(--color-fg-subtle)" }}>
          Atalhos rápidos
        </span>
        <span
          aria-hidden="true"
          className="h-px flex-1"
          style={{ background: "var(--color-border)" }}
        />
      </div>

      <Grid className="modulos-grid modulos-grid--shortcuts mt-4">
        {SHORTCUTS.map((s, j) => (
          <Col key={s.title} span={6} spanSm={3} reveal delay={(6 + j) * 55}>
            <GlassCard className="modulos-shortcut h-full" style={toneVars(s.tone)}>
              <CardHead
                as="h3"
                icon={s.icon}
                title={s.title}
                badge={
                  <span className="modulos-badge ml-auto" aria-hidden="true">
                    Atalho
                  </span>
                }
              />
              <p className="text-sm leading-relaxed" style={{ color: "var(--color-fg-muted)" }}>
                {s.desc}
              </p>
            </GlassCard>
          </Col>
        ))}
      </Grid>
    </section>
  );
}
