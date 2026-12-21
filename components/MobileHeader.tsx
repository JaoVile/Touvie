"use client";

import { useMotionDisabled } from "@/components/motion";
import { hapticImpact } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { CalendarPlus, ListChecks, NotebookPen, Plus, Wallet, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const QUICK_ACTIONS = [
  {
    href: "/rotina?tab=diaria",
    label: "Novo bloco de rotina",
    desc: "Organize um horário do dia",
    Icon: CalendarPlus,
    tint: "rgb(240 228 176 / 0.14)",
    border: "rgb(240 228 176 / 0.34)",
    color: "#f0e4b0",
  },
  {
    href: "/metas",
    label: "Nova tarefa",
    desc: "Adicione às metas e tarefas",
    Icon: ListChecks,
    tint: "rgb(143 192 230 / 0.16)",
    border: "rgb(143 192 230 / 0.32)",
    color: "#c2def4",
  },
  {
    href: "/financas?t=lancamentos",
    label: "Lançar gasto",
    desc: "Registre uma receita ou despesa",
    Icon: Wallet,
    tint: "rgb(130 196 168 / 0.15)",
    border: "rgb(168 214 196 / 0.3)",
    color: "#a2d6bf",
  },
  {
    href: "/notas",
    label: "Nova nota",
    desc: "Capture uma ideia rápida",
    Icon: NotebookPen,
    tint: "rgb(90 150 214 / 0.18)",
    border: "rgb(143 192 230 / 0.32)",
    color: "#b8d7f0",
  },
] as const;

/**
 * Cabeçalho compacto exclusivo do mobile (`<md`):
 * - Transparente no topo e ganha vidro líquido com blur sutil ao rolar.
 * - Botão `+` discreto que abre o bottom sheet de captura rápida.
 * - Oculto em `/toube*` para dar altura máxima ao chat.
 */
export function MobileHeader() {
  const pathname = usePathname();
  const motionDisabled = useMotionDisabled();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  const isToube = pathname === "/toube" || pathname.startsWith("/toube/");

  useEffect(() => {
    if (isToube) return;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        setScrolled(window.scrollY > 12);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [isToube]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (isToube) {
    return (
      <div aria-hidden="true" className="h-[max(0.5rem,env(safe-area-inset-top))] md:hidden" />
    );
  }

  function handleOpen() {
    hapticImpact("light");
    setOpen(true);
  }

  function handleClose() {
    setOpen(false);
  }

  return (
    <>
      <header
        className={cn(
          "mobile-header-glass sticky top-0 z-30 flex items-center justify-between px-[max(0.875rem,env(safe-area-inset-left))] pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 transition-colors duration-200 md:hidden",
          scrolled && "mobile-header-glass--scrolled",
        )}
      >
        <Link
          href="/"
          className="focus-gold inline-flex items-center gap-2 rounded-full py-1 pr-2 transition-opacity hover:opacity-90"
        >
          <img
            src="/brand/touvie-mark.svg"
            alt=""
            width={22}
            height={22}
            className="h-[22px] w-[22px] shrink-0 select-none"
            draggable={false}
          />
          <span className="text-[14px] font-semibold tracking-tight text-[#fffdf7]">Touvie</span>
        </Link>

        <button
          type="button"
          onClick={handleOpen}
          aria-label="Captura rápida"
          aria-expanded={open}
          aria-haspopup="dialog"
          className="chip-liquid-glass focus-gold flex size-9 items-center justify-center rounded-full border text-[#f0e4b0]"
        >
          <Plus size={18} strokeWidth={2.1} aria-hidden="true" />
        </button>
      </header>

      <AnimatePresence>
        {open ? (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.button
              type="button"
              aria-label="Fechar captura rápida"
              onClick={handleClose}
              initial={motionDisabled ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={motionDisabled ? undefined : { opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 cursor-default bg-[#060c1c]/65 backdrop-blur-[2px]"
            />

            <motion.dialog
              open
              aria-modal="true"
              aria-label="Captura rápida"
              initial={motionDisabled ? false : { y: "100%" }}
              animate={{ y: 0 }}
              exit={motionDisabled ? undefined : { y: "100%" }}
              transition={
                motionDisabled
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 360, damping: 34, mass: 0.9 }
              }
              className="mobile-sheet-glass fixed inset-x-0 bottom-0 m-0 w-full max-w-none overscroll-contain rounded-t-[1.75rem] border-0 border-t bg-transparent px-4 pt-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-left text-inherit"
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" aria-hidden="true" />

              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#f0e4b0]">
                    Captura rápida
                  </p>
                  <h2 className="mt-0.5 text-base font-semibold text-[#f5f2ea]">
                    O que você quer criar?
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Fechar"
                  className="chip-liquid-glass focus-gold flex size-9 items-center justify-center rounded-full border text-[#c2d1e4]"
                >
                  <X size={16} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {QUICK_ACTIONS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      hapticImpact("light");
                      setOpen(false);
                    }}
                    className="mobile-sheet-item focus-gold flex min-h-[56px] items-center gap-3 rounded-2xl border px-3.5 py-2.5 transition-colors active:scale-[0.99]"
                  >
                    <span
                      className="grid size-9 shrink-0 place-items-center rounded-xl border"
                      style={{
                        background: item.tint,
                        borderColor: item.border,
                        color: item.color,
                      }}
                    >
                      <item.Icon size={17} strokeWidth={1.85} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-[#f5f2ea]">
                        {item.label}
                      </span>
                      <span className="block text-xs text-[#c2d1e4]">{item.desc}</span>
                    </span>
                    <span aria-hidden="true" className="text-sm text-[#f0e4b0]/75">
                      →
                    </span>
                  </Link>
                ))}
              </div>
            </motion.dialog>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
