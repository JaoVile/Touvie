import { Reveal } from "@/components/Reveal";
import { Lock, Palette, Send, Sparkles } from "lucide-react";
import { SectionHeading } from "./SectionHeading";

const SWATCHES = [
  { name: "Híbrida", colors: ["#08112e", "#eef2fa", "#9db0d1", "#e0b83e"] },
  { name: "Royal", colors: ["#08112e", "#f2e6c2", "#d4bc78", "#e0b83e"] },
  { name: "Minimal", colors: ["#09090b", "#fafafa", "#a1a1aa", "#e4e4e7"] },
  { name: "Roxo", colors: ["#0a0618", "#f5f3ff", "#c4b5fd", "#a855f7"] },
];

/**
 * Seção 4 — Diferenciais em grade 2×2 compacta com prévias reais do produto
 * (alertas no Telegram, trava dupla de PIN, tipografia/movimento e paletas).
 */
export function Diferenciais() {
  return (
    <section
      id="diferenciais"
      aria-labelledby="diferenciais-title"
      className="mx-auto w-full max-w-6xl scroll-mt-[72px] px-6 py-12 sm:py-16"
    >
      <SectionHeading
        index="04"
        eyebrow="O diferencial"
        titleId="diferenciais-title"
        title={
          <>
            Não é só amplo. É <span className="display-i gradient-text">bem-feito</span>.
          </>
        }
        lead="O cuidado está nos detalhes que você usa todo dia."
      />

      <div className="mt-8 grid grid-cols-1 gap-6 sm:mt-10 md:grid-cols-2">
        <Reveal delay={0} className="h-full">
          <article className="glass flex h-full flex-col justify-between gap-6 p-6 sm:p-7">
            <div>
              <p
                className="eyebrow flex items-center gap-2"
                style={{ color: "var(--color-accent)" }}
              >
                <Send size={13} strokeWidth={1.8} aria-hidden="true" />
                Bot no Telegram
              </p>
              <h3 className="display mt-2.5 text-h3" style={{ color: "var(--color-fg)" }}>
                Lembretes no Telegram
              </h3>
              <p
                className="mt-2 text-sm leading-relaxed"
                style={{ color: "var(--color-fg-muted)" }}
              >
                Resumo de manhã, aviso de contas e fechamento do mês direto no Telegram.
              </p>
            </div>
            <div
              className="flex flex-col gap-2 rounded-xl border p-3.5 text-xs"
              style={{
                borderColor: "var(--color-border)",
                background: "color-mix(in srgb, var(--color-bg) 55%, transparent)",
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <span style={{ color: "var(--color-fg)" }}>Bom dia! 4 hábitos e 1 meta hoje.</span>
                <span
                  className="shrink-0 font-mono text-[10px]"
                  style={{ color: "var(--color-fg-subtle)" }}
                >
                  07:00
                </span>
              </div>
              <div
                className="flex items-start justify-between gap-3 border-t pt-2"
                style={{ borderColor: "var(--color-border)" }}
              >
                <span style={{ color: "var(--color-fg-muted)" }}>1 conta vence amanhã.</span>
                <span
                  className="shrink-0 font-mono text-[10px]"
                  style={{ color: "var(--color-fg-subtle)" }}
                >
                  22:00
                </span>
              </div>
            </div>
          </article>
        </Reveal>

        <Reveal delay={60} className="h-full">
          <article className="glass flex h-full flex-col justify-between gap-6 p-6 sm:p-7">
            <div>
              <p
                className="eyebrow flex items-center gap-2"
                style={{ color: "var(--color-accent)" }}
              >
                <Lock size={13} strokeWidth={1.8} aria-hidden="true" />
                Privacidade real
              </p>
              <h3 className="display mt-2.5 text-h3" style={{ color: "var(--color-fg)" }}>
                Seu diário é só seu
              </h3>
              <p
                className="mt-2 text-sm leading-relaxed"
                style={{ color: "var(--color-fg-muted)" }}
              >
                Um PIN para ler, outro para escrever e opção de deixar o celular só para leitura. A
                trava vale na conta inteira, não só na tela.
              </p>
            </div>
            <div
              className="flex flex-col gap-2.5 rounded-xl border p-3.5 text-xs"
              style={{
                borderColor: "var(--color-border)",
                background: "color-mix(in srgb, var(--color-bg) 55%, transparent)",
              }}
            >
              <div className="flex items-center justify-between">
                <span style={{ color: "var(--color-fg-muted)" }}>PIN de leitura</span>
                <span className="flex gap-1.5" aria-hidden="true">
                  {[0, 1, 2, 3].map((dot) => (
                    <span
                      key={`r-${dot}`}
                      className="h-2 w-2 rounded-full"
                      style={{ background: "var(--color-accent)" }}
                    />
                  ))}
                </span>
              </div>
              <div
                className="flex items-center justify-between border-t pt-2.5"
                style={{ borderColor: "var(--color-border)" }}
              >
                <span style={{ color: "var(--color-fg-muted)" }}>PIN de escrita</span>
                <span className="flex gap-1.5" aria-hidden="true">
                  {[0, 1, 2, 3].map((dot) => (
                    <span
                      key={`w-${dot}`}
                      className="h-2 w-2 rounded-full border"
                      style={{ borderColor: "var(--color-fg-subtle)" }}
                    />
                  ))}
                </span>
              </div>
            </div>
          </article>
        </Reveal>

        <Reveal delay={100} className="h-full">
          <article className="glass flex h-full flex-col justify-between gap-6 p-6 sm:p-7">
            <div>
              <p
                className="eyebrow flex items-center gap-2"
                style={{ color: "var(--color-accent)" }}
              >
                <Sparkles size={13} strokeWidth={1.8} aria-hidden="true" />
                Fácil de usar
              </p>
              <h3 className="display mt-2.5 text-h3" style={{ color: "var(--color-fg)" }}>
                Leitura calma e resposta rápida
              </h3>
              <p
                className="mt-2 text-sm leading-relaxed"
                style={{ color: "var(--color-fg-muted)" }}
              >
                Letra fácil de ler, visual limpo e menos animação quando você prefere.
              </p>
            </div>
            <div
              className="flex items-center justify-between rounded-xl border px-4 py-3"
              style={{
                borderColor: "var(--color-border)",
                background: "color-mix(in srgb, var(--color-bg) 55%, transparent)",
              }}
            >
              <span className="display text-h2 leading-none" style={{ color: "var(--color-fg)" }}>
                Aa
              </span>
              <div className="text-right">
                <p className="text-xs font-medium" style={{ color: "var(--color-fg)" }}>
                  Visual normal ou leve
                </p>
                <p className="text-[11px]" style={{ color: "var(--color-fg-subtle)" }}>
                  Você escolhe em Ajustes
                </p>
              </div>
            </div>
          </article>
        </Reveal>

        <Reveal delay={140} className="h-full">
          <article className="glass flex h-full flex-col justify-between gap-6 p-6 sm:p-7">
            <div>
              <p
                className="eyebrow flex items-center gap-2"
                style={{ color: "var(--color-accent)" }}
              >
                <Palette size={13} strokeWidth={1.8} aria-hidden="true" />
                Do seu jeito
              </p>
              <h3 className="display mt-2.5 text-h3" style={{ color: "var(--color-fg)" }}>
                Você escolhe as cores
              </h3>
              <p
                className="mt-2 text-sm leading-relaxed"
                style={{ color: "var(--color-fg-muted)" }}
              >
                Quatro temas prontos para deixar o Touvie com a sua cara no celular e no computador.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {SWATCHES.map((sw) => (
                <div
                  key={sw.name}
                  className="rounded-lg border p-2"
                  style={{
                    borderColor: "var(--color-border)",
                    background: "color-mix(in srgb, var(--color-bg) 55%, transparent)",
                  }}
                >
                  <div className="flex h-4 overflow-hidden rounded">
                    {sw.colors.map((hex) => (
                      <span
                        key={`${sw.name}-${hex}`}
                        className="flex-1"
                        style={{ background: hex }}
                      />
                    ))}
                  </div>
                  <p
                    className="mt-1.5 text-[10px] font-medium"
                    style={{ color: "var(--color-fg-muted)" }}
                  >
                    {sw.name}
                  </p>
                </div>
              ))}
            </div>
          </article>
        </Reveal>
      </div>
    </section>
  );
}
