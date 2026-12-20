import { Magnetic } from "@/components/Magnetic";
import { Reveal } from "@/components/Reveal";
import { TouvieEmblem } from "@/components/brand/TouvieEmblem";
import Link from "next/link";

/**
 * Seção 6 — CTA final. Fecha o círculo: o selo de novo, um convite em serifa
 * e o botão Entrar (magnético). Eco do anel "Em algum lugar, no Touvie".
 */
export function CTA() {
  return (
    <section
      id="cta"
      aria-labelledby="cta-title"
      className="mx-auto w-full max-w-6xl scroll-mt-[72px] px-6 py-12 text-center sm:py-16"
    >
      <div className="landing-cta-card mx-auto px-6 py-12 sm:px-12 sm:py-16">
        <Reveal>
          <div className="mx-auto inline-flex">
            <TouvieEmblem size={210} alt="" />
          </div>
        </Reveal>
        <Reveal delay={80}>
          <div className="landing-rising-mask mt-6">
            <h2
              id="cta-title"
              className="display landing-rising-ink text-display sm:text-hero"
              style={{ color: "var(--color-fg)" }}
            >
              Seu Touvie{" "}
              <span className="display-i gradient-text landing-luminous-type whitespace-nowrap">
                te espera.
              </span>
            </h2>
          </div>
        </Reveal>
        <Reveal delay={140}>
          <p
            className="mx-auto mt-5 max-w-md text-balance text-base sm:text-lg"
            style={{ color: "var(--color-fg-muted)" }}
          >
            Entre e veja como fica no seu dia a dia.
          </p>
        </Reveal>
        <Reveal delay={200}>
          <div className="mt-8 sm:mt-10">
            <Magnetic strength={0.45} radius={90}>
              <Link
                href="/login"
                className="btn-liquid-primary landing-cta-shine inline-flex items-center rounded-full px-8 py-3.5 text-sm font-semibold active:scale-[0.98]"
                style={{ color: "var(--color-bg)" }}
              >
                Entrar no Touvie
              </Link>
            </Magnetic>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
