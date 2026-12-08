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
  /** 'navy': mesmo azul marinho do cartão "Os meus PDIs" (letras brancas). */
  tone?: 'light' | 'navy';
}

export function IllustratedPanel({
  ariaLabel,
  children,
  tone = 'light',
}: IllustratedPanelProps) {
  const navy = tone === 'navy';
  return (
    <section
      aria-label={ariaLabel}
      className={
        navy
          ? 'flex flex-col gap-5 rounded-[22px] bg-gradient-to-br from-[#0A1B3F] via-[#0B2352] to-[#071433] p-5 text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)] sm:flex-row sm:items-stretch sm:p-6'
          : 'flex flex-col gap-5 rounded-panel border border-border bg-gradient-to-br from-[#f4f7fe] to-[#e3ebfb] p-5 shadow-[0_4px_14px_rgba(21,47,89,0.10)] sm:flex-row sm:items-stretch sm:p-6'
      }
    >
      {/* Ilustração do cartão: recorte da imagem de desenho do módulo. */}
      <div
        aria-hidden
        className={`mx-auto h-[154px] w-[140px] shrink-0 self-center bg-no-repeat sm:mx-0 ${navy ? 'rounded-2xl bg-[#eef3fd]' : 'mix-blend-multiply'}`}
        style={{
          backgroundImage: `url("${encodeURI(PANEL_IMAGE)}")`,
          backgroundSize: '630px auto',
          backgroundPosition: '-31px -34px',
          ...(navy
            ? {}
            : {
                WebkitMaskImage:
                  'radial-gradient(ellipse at center, #000 62%, transparent 100%)',
                maskImage:
                  'radial-gradient(ellipse at center, #000 62%, transparent 100%)',
              }),
        }}
      />
      <div
        aria-hidden
        className={`hidden w-px shrink-0 sm:block ${navy ? 'bg-white/20' : 'bg-border-strong/60'}`}
      />
      <div className="min-w-0 flex-1">{children}</div>
    </section>
  );
}
