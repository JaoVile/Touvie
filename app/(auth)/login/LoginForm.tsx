"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, useTransition } from "react";
import { loginAction } from "./actions";

const INPUT_CLASS =
  "login-focus w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2.5 text-base text-[var(--color-fg)] transition-colors placeholder:text-[var(--color-fg-subtle)] focus:border-[var(--color-accent)] motion-reduce:transition-none sm:py-2 sm:text-sm";

export function LoginForm({ next, initialError }: { next?: string; initialError?: string }) {
  const [error, setError] = useState<string | undefined>(initialError);
  const [showPassword, setShowPassword] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(undefined);
    startTransition(async () => {
      const result = await loginAction(formData);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <form action={handleSubmit} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-medium text-[var(--color-fg)]">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className={INPUT_CLASS}
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-medium text-[var(--color-fg)]">
          Senha
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            className={`${INPUT_CLASS} pr-11`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            aria-pressed={showPassword}
            aria-controls="password"
            className="login-focus absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-[var(--color-fg-muted)] transition-colors hover:text-[var(--color-fg)] motion-reduce:transition-none"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
      <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[var(--color-fg-muted)]">
        <input
          type="checkbox"
          name="trustDevice"
          defaultChecked={true}
          className="login-focus mt-0.5 h-4 w-4 shrink-0 rounded accent-[var(--color-accent)]"
        />
        <span className="flex flex-col gap-0.5">
          <span className="text-[var(--color-fg)]">Confiar neste dispositivo</span>
          <span className="text-xs text-[var(--color-fg-subtle)]">
            Dispositivos confiáveis têm acesso completo — os demais entram em modo leitura.
          </span>
        </span>
      </label>
      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-[var(--color-danger)] bg-[rgb(214_112_95/0.12)] px-3 py-2 text-sm text-[#f2a99c]"
        >
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="btn-liquid-primary min-h-[44px] w-full rounded-xl px-4 py-2.5 text-sm font-semibold active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
