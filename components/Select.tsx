"use client";

import { cn } from "@/lib/utils";
import { Check, ChevronDown, X } from "lucide-react";
import {
  type CSSProperties,
  Children,
  Fragment,
  type ReactNode,
  isValidElement,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type SelectChangeEvent = {
  target: { value: string; name?: string };
  currentTarget: { value: string; name?: string };
};

interface Props {
  id?: string;
  name?: string;
  value?: string | number;
  defaultValue?: string | number;
  onChange?: (event: SelectChangeEvent) => void;
  disabled?: boolean;
  required?: boolean;
  options?: SelectOption[];
  children?: ReactNode;
  placeholder?: string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

function extractText(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return "";
}

function collectOptionsFromChildren(children: ReactNode, out: SelectOption[]) {
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === Fragment) {
      collectOptionsFromChildren((child.props as { children?: ReactNode }).children, out);
      return;
    }
    if (child.type === "option") {
      const p = child.props as {
        value?: string | number;
        disabled?: boolean;
        children?: ReactNode;
      };
      const label = extractText(p.children).trim();
      const val = p.value !== undefined ? String(p.value) : label;
      out.push({ value: val, label, disabled: Boolean(p.disabled) });
    }
  });
}

/**
 * Seletor próprio do Touvie no tema azul-noite `#0d1836` com destaque dourado
 * `#d4a22a`. Abre como dropdown ancorado no desktop e como bottom sheet
 * confortável ao toque no mobile. Aceita `options` ou `<option>` em `children`,
 * além de funcionar controlado (`value`/`onChange`) ou em `<form>` (`name`/`defaultValue`).
 */
export function Select({
  id,
  name,
  value,
  defaultValue,
  onChange,
  disabled = false,
  required = false,
  options,
  children,
  placeholder = "Selecionar…",
  className,
  style,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
}: Props) {
  const listboxId = useId();
  const isControlled = value !== undefined;
  const initialDefault = defaultValue !== undefined ? String(defaultValue) : "";

  const [internalValue, setInternalValue] = useState(initialDefault);
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [pos, setPos] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);

  const btnRef = useRef<HTMLButtonElement>(null);
  const hiddenRef = useRef<HTMLInputElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const parsedOptions = useMemo<SelectOption[]>(() => {
    if (options) return options;
    const out: SelectOption[] = [];
    collectOptionsFromChildren(children, out);
    return out;
  }, [options, children]);

  const currentValue = isControlled ? String(value ?? "") : internalValue;
  const selectedOption = parsedOptions.find((o) => o.value === currentValue);
  const displayLabel = selectedOption?.label ?? placeholder;
  const isEmpty = selectedOption ? selectedOption.value === "" : true;

  // Suporta `form.reset()` quando não controlado.
  useEffect(() => {
    if (isControlled) return;
    const form = hiddenRef.current?.form ?? btnRef.current?.closest("form");
    if (!form) return;
    const onReset = () => setInternalValue(initialDefault);
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [isControlled, initialDefault]);

  useEffect(() => {
    if (!open) return;

    const mq = window.matchMedia("(max-width: 767px)");
    const updateMode = () => setIsMobile(mq.matches);
    updateMode();

    const place = () => {
      if (mq.matches) {
        setPos(null);
        return;
      }
      const r = btnRef.current?.getBoundingClientRect();
      if (!r) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const width = Math.min(Math.max(r.width, 180), vw - 16);
      const left = Math.max(8, Math.min(r.left, vw - width - 8));
      const spaceBelow = vh - r.bottom - 12;
      const spaceAbove = r.top - 12;
      const openUp = spaceBelow < 180 && spaceAbove > spaceBelow;
      if (openUp) {
        setPos({
          bottom: vh - r.top + 6,
          left,
          width,
          maxHeight: Math.min(280, Math.max(120, spaceAbove - 6)),
        });
      } else {
        setPos({
          top: r.bottom + 6,
          left,
          width,
          maxHeight: Math.min(280, Math.max(120, spaceBelow - 6)),
        });
      }
    };

    place();
    const curIdx = parsedOptions.findIndex((o) => o.value === currentValue && !o.disabled);
    const firstEnabled = parsedOptions.findIndex((o) => !o.disabled);
    const startIdx = curIdx >= 0 ? curIdx : Math.max(0, firstEnabled);
    setActiveIndex(startIdx);

    const lockedOverflow = mq.matches;
    const prevOverflow = lockedOverflow ? document.body.style.overflow : "";
    if (lockedOverflow) document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      optionRefs.current[startIdx]?.scrollIntoView({ block: "nearest" });
    }, 0);

    const onDown = (e: MouseEvent) => {
      const n = e.target as Node;
      if (
        !btnRef.current?.contains(n) &&
        !popRef.current?.contains(n) &&
        !sheetRef.current?.contains(n)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        btnRef.current?.focus();
      }
    };

    mq.addEventListener("change", updateMode);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.clearTimeout(focusTimer);
      if (lockedOverflow) document.body.style.overflow = prevOverflow;
      mq.removeEventListener("change", updateMode);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, parsedOptions, currentValue]);

  function selectValue(val: string) {
    if (!isControlled) setInternalValue(val);
    if (onChange) {
      const target = { value: val, name };
      onChange({ target, currentTarget: target });
    }
    setOpen(false);
    btnRef.current?.focus();
  }

  function moveActive(step: 1 | -1) {
    if (parsedOptions.length === 0) return;
    let idx = activeIndex;
    for (let i = 0; i < parsedOptions.length; i++) {
      idx = (idx + step + parsedOptions.length) % parsedOptions.length;
      if (!parsedOptions[idx]?.disabled) {
        setActiveIndex(idx);
        optionRefs.current[idx]?.scrollIntoView({ block: "nearest" });
        return;
      }
    }
  }

  function handleTriggerKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) setOpen(true);
      else moveActive(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) setOpen(true);
      else moveActive(-1);
    } else if (e.key === "Home" && open) {
      e.preventDefault();
      const first = parsedOptions.findIndex((o) => !o.disabled);
      if (first >= 0) {
        setActiveIndex(first);
        optionRefs.current[first]?.scrollIntoView({ block: "nearest" });
      }
    } else if (e.key === "End" && open) {
      e.preventDefault();
      for (let i = parsedOptions.length - 1; i >= 0; i--) {
        if (!parsedOptions[i]?.disabled) {
          setActiveIndex(i);
          optionRefs.current[i]?.scrollIntoView({ block: "nearest" });
          break;
        }
      }
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      const opt = parsedOptions[activeIndex];
      if (opt && !opt.disabled) selectValue(opt.value);
    }
  }

  const triggerStyle: CSSProperties = {
    background: "#0d1836",
    borderColor: open ? "rgb(212 162 42 / 0.65)" : "var(--color-border)",
    color: "var(--color-fg)",
    ...style,
  };
  // Se o caller passou `var(--color-surface)` (inexistente no tema), mantém o azul-noite sólido.
  if (triggerStyle.background === "var(--color-surface)") {
    triggerStyle.background = "#0d1836";
  }

  const sheetTitle =
    ariaLabel ?? (placeholder !== "Selecionar…" ? placeholder : "Selecionar opção");

  return (
    <>
      {name ? (
        <input
          ref={hiddenRef}
          type="hidden"
          name={name}
          value={currentValue}
          disabled={disabled}
          required={required}
        />
      ) : null}

      <button
        ref={btnRef}
        id={id}
        type="button"
        // biome-ignore lint/a11y/useSemanticElements: seletor customizado para evitar picker nativo do Android
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-activedescendant={open ? `${listboxId}-opt-${activeIndex}` : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={handleTriggerKeyDown}
        className={cn(
          "flex min-w-0 items-center justify-between gap-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a22a]/50 disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        style={triggerStyle}
      >
        <span className={cn("min-w-0 flex-1 truncate", isEmpty && "text-[#8fa6c5]")}>
          {displayLabel}
        </span>
        <ChevronDown
          size={14}
          strokeWidth={2}
          aria-hidden="true"
          className={cn(
            "shrink-0 text-[#c2d1e4] transition-transform duration-150",
            open && "rotate-180 text-[#d4a22a]",
          )}
        />
      </button>

      {open
        ? createPortal(
            isMobile ? (
              <div className="fixed inset-0 z-[10500] flex items-end">
                <button
                  type="button"
                  aria-label="Fechar lista"
                  onClick={() => setOpen(false)}
                  className="fixed inset-0 cursor-default bg-[#050a18]/72 backdrop-blur-[3px]"
                />
                <dialog
                  open
                  ref={sheetRef}
                  aria-modal="true"
                  aria-label={sheetTitle}
                  className="relative z-10 m-0 flex max-h-[75dvh] w-full max-w-none flex-col overflow-hidden rounded-t-[1.5rem] border-0 border-t bg-[#0d1836] p-0 pb-[max(1rem,env(safe-area-inset-bottom))] text-left text-[#f5f2ea] shadow-[0_-20px_56px_rgba(4,10,26,0.78)]"
                  style={{
                    borderColor: "rgb(212 162 42 / 0.3)",
                    boxShadow:
                      "inset 0 1px 0 rgb(240 248 255 / 0.16), 0 -20px 56px rgb(4 10 26 / 0.78)",
                  }}
                >
                  <div
                    aria-hidden="true"
                    className="mx-auto mt-2.5 mb-2 h-1 w-10 shrink-0 rounded-full bg-white/20"
                  />
                  <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4 pb-2.5">
                    <span className="truncate text-sm font-semibold text-[#f5f2ea]">
                      {sheetTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label="Fechar"
                      className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-[#c2d1e4]"
                    >
                      <X size={15} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                  <div
                    id={listboxId}
                    // biome-ignore lint/a11y/useSemanticElements: lista customizada do bottom sheet mobile
                    role="listbox"
                    tabIndex={-1}
                    aria-label={sheetTitle}
                    className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2"
                  >
                    {parsedOptions.map((opt, idx) => {
                      const selected = opt.value === currentValue;
                      return (
                        <button
                          key={`${opt.value}-${idx}`}
                          ref={(el) => {
                            optionRefs.current[idx] = el;
                          }}
                          id={`${listboxId}-opt-${idx}`}
                          type="button"
                          // biome-ignore lint/a11y/useSemanticElements: item customizado de listbox
                          role="option"
                          aria-selected={selected}
                          aria-disabled={opt.disabled}
                          disabled={opt.disabled}
                          onClick={() => !opt.disabled && selectValue(opt.value)}
                          className={cn(
                            "flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition disabled:opacity-40",
                            selected
                              ? "bg-[#d4a22a]/16 font-semibold text-[#f5f2ea]"
                              : "text-[#c2d1e4] active:bg-white/10",
                          )}
                        >
                          <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                          {selected ? (
                            <Check
                              size={16}
                              strokeWidth={2.4}
                              aria-hidden="true"
                              className="shrink-0 text-[#d4a22a]"
                            />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </dialog>
              </div>
            ) : pos ? (
              <div
                ref={popRef}
                id={listboxId}
                // biome-ignore lint/a11y/useSemanticElements: dropdown customizado ancorado no desktop
                role="listbox"
                tabIndex={-1}
                aria-label={sheetTitle}
                className="fixed z-[10500] overflow-y-auto overscroll-contain rounded-xl border bg-[#0d1836] p-1.5 text-[#f5f2ea] shadow-[0_20px_48px_rgba(4,10,26,0.72)]"
                style={{
                  top: pos.top,
                  bottom: pos.bottom,
                  left: pos.left,
                  width: pos.width,
                  maxHeight: pos.maxHeight,
                  borderColor: "rgb(212 162 42 / 0.28)",
                  boxShadow:
                    "inset 0 1px 0 rgb(240 248 255 / 0.14), 0 20px 48px rgb(4 10 26 / 0.72)",
                }}
              >
                {parsedOptions.map((opt, idx) => {
                  const selected = opt.value === currentValue;
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={`${opt.value}-${idx}`}
                      ref={(el) => {
                        optionRefs.current[idx] = el;
                      }}
                      id={`${listboxId}-opt-${idx}`}
                      type="button"
                      // biome-ignore lint/a11y/useSemanticElements: item customizado de listbox
                      role="option"
                      aria-selected={selected}
                      aria-disabled={opt.disabled}
                      disabled={opt.disabled}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => !opt.disabled && selectValue(opt.value)}
                      className={cn(
                        "flex min-h-[36px] w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm transition disabled:opacity-40",
                        selected
                          ? "bg-[#d4a22a]/18 font-medium text-[#f5f2ea]"
                          : active
                            ? "bg-white/10 text-[#f5f2ea]"
                            : "text-[#c2d1e4]",
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                      {selected ? (
                        <Check
                          size={14}
                          strokeWidth={2.4}
                          aria-hidden="true"
                          className="shrink-0 text-[#d4a22a]"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : null,
            document.body,
          )
        : null}
    </>
  );
}
