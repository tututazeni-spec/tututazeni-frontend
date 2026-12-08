// components/evaluation/AttemptReviewDrilldown.tsx
// Respostas completas de UM participante de uma avaliação formal —
// GET /assessments/attempts/:attemptId/review (EVAL_CREATOR_ROLES). Desenho
// de public/images/resultados2.jpeg: nome + avaliação, caixa da nota,
// "Avaliação Concluída!" e uma linha por pergunta com o selo Correta/Incorreta.

'use client';

import { RingArc } from '@/components/ui/RingArc';
import { useState } from 'react';
import { Check, ChevronDown, Hourglass, X } from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { Avatar } from '@/components/ui/Avatar';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Skeleton } from '@/components/assessments/Skeleton';
import type {
  AttemptReview,
  AttemptReviewAnswer,
} from './formalEvaluationTypes';
import { Collapse } from '@/components/ui/Collapse';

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
          wrap: 'text-warning-ink',
          dot: 'bg-warning',
          Icon: Hourglass,
        }
      : isCorrect
        ? {
            label: 'Correta',
            wrap: 'text-success-ink',
            dot: 'bg-success',
            Icon: Check,
          }
        : {
            label: 'Incorreta',
            wrap: 'text-danger-ink',
            dot: 'bg-danger',
            Icon: X,
          };
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-2 self-center px-3 py-2 text-sm font-semibold ${cfg.wrap}`}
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

/** Donut da nota: o arco azul marinho enche com nota / máximo. */
function GradeDonut({ grade, max }: { grade: number | null; max: number }) {
  const r = 40;
  const c = 2 * Math.PI * r;
  const pct = grade != null && max > 0 ? Math.min(1, grade / max) : 0;
  return (
    <div
      role="img"
      aria-label={`Nota ${grade ?? '—'} de ${max}`}
      className="relative h-28 w-28 shrink-0"
    >
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="#e6eefb"
          strokeWidth="11"
        />
        <RingArc
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={NAVY}
          strokeWidth="11"
          strokeLinecap="round"
          dash={`${c * pct} ${c}`}
          circ={c}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-tight">
        <span className="text-xs font-semibold">Nota</span>
        <span className="text-xl font-extrabold tabular-nums">
          {grade ?? '—'}
          <span className="text-sm font-semibold"> / {max}</span>
        </span>
      </div>
    </div>
  );
}

function parseJson<T>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/** Uma pergunta: ao clicar mostra as opções disponíveis e realça a correcta. */
function AnswerItem({ ans }: { ans: AttemptReviewAnswer }) {
  const [open, setOpen] = useState(false);
  const q = ans.question;
  const options =
    parseJson<{ text: string; isCorrect?: boolean }[]>(q?.options) ?? [];
  const selected = parseJson<number[]>(ans.selectedIndices) ?? [];
  const isOrdering = q?.type === 'ORDERING';
  const correctOrder = isOrdering
    ? (parseJson<number[]>(q?.correctAnswer) ?? [])
    : [];
  const hasDetail =
    options.length > 0 ||
    !!ans.textAnswer ||
    !!q?.correctAnswer ||
    !!q?.explanation;

  return (
    <li>
      <div className="relative flex items-stretch gap-3 transition-all duration-200 hover:z-10 hover:scale-[1.03] motion-reduce:hover:scale-100">
        <button
          type="button"
          aria-expanded={open}
          disabled={!hasDetail}
          onClick={() => setOpen((v) => !v)}
          className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 rounded-card bg-[#eef2fa] px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium leading-snug">
              {q?.questionText}
            </span>
            {ans.textAnswer && (
              <span className="mt-1 block text-xs">{ans.textAnswer}</span>
            )}
            {ans.reviewComment && (
              <span className="mt-1 block text-xs font-medium">
                {ans.reviewComment}
              </span>
            )}
          </span>
          {hasDetail && (
            <ChevronDown
              size={18}
              strokeWidth={2}
              aria-hidden
              className={`mt-0.5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
            />
          )}
        </button>
        <AnswerBadge isCorrect={ans.isCorrect} />
      </div>

      <Collapse open={open}>
        <div className="mt-2 space-y-2 rounded-card bg-white px-4 py-3 text-sm shadow-[inset_0_0_0_1px_rgba(15,31,61,0.12)]">
          {options.length > 0 && (
            <ul className="space-y-1.5">
              {options.map((o, i) => {
                const chosen = selected.includes(i);
                const correct = !isOrdering && !!o.isCorrect;
                // Escolhida e errada → vermelho; correcta → verde.
                const wrong = !isOrdering && chosen && !o.isCorrect;
                return (
                  <li
                    key={i}
                    className={`flex items-center gap-2 rounded-card px-3 py-2 ${
                      correct
                        ? 'bg-success font-semibold text-white'
                        : wrong
                          ? 'bg-danger font-semibold text-white'
                          : 'bg-[#eef2fa]'
                    }`}
                  >
                    <span className="min-w-0 flex-1">{o.text}</span>
                    {correct && (
                      <span className="inline-flex items-center gap-1 text-xs">
                        <Check size={14} strokeWidth={3} aria-hidden />
                        Resposta correta
                      </span>
                    )}
                    {wrong && (
                      <span className="inline-flex items-center gap-1 text-xs">
                        <X size={14} strokeWidth={3} aria-hidden />
                        Resposta errada
                      </span>
                    )}
                    {chosen && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          correct || wrong
                            ? 'bg-white/25'
                            : 'bg-[#0F1F3D] text-white'
                        }`}
                      >
                        Escolhida
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {isOrdering && correctOrder.length > 0 && (
            <p className="rounded-card bg-success px-3 py-2 text-white">
              <span className="font-semibold">Ordem correta: </span>
              {correctOrder
                .map((i) => options[i]?.text)
                .filter(Boolean)
                .join(' → ')}
            </p>
          )}
          {!isOrdering && options.length === 0 && q?.correctAnswer && (
            <p className="rounded-card bg-success px-3 py-2 text-white">
              <span className="font-semibold">Resposta correta: </span>
              {q.correctAnswer}
            </p>
          )}
          {q?.explanation && (
            <p>
              <span className="font-semibold">Explicação: </span>
              {q.explanation}
            </p>
          )}
        </div>
      </Collapse>
    </li>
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
        className="max-h-[88vh] w-[min(1135px,calc(100vw-2rem))] max-w-none overflow-hidden p-0 lg:left-[calc(50%+120px)] lg:w-[min(1135px,calc(100vw-240px-2rem))]"
      >
        <div
          className="flex max-h-[88vh] flex-col bg-gradient-to-b from-white to-[#f4f7fe] font-body"
          style={{ color: NAVY }}
        >
          <div className="min-h-0 flex-1 overflow-y-auto px-9 pb-6 pt-6 modal-scroll">
            {isLoading && <Skeleton rows={3} />}
            {attempt && (
              <>
                <div className="flex items-start justify-between gap-4 pr-8">
                  <div className="flex min-w-0 items-center gap-4">
                    <Avatar
                      name={attempt.user?.fullName ?? 'Participante'}
                      url={attempt.user?.avatarUrl ?? undefined}
                      size="lg"
                      className="!h-16 !w-16 shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-2xl font-extrabold leading-tight">
                        {attempt.user?.fullName ?? 'Participante'}
                      </h3>
                      <p className="mt-0.5 text-base">
                        {attempt.assessment.title}
                      </p>
                    </div>
                  </div>
                  <GradeDonut
                    grade={attempt.displayGrade}
                    max={attempt.assessment.maxGrade}
                  />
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

                <ul className="mt-5 space-y-3 py-1">
                  {attempt.answers.map((ans) => (
                    <AnswerItem key={ans.id} ans={ans} />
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
