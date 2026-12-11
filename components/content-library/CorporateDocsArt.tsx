// components/content-library/CorporateDocsArt.tsx
// Ilustração do cabeçalho de Documentos Corporativos (pasta azul com
// documento e escudo verde), redesenhada em SVG a partir de
// public/images/documento.jpeg para ficar nítida em qualquer tamanho/ecrã.
// O fundo estica à altura do cartão; a pasta fica centrada na vertical.

export function CorporateDocsArt() {
  return (
    <div aria-hidden="true" className="relative h-full w-full">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 345 253"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="cda-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0A1B4D" />
            <stop offset="0.55" stopColor="#0B3A9E" />
            <stop offset="1" stopColor="#0A6AC4" />
          </linearGradient>
          <linearGradient id="cda-green" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0E8A4B" />
            <stop offset="1" stopColor="#22C55E" />
          </linearGradient>
        </defs>
        <path
          d="M0 0 H345 C320 70 300 130 262 190 C245 220 232 240 222 253 H0 Z"
          fill="url(#cda-bg)"
        />
        <path d="M0 188 C40 205 90 232 128 253 H0 Z" fill="url(#cda-green)" />
      </svg>
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 345 253"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id="cda-folder-back" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2F7BFF" />
            <stop offset="1" stopColor="#1650D8" />
          </linearGradient>
          <linearGradient id="cda-folder-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4C97FF" />
            <stop offset="1" stopColor="#1D5FE6" />
          </linearGradient>
          <linearGradient id="cda-shield" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#34D27A" />
            <stop offset="1" stopColor="#12934A" />
          </linearGradient>
          <filter id="cda-shadow" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="6" stdDeviation="6" floodOpacity="0.28" />
          </filter>
        </defs>
        <g filter="url(#cda-shadow)">
          {/* pasta (traseira + separador) */}
          <path
            d="M50 70 a10 10 0 0 1 10 -10 h52 a10 10 0 0 1 8 4 l8 10 h77 a12 12 0 0 1 12 12 v100 a12 12 0 0 1 -12 12 h-143 a12 12 0 0 1 -12 -12 Z"
            fill="url(#cda-folder-back)"
          />
          {/* documento */}
          <path
            d="M96 28 h74 l30 30 v62 a6 6 0 0 1 -6 6 h-98 a6 6 0 0 1 -6 -6 v-86 a6 6 0 0 1 6 -6 Z"
            fill="#F4F8FF"
          />
          <path d="M170 28 v24 a6 6 0 0 0 6 6 h24 Z" fill="#C9D9F5" />
          <g stroke="#3B82F6" strokeWidth="5" strokeLinecap="round">
            <path d="M104 52 h46" />
            <path d="M104 68 h82" />
            <path d="M104 84 h64" />
          </g>
          {/* frente da pasta */}
          <path
            d="M50 96 a12 12 0 0 1 12 -12 h146 a12 12 0 0 1 12 12 v82 a12 12 0 0 1 -12 12 h-146 a12 12 0 0 1 -12 -12 Z"
            fill="url(#cda-folder-front)"
          />
          <path
            d="M62 84 h146 a12 12 0 0 1 12 12 v4 h-170 v-4 a12 12 0 0 1 12 -12 Z"
            fill="#7DB5FF"
            opacity="0.55"
          />
        </g>
        {/* escudo */}
        <g filter="url(#cda-shadow)">
          <path
            d="M200 100 l36 -14 l36 14 v44 c0 28 -18 48 -36 58 c-18 -10 -36 -30 -36 -58 Z"
            fill="url(#cda-shield)"
          />
          <path
            d="M208 108 l28 -10 l28 10 v36 c0 22 -14 38 -28 47 c-14 -9 -28 -25 -28 -47 Z"
            fill="#16A34A"
            opacity="0.55"
          />
          <path
            d="M219 146 l12 13 l23 -26"
            fill="none"
            stroke="#fff"
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </div>
  );
}
