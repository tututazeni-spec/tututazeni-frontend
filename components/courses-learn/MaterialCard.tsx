// components/courses-learn/MaterialCard.tsx
// Cartão de material da aula (PDF, texto, áudio, vídeo, PPTX): ícone azul
// marinho, título da aula, frase a dizer o que acontece e a(s) acção(ões) à
// direita. Partilhado por todos os formatos para terem o mesmo desenho.

import type { ComponentType, ReactNode } from 'react';

interface MaterialCardProps {
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  title: string;
  description: string;
  /** Botões/ligações à direita. */
  children: ReactNode;
  /** Ecrã inteiro do leitor: o cartão centra-se e ocupa a altura toda. */
  maximized?: boolean;
  /** Fundo do quadrado do ícone (por omissão azul marinho). */
  iconClassName?: string;
}

export function MaterialCard({
  icon: Icon,
  title,
  description,
  children,
  maximized = false,
  iconClassName = 'bg-[#0F1F3D]',
}: MaterialCardProps) {
  return (
    <div
      className={
        maximized
          ? 'flex h-full flex-col items-center justify-center bg-surface p-6'
          : 'rounded-panel border border-brand-line bg-surface p-5 shadow-[0_8px_24px_rgba(15,31,61,0.08)]'
      }
    >
      <div className="flex flex-wrap items-center gap-4">
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-card text-white ${iconClassName}`}
        >
          <Icon size={22} strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="break-words font-body text-base font-extrabold text-[#0F1F3D]">
            {title}
          </p>
          <p className="font-body text-sm text-brand-muted">{description}</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">{children}</div>
      </div>
    </div>
  );
}

/** Estilo da pílula de acção principal dos cartões de material. */
export const materialActionClass =
  'inline-flex items-center gap-2 rounded-full bg-[#0F1F3D] px-4 py-2 font-body text-sm font-semibold text-white hover:bg-[#0F1F3D]/90';
