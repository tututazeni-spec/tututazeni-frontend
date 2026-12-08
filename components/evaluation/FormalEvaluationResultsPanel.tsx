// components/evaluation/FormalEvaluationResultsPanel.tsx
// Resultados totais de uma avaliação formal — nomes + nota gerada pela
// plataforma (GET /assessments/:id/results, EVAL_CREATOR_ROLES). Clique
// numa linha abre AttemptReviewDrilldown com as respostas completas.

'use client';

import { useMemo, useState } from 'react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import type { ReactNode } from 'react';
import {
  Building2,
  CheckCircle2,
  Star,
  User,
  type LucideIcon,
} from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Skeleton } from '@/components/assessments/Skeleton';
import { AttemptReviewDrilldown } from './AttemptReviewDrilldown';
import type { ResultsRoster } from './formalEvaluationTypes';

export interface FormalEvaluationResultsPanelProps {
  assessmentId: number;
  onClose: () => void;
}

/** Azul marinho da faixa ao lado da foto. */
const NAVY = '#0F1F3D';
/** Desenho do cartão (public/images/resultados.jpeg). */
const RESULTS_IMAGE = '/images/resultados.jpeg';

const LABEL_TONE: Record<string, string> = {
  Excelente: 'bg-success text-white',
  Bom: 'bg-success text-white',
  Regular: 'bg-warning text-white',
  Mau: 'bg-danger text-white',
};

/** Colunas partilhadas pelo cabeçalho e pelas linhas da listagem. */
const ROW_GRID =
  'grid grid-cols-[1.6fr_1.3fr_0.7fr_0.9fr] items-center gap-x-4 px-2';

function HeadCell({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <span role="columnheader" className="flex items-center gap-1.5 font-medium">
      <Icon
        size={14}
        strokeWidth={1.75}
        aria-hidden
        className="shrink-0 text-[#0F1F3D]"
      />
      {children}
    </span>
  );
}

export function FormalEvaluationResultsPanel({
  assessmentId,
  onClose,
}: FormalEvaluationResultsPanelProps) {
  const { data, isLoading } = useApiQuery<ResultsRoster>(
    queryKeys.formalEvaluations.results(assessmentId),
    `/assessments/${assessmentId}/results`,
  );
  // Da maior nota para a menor; sem nota (a aguardar revisão) no fim.
  const roster = useMemo(
    () =>
      [...(data?.roster ?? [])].sort((a, b) => {
        const ga = a.displayGrade ?? a.score;
        const gb = b.displayGrade ?? b.score;
        if (ga == null && gb == null)
          return a.fullName.localeCompare(b.fullName);
        if (ga == null) return 1;
        if (gb == null) return -1;
        return gb - ga || a.fullName.localeCompare(b.fullName);
      }),
    [data?.roster],
  );
  const [reviewAttemptId, setReviewAttemptId] = useState<number | null>(null);

  const title = data?.assessment.title ?? 'Resultados';
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={title}
        description="Nota gerada pela plataforma para cada participante. Clica numa linha para ver as respostas completas."
        hideHeading
        className="max-w-6xl max-h-[85vh] overflow-hidden p-0 lg:left-[calc(50%+120px)] lg:w-[calc(100vw-240px-2rem)]"
      >
        <div className="flex max-h-[85vh] flex-col bg-white font-body text-[#0F1F3D]">
          {/* Cabeçalho como no desenho: foto à esquerda, faixa diagonal azul
              marinho, título e descrição, pontos decorativos à direita. */}
          <div className="relative flex h-36 shrink-0 overflow-hidden border-b border-border">
            <div
              aria-hidden
              className="pointer-events-none absolute right-4 top-3 h-24 w-40 opacity-40"
              style={{
                backgroundImage: `radial-gradient(${NAVY}33 1.5px, transparent 1.6px)`,
                backgroundSize: '10px 10px',
                maskImage: 'linear-gradient(225deg, #000, transparent 70%)',
                WebkitMaskImage:
                  'linear-gradient(225deg, #000, transparent 70%)',
              }}
            />
            <div aria-hidden className="relative hidden w-52 shrink-0 sm:block">
              <div
                className="absolute inset-0"
                style={{
                  backgroundColor: NAVY,
                  clipPath: 'polygon(0 0, 100% 0, 91% 100%, 0 100%)',
                }}
              />
              <div
                className="absolute inset-0 bg-no-repeat"
                style={{
                  backgroundImage: `url("${RESULTS_IMAGE}")`,
                  backgroundSize: 'auto 100%',
                  backgroundPosition: 'left center',
                  clipPath: 'polygon(0 0, 95% 0, 86% 100%, 0 100%)',
                }}
              />
            </div>
            <div className="relative flex min-w-0 flex-1 flex-col justify-center px-6 pr-14">
              <h3 className="truncate font-body text-2xl font-extrabold leading-tight text-[#0F1F3D]">
                {title}
              </h3>
              <p className="mt-1 text-sm leading-snug text-[#0F1F3D]">
                Nota gerada pela plataforma para cada participante.
                <br />
                Clica numa linha para ver as respostas completas.
              </p>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4 modal-scroll">
            <div>
              {isLoading && <Skeleton rows={4} />}
              {data && data.roster.length === 0 && (
                <EmptyState
                  title="Ainda sem resultados"
                  description="Ninguém submeteu esta avaliação até ao momento."
                />
              )}
              {data && data.roster.length > 0 && (
                <div role="table" aria-label="Resultados dos participantes">
                  <div
                    role="row"
                    className={`${ROW_GRID} border-b border-border pb-2 text-xs text-[#0F1F3D]`}
                  >
                    <HeadCell icon={User}>Participante</HeadCell>
                    <HeadCell icon={Building2}>Departamento</HeadCell>
                    <HeadCell icon={Star}>Nota</HeadCell>
                    <HeadCell icon={CheckCircle2}>Resultado</HeadCell>
                  </div>
                  <ul className="divide-y divide-border">
                    {roster.map((row) => {
                      const label = row.qualitativeLabel ?? row.status;
                      const tone =
                        LABEL_TONE[row.qualitativeLabel ?? ''] ??
                        'bg-ink-muted text-white';
                      return (
                        <li key={row.attemptId}>
                          <button
                            type="button"
                            onClick={() => setReviewAttemptId(row.attemptId)}
                            className={`${ROW_GRID} w-full py-1.5 text-left text-xs transition-colors hover:bg-[#f4f7fe] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent`}
                          >
                            <span className="truncate font-semibold text-[#0F1F3D]">
                              {row.fullName}
                            </span>
                            <span className="truncate text-[#0F1F3D]">
                              {row.department ?? '—'}
                            </span>
                            <span className="font-semibold tabular-nums text-[#0F1F3D]">
                              {row.displayGrade ?? '—'} /{' '}
                              {data.assessment.maxGrade}
                            </span>
                            <span>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${tone}`}
                              >
                                <CheckCircle2 size={12} aria-hidden />
                                {label}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </ModalContent>

      {reviewAttemptId !== null && (
        <AttemptReviewDrilldown
          attemptId={reviewAttemptId}
          onClose={() => setReviewAttemptId(null)}
        />
      )}
    </Modal>
  );
}
