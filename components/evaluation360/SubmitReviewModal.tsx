// components/evaluation360/SubmitReviewModal.tsx
// Avaliação do gestor a um liderado (POST /evaluation360/reviews/:id/submit-manager).
// Ao submeter, a avaliação fica publicada e a matriz 9 box recalcula sozinha.
// Inclui o potencial geral e os 6 sub-factores do eixo Potencial — só o gestor
// os preenche. A nota nunca volta na resposta (só RH/ADMIN a vêem).

'use client';

import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useApiMutation } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/providers/ToastProvider';

// Picker 1-5 reutilizável para potentialScore + sub-fatores — mesma
// convenção visual (★) do rating já usado em competencies/MyProfileView.tsx,
// mas esse componente é local àquele ficheiro (não exportado), daí repetir
// aqui em vez de importar.
function RatingPicker({
  value,
  onChange,
  id,
}: {
  value: number | null;
  onChange: (v: number) => void;
  id: string;
}) {
  return (
    <div className="flex gap-1" role="group" aria-labelledby={id}>
      {[1, 2, 3, 4, 5].map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          aria-label={`${s} de 5`}
          aria-pressed={value === s}
          className={`text-xl leading-none transition-transform hover:scale-110 ${
            value !== null && s <= value ? 'text-accent' : 'text-border-strong'
          }`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export interface SubmitReviewModalProps {
  reviewId: number;
  /** Nome de quem está a ser avaliado (título). */
  userName: string;
  /** Escala da nota do ciclo (PerformanceCycle.scoreScale); a nota vai de 0 a este valor. */
  scoreScale: number;
  onClose: () => void;
}

const SUB_FACTORS: Array<{ key: SubFactorKey; label: string }> = [
  {
    key: 'learningAgilityScore',
    label: 'Capacidade / agilidade de aprendizagem',
  },
  { key: 'adaptabilityScore', label: 'Adaptabilidade' },
  { key: 'ambitionScore', label: 'Ambição profissional' },
  {
    key: 'responsibilityReadinessScore',
    label: 'Capacidade p/ assumir responsabilidades maiores',
  },
  { key: 'mobilityFlexibilityScore', label: 'Mobilidade / flexibilidade' },
  { key: 'futureRoleReadinessScore', label: 'Readiness para funções futuras' },
];

type SubFactorKey =
  | 'learningAgilityScore'
  | 'adaptabilityScore'
  | 'ambitionScore'
  | 'responsibilityReadinessScore'
  | 'mobilityFlexibilityScore'
  | 'futureRoleReadinessScore';

export function SubmitReviewModal({
  reviewId,
  userName,
  scoreScale,
  onClose,
}: SubmitReviewModalProps) {
  const notify = useToast();
  const [score, setScore] = useState('');
  const [feedback, setFeedback] = useState('');
  const [justification, setJustification] = useState('');
  const [potentialScore, setPotentialScore] = useState<number | null>(null);
  const [subFactors, setSubFactors] = useState<
    Record<SubFactorKey, number | null>
  >({
    learningAgilityScore: null,
    adaptabilityScore: null,
    ambitionScore: null,
    responsibilityReadinessScore: null,
    mobilityFlexibilityScore: null,
    futureRoleReadinessScore: null,
  });
  const [submitError, setSubmitError] = useState('');

  const submit = useApiMutation(
    (body: Record<string, unknown>) =>
      apiClient.post(`/evaluation360/reviews/${reviewId}/submit-manager`, body),
    {
      invalidateKeys: [
        queryKeys.evaluation360.pendingReviews(),
        queryKeys.evaluation360.nineBoxMatrix({}),
      ],
      onSuccess: () => {
        notify({ title: 'Avaliação submetida', intent: 'success' });
        onClose();
      },
      onError: (e) =>
        setSubmitError(
          e.message || 'Erro ao submeter a avaliação. Tente novamente.',
        ),
    },
  );

  const scoreValue = score.trim() === '' ? NaN : Number(score);
  const scoreInvalid =
    !Number.isFinite(scoreValue) || scoreValue < 0 || scoreValue > scoreScale;

  const handleSubmit = () => {
    if (submit.isPending) return;
    setSubmitError('');
    if (scoreInvalid) {
      setSubmitError(`A nota tem de estar entre 0 e ${scoreScale}.`);
      return;
    }
    const body: Record<string, unknown> = { score: scoreValue };
    if (feedback.trim()) body.feedback = feedback.trim();
    if (justification.trim()) body.justification = justification.trim();
    if (potentialScore !== null) body.potentialScore = potentialScore;
    for (const { key } of SUB_FACTORS) {
      if (subFactors[key] !== null) body[key] = subFactors[key];
    }
    submit.mutate(body);
  };

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent title={`Avaliar — ${userName}`} className="max-w-lg">
        <div className="mt-4 max-h-[70vh] space-y-5 overflow-y-auto pr-1">
          {submitError && (
            <AlertCard
              variant="danger"
              compact
              title="Não foi possível submeter"
              message={submitError}
            />
          )}

          <FormField
            label={`Nota (0–${scoreScale})`}
            htmlFor="sr-score"
            hint="Obrigatória. Só RH e administradores vêem a nota depois de submetida."
          >
            <Input
              id="sr-score"
              type="number"
              min={0}
              max={scoreScale}
              step="0.1"
              value={score}
              onChange={(e) => setScore(e.target.value)}
            />
          </FormField>

          <FormField label="Feedback" htmlFor="sr-feedback" hint="Opcional.">
            <Textarea
              id="sr-feedback"
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
            />
          </FormField>

          <FormField
            label="Justificativa"
            htmlFor="sr-justification"
            hint="Opcional. Recomendada se a nota for muito baixa ou no máximo da escala."
          >
            <Textarea
              id="sr-justification"
              rows={2}
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
            />
          </FormField>

          {
            <div className="space-y-4 border-t border-border pt-4">
              <div>
                <div className="text-sm font-semibold text-ink">
                  Eixo Potencial (matriz 9-box)
                </div>
                <div className="mt-0.5 text-xs text-ink-faint">
                  Só o gestor preenche esta secção — alimenta a matriz 9-box de
                  análise de talento.
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span id="sr-potential-label" className="text-sm text-ink">
                  Potencial geral
                </span>
                <RatingPicker
                  id="sr-potential-label"
                  value={potentialScore}
                  onChange={setPotentialScore}
                />
              </div>

              {SUB_FACTORS.map(({ key, label }) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-3"
                >
                  <span id={`sr-${key}-label`} className="text-sm text-ink">
                    {label}
                  </span>
                  <RatingPicker
                    id={`sr-${key}-label`}
                    value={subFactors[key]}
                    onChange={(v) =>
                      setSubFactors((prev) => ({ ...prev, [key]: v }))
                    }
                  />
                </div>
              ))}
            </div>
          }
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <Button intent="ghost" onClick={onClose} disabled={submit.isPending}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            loading={submit.isPending}
            disabled={scoreInvalid}
          >
            Submeter
          </Button>
        </div>
      </ModalContent>
    </Modal>
  );
}
