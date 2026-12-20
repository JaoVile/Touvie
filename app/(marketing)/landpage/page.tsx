import { SectionNav } from "@/components/SectionNav";
import { AntesDepois } from "@/components/landing/AntesDepois";
import { CTA } from "@/components/landing/CTA";
import { Diferenciais } from "@/components/landing/Diferenciais";
import { Divider } from "@/components/landing/Divider";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { Manifesto } from "@/components/landing/Manifesto";
import { Modulos } from "@/components/landing/Modulos";
import { GlassSpotlight } from "@/components/motion";
import type { Metadata } from "next";

const TITLE = "Touvie: rotina, finanças e diário num só lugar";
const DESCRIPTION = "Rotina, finanças, treino, dieta, notas, leitura e diário no mesmo lugar.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  // A landing também é servida na raiz (rewrite do middleware p/ anônimos);
  // o canonical aponta as duas URLs pro mesmo lugar.
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Touvie",
    locale: "pt_BR",
    url: "/",
    title: TITLE,
    description: DESCRIPTION,
    images: [
      { url: "/brand/touvie-og.png", width: 1200, height: 630, alt: "Touvie — Monograma Celeste" },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/brand/touvie-og.png"],
  },
};

/**
 * Landing do Touvie (em /landpage; a raiz "/" faz rewrite pra cá quando
 * deslogado). Narrativa enxuta em scroll:
 * hero → manifesto → antes/depois → módulos → diferenciais → CTA → footer,
 * com filetes de ouro marcando a cadência entre capítulos.
 */
export default function LandingPage() {
  return (
    <main id="top">
      <GlassSpotlight />
      <Hero />
      <Manifesto />
      <Divider />
      <AntesDepois />
      <Divider />
      <Modulos />
      <Divider />
      <Diferenciais />
      <CTA />
      <Footer />
      <SectionNav />
    </main>
  );
}
