import { IntroVeil } from "@/components/IntroVeil";
import { SideLabel } from "@/components/SideLabel";
import { LandingHeader } from "@/components/landing/LandingHeader";
import type { ReactNode } from "react";

/**
 * Shell público (landing). Espelha o ambiente do app autenticado
 * (SideLabel + progresso de scroll no próprio LandingHeader) sem Nav nem auth.
 * (O cursor-fita mora no root layout: assinatura do site inteiro.)
 */
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div data-landing-palette="hibrida">
      <a
        href="#manifesto"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:outline-2 focus:outline-offset-2"
        style={{
          background: "var(--color-accent)",
          color: "var(--color-bg)",
          outlineColor: "var(--color-fg)",
        }}
      >
        Pular para o conteúdo
      </a>
      <IntroVeil />
      <SideLabel label="TOUVIE" />
      <LandingHeader />
      {children}
    </div>
  );
}
