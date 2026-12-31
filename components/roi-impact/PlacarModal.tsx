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
  /** Fundo branco liso e todas as letras em azul-marinho. */
  light?: boolean;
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
  light,
  onClose,
}: PlacarModalProps) {
  const muted = light ? '' : 'text-white/60';
  const line = light ? 'border-brand-line' : 'border-white/15';
  const divide = light ? 'divide-brand-line' : 'divide-white/15';

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={title ?? fallbackTitle}
        description={description}
        className={
          loading
            ? SIZE
            : `${SIZE} rounded-[22px] border-0 ${light ? 'bg-surface text-brand-dark' : 'bg-gradient-to-b from-brand-dark to-brand text-white'}`
        }
        hideHeading={!loading}
        navyClose={!loading && !light}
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
            <dl
              className={`mt-4 flex divide-x border-b pb-4 ${divide} ${line}`}
            >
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

            <dl
              className={`divide-y text-sm ${light ? 'divide-brand-line' : 'divide-white/10'}`}
            >
              {rows.map((f) => (
                <div
                  key={f.label}
                  className="flex items-start justify-between gap-4 py-2.5"
                >
                  <dt className={`shrink-0 ${light ? '' : 'text-white/65'}`}>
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
              <div className={`mt-3 border-t pt-3 ${line}`}>
                <InfoToggle tone={light ? 'light' : 'navy'}>{info}</InfoToggle>
              </div>
            )}
          </div>
        )}
      </ModalContent>
    </Modal>
  );
}
