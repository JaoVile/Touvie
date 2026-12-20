"use client";

import { Magnetic } from "@/components/Magnetic";
import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Cabeçalho FIXO da landing — transparente sobre o hero, vira vidro CSS
 * seguro ao rolar (base sólida #08112e + blur via @supports) com filete
 * ouro de progresso de scroll em CSS puro no topo.
 */
export function LandingHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`landing-header fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${scrolled ? "landing-header--scrolled" : ""}`}
      style={{
        paddingTop: "env(safe-area-inset-top)",
        paddingLeft: "env(safe-area-inset-left)",
        paddingRight: "env(safe-area-inset-right)",
      }}
    >
      <span aria-hidden="true" className="landing-scroll-progress" />
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2.5 sm:px-6">
        <button
          type="button"
          onClick={() => {
            const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
          }}
          aria-label="Touvie — voltar ao topo"
          className="flex items-center"
        >
          <span
            className="text-base font-semibold uppercase tracking-[0.24em]"
            style={{ color: "var(--color-fg)" }}
          >
            Touvie
          </span>
        </button>
        <Magnetic strength={0.4} radius={80}>
          <Link
            href="/login"
            className="btn-liquid-ghost inline-flex items-center rounded-full px-6 py-2.5 text-sm font-semibold"
          >
            Entrar
          </Link>
        </Magnetic>
      </div>
    </header>
  );
}
