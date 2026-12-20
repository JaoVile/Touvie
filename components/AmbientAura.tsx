"use client";

const PARTICLES = [
  { left: "6%", size: 2, dur: "18s", delay: "-2s", drift: "18px", op: 0.48 },
  { left: "14%", size: 1.5, dur: "24s", delay: "-9s", drift: "-14px", op: 0.36 },
  { left: "22%", size: 2.5, dur: "21s", delay: "-5s", drift: "22px", op: 0.42 },
  { left: "31%", size: 1.5, dur: "26s", delay: "-14s", drift: "-18px", op: 0.34 },
  { left: "39%", size: 2, dur: "19s", delay: "-7s", drift: "12px", op: 0.46 },
  { left: "47%", size: 1.5, dur: "25s", delay: "-12s", drift: "-16px", op: 0.34 },
  { left: "55%", size: 2.5, dur: "22s", delay: "-3s", drift: "20px", op: 0.4 },
  { left: "63%", size: 1.5, dur: "27s", delay: "-16s", drift: "-20px", op: 0.32 },
  { left: "70%", size: 2, dur: "20s", delay: "-8s", drift: "16px", op: 0.46 },
  { left: "78%", size: 1.5, dur: "23s", delay: "-11s", drift: "-12px", op: 0.36 },
  { left: "84%", size: 2.5, dur: "19s", delay: "-4s", drift: "14px", op: 0.42 },
  { left: "92%", size: 1.5, dur: "28s", delay: "-15s", drift: "-18px", op: 0.34 },
  { left: "27%", size: 2, dur: "30s", delay: "-19s", drift: "10px", op: 0.32 },
  { left: "74%", size: 2, dur: "29s", delay: "-18s", drift: "-10px", op: 0.32 },
] as const;

// Estrelas de 4 pontas determinísticas (zero Math.random() → sem hydration mismatch)
const TWINKLE_STARS = [
  { id: "s1", left: "8%", top: "14%", size: 18, color: "#f9e39a", dur: "4.6s", delay: "-0.8s" },
  { id: "s2", left: "21%", top: "31%", size: 11, color: "#e4efff", dur: "5.8s", delay: "-2.1s" },
  { id: "s3", left: "34%", top: "11%", size: 14, color: "#f6d776", dur: "6.4s", delay: "-3.4s" },
  { id: "s4", left: "64%", top: "16%", size: 16, color: "#e8f1ff", dur: "5.1s", delay: "-1.5s" },
  { id: "s5", left: "83%", top: "12%", size: 20, color: "#fae6a4", dur: "4.8s", delay: "-2.7s" },
  { id: "s6", left: "91%", top: "38%", size: 12, color: "#dceaff", dur: "6.2s", delay: "-0.4s" },
  { id: "s7", left: "13%", top: "72%", size: 15, color: "#f5d46c", dur: "5.5s", delay: "-3.9s" },
  { id: "s8", left: "52%", top: "68%", size: 13, color: "#e4efff", dur: "6.8s", delay: "-1.9s" },
  { id: "s9", left: "86%", top: "76%", size: 17, color: "#f8df8c", dur: "5.3s", delay: "-2.4s" },
] as const;

/**
 * Opção 2: Nebulosa + Órbitas Douradas + Estrelas de 4 pontas cintilando +
 * grão fino anti-banding. Contraste rico atrás do vidro para o Liquid Glass
 * refratar luz e geometria nítida vs. desfoque (GPU-only).
 */
export function AmbientAura() {
  return (
    <div
      aria-hidden="true"
      className="ambient-aura ambient-aura--nebula pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Céu cósmico base profundo */}
      <div className="ambient-aura__sky absolute inset-0" />

      {/* 4 nuvens orgânicas de nebulosa (safira elétrico, violeta celestial, âmbar/champanhe, ciano) */}
      <div className="ambient-nebula__cloud ambient-nebula__cloud--sapphire" />
      <div className="ambient-nebula__cloud ambient-nebula__cloud--violet" />
      <div className="ambient-nebula__cloud ambient-nebula__cloud--amber" />
      <div className="ambient-nebula__cloud ambient-nebula__cloud--cyan" />

      {/* Órbitas e arcos elípticos dourados ultra-finos e nítidos (rotação GPU-only) */}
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
                <stop offset="0%" stopColor="#f8df8a" stopOpacity="0.06" />
                <stop offset="28%" stopColor="#ffeab0" stopOpacity="0.38" />
                <stop offset="56%" stopColor="#9ec2ff" stopOpacity="0.16" />
                <stop offset="82%" stopColor="#f4cb5c" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#f8df8a" stopOpacity="0.05" />
              </linearGradient>
            </defs>
            <g transform="rotate(-17 720 450)">
              <ellipse
                cx="720"
                cy="450"
                rx="670"
                ry="282"
                stroke="url(#orbit-gold-a)"
                strokeWidth="1"
              />
              <circle cx="132" cy="336" r="2.6" fill="#fff2c4" opacity="0.72" />
              <circle cx="1296" cy="566" r="2.2" fill="#f7dc84" opacity="0.62" />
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
                <stop offset="0%" stopColor="#fff0be" stopOpacity="0.08" />
                <stop offset="24%" stopColor="#f7d66f" stopOpacity="0.36" />
                <stop offset="52%" stopColor="#b99bff" stopOpacity="0.22" />
                <stop offset="78%" stopColor="#ffe8a6" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#f7d66f" stopOpacity="0.05" />
              </linearGradient>
            </defs>
            <g transform="rotate(21 720 450)">
              <ellipse
                cx="720"
                cy="450"
                rx="520"
                ry="216"
                stroke="url(#orbit-gold-b)"
                strokeWidth="0.9"
                strokeDasharray="160 32 420 26 260 36"
              />
              <circle cx="720" cy="234" r="3" fill="#fff6d8" opacity="0.78" />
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
                <stop offset="0%" stopColor="#f6d56e" stopOpacity="0.34" />
                <stop offset="45%" stopColor="#ffffff" stopOpacity="0.12" />
                <stop offset="85%" stopColor="#7dc8ff" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#f6d56e" stopOpacity="0.06" />
              </linearGradient>
            </defs>
            <g transform="rotate(-7 720 450)">
              <ellipse
                cx="720"
                cy="450"
                rx="355"
                ry="148"
                stroke="url(#orbit-gold-c)"
                strokeWidth="0.8"
              />
              <circle cx="385" cy="400" r="1.9" fill="#f7dc84" opacity="0.7" />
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
              filter: `drop-shadow(0 0 6px ${star.color})`,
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

      {/* 14 partículas estelares ultra-finas subindo */}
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
