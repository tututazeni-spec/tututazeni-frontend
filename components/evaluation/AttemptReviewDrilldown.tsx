// components/evaluation/AttemptReviewDrilldown.tsx
// Respostas completas de UM participante de uma avaliação formal —
// GET /assessments/attempts/:attemptId/review (EVAL_CREATOR_ROLES). Desenho
// de public/images/resultados2.jpeg: nome + avaliação, caixa da nota,
// "Avaliação Concluída!" e uma linha por pergunta com o selo Correta/Incorreta.

'use client';

import { Check, Hourglass, X } from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Skeleton } from '@/components/assessments/Skeleton';
import type { AttemptReview } from './formalEvaluationTypes';

export interface AttemptReviewDrilldownProps {
  attemptId: number;
  onClose: () => void;
}

const NAVY = '#0F1F3D';

/** Selo à direita de cada pergunta. */
function AnswerBadge({ isCorrect }: { isCorrect: boolean | null }) {
  const cfg =
    isCorrect === null
      ? {
          label: 'Por rever',
          wrap: 'bg-warning-subtle text-warning-ink',
          dot: 'bg-warning',
          Icon: Hourglass,
        }
      : isCorrect
        ? {
            label: 'Correta',
            wrap: 'bg-success-subtle text-success-ink',
            dot: 'bg-success',
            Icon: Check,
          }
        : {
            label: 'Incorreta',
            wrap: 'bg-danger-subtle text-danger-ink',
            dot: 'bg-danger',
            Icon: X,
          };
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-2 self-center rounded-full px-3 py-2 text-sm font-semibold ${cfg.wrap}`}
    >
      <span
        className={`flex h-6 w-6 items-center justify-center rounded-full text-white ${cfg.dot}`}
      >
        <cfg.Icon size={14} strokeWidth={3} aria-hidden />
      </span>
      {cfg.label}
    </span>
  );
}

export function AttemptReviewDrilldown({
  attemptId,
  onClose,
}: AttemptReviewDrilldownProps) {
  const { data: attempt, isLoading } = useApiQuery<AttemptReview>(
    queryKeys.formalEvaluations.attemptReview(attemptId),
    `/assessments/attempts/${attemptId}/review`,
  );

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={attempt?.user?.fullName ?? 'Respostas do participante'}
        description={attempt?.assessment.title}
        hideHeading
        className="max-h-[88vh] max-w-xl overflow-hidden p-0 lg:left-[calc(50%+120px)] lg:w-[calc(100vw-240px-2rem)]"
      >
        <div
          className="flex max-h-[88vh] flex-col bg-gradient-to-b from-white to-[#f4f7fe] font-body"
          style={{ color: NAVY }}
        >
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-6 modal-scroll">
            {isLoading && <Skeleton rows={3} />}
            {attempt && (
              <>
                <div className="flex items-start justify-between gap-4 pr-8">
                  <div className="min-w-0">
                    <h3 className="truncate text-2xl font-extrabold leading-tight">
                      {attempt.user?.fullName ?? 'Participante'}
                    </h3>
                    <p className="mt-0.5 text-base">
                      {attempt.assessment.title}
                    </p>
                  </div>
                  <div className="shrink-0 rounded-card bg-[#e6eefb] px-6 py-2 text-center">
                    <div className="text-base font-semibold">Nota</div>
                    <div className="text-3xl font-extrabold tabular-nums">
                      {attempt.displayGrade ?? '—'}{' '}
                      <span className="text-2xl font-semibold">
                        / {attempt.assessment.maxGrade}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-5">
                  <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-success text-white">
                    <Check size={44} strokeWidth={3.5} aria-hidden />
                  </span>
                  <div>
                    <p className="text-2xl font-extrabold leading-tight">
                      Avaliação Concluída!
                    </p>
                    <p className="text-base">
                      Veja abaixo as respostas completas.
                    </p>
                  </div>
                </div>

                <ul className="mt-5 space-y-3">
                  {attempt.answers.map((ans) => (
                    <li key={ans.id} className="flex items-stretch gap-3">
                      <div className="min-w-0 flex-1 rounded-card bg-[#eef2fa] px-4 py-3">
                        <p className="text-sm font-medium leading-snug">
                          {ans.question?.questionText}
                        </p>
                        {ans.textAnswer && (
                          <p className="mt-1 text-xs">{ans.textAnswer}</p>
                        )}
                        {ans.reviewComment && (
                          <p className="mt-1 text-xs font-medium">
                            {ans.reviewComment}
                          </p>
                        )}
                      </div>
                      <AnswerBadge isCorrect={ans.isCorrect} />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          {/* Onda azul marinho com canto verde, como no desenho. */}
          <svg
            aria-hidden
            viewBox="0 0 600 40"
            preserveAspectRatio="none"
            className="block h-8 w-full shrink-0"
          >
            <path d="M0 14 C150 36 330 40 600 6 L600 40 L0 40 Z" fill={NAVY} />
            <path
              d="M420 40 C500 36 560 24 600 4 L600 40 Z"
              fill="#2f9e63"
              opacity="0.9"
            />
          </svg>
        </div>
      </ModalContent>
    </Modal>
  );
}
