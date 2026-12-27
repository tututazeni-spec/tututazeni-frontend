// components/recruitment/StageConfig.tsx
// Configuração das etapas do pipeline de uma vaga: SLA (dias) e teste enviado
// automaticamente quando uma candidatura entra na etapa (spec 2.8).

'use client';

import { useState } from 'react';
import { useAssessments, useUpdateStage } from '@/hooks/useRecruitment';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import type { VacancyStage } from './types';

function Row({ vacancyId, stage }: { vacancyId: string; stage: VacancyStage }) {
  const notify = useToast();
  const update = useUpdateStage(vacancyId);
  const active = useAssessments({ page: 1, limit: 100, status: 'ACTIVE' });
  const [sla, setSla] = useState(stage.slaDays ? String(stage.slaDays) : '');
  const [assessmentId, setAssessmentId] = useState(stage.assessmentId ?? '');

  const save = () => {
    const days = sla.trim() === '' ? null : Number(sla);
    if (days !== null && (!Number.isInteger(days) || days < 1 || days > 90)) {
      return notify({
        title: 'O SLA deve ser entre 1 e 90 dias',
        intent: 'danger',
      });
    }
    update.mutate(
      { stageId: stage.id, slaDays: days, assessmentId: assessmentId || null },
      {
        onSuccess: () =>
          notify({
            title: `Etapa «${stage.name}» atualizada`,
            intent: 'success',
          }),
        onError: (e) =>
          notify({
            title: e.message || 'Não foi possível guardar',
            intent: 'danger',
          }),
      },
    );
  };

  return (
    <li className="grid items-end gap-2 rounded-card border border-border bg-surface p-3 sm:grid-cols-[1fr_7rem_1.5fr_auto]">
      <span className="font-body text-sm font-semibold text-ink">
        {stage.name}
      </span>
      <Input
        variant="underline"
        aria-label={`SLA em dias — ${stage.name}`}
        type="number"
        min={1}
        max={90}
        placeholder="SLA (dias)"
        value={sla}
        onChange={(e) => setSla(e.target.value)}
      />
      <NativeSelect
        variant="underline"
        aria-label={`Teste automático — ${stage.name}`}
        className="w-full"
        density="sm"
        value={assessmentId}
        onChange={(e) => setAssessmentId(e.target.value)}
      >
        <option value="">Sem teste automático</option>
        {(active.data?.data ?? []).map((a) => (
          <option key={a.id} value={a.id}>
            {a.title} (v{a.version})
          </option>
        ))}
      </NativeSelect>
      <Button
        size="xs"
        intent="secondary"
        type="button"
        disabled={update.isPending}
        onClick={save}
      >
        Guardar
      </Button>
    </li>
  );
}

export function StageConfig({
  vacancyId,
  stages,
}: {
  vacancyId: string;
  stages: VacancyStage[];
}) {
  return (
    <div>
      <h4 className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
        Etapas: SLA e teste automático
      </h4>
      <ul className="mt-2 space-y-2">
        {stages.map((s) => (
          <Row key={s.id} vacancyId={vacancyId} stage={s} />
        ))}
      </ul>
    </div>
  );
}
