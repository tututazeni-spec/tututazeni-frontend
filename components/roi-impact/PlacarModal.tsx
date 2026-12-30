// components/roi-impact/PlacarModal.tsx
// Modal no desenho "Cartão Placar": números em destaque no topo, lista
// rótulo/valor sem ícones por baixo, e as notas escondidas no botão "!".

'use client';

import type { ReactNode } from 'react';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { InfoToggle } from './InfoToggle';

export interface PlacarField {
  label: string;
  value: ReactNode;
  /** Detalhe secundário por baixo do valor. */
  hint?: string | null;
}

export interface PlacarModalProps {
  /** Título do cartão; enquanto carrega, o `fallbackTitle`. */
  title?: string;
  fallbackTitle: string;
  description: string;
  loading: boolean;
  highlights: PlacarField[];
  rows: PlacarField[];
  /** Conteúdo livre por baixo da lista (gráfico, tabela). */
  children?: ReactNode;
  /** Notas que só aparecem ao clicar no "!". */
  info?: ReactNode;
  /** Fundo numa só cor (sem degradé) e todas as letras brancas. */
  uniform?: boolean;
  onClose: () => void;
}

const SIZE = 'max-h-[90vh] max-w-2xl overflow-y-auto';

export function PlacarModal({
  title,
  fallbackTitle,
  description,
  loading,
  highlights,
  rows,
  children,
  info,
  uniform,
  onClose,
}: PlacarModalProps) {
  const muted = uniform ? 'text-white' : 'text-white/60';

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={title ?? fallbackTitle}
        description={description}
        className={
          loading
            ? SIZE
            : `${SIZE} rounded-[22px] border-0 text-white ${uniform ? 'bg-brand-dark' : 'bg-gradient-to-b from-brand-dark to-brand'}`
        }
        hideHeading={!loading}
        navyClose={!loading}
      >
        {loading ? (
          <Skeleton
            rows={4}
            wrapperClassName="space-y-3"
            itemClassName="h-10 rounded-card bg-surface-sunken"
          />
        ) : (
          <div className="font-body">
            <h3
              aria-hidden="true"
              className="px-8 text-center font-display text-lg font-bold leading-tight"
            >
              {title}
            </h3>

            {/* Números principais, centrados e separados por um filete */}
            <dl className="mt-4 flex divide-x divide-white/15 border-b border-white/15 pb-4">
              {highlights.map((f) => (
                <div
                  key={f.label}
                  className="flex min-w-0 flex-1 flex-col items-center px-2 text-center"
                >
                  <dt className={`text-xs uppercase tracking-wide ${muted}`}>
                    {f.label}
                  </dt>
                  <dd className="mt-1 break-words text-2xl font-bold leading-tight">
                    {f.value}
                  </dd>
                  {f.hint && (
                    <dd className={`mt-1 text-xs ${muted}`}>{f.hint}</dd>
                  )}
                </div>
              ))}
            </dl>

            <dl className="divide-y divide-white/10 text-sm">
              {rows.map((f) => (
                <div
                  key={f.label}
                  className="flex items-start justify-between gap-4 py-2.5"
                >
                  <dt
                    className={`shrink-0 ${uniform ? 'text-white' : 'text-white/65'}`}
                  >
                    {f.label}
                  </dt>
                  <dd className="min-w-0 break-words text-right font-semibold">
                    {f.value}
                    {f.hint && (
                      <span className={`block text-xs font-normal ${muted}`}>
                        {f.hint}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>

            {children}

            {info && (
              <div className="mt-3 border-t border-white/15 pt-3">
                <InfoToggle>{info}</InfoToggle>
              </div>
            )}
          </div>
        )}
      </ModalContent>
    </Modal>
  );
}
