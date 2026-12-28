// components/executive-reports/NavyReportCard.tsx
// Moldura azul-marinho dos cartões dos Indicadores Estratégicos (referências em
// public/images: assiduidade e rotatividade, desempenho e formação,
// desenvolvimento7, quadro, planos): título com sublinhado verde, etiqueta de
// estado no canto, curvas decorativas e ícone de barras em baixo à direita.

import type { CSSProperties, ReactNode } from 'react';
import type { KpiState } from './dashboardTypes';
import { STATE_LABEL } from './kpiFormat';

const SURFACE: CSSProperties = {
  background:
    'linear-gradient(110deg, #001a4a 0%, #002563 42%, #00408f 72%, #0062c4 100%)',
};

const UNDERLINE: CSSProperties = {
  background:
    'linear-gradient(90deg, #12e07f 0%, #12e07f 72%, rgba(18,224,127,0.3) 80%, transparent 100%)',
};

const BADGE_STYLE: Record<KpiState, CSSProperties> = {
  ON_TARGET: {
    background: 'linear-gradient(90deg, #5fe3b4, #8ff5dc)',
    color: '#06284f',
  },
  WARNING: {
    background: 'linear-gradient(90deg, #f5b53d, #ffd27a)',
    color: '#06284f',
  },
  CRITICAL: { background: '#a83e66', color: '#fff' },
  NO_TARGET: { background: '#2474d4', color: '#fff' },
  NO_DATA: { background: '#2474d4', color: '#fff' },
};

const BAR_HEIGHTS = [26, 44, 62, 88];

export interface NavyReportCardProps {
  title: string;
  state?: KpiState;
  children: ReactNode;
}

export function NavyReportCard({
  title,
  state,
  children,
}: NavyReportCardProps) {
  return (
    <section
      className="relative overflow-hidden rounded-panel font-body text-white"
      style={SURFACE}
    >
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 1600 450"
        preserveAspectRatio="none"
      >
        <path
          d="M700 100C1050 135 1380 90 1530 0H1600V40C1420 135 1050 150 700 100Z"
          fill="#1e8bff"
          opacity="0.16"
        />
        <path
          d="M930 450C1200 330 1420 250 1600 130V450Z"
          fill="#1e8bff"
          opacity="0.18"
        />
        <path
          d="M1180 450C1360 370 1490 300 1600 220V450Z"
          fill="#1e8bff"
          opacity="0.16"
        />
      </svg>

      <div
        aria-hidden
        className="pointer-events-none absolute bottom-5 right-6 hidden items-end gap-2.5 sm:flex"
      >
        {BAR_HEIGHTS.map((height) => (
          <span
            key={height}
            className="w-[22px] rounded-md"
            style={{ height, background: '#1f93ff', opacity: 0.9 }}
          />
        ))}
      </div>

      <div className="relative px-5 py-5 sm:px-8 sm:py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h4 className="text-xl font-bold leading-tight text-white sm:text-[28px]">
              {title}
            </h4>
            <span
              aria-hidden
              className="mt-2 block h-1.5 w-64 max-w-full rounded-full"
              style={UNDERLINE}
            />
          </div>
          {state && (
            <span
              className="rounded-pill px-4 py-1.5 text-sm font-semibold"
              style={BADGE_STYLE[state]}
            >
              {STATE_LABEL[state]}
            </span>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}
