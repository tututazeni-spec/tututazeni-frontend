// components/certificates/BannerCard.tsx
// Card fiel a um banner de referência (regras.jpeg / certificado.jpeg): a
// imagem é recortada nas margens do próprio banner, só a metade ilustrada é
// mostrada e o painel azul-marinho à direita leva o texto real, com tamanhos
// em unidades do contentor (cqw) para manter as proporções da fotografia.

'use client';

import type { ReactNode } from 'react';

export interface BannerCardProps {
  /** Caminho da imagem (1600×900). */
  src: string;
  /** Caixa do banner dentro da imagem, em px: [x, y, largura, altura]. */
  box: [number, number, number, number];
  /** Fracção da largura do card onde acaba a ilustração e começa o texto. */
  split: number;
  children: ReactNode;
}

const IMG_H = 900;
/** Altura igual à do card de formador (TrainerCard: min-h-[260px]). */
const CARD_HEIGHT = 260;
const NAVY = '#0F1F3D';

export function BannerCard({ src, box, split, children }: BannerCardProps) {
  const [x, y, w, h] = box;
  // A imagem escala pela altura (sem deformar); a fatia ilustrada mede `split` da largura do banner original.
  const splitCqh = split * (w / h) * 100;
  const textStart = `min(${splitCqh.toFixed(2)}cqh, 80%)`;
  return (
    <div
      className="relative w-full overflow-hidden rounded-[2.4cqh] bg-[#0F1F3D] text-white shadow-[0_10px_30px_rgba(15,31,61,0.35)]"
      style={{
        containerType: 'size',
        height: CARD_HEIGHT,
      }}
    >
      {/* Ilustração: imagem recortada nas margens do banner */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        aria-hidden
        alt=""
        src={src}
        className="pointer-events-none absolute max-w-none select-none"
        style={{
          height: `${(IMG_H / h) * 100}%`,
          left: `${(-x / h) * 100}cqh`,
          top: `${(-y / h) * 100}%`,
        }}
      />
      {/* Painel de texto: esconde o texto desenhado na imagem */}
      <div
        aria-hidden
        className="absolute inset-y-0 right-0 overflow-hidden"
        style={{
          width: `calc(100% - ${textStart} + 3cqh)`,
          background: NAVY,
          WebkitMaskImage:
            'linear-gradient(to right, transparent 0, #000 3cqh)',
          maskImage: 'linear-gradient(to right, transparent 0, #000 3cqh)',
        }}
      >
        <div className="absolute -right-[12%] -top-[30%] h-[110%] w-[70%] rounded-full bg-[#14418F]/45" />
        <div className="absolute -bottom-[45%] -right-[8%] h-[90%] w-[60%] rounded-full bg-[#14418F]/35" />
      </div>
      <div
        className="relative flex h-full min-h-full min-w-0 flex-col"
        style={{ paddingLeft: `calc(${textStart} + 0.5cqh)` }}
      >
        {children}
      </div>
    </div>
  );
}
