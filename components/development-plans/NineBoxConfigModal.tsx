// components/development-plans/NineBoxConfigModal.tsx
// Configuração da Matriz 9 Box (só ADMIN): pesos de Performance e Potencial
// (cada grupo soma 100%) e limites de Médio/Alto. Cada gravação cria uma nova
// versão no backend e recalcula a matriz.

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { useUpdateNineBoxConfig } from '@/hooks/useNineBoxMatrix';
import type { NineBoxConfigView } from './types';

const PERFORMANCE_FIELDS: { key: string; label: string }[] = [
  { key: 'formal', label: 'Avaliação formal' },
  { key: 'objectives', label: 'Cumprimento de objectivos' },
  { key: 'productivity', label: 'Produtividade (OKRs)' },
  { key: 'competencies', label: 'Competências demonstradas' },
];

const POTENTIAL_FIELDS: { key: string; label: string }[] = [
  { key: 'learning', label: 'Capacidade de aprendizagem' },
  { key: 'adaptability', label: 'Adaptabilidade' },
  { key: 'leadership', label: 'Liderança' },
  { key: 'futureRoles', label: 'Funções futuras' },
  { key: 'competencyEvolution', label: 'Evolução de competências' },
];

interface NineBoxConfigModalProps {
  open: boolean;
  onClose: () => void;
  config: NineBoxConfigView;
}

type Draft = Record<string, string>;

function toDraft(values: Record<string, number>): Draft {
  return Object.fromEntries(
    Object.entries(values).map(([k, v]) => [k, String(v)]),
  );
}
function toNumbers(draft: Draft): Record<string, number> {
  return Object.fromEntries(
    Object.entries(draft).map(([k, v]) => [k, Number(v) || 0]),
  );
}
function sum(draft: Draft): number {
  return (
    Math.round(
      Object.values(toNumbers(draft)).reduce((s, v) => s + v, 0) * 100,
    ) / 100
  );
}

export function NineBoxConfigModal({
  open,
  onClose,
  config,
}: NineBoxConfigModalProps) {
  // Estado inicial vem da configuração em vigor; o modal é montado de novo
  // (key = versão) sempre que ela muda.
  const [performance, setPerformance] = useState<Draft>(
    toDraft(config.percent.performance),
  );
  const [potential, setPotential] = useState<Draft>(
    toDraft(config.percent.potential),
  );
  const [mid, setMid] = useState(String(config.thresholds.mid));
  const [high, setHigh] = useState(String(config.thresholds.high));
  const [note, setNote] = useState('');

  const save = useUpdateNineBoxConfig(onClose);

  const perfSum = sum(performance);
  const potSum = sum(potential);
  const midN = Number(mid);
  const highN = Number(high);
  const thresholdsOk = midN > 0 && midN < highN && highN <= 100;
  const valid = perfSum === 100 && potSum === 100 && thresholdsOk;

  const submit = () =>
    save.mutate({
      performanceWeights: toNumbers(performance),
      potentialWeights: toNumbers(potential),
      thresholdMid: midN,
      thresholdHigh: highN,
      note: note.trim() || undefined,
    });

  return (
    <Modal open={open} onOpenChange={(o) => !o && onClose()}>
      <ModalContent
        navyHeader
        title="Configurar Matriz 9 Box"
        description={`Versão em vigor: ${config.version === 0 ? 'predefinida' : config.version}. Ao guardar cria-se uma nova versão e a matriz é recalculada.`}
        className="max-w-2xl"
      >
        <div className="flex max-h-[70vh] flex-col gap-5 overflow-y-auto pr-1 font-body">
          <WeightGroup
            title="Pesos da Performance"
            fields={PERFORMANCE_FIELDS}
            draft={performance}
            total={perfSum}
            onChange={(k, v) => setPerformance((d) => ({ ...d, [k]: v }))}
          />
          <WeightGroup
            title="Pesos do Potencial"
            fields={POTENTIAL_FIELDS}
            draft={potential}
            total={potSum}
            onChange={(k, v) => setPotential((d) => ({ ...d, [k]: v }))}
          />

          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-2 text-sm font-semibold text-ink">
              Limites de classificação (0 a 100)
            </legend>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-xs text-ink-muted">
                Médio a partir de
                <Input
                  type="number"
                  min={1}
                  max={99}
                  value={mid}
                  invalid={!thresholdsOk}
                  onChange={(e) => setMid(e.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-ink-muted">
                Alto a partir de
                <Input
                  type="number"
                  min={2}
                  max={100}
                  value={high}
                  invalid={!thresholdsOk}
                  onChange={(e) => setHigh(e.target.value)}
                />
              </label>
            </div>
            <p className="m-0 mt-1 text-xs text-ink-muted">
              Baixo: 0 a {Number.isFinite(midN) ? midN - 1 : '–'} · Médio: {mid}{' '}
              a {Number.isFinite(highN) ? highN - 1 : '–'} · Alto: {high} a 100
            </p>
          </fieldset>

          <label className="flex flex-col gap-1 text-xs text-ink-muted">
            Motivo da alteração (opcional)
            <Input
              type="text"
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>

          <div className="flex justify-end gap-2">
            <Button intent="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button disabled={!valid} loading={save.isPending} onClick={submit}>
              Guardar nova versão
            </Button>
          </div>
        </div>
      </ModalContent>
    </Modal>
  );
}

interface WeightGroupProps {
  title: string;
  fields: { key: string; label: string }[];
  draft: Draft;
  total: number;
  onChange: (key: string, value: string) => void;
}

function WeightGroup({
  title,
  fields,
  draft,
  total,
  onChange,
}: WeightGroupProps) {
  const ok = total === 100;
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="mb-2 flex w-full items-center justify-between text-sm font-semibold text-ink">
        <span>{title}</span>
        <span className={ok ? 'text-success-ink' : 'text-danger-ink'}>
          Total {total}% {ok ? '' : '— tem de somar 100%'}
        </span>
      </legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {fields.map((f) => (
          <label
            key={f.key}
            className="flex flex-col gap-1 text-xs text-ink-muted"
          >
            {f.label} (%)
            <Input
              type="number"
              min={0}
              max={100}
              value={draft[f.key] ?? ''}
              invalid={!ok}
              onChange={(e) => onChange(f.key, e.target.value)}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
