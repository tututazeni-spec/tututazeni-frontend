// components/evaluation360/CycleDetailModal.tsx
// Abre ao clicar numa linha da lista "Avaliações 360°". Mesmo desenho "Ficha
// Azul" do detalhe do separador Desenvolvimento (DevelopmentDetailModal):
// fundo do cartão, barra lateral e secções em grelha; no canto superior
// direito vai o ícone do ciclo no lugar da fotografia. Os dados da linha vêm
// já da lista; GET /evaluation360/cycles/:id acrescenta descrição, pesos,
// anonimato e competências avaliadas.

'use client';

import type { CSSProperties, ReactNode } from 'react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { featuredVisual } from '@/components/competencies/FeaturedCompetencyCard';
import { cycleStatusDisplay } from './colors';

const LABEL =
  'font-body text-[11px] font-semibold uppercase tracking-wide text-[#0F1F3D]/60';
const PILL =
  'rounded-full bg-[#1558B5] px-3 py-0.5 font-body text-xs font-medium text-white';

const TYPE_LABEL: Record<string, string> = {
  TRIMESTRAL: 'Trimestral',
  SEMESTRAL: 'Semestral',
  ANUAL: 'Anual',
  PROJECT: 'Projecto',
  CUSTOM: 'Personalizado',
};

const ANONYMITY_LABEL: Record<string, string> = {
  ANONYMOUS: 'Anónimo',
  IDENTIFIED: 'Identificado',
  MIXED: 'Misto',
};

export interface CycleDetailRow {
  id: string;
  name: string;
  code: string;
  type: string;
  status: string;
  startDate: string;
  endDate: string;
  createdByName: string;
  createdAt: string;
  _count: { participants: number };
  evaluatorsCount: number;
  completedParticipants: number;
  participationRate: number;
}

interface CycleDetailExtra {
  description?: string | null;
  anonymityMode?: string;
  quorumMinimum?: number;
  weightSelf?: number;
  weightManager?: number;
  weightPeer?: number;
  weightSubordinate?: number;
  weightExternal?: number;
  competencies?: { id: string; competency?: { name?: string } | null }[];
}

export interface CycleDetailModalProps {
  cycle: CycleDetailRow;
  /** Mantido por compatibilidade com a lista; a cor é a da Ficha Azul. */
  colorIndex?: number;
  onClose: () => void;
}

export function CycleDetailModal({ cycle, onClose }: CycleDetailModalProps) {
  const { data, isLoading, error } = useApiQuery<CycleDetailExtra>(
    queryKeys.evaluation360.cycleDetail(cycle.id),
    `/evaluation360/cycles/${cycle.id}`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

  const visual = featuredVisual('adaptability');
  const weights: [string, number | undefined][] = [
    ['Auto-avaliação', data?.weightSelf],
    ['Gestor', data?.weightManager],
    ['Pares', data?.weightPeer],
    ['Subordinados', data?.weightSubordinate],
    ['Externos', data?.weightExternal],
  ];
  const shownWeights = weights.filter(([, w]) => w != null && w > 0);
  const extra = (node: ReactNode) =>
    error ? 'Indisponível' : isLoading ? 'A carregar…' : node;

  const sections: Array<{ label: string; content: ReactNode }> = [
    { label: 'Código', content: cycle.code },
    { label: 'Tipo', content: TYPE_LABEL[cycle.type] ?? cycle.type },
    {
      label: 'Período',
      content: `${cycle.startDate.slice(0, 10)} → ${cycle.endDate.slice(0, 10)}`,
    },
    {
      label: 'Avaliados / Avaliadores',
      content: `${cycle._count.participants} / ${cycle.evaluatorsCount}`,
    },
    {
      label: 'Participação',
      content: `${cycle.participationRate}% (${cycle.completedParticipants} concluídos)`,
    },
    {
      label: 'Criado por',
      content: `${cycle.createdByName} · ${cycle.createdAt.slice(0, 10)}`,
    },
    {
      label: 'Anonimato e quórum',
      content: extra(
        <>
          {data?.anonymityMode
            ? (ANONYMITY_LABEL[data.anonymityMode] ?? data.anonymityMode)
            : '—'}
          {data?.quorumMinimum != null &&
            ` · mínimo de ${data.quorumMinimum} respostas`}
        </>,
      ),
    },
    {
      label: 'Pesos por avaliador',
      content: extra(
        shownWeights.length === 0
          ? '—'
          : shownWeights.map(([l, w]) => `${l} ${w}%`).join(' · '),
      ),
    },
    {
      label: 'Competências avaliadas',
      content: extra(
        !data?.competencies || data.competencies.length === 0 ? (
          '—'
        ) : (
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {data.competencies.map((c) => (
              <li key={c.id}>{c.competency?.name ?? '—'}</li>
            ))}
          </ul>
        ),
      ),
    },
  ];

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={cycle.name}
        hideHeading
        navyClose
        className="max-h-[90vh] max-w-4xl overflow-y-auto p-0 [&>button[aria-label=Fechar]]:z-20 [&>button[aria-label=Fechar]]:rounded-full [&>button[aria-label=Fechar]]:bg-[#0F1F3D] [&>button[aria-label=Fechar]]:p-1.5 [&>button[aria-label=Fechar]]:shadow-md"
        style={{ background: visual.t.background } as CSSProperties}
      >
        <div className="relative grid md:grid-cols-[210px_1fr]">
          {/* Barra lateral */}
          <aside className="space-y-3 px-5 pb-2 pt-14 md:py-10 md:pr-3">
            <div
              className="rounded-2xl px-4 py-3 text-white shadow-[0_6px_16px_rgba(15,42,92,0.28)]"
              style={{ background: visual.t.arrowBg }}
            >
              <div className="font-body text-[11px] font-semibold uppercase tracking-wide text-white">
                Estado
              </div>
              <div className="mt-1 font-body text-sm font-semibold">
                {cycleStatusDisplay(
                  cycle.status,
                  cycle.startDate,
                  cycle.endDate,
                )}
              </div>
            </div>
            <div className="px-4 py-2">
              <div className={LABEL}>Participação</div>
              <div className="mt-1 font-body text-sm font-semibold text-[#0F1F3D]">
                {cycle.participationRate}%
              </div>
            </div>
            <div className="px-4 py-2">
              <div className={LABEL}>Avaliados</div>
              <div className="mt-1 font-body text-sm font-semibold text-[#0F1F3D]">
                {cycle._count.participants}
              </div>
            </div>
            <div className="px-4 py-2">
              <div className={LABEL}>Avaliadores</div>
              <div className="mt-1 font-body text-sm font-semibold text-[#0F1F3D]">
                {cycle.evaluatorsCount}
              </div>
            </div>
          </aside>

          {/* Painel principal */}
          <div className="relative flex min-w-0 flex-col px-5 pb-6 md:px-8 md:pt-10">
            <div className="pointer-events-none absolute right-6 top-8 hidden md:block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/avaliação 360.jpg"
                alt=""
                className="h-[234px] w-[234px] rounded-full border-4 border-white object-cover shadow-[0_6px_16px_rgba(15,42,92,0.28)]"
              />
            </div>

            <div className="relative z-10 md:min-h-[264px] md:max-w-[55%]">
              <h2 className="break-words font-display text-[28px] font-extrabold leading-tight text-[#0F1F3D] md:text-[34px]">
                {cycle.name}
              </h2>
              <p className="mt-1 font-body text-[15px] text-[#1F2937]">
                {extra(data?.description || 'Sem descrição')}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className={PILL}>
                  {TYPE_LABEL[cycle.type] ?? cycle.type}
                </span>
                <span className={PILL}>{cycle.code}</span>
              </div>
            </div>

            <div className="relative z-10 mt-6 grid gap-5 border-t border-[#0F1F3D]/10 pt-5 md:grid-cols-3 md:gap-y-6">
              {sections.map((sec, i) => (
                <div
                  key={sec.label}
                  className={`min-w-0 ${i % 3 === 0 ? '' : 'md:border-l md:border-[#0F1F3D]/10 md:pl-4'} ${i % 3 === 2 ? '' : 'md:pr-4'}`}
                >
                  <div className={LABEL}>{sec.label}</div>
                  <div className="mt-1 break-words font-body text-sm text-[#374151]">
                    {sec.content}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </ModalContent>
    </Modal>
  );
}
