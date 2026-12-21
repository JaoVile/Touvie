"use client";

import { AlertTriangle, X } from "lucide-react";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type ConfirmDialogOptions = {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "default";
};

export type PromptDialogOptions = {
  title?: string;
  message?: string;
  defaultValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  maxLength?: number;
};

type DialogRequest =
  | {
      kind: "confirm";
      options: ConfirmDialogOptions;
      resolve: (value: boolean) => void;
    }
  | {
      kind: "prompt";
      options: PromptDialogOptions;
      resolve: (value: string | null) => void;
    };

type EnqueueFn = (req: DialogRequest) => void;

let activeEnqueue: EnqueueFn | null = null;

/**
 * Abre o diálogo de confirmação próprio do Touvie (visual `#0d1836` + destaque
 * dourado `#d4a22a`). Requer `<ConfirmProvider />` montado no layout.
 */
export function confirmDialog(options: ConfirmDialogOptions | string): Promise<boolean> {
  const normalized: ConfirmDialogOptions =
    typeof options === "string" ? { message: options } : options;
  if (!activeEnqueue) return Promise.resolve(false);
  return new Promise<boolean>((resolve) => {
    activeEnqueue?.({ kind: "confirm", options: normalized, resolve });
  });
}

/**
 * Abre o diálogo de texto próprio do Touvie (substitui `window.prompt`).
 * Retorna o valor digitado ou `null` ao cancelar.
 */
export function promptDialog(options: PromptDialogOptions | string): Promise<string | null> {
  const normalized: PromptDialogOptions =
    typeof options === "string" ? { message: options } : options;
  if (!activeEnqueue) return Promise.resolve(null);
  return new Promise<string | null>((resolve) => {
    activeEnqueue?.({ kind: "prompt", options: normalized, resolve });
  });
}

export function ConfirmProvider() {
  const [queue, setQueue] = useState<DialogRequest[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const enqueue: EnqueueFn = (req) => {
      setQueue((prev) => [...prev, req]);
    };
    activeEnqueue = enqueue;
    return () => {
      if (activeEnqueue === enqueue) activeEnqueue = null;
      // Resolve qualquer pendência restante ao desmontar para evitar promessas presas.
      setQueue((prev) => {
        for (const item of prev) {
          if (item.kind === "confirm") item.resolve(false);
          else item.resolve(null);
        }
        return [];
      });
    };
  }, []);

  const current = queue[0] ?? null;

  function dismiss(result: boolean | string | null) {
    setQueue((prev) => {
      const [head, ...rest] = prev;
      if (head) {
        if (head.kind === "confirm") head.resolve(Boolean(result));
        else head.resolve(typeof result === "string" ? result : null);
      }
      return rest;
    });
  }

  if (!mounted || !current) return null;

  return createPortal(
    <DialogModal key={queue.length} request={current} onClose={dismiss} />,
    document.body,
  );
}

function DialogModal({
  request,
  onClose,
}: {
  request: DialogRequest;
  onClose: (result: boolean | string | null) => void;
}) {
  const titleId = useId();
  const descId = useId();
  const isPrompt = request.kind === "prompt";
  const tone = request.kind === "confirm" ? (request.options.tone ?? "danger") : "default";

  const [inputValue, setInputValue] = useState(
    request.kind === "prompt" ? (request.options.defaultValue ?? "") : "",
  );

  const confirmBtnRef = useRef<HTMLButtonElement>(null);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const prevFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const id = window.setTimeout(() => {
      if (isPrompt) {
        inputRef.current?.focus();
        inputRef.current?.select();
      } else if (tone === "danger") {
        cancelBtnRef.current?.focus();
      } else {
        confirmBtnRef.current?.focus();
      }
    }, 0);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose(isPrompt ? null : false);
      } else if (e.key === "Enter" && !isPrompt) {
        if (document.activeElement === cancelBtnRef.current) return;
        e.preventDefault();
        e.stopPropagation();
        onClose(true);
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.clearTimeout(id);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown, true);
      prevFocused?.focus?.();
    };
  }, [isPrompt, tone, onClose]);

  const title = request.options.title ?? (isPrompt ? "Editar texto" : "Confirmar ação");
  const message = request.options.message;
  const confirmLabel =
    request.options.confirmLabel ??
    (isPrompt ? "Salvar" : tone === "danger" ? "Apagar" : "Confirmar");
  const cancelLabel = request.options.cancelLabel ?? "Cancelar";

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onClose(inputValue);
  }

  return (
    <div
      className="fixed inset-0 z-[11000] flex items-end justify-center p-0 sm:items-center sm:p-4"
      role="presentation"
    >
      <button
        type="button"
        aria-label={cancelLabel}
        onClick={() => onClose(isPrompt ? null : false)}
        className="fixed inset-0 cursor-default bg-[#050a18]/72 backdrop-blur-[3px]"
      />

      <div
        role={isPrompt ? "dialog" : "alertdialog"}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={message ? descId : undefined}
        className="relative z-10 w-full max-w-none overflow-hidden rounded-t-[1.5rem] border border-b-0 bg-[#0d1836] px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-[#f5f2ea] shadow-[0_24px_64px_rgba(4,10,26,0.75)] sm:max-w-sm sm:rounded-2xl sm:border-b sm:p-5"
        style={{
          borderColor: tone === "danger" ? "rgb(212 162 42 / 0.28)" : "rgb(212 162 42 / 0.42)",
          boxShadow: "inset 0 1px 0 rgb(240 248 255 / 0.16), 0 24px 64px rgb(4 10 26 / 0.78)",
        }}
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden"
        />

        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            {!isPrompt && tone === "danger" ? (
              <span
                aria-hidden="true"
                className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl border"
                style={{
                  background: "rgb(212 162 42 / 0.12)",
                  borderColor: "rgb(212 162 42 / 0.36)",
                  color: "#d4a22a",
                }}
              >
                <AlertTriangle size={17} strokeWidth={2} />
              </span>
            ) : null}
            <div className="min-w-0">
              <h2 id={titleId} className="text-base font-semibold leading-snug text-[#f5f2ea]">
                {title}
              </h2>
              {message ? (
                <p
                  id={descId}
                  className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#c2d1e4]"
                >
                  {message}
                </p>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onClose(isPrompt ? null : false)}
            aria-label={cancelLabel}
            className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-[#c2d1e4] transition hover:border-[#d4a22a]/50 hover:text-[#f5f2ea] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a22a]"
          >
            <X size={15} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {isPrompt ? (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={request.options.placeholder}
              maxLength={request.options.maxLength ?? 120}
              className="min-h-[44px] w-full rounded-xl border border-white/20 bg-[#081024] px-3.5 py-2.5 text-sm text-[#f5f2ea] outline-none transition placeholder:text-[#8fa6c5] focus:border-[#d4a22a] focus:ring-2 focus:ring-[#d4a22a]/35"
            />
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                ref={cancelBtnRef}
                type="button"
                onClick={() => onClose(null)}
                className="min-h-[44px] rounded-xl border border-white/20 px-4 py-2 text-sm font-medium text-[#c2d1e4] transition hover:border-white/35 hover:text-[#f5f2ea] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a22a] sm:min-h-[38px]"
              >
                {cancelLabel}
              </button>
              <button
                ref={confirmBtnRef}
                type="submit"
                className="min-h-[44px] rounded-xl bg-[#d4a22a] px-4 py-2 text-sm font-semibold text-[#0d1836] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f0e4b0] sm:min-h-[38px]"
              >
                {confirmLabel}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              ref={cancelBtnRef}
              type="button"
              onClick={() => onClose(false)}
              className="min-h-[44px] rounded-xl border border-white/20 px-4 py-2 text-sm font-medium text-[#c2d1e4] transition hover:border-white/35 hover:text-[#f5f2ea] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a22a] sm:min-h-[38px]"
            >
              {cancelLabel}
            </button>
            <button
              ref={confirmBtnRef}
              type="button"
              onClick={() => onClose(true)}
              className="min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a22a] sm:min-h-[38px]"
              style={
                tone === "danger"
                  ? { background: "#c84650", color: "#fffdf7" }
                  : { background: "#d4a22a", color: "#0d1836" }
              }
            >
              {confirmLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
