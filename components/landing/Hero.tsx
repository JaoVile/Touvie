"use client";

import { TouvieEmblem } from "@/components/brand/TouvieEmblem";
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { MeshHeadline } from "./MeshHeadline";
import "./orbit-hero.css";

type CardIcon = "rotina" | "financas" | "metas" | "treino" | "dieta" | "notas" | "diario";

type PanelSpec =
  | {
      kind: "card";
      phi: number;
      arc: number;
      y: number;
      h: number;
      icon: CardIcon;
      chipClass: string;
      title: string;
      caption: string;
    }
  | {
      kind: "tile-sapphire" | "tile-gold" | "glass" | "drk";
      phi: number;
      arc: number;
      y: number;
      h: number;
    };

const RING_RADIUS = 339;
const MAX_STEP_DEG = 3.2;
const STRIP_OVERLAP_PX = 2.0;
const RING_SECONDS = 34;
const STILL_ANGLE = 74;
const BACK_COS_THRESHOLD = 0.17;
const DEG_TO_RAD = Math.PI / 180;

// Anel cilíndrico de 14 painéis (módulos reais do Touvie + respiros em vidro/safira/ouro).
const PANELS: PanelSpec[] = [
  {
    kind: "card",
    phi: -18,
    arc: 34,
    y: -34,
    h: 84,
    icon: "rotina",
    chipClass: "oh-ic-jade",
    title: "Rotina",
    caption: "Hábitos diários.",
  },
  {
    kind: "card",
    phi: -5,
    arc: 29.5,
    y: 102,
    h: 74,
    icon: "financas",
    chipClass: "oh-ic-gold",
    title: "Finanças",
    caption: "Gastos e cartões.",
  },
  {
    kind: "card",
    phi: 47,
    arc: 38,
    y: 44,
    h: 74,
    icon: "metas",
    chipClass: "oh-ic-violet",
    title: "Metas",
    caption: "Planos e tarefas.",
  },
  { kind: "tile-sapphire", phi: -42, arc: 30, y: 86, h: 88 },
  { kind: "tile-gold", phi: 44, arc: 29, y: 156, h: 74 },
  {
    kind: "card",
    phi: -104,
    arc: 26.5,
    y: -30,
    h: 90,
    icon: "treino",
    chipClass: "oh-ic-sapphire",
    title: "Treino",
    caption: "Séries e carga.",
  },
  { kind: "drk", phi: 112, arc: 22, y: -22, h: 88 },
  { kind: "tile-gold", phi: -105, arc: 21, y: 90, h: 72 },
  { kind: "glass", phi: -127, arc: 16, y: 72, h: 78 },
  {
    kind: "card",
    phi: 116,
    arc: 26,
    y: 118,
    h: 72,
    icon: "dieta",
    chipClass: "oh-ic-rose",
    title: "Dieta",
    caption: "Macros do dia.",
  },
  {
    kind: "card",
    phi: 150,
    arc: 25.5,
    y: -30,
    h: 90,
    icon: "notas",
    chipClass: "oh-ic-teal",
    title: "Notas",
    caption: "Ideias e links.",
  },
  { kind: "tile-sapphire", phi: 178, arc: 26, y: 70, h: 84 },
  {
    kind: "card",
    phi: -150,
    arc: 28,
    y: -25,
    h: 96,
    icon: "diario",
    chipClass: "oh-ic-amber",
    title: "Diário",
    caption: "Protegido por PIN.",
  },
  { kind: "glass", phi: -175, arc: 18, y: 150, h: 52 },
];

const MINI_PILLARS = [
  { id: "hoje", label: "H" },
  { id: "plano", label: "P" },
  { id: "financas", label: "F" },
  { id: "corpo", label: "C" },
  { id: "caderno", label: "N" },
  { id: "ajustes", label: "A" },
];

function renderPanelIcon(icon: CardIcon): ReactNode {
  switch (icon) {
    case "rotina":
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="8" cy="8" r="6" />
          <path d="M5.4 8.2l1.8 1.8 3.6-4" />
        </svg>
      );
    case "financas":
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="2" y="4" width="12" height="8.5" rx="2" />
          <path d="M2 7h12M10.5 9.8h1.2" />
        </svg>
      );
    case "metas":
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="8" cy="8" r="5.5" />
          <circle cx="8" cy="8" r="2.2" />
        </svg>
      );
    case "treino":
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2 8h12M4 5.5v5M12 5.5v5M2.5 6.8v2.4M13.5 6.8v2.4" />
        </svg>
      );
    case "dieta":
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M8 13.5c3.2 0 5-2.6 5-5.6 0-2.5-1.4-4.2-3.3-4.2-.8 0-1.3.3-1.7.6-.4-.3-.9-.6-1.7-.6-1.9 0-3.3 1.7-3.3 4.2 0 3 1.8 5.6 5 5.6z" />
          <path d="M8 4.2c0-1.2.9-2 2-2.2" />
        </svg>
      );
    case "notas":
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="2.2" width="10" height="11.6" rx="1.8" />
          <path d="M5.5 6h5M5.5 8.5h5M5.5 11h3" />
        </svg>
      );
    case "diario":
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3.5" y="7" width="9" height="6.5" rx="1.6" />
          <path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" />
        </svg>
      );
  }
}

interface BuiltStrip {
  key: string;
  chord: string;
  height: number;
  left: string;
  top: number;
  angle: string;
  z0: string;
  zi: string;
  offsetX: string;
}

interface BuiltPanel {
  spec: PanelSpec;
  width: string;
  strips: BuiltStrip[];
}

function buildPanels(): BuiltPanel[] {
  return PANELS.map((spec, pIdx) => {
    const count = Math.ceil(spec.arc / MAX_STEP_DEG);
    const step = spec.arc / count;
    const widthNum = RING_RADIUS * spec.arc * DEG_TO_RAD;
    const slice = widthNum / count;
    const chordNum = 2 * RING_RADIUS * Math.sin((step * DEG_TO_RAD) / 2) + STRIP_OVERLAP_PX;
    const zDist = RING_RADIUS * Math.cos((step * DEG_TO_RAD) / 2);
    const mid = (count - 1) / 2;

    const strips: BuiltStrip[] = [];
    for (let i = 0; i < count; i++) {
      const angle = spec.phi - spec.arc / 2 + step * (i + 0.5);
      strips.push({
        key: `${pIdx}-${i}`,
        chord: chordNum.toFixed(2),
        height: spec.h,
        left: (-chordNum / 2).toFixed(2),
        top: spec.y - spec.h / 2,
        angle: `${angle.toFixed(3)}deg`,
        z0: `${zDist.toFixed(2)}px`,
        zi: (i - mid).toFixed(2),
        offsetX: (-(i * slice) + (chordNum - slice) / 2).toFixed(2),
      });
    }

    return { spec, width: widthNum.toFixed(1), strips };
  });
}

/**
 * Hero principal da landing — adapta o efeito de cartões em vidro curvos
 * orbitando em cilindro 3D para a identidade Royal Navy + Gold do Touvie,
 * mantendo o TouvieEmblem oficial no centro e leitura/toque nativos no celular.
 */
export function Hero() {
  const rootRef = useRef<HTMLElement>(null);
  const spinRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const angleRef = useRef<number | null>(null);
  const builtPanels = useMemo(() => buildPanels(), []);
  const [userPaused, setUserPaused] = useState(false);
  const [systemStatic, setSystemStatic] = useState(false);

  // Escala proporcional do palco no desktop e só da órbita no mobile.
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const update = (w: number) => {
      const desktopScale = Math.min(w / 1440, 1);
      const mobileRingScale = Math.min(Math.max(w * 0.96, 280) / 700, 0.64);
      el.style.setProperty("--oh-s", desktopScale.toFixed(4));
      el.style.setProperty("--oh-ring-s", mobileRingScale.toFixed(4));
    };
    update(el.getBoundingClientRect().width || window.innerWidth);
    const ro = new ResizeObserver(([entry]) => update(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Gira o cilindro 3D e alterna faces frontais/traseiras (.oh-bk).
  // Pausa automaticamente fora da tela, em aba oculta, em data-quality="desempenho",
  // com prefers-reduced-motion (com listener dinâmico) ou pelo botão do usuário.
  useEffect(() => {
    const rootEl = rootRef.current;
    const spinEl = spinRef.current;
    if (!rootEl || !spinEl) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stillParam = /[?&]still/.test(window.location.search);
    const isPerfMode = () => document.documentElement.getAttribute("data-quality") === "desempenho";

    const backStates: (boolean | null)[] = builtPanels.map(() => null);
    const zNegStates: (boolean | null)[] = builtPanels.map(() => null);
    const applyAngle = (angle: number) => {
      angleRef.current = angle;
      spinEl.style.transform = `rotateY(${angle.toFixed(2)}deg)`;
      for (let i = 0; i < builtPanels.length; i++) {
        const effRad = (builtPanels[i].spec.phi + angle) * DEG_TO_RAD;
        const isBack = Math.cos(effRad) < BACK_COS_THRESHOLD;
        const sinEff = Math.sin(effRad);
        const zNeg = isBack ? sinEff < 0 : sinEff >= 0;
        const panelEl = panelRefs.current[i];
        if (isBack !== backStates[i]) {
          backStates[i] = isBack;
          panelEl?.classList.toggle("oh-bk", isBack);
        }
        if (zNeg !== zNegStates[i]) {
          zNegStates[i] = zNeg;
          panelEl?.classList.toggle("oh-z-neg", zNeg);
        }
      }
    };

    const speed = 360 / RING_SECONDS;
    let angle = angleRef.current ?? STILL_ANGLE;
    let lastTime = performance.now();
    let raf = 0;
    let inView = true;
    let visible = !document.hidden;

    const stopLoop = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      angle = (angle + dt * speed) % 360;
      applyAngle(angle);
      raf = requestAnimationFrame(tick);
    };

    const syncLoop = (snapToStill = false) => {
      const forcedStatic = mq.matches || stillParam || isPerfMode();
      setSystemStatic(forcedStatic);
      const isStatic = forcedStatic || userPaused;
      rootEl.classList.toggle("still", isStatic);

      if (isStatic) {
        stopLoop();
        if (snapToStill || forcedStatic || angleRef.current === null) {
          angle = STILL_ANGLE;
          applyAngle(STILL_ANGLE);
        }
        return;
      }

      if (inView && visible) {
        if (!raf) {
          lastTime = performance.now();
          raf = requestAnimationFrame(tick);
        }
      } else {
        stopLoop();
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        syncLoop();
      },
      { threshold: 0.02 },
    );
    io.observe(rootEl);

    const onVisibility = () => {
      visible = !document.hidden;
      syncLoop();
    };
    const onMotionChange = () => syncLoop(mq.matches);
    const onQualityEvent = () => syncLoop(isPerfMode());

    const mo = new MutationObserver(() => syncLoop(isPerfMode()));
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-quality"],
    });

    document.addEventListener("visibilitychange", onVisibility);
    mq.addEventListener("change", onMotionChange);
    window.addEventListener("touvie:quality", onQualityEvent);

    // Primeira renderização: ângulo estático limpo (sem cobrir o emblema central).
    if (angleRef.current === null) {
      angle = mq.matches || stillParam || isPerfMode() ? STILL_ANGLE : 0;
      applyAngle(angle);
    }
    syncLoop();

    return () => {
      stopLoop();
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      mq.removeEventListener("change", onMotionChange);
      window.removeEventListener("touvie:quality", onQualityEvent);
    };
  }, [builtPanels, userPaused]);

  const pathSize = 2 * (RING_RADIUS + 3);
  const isOrbitPaused = userPaused || systemStatic;
  const moduleNames = PANELS.filter(
    (p): p is Extract<PanelSpec, { kind: "card" }> => p.kind === "card",
  )
    .map((p) => p.title)
    .join(", ");

  return (
    <section id="inicio" ref={rootRef} className="oh">
      <div className="oh-frame">
        <div className="oh-stage">
          <p className="oh-eyebrow oh-anim-eyebrow">
            <span aria-hidden="true" className="oh-eyebrow-line" />
            Life OS pessoal
            <span aria-hidden="true" className="oh-eyebrow-line" />
          </p>

          <MeshHeadline>
            <span className="oh-l1">Tudo da sua vida,</span>
            <span className="oh-l2">em um só lugar.</span>
          </MeshHeadline>

          <p className="oh-sub">
            Rotina, finanças, treino, diário e mais:
            <br />
            um sistema que acompanha o seu ritmo todo dia.
          </p>

          <p className="sr-only">Módulos em órbita no Touvie: {moduleNames}.</p>

          <div className="oh-scene" aria-hidden="true">
            <div className="oh-world">
              <div className="oh-center-halo" />
              <div className="oh-emblem-wrap">
                <TouvieEmblem size={390} alt="" className="te-landing" />
              </div>
              <div className="oh-ringwrap">
                <div className="oh-orb">
                  <div
                    className="oh-path"
                    style={{
                      width: pathSize,
                      height: pathSize,
                      left: -(RING_RADIUS + 3),
                      top: -(RING_RADIUS + 3),
                      transform: "translateY(-52px) rotateX(90deg)",
                    }}
                  />
                  <div className="oh-spin" ref={spinRef}>
                    {builtPanels.map((panel, pIdx) => (
                      <div
                        key={`panel-${panel.spec.phi}-${panel.spec.y}`}
                        className="oh-pnl"
                        ref={(node) => {
                          panelRefs.current[pIdx] = node;
                        }}
                      >
                        {panel.strips.map((strip) => (
                          <div
                            key={strip.key}
                            className="oh-st"
                            style={
                              {
                                width: `${strip.chord}px`,
                                height: `${strip.height}px`,
                                left: `${strip.left}px`,
                                top: `${strip.top}px`,
                                "--oh-ang": strip.angle,
                                "--oh-z0": strip.z0,
                                "--oh-zi": strip.zi,
                              } as CSSProperties
                            }
                          >
                            <div
                              style={{
                                position: "absolute",
                                top: 0,
                                left: `${strip.offsetX}px`,
                              }}
                            >
                              {panel.spec.kind === "card" ? (
                                <div
                                  className="oh-pn oh-glass"
                                  style={{ width: `${panel.width}px`, height: `${panel.spec.h}px` }}
                                >
                                  <div className="oh-ct">
                                    <i className={panel.spec.chipClass}>
                                      {renderPanelIcon(panel.spec.icon)}
                                    </i>
                                    <b style={{ top: `${panel.spec.h / 2 - 20}px` }}>
                                      {panel.spec.title}
                                    </b>
                                    <small style={{ top: `${panel.spec.h / 2 + 4}px` }}>
                                      {panel.spec.caption}
                                    </small>
                                  </div>
                                </div>
                              ) : (
                                <div
                                  className={`oh-pn ${panel.spec.kind === "glass" ? "oh-glass" : panel.spec.kind}`}
                                  style={{ width: `${panel.width}px`, height: `${panel.spec.h}px` }}
                                />
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="oh-cards-layer">
            <div className="oh-card-pos-l">
              <div className="oh-card">
                <span className="oh-wave" aria-hidden="true">
                  <b />
                  <b />
                  <b />
                  <b />
                  <b />
                </span>
                <p className="oh-card-title">
                  Hoje,
                  <br />
                  em um olhar.
                </p>
                <p>Rotina, finanças e metas sem trocar de app.</p>
              </div>
            </div>

            <div className="oh-card-pos-r">
              <div className="oh-card">
                <span className="oh-device-pill" aria-hidden="true">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    width="16"
                    height="16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="2" y="4" width="14" height="10" rx="2" />
                    <path d="M6 18h6" />
                    <rect x="17" y="8" width="5" height="11" rx="1.2" />
                  </svg>
                </span>
                <p className="oh-card-title">
                  Seu ritmo,
                  <br />
                  em todo lugar.
                </p>
                <p>Feito para celular e computador.</p>
              </div>
            </div>
          </div>

          <div className="oh-corner-l oh-corner">
            <span className="oh-corner-line" aria-hidden="true" />
            <p className="oh-corner-text">
              6 pilares integrados.
              <br />
              Um sistema só.
            </p>
            <div className="oh-pillars-mini" aria-hidden="true">
              {MINI_PILLARS.map((p) => (
                <i key={p.id}>{p.label}</i>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="oh-motion-toggle"
            aria-pressed={isOrbitPaused}
            disabled={systemStatic}
            aria-label={
              systemStatic
                ? "Animação da órbita pausada pelas preferências do sistema"
                : userPaused
                  ? "Retomar animação da órbita"
                  : "Pausar animação da órbita"
            }
            onClick={() => setUserPaused((p) => !p)}
          >
            <svg aria-hidden="true" viewBox="0 0 12 12" fill="currentColor" width="9" height="9">
              {isOrbitPaused ? (
                <path d="M3 1.8l7 4.2-7 4.2V1.8z" />
              ) : (
                <path d="M2.5 2h2.4v8H2.5V2zm4.6 0h2.4v8H7.1V2z" />
              )}
            </svg>
            <span>{isOrbitPaused ? "Retomar" : "Pausar"}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
