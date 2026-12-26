// components/development-plans/NineBoxPanel.tsx
// Painel azul-marinho da Matriz 9 Box (fundo de matriz.png + cabeçalho).
// Partilhado pelo separador "Matriz 9 Box" dos PDIs e pela vista de equipa
// das análises.

import type { ReactNode } from 'react';

export interface NineBoxPanelProps {
  /** Total de colaboradores classificados; omitido = painel sem cabeçalho. */
  classified?: number;
  children: ReactNode;
}

export function NineBoxPanel({ classified, children }: NineBoxPanelProps) {
  return (
    <div className="relative overflow-hidden rounded-[22px] bg-[#071433] p-6 text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)]">
      {/* Fundo azul-marinho (matriz.png) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-[#0A1B3F] via-[#0B2352] to-[#071433]"
      />
      <div className="relative flex flex-col gap-5">
        {classified !== undefined && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-stretch gap-4">
              <span
                aria-hidden="true"
                className="w-1 rounded-full bg-[#34D14F]"
              />
              <div>
                <h2 className="m-0 font-body text-3xl font-extrabold">
                  Matriz 9 Box
                </h2>
                <p className="m-0 mt-1 font-body text-base text-white/75">
                  Performance vs Potencial
                </p>
              </div>
            </div>
            <span className="rounded-full border-2 border-[#1D6FE8]/70 px-5 py-2 font-body text-sm font-semibold">
              {classified} colaboradores
            </span>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
