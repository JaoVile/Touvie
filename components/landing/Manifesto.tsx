import { Reveal } from "@/components/Reveal";

/**
 * Seção 01 — Manifesto. Uma única frase editorial forte, com o porquê do
 * Touvie. A segunda metade vem mais discreta, com realce em itálico gradiente.
 */
export function Manifesto() {
  return (
    <section
      id="manifesto"
      aria-labelledby="manifesto-title"
      className="relative mx-auto w-full max-w-6xl scroll-mt-[72px] overflow-hidden px-6 py-12 sm:py-16"
    >
      {/* Ornamento editorial: a estrela ✦ da marca, gigante e dourada bem
          translúcida, ao fundo (desktop/tablet) — profundidade sem competir. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-6 right-2 z-0 hidden select-none leading-none sm:block"
        style={{
          fontSize: "clamp(7rem, 15vw, 13rem)",
          color: "color-mix(in srgb, var(--color-accent) 11%, transparent)",
        }}
      >
        ✦
      </span>
      <div className="relative z-10">
        <Reveal>
          <p
            className="eyebrow flex items-center gap-3"
            style={{ color: "var(--color-fg-subtle)" }}
          >
            <span
              className="font-mono"
              style={{ color: "var(--color-accent)", letterSpacing: "0.12em" }}
            >
              01
            </span>
            <span
              aria-hidden="true"
              className="h-px w-7"
              style={{ background: "color-mix(in srgb, var(--color-accent) 60%, transparent)" }}
            />
            Manifesto
          </p>
        </Reveal>
        <Reveal delay={60}>
          <div className="landing-rising-mask mt-6">
            <h2
              id="manifesto-title"
              className="display landing-rising-ink max-w-4xl text-balance text-h2 leading-[1.25] sm:text-h1 sm:leading-[1.22]"
              style={{ color: "var(--color-fg)" }}
            >
              Você não precisa de dez apps.{" "}
              <span style={{ color: "var(--color-fg-subtle)" }}>
                Precisa de <span className="display-i gradient-text">um lugar só</span> que
                acompanha seu dia.
              </span>
            </h2>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
