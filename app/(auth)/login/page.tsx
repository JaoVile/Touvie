import { IntroVeil } from "@/components/IntroVeil";
import { TouvieEmblem } from "@/components/brand/TouvieEmblem";
import { TouvieWordmark } from "@/components/brand/TouvieWordmark";
import { GlassCard } from "@/components/glass/GlassCard";
import { isMobileOrAppHeaders } from "@/lib/mobile-app";
import { ArrowLeft } from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";
import { LoginForm } from "./LoginForm";

type SearchParams = Promise<{ next?: string; error?: string }>;

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const [{ next, error }, hdrs] = await Promise.all([searchParams, headers()]);
  const hideLandingLink = isMobileOrAppHeaders(hdrs);
  return (
    <main
      data-landing-palette="hibrida"
      className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] sm:py-12"
    >
      <IntroVeil />
      {/* Palco ambiente: halos dourados fracos atrás do card (ver globals). */}
      <div aria-hidden="true" className="login-halo" />
      <GlassCard className="login-card-liquid relative w-full max-w-md p-6 pt-5 sm:p-8 sm:pt-5">
        <div className="mb-7 text-center">
          <h1 className="sr-only">Touvie — entrar</h1>
          {/* alt="" — decorativo: o <h1> sr-only acima já anuncia a marca.
              O emblema VIVO (auréola balançando, notas dançando) + o wordmark
              emanando — as duas camadas da assinatura, animadas. O palco do
              emblema é quadrado (área de giro); os -mt descontam o respiro
              do palco pra composição ficar íntima sem o arco tocar o texto. */}
          <TouvieEmblem size={252} alt="" className="mx-auto -mt-4" />
          <TouvieWordmark height={46} alt="" className="mx-auto -mt-7" />
          <p className="mt-4 text-sm tracking-[0.02em] text-[var(--color-fg-muted)]">
            Seu sistema. Sua vida. Todo dia.
          </p>
        </div>
        <LoginForm next={next} initialError={error} />
        <p className="mt-5 text-center text-sm text-[var(--color-fg-muted)]">
          Ainda não tem conta?{" "}
          <Link
            href="/signup"
            className="login-focus rounded-sm text-[var(--color-fg)] underline underline-offset-4 transition-opacity hover:opacity-85 motion-reduce:transition-none"
          >
            Criar conta
          </Link>
        </p>
      </GlassCard>
      {!hideLandingLink ? (
        <Link
          href="/"
          className="login-focus relative mt-5 inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-[var(--color-fg-muted)] transition-colors hover:text-[var(--color-fg)] motion-reduce:transition-none"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Voltar ao início
        </Link>
      ) : null}
    </main>
  );
}
