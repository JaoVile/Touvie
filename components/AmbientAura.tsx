"use client";

const PARTICLES = [
  { left: "14%", size: 1.5, dur: "28s", delay: "-4s", drift: "10px", op: 0.18 },
  { left: "32%", size: 1.5, dur: "32s", delay: "-13s", drift: "-10px", op: 0.15 },
  { left: "51%", size: 1.5, dur: "34s", delay: "-9s", drift: "8px", op: 0.16 },
  { left: "70%", size: 1.5, dur: "30s", delay: "-16s", drift: "-9px", op: 0.15 },
  { left: "86%", size: 1.5, dur: "35s", delay: "-6s", drift: "8px", op: 0.14 },
] as const;

// Estrelas discretas determinísticas (zero Math.random() → sem hydration mismatch)
const TWINKLE_STARS = [
  { id: "s1", left: "11%", top: "16%", size: 13, color: "#f0e4b0", dur: "6.4s", delay: "-1.2s" },
  { id: "s2", left: "36%", top: "10%", size: 10, color: "#fff6d6", dur: "7.2s", delay: "-3.1s" },
  { id: "s3", left: "66%", top: "15%", size: 12, color: "#8fc0e6", dur: "6.8s", delay: "-2.0s" },
  { id: "s4", left: "84%", top: "13%", size: 14, color: "#fff6d6", dur: "6.2s", delay: "-4.1s" },
  { id: "s5", left: "92%", top: "46%", size: 10, color: "#8fc0e6", dur: "7.8s", delay: "-0.7s" },
  { id: "s6", left: "18%", top: "78%", size: 11, color: "#e2d08f", dur: "7.0s", delay: "-3.6s" },
  { id: "s7", left: "83%", top: "82%", size: 12, color: "#f0e4b0", dur: "6.6s", delay: "-2.5s" },
] as const;

/**
 * Fundo Noite Estrelada (Royal Liquid Glass): base aveludada (#0c1730 → #13264c)
 * com halos em cobalto real (#1e4380, #2c60ad), névoa celeste (#5a96d6, #8fc0e6)
 * e toque quente lunar creme-manteiga (#f0e4b0 / #e2d08f / #fff6d6), órbitas
 * finíssimas e poucas estrelas/partículas discretas (GPU-only).
 */
export function AmbientAura() {
  return (
    <div
      aria-hidden="true"
      className="ambient-aura ambient-aura--nebula pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Céu pictórico base profundo */}
      <div className="ambient-aura__sky absolute inset-0" />

      {/* 4 halos pictóricos: cobalto real, onda celeste, luz lunar creme e névoa fria */}
      <div className="ambient-nebula__cloud ambient-nebula__cloud--sapphire" />
      <div className="ambient-nebula__cloud ambient-nebula__cloud--violet" />
      <div className="ambient-nebula__cloud ambient-nebula__cloud--amber" />
      <div className="ambient-nebula__cloud ambient-nebula__cloud--cyan" />

      {/* Órbitas e arcos elípticos creme-lunar ultra-finos e nítidos (rotação GPU-only) */}
      <div className="ambient-orbits absolute inset-0">
        <div className="ambient-orbit-spin ambient-orbit-spin--a">
          <svg
            aria-hidden="true"
            focusable="false"
            className="h-full w-full"
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
            fill="none"
          >
            <defs>
              <linearGradient id="orbit-gold-a" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f0e4b0" stopOpacity="0.05" />
                <stop offset="28%" stopColor="#fff6d6" stopOpacity="0.32" />
                <stop offset="56%" stopColor="#8fc0e6" stopOpacity="0.2" />
                <stop offset="82%" stopColor="#e2d08f" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#f0e4b0" stopOpacity="0.05" />
              </linearGradient>
            </defs>
            <g transform="rotate(-17 720 450)">
              <ellipse
                cx="720"
                cy="450"
                rx="670"
                ry="282"
                stroke="url(#orbit-gold-a)"
                strokeWidth="0.75"
              />
              <circle cx="132" cy="336" r="2" fill="#fff6d6" opacity="0.68" />
              <circle cx="1296" cy="566" r="1.7" fill="#f0e4b0" opacity="0.56" />
            </g>
          </svg>
        </div>

        <div className="ambient-orbit-spin ambient-orbit-spin--b">
          <svg
            aria-hidden="true"
            focusable="false"
            className="h-full w-full"
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
            fill="none"
          >
            <defs>
              <linearGradient id="orbit-gold-b" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#f0e4b0" stopOpacity="0.06" />
                <stop offset="24%" stopColor="#e2d08f" stopOpacity="0.26" />
                <stop offset="52%" stopColor="#5a96d6" stopOpacity="0.22" />
                <stop offset="78%" stopColor="#fff6d6" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#8fc0e6" stopOpacity="0.05" />
              </linearGradient>
            </defs>
            <g transform="rotate(21 720 450)">
              <ellipse
                cx="720"
                cy="450"
                rx="520"
                ry="216"
                stroke="url(#orbit-gold-b)"
                strokeWidth="0.65"
                strokeDasharray="160 32 420 26 260 36"
              />
              <circle cx="720" cy="234" r="2.2" fill="#fff6d6" opacity="0.7" />
            </g>
          </svg>
        </div>

        <div className="ambient-orbit-spin ambient-orbit-spin--c">
          <svg
            aria-hidden="true"
            focusable="false"
            className="h-full w-full"
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
            fill="none"
          >
            <defs>
              <linearGradient id="orbit-gold-c" x1="0%" y1="80%" x2="100%" y2="20%">
                <stop offset="0%" stopColor="#f0e4b0" stopOpacity="0.24" />
                <stop offset="45%" stopColor="#fff6d6" stopOpacity="0.1" />
                <stop offset="85%" stopColor="#8fc0e6" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#5a96d6" stopOpacity="0.05" />
              </linearGradient>
            </defs>
            <g transform="rotate(-7 720 450)">
              <ellipse
                cx="720"
                cy="450"
                rx="355"
                ry="148"
                stroke="url(#orbit-gold-c)"
                strokeWidth="0.6"
              />
              <circle cx="385" cy="400" r="1.5" fill="#8fc0e6" opacity="0.62" />
            </g>
          </svg>
        </div>
      </div>

      {/* Estrelas de 4 pontas cintilando */}
      <div className="ambient-stars absolute inset-0">
        {TWINKLE_STARS.map((star) => (
          <svg
            key={star.id}
            aria-hidden="true"
            focusable="false"
            viewBox="0 0 24 24"
            className="ambient-star"
            style={{
              left: star.left,
              top: star.top,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDuration: star.dur,
              animationDelay: star.delay,
              filter: `drop-shadow(0 0 4px ${star.color})`,
            }}
          >
            <path
              d="M12 0 L13.8 10.2 L24 12 L13.8 13.8 L12 24 L10.2 13.8 L0 12 L10.2 10.2 Z"
              fill={star.color}
            />
          </svg>
        ))}
      </div>

      {/* Grão fino anti-banding (tile SVG feTurbulence estático) */}
      <div className="ambient-aura__grain absolute inset-0" />

      {/* 5 partículas sutis em champanhe/marfim subindo */}
      {PARTICLES.map((p) => (
        <span
          key={p.left}
          className="ambient-aura__particle"
          style={
            {
              left: p.left,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDuration: p.dur,
              animationDelay: p.delay,
              "--p-drift": p.drift,
              "--p-opacity": p.op,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
