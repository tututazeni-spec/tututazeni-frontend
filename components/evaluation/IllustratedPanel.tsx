// components/evaluation/IllustratedPanel.tsx
// Cartão com ilustração à esquerda e conteúdo à direita — desenho do cartão
// "A minha avaliação de desempenho recebida" (aba Resultados), reutilizado
// noutras abas do módulo (ex.: Competências).

import type { ReactNode } from 'react';

/** Desenho do cartão (public/images). */
const PANEL_IMAGE = '/images/A minha avaliação de desempenho recebida.jpeg';

export interface IllustratedPanelProps {
  ariaLabel: string;
  children: ReactNode;
}

export function IllustratedPanel({
  ariaLabel,
  children,
}: IllustratedPanelProps) {
  return (
    <section
      aria-label={ariaLabel}
      className="flex flex-col gap-5 rounded-panel border border-border bg-gradient-to-br from-[#f4f7fe] to-[#e3ebfb] p-5 shadow-[0_4px_14px_rgba(21,47,89,0.10)] sm:flex-row sm:items-stretch sm:p-6"
    >
      {/* Ilustração do cartão: recorte da imagem de desenho do módulo. */}
      <div
        aria-hidden
        className="mx-auto h-[154px] w-[140px] shrink-0 self-center bg-no-repeat mix-blend-multiply sm:mx-0"
        style={{
          backgroundImage: `url("${encodeURI(PANEL_IMAGE)}")`,
          backgroundSize: '630px auto',
          backgroundPosition: '-31px -34px',
          WebkitMaskImage:
            'radial-gradient(ellipse at center, #000 62%, transparent 100%)',
          maskImage:
            'radial-gradient(ellipse at center, #000 62%, transparent 100%)',
        }}
      />
      <div
        aria-hidden
        className="hidden w-px shrink-0 bg-border-strong/60 sm:block"
      />
      <div className="min-w-0 flex-1">{children}</div>
    </section>
  );
}
