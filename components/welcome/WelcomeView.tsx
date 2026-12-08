// components/welcome/WelcomeView.tsx
// Ecrã de boas-vindas (desenho: public/images/welcome.jpeg). Só apresentação:
// a página decide quando aparece e para onde segue.
'use client';

import { getInitials } from '@/lib/format';

export interface WelcomeViewProps {
  fullName: string;
  firstName: string;
  avatarUrl?: string;
  greeting: string;
  onContinue: () => void;
}

const DOTS = Array.from({ length: 12 }, (_, i) => i);

// Segmentos do anel exterior: [início°, fim°, cor].
const ORBIT_SEGMENTS: ReadonlyArray<[number, number, 'green' | 'blue']> = [
  [188, 262, 'green'],
  [268, 330, 'blue'],
  [338, 8, 'blue'],
  [20, 62, 'blue'],
  [100, 168, 'green'],
  [172, 184, 'blue'],
];

function arc(
  cx: number,
  cy: number,
  r: number,
  a0: number,
  a1: number,
): string {
  const rad = (a: number) => ((a - 90) * Math.PI) / 180;
  const sweep = (a1 - a0 + 360) % 360;
  const x0 = cx + r * Math.cos(rad(a0));
  const y0 = cy + r * Math.sin(rad(a0));
  const x1 = cx + r * Math.cos(rad(a1));
  const y1 = cy + r * Math.sin(rad(a1));
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

export function WelcomeView({
  fullName,
  firstName,
  avatarUrl,
  greeting,
  onContinue,
}: WelcomeViewProps) {
  return (
    <>
      <style>{`
        .wl-root, .wl-root *, .wl-root *::before, .wl-root *::after { box-sizing: border-box; }
        .wl-root {
          position: relative;
          min-height: 100vh;
          width: 100%;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #fff;
          font-family: var(--font-inter), 'Inter', sans-serif;
          background:
            radial-gradient(ellipse 60% 55% at 22% -5%, rgba(20, 110, 255, 0.85), transparent 70%),
            radial-gradient(ellipse 55% 50% at 68% -10%, rgba(0, 90, 255, 0.55), transparent 70%),
            linear-gradient(180deg, #05328f 0%, #031f66 38%, #021446 100%);
          animation: wlBgIn 0.4s ease-out both;
        }
        @keyframes wlBgIn { from { opacity: 0; } to { opacity: 1; } }

        /* 2. Reflexo luminoso (1,5 s, repete devagar) */
        .wl-sweep {
          position: absolute; inset: 0; pointer-events: none; overflow: hidden;
        }
        .wl-sweep::before {
          content: ''; position: absolute; top: -10%; bottom: -10%; width: 28%; left: 0;
          background: linear-gradient(100deg, transparent 0%, rgba(120, 190, 255, 0.16) 50%, transparent 100%);
          transform: translateX(-120%) skewX(-18deg);
          animation: wlSweep 9s ease-in-out 1.2s infinite;
        }
        @keyframes wlSweep {
          0%   { transform: translateX(-120%) skewX(-18deg); }
          17%  { transform: translateX(460%) skewX(-18deg); }  /* ≈ 1,5 s de 9 s */
          100% { transform: translateX(460%) skewX(-18deg); }
        }

        /* 5. Partículas / pontos luminosos */
        .wl-dots {
          position: absolute; top: 6.5%; right: 4.2%;
          display: grid; grid-template-columns: repeat(4, 1fr);
          gap: clamp(14px, 2.7vw, 44px);
        }
        .wl-dot {
          width: clamp(7px, 0.9vw, 14px); height: clamp(7px, 0.9vw, 14px);
          border-radius: 50%; background: #1a73ff;
          box-shadow: 0 0 10px rgba(40, 130, 255, 0.9);
          animation: wlDot 5s ease-in-out infinite;
        }
        @keyframes wlDot {
          0%, 100% { opacity: 0.35; transform: translateY(0); }
          50%      { opacity: 1;    transform: translateY(-4px); }
        }

        .wl-stage {
          position: relative; z-index: 2; width: 100%; max-width: 1500px;
          display: flex; align-items: center; justify-content: center;
          gap: clamp(24px, 5vw, 90px); padding: 5vh 4vw 12vh;
        }
        @media (max-width: 760px) {
          .wl-stage { flex-direction: column; text-align: center; }
          .wl-divider { display: none; }
        }

        /* 1. Avatar reveal */
        .wl-avatar {
          position: relative; flex: none;
          width: clamp(240px, 33vw, 540px); aspect-ratio: 1;
          opacity: 0;
          animation: wlAvatarIn 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.3s forwards;
        }
        @keyframes wlAvatarIn {
          from { opacity: 0; transform: scale(0.85); }
          to   { opacity: 1; transform: scale(1); }
        }
        .wl-photo {
          position: absolute; inset: 11%;
          border-radius: 50%; overflow: hidden;
          border: clamp(4px, 0.45vw, 8px) solid #fff;
          background: #dbe7fb;
          box-shadow: 0 0 0 2px rgba(80, 160, 255, 0.5), 0 0 34px 6px rgba(60, 150, 255, 0.75),
            0 0 90px 14px rgba(30, 110, 255, 0.45);
        }
        .wl-photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .wl-initials {
          width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
          font-size: clamp(56px, 9vw, 150px); font-weight: 800; color: #fff;
          background: linear-gradient(145deg, #1a73ff, #0f9d6a);
        }
        /* anel luminoso com rotação suave */
        .wl-glow-ring {
          position: absolute; inset: 8%; border-radius: 50%;
          border: 2px solid rgba(110, 190, 255, 0.55);
          box-shadow: 0 0 24px rgba(60, 150, 255, 0.7), inset 0 0 24px rgba(60, 150, 255, 0.45);
          animation: wlGlow 4s ease-in-out infinite;
        }
        @keyframes wlGlow { 0%, 100% { opacity: 0.55; } 50% { opacity: 1; } }

        /* 4. Órbita (12 s por volta) */
        .wl-orbit { position: absolute; inset: 0; animation: wlOrbit 12s linear infinite; }
        @keyframes wlOrbit { to { transform: rotate(360deg); } }
        .wl-orbit path { fill: none; stroke-linecap: round; stroke-width: 2.2; }
        .wl-orbit .green { stroke: #19e68c; filter: drop-shadow(0 0 4px #19e68c); }
        .wl-orbit .blue  { stroke: #2d8bff; filter: drop-shadow(0 0 4px #2d8bff); }

        .wl-divider {
          flex: none; width: 2px; align-self: stretch; margin: 4vh 0;
          background: linear-gradient(180deg, transparent, rgba(70, 160, 255, 0.95) 12%, rgba(70, 160, 255, 0.95) 88%, transparent);
          box-shadow: 0 0 10px rgba(60, 150, 255, 0.7);
          opacity: 0; animation: wlFade 0.7s ease-out 0.9s forwards;
        }
        @keyframes wlFade { from { opacity: 0; } to { opacity: 1; } }

        .wl-text { flex: 0 1 auto; min-width: 0; }
        .wl-reveal { display: block; opacity: 0; animation: wlUp 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        @keyframes wlUp {
          from { opacity: 0; transform: translateY(26px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .wl-hello, .wl-name {
          font-size: clamp(44px, 7.1vw, 118px); font-weight: 800; line-height: 1.02;
          letter-spacing: -0.03em;
        }
        .wl-hello { color: #fff; animation-delay: 0.9s; }
        .wl-name  { color: #17e57f; animation-delay: 1.15s; text-shadow: 0 0 28px rgba(23, 229, 127, 0.35); overflow-wrap: anywhere; }
        .wl-greeting {
          margin-top: clamp(12px, 2vw, 30px);
          font-size: clamp(26px, 3.9vw, 64px); font-weight: 400; color: #fff;
          animation-delay: 1.5s;
        }
        .wl-bar {
          display: block; margin-top: clamp(14px, 2.4vw, 38px);
          width: clamp(110px, 12.3vw, 196px); height: clamp(6px, 0.7vw, 11px); border-radius: 99px;
          background: #17e57f; box-shadow: 0 0 14px rgba(23, 229, 127, 0.6);
          transform-origin: left center; transform: scaleX(0);
          animation: wlBar 0.7s cubic-bezier(0.22, 1, 0.36, 1) 1.9s forwards;
        }
        @media (max-width: 760px) { .wl-bar { margin-left: auto; margin-right: auto; } }
        @keyframes wlBar { to { transform: scaleX(1); } }

        /* 6. Ondas inferiores (ciclo de 8 s, parallax) */
        .wl-waves { position: absolute; left: 0; right: 0; bottom: 0; height: 36vh; z-index: 1; pointer-events: none; }
        .wl-waves svg { position: absolute; bottom: 0; left: -4%; width: 108%; height: 100%; }
        .wl-w1 { animation: wlWave 8s ease-in-out infinite alternate; }
        .wl-w2 { animation: wlWave 8s ease-in-out -3s infinite alternate-reverse; }
        .wl-w3 { animation: wlWave 8s ease-in-out -5s infinite alternate; }
        @keyframes wlWave { from { transform: translateX(-1.6%); } to { transform: translateX(1.6%); } }
        .wl-waves { opacity: 0; animation: wlFade 0.8s ease-out 1.6s forwards; }

        .wl-continue {
          position: absolute; z-index: 3; right: 4vw; bottom: 4vh;
          padding: 10px 22px; border-radius: 999px; cursor: pointer;
          font: 600 13px var(--font-inter), 'Inter', sans-serif; letter-spacing: 0.4px;
          color: #fff; background: rgba(255, 255, 255, 0.14);
          border: 1.5px solid rgba(255, 255, 255, 0.55);
          opacity: 0; animation: wlFade 0.6s ease-out 2.2s forwards;
          transition: background 0.2s, transform 0.2s;
        }
        .wl-continue:hover { background: rgba(255, 255, 255, 0.26); transform: translateY(-1px); }
        .wl-continue:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }

        @media (prefers-reduced-motion: reduce) {
          .wl-root, .wl-sweep::before, .wl-dot, .wl-avatar, .wl-glow-ring, .wl-orbit,
          .wl-divider, .wl-reveal, .wl-bar, .wl-waves, .wl-w1, .wl-w2, .wl-w3, .wl-continue {
            animation: none !important;
            opacity: 1; transform: none;
          }
          .wl-sweep { display: none; }
        }
      `}</style>

      <main className="wl-root" aria-label="Boas-vindas">
        <div className="wl-sweep" aria-hidden="true" />

        <div className="wl-dots" aria-hidden="true">
          {DOTS.map((i) => (
            <span
              key={i}
              className="wl-dot"
              style={{
                animationDuration: `${4 + (i % 3)}s`,
                animationDelay: `${(i * 0.37) % 3}s`,
              }}
            />
          ))}
        </div>

        <div className="wl-stage">
          <div className="wl-avatar">
            <div className="wl-glow-ring" aria-hidden="true" />
            <svg className="wl-orbit" viewBox="0 0 100 100" aria-hidden="true">
              {ORBIT_SEGMENTS.map(([a0, a1, color]) => (
                <path
                  key={`${a0}-${a1}`}
                  className={color}
                  d={arc(50, 50, 48, a0, a1)}
                />
              ))}
            </svg>
            <div className="wl-photo">
              {avatarUrl ? (
                // Foto real do utilizador (data URL ou /api/...): next/image não as processa.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt={fullName} decoding="async" />
              ) : (
                <div className="wl-initials" role="img" aria-label={fullName}>
                  {getInitials(fullName)}
                </div>
              )}
            </div>
          </div>

          <div className="wl-divider" aria-hidden="true" />

          <div className="wl-text">
            <h1 style={{ margin: 0 }}>
              <span className="wl-reveal wl-hello">Bem-vindo(a),</span>
              <span className="wl-reveal wl-name">{firstName}!</span>
            </h1>
            <p className="wl-reveal wl-greeting" style={{ margin: '0' }}>
              {greeting}
            </p>
            <span className="wl-bar" aria-hidden="true" />
          </div>
        </div>

        <div className="wl-waves" aria-hidden="true">
          <svg viewBox="0 0 1600 330" preserveAspectRatio="none">
            <defs>
              <linearGradient id="wlG" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#12e08a" />
                <stop offset="1" stopColor="#0a6fd6" />
              </linearGradient>
              <linearGradient id="wlB" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0" stopColor="#0a3fb8" />
                <stop offset="1" stopColor="#3aa0ff" />
              </linearGradient>
            </defs>
            <path
              className="wl-w3"
              d="M0 215 C 300 250, 620 300, 1000 300 C 1250 300, 1450 250, 1600 160 L1600 330 L0 330 Z"
              fill="#031a52"
              opacity="0.9"
            />
            <path
              className="wl-w2"
              d="M900 330 C 1150 290, 1380 200, 1600 110 L1600 330 Z"
              fill="url(#wlB)"
              opacity="0.95"
            />
            <path
              className="wl-w1"
              d="M0 130 C 160 175, 340 250, 560 330 L0 330 Z"
              fill="url(#wlG)"
            />
          </svg>
        </div>

        {/* Botão sobre fundo de marca próprio: o <Button> do design system não tem esta variante. */}
        {/* eslint-disable-next-line react/forbid-elements */}
        <button type="button" className="wl-continue" onClick={onContinue}>
          Continuar
        </button>
      </main>
    </>
  );
}
