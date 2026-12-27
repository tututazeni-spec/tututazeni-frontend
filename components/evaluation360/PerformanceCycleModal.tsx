// components/evaluation360/PerformanceCycleModal.tsx
// Criar ciclo de desempenho (POST /evaluation360/performance-cycles) — só
// RH/ADMIN. O ciclo nasce activo; depois geram-se as avaliações pendentes
// da equipa a partir da aba "Desempenho".

'use client';

import { useState } from 'react';
import { useApiMutation } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select, type SelectItemOption } from '@/components/ui/Select';
import { useToast } from '@/providers/ToastProvider';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

const TYPE_ITEMS: SelectItemOption[] = [
  { value: 'QUARTERLY', label: 'Trimestral' },
  { value: 'SEMESTER', label: 'Semestral' },
  { value: 'ANNUAL', label: 'Anual' },
  { value: 'AD_HOC', label: 'Pontual' },
];

export interface PerformanceCycleModalProps {
  onClose: () => void;
  /** Chamado com o id do ciclo criado. */
  onCreated?: (cycleId: number) => void;
}

const PERFORMANCE_CYCLE_MODAL_STEPS = ['Ciclo', 'Datas e escala'] as const;

export function PerformanceCycleModal({
  onClose,
  onCreated,
}: PerformanceCycleModalProps) {
  const notify = useToast();
  const [name, setName] = useState('');
  const [type, setType] = useState('ANNUAL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [scale, setScale] = useState('5');
  const [error, setError] = useState('');

  const create = useApiMutation(
    (body: Record<string, unknown>) =>
      apiClient.post<{ id: number }>('/evaluation360/performance-cycles', body),
    {
      invalidateKeys: [queryKeys.evaluation360.performanceCycles()],
      onSuccess: (c) => {
        notify({ title: 'Ciclo de desempenho criado', intent: 'success' });
        onCreated?.(c.id);
        onClose();
      },
      onError: (e) =>
        setError(e.message || 'Não foi possível criar o ciclo. Tenta de novo.'),
    },
  );

  const scaleNum = Number(scale);
  const scaleInvalid =
    !Number.isInteger(scaleNum) || scaleNum < 3 || scaleNum > 10;
  const datesInvalid = !!startDate && !!endDate && startDate >= endDate;
  const incomplete = !name.trim() || !startDate || !endDate;

  const handleSubmit = () => {
    if (create.isPending) return;
    setError('');
    if (incomplete) {
      setError('Preenche o nome e as datas de início e de fim.');
      return;
    }
    if (datesInvalid) {
      setError('A data de fim tem de ser posterior à de início.');
      return;
    }
    if (scaleInvalid) {
      setError('A escala da nota tem de ser um número inteiro entre 3 e 10.');
      return;
    }
    create.mutate({
      name: name.trim(),
      type,
      startDate,
      endDate,
      scoreScale: scaleNum,
    });
  };

  const validateStep = (s: number): string => {
    if (s === 0 && !name.trim()) return 'Indique o nome do ciclo.';
    return '';
  };
  const stepper = useStepper(PERFORMANCE_CYCLE_MODAL_STEPS, validateStep);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent title="Novo ciclo de desempenho" className="max-w-lg">
        <ModalSteps stepper={stepper} />
        <div className="mt-4 space-y-4">
          {error && (
            <AlertCard
              variant="danger"
              compact
              title="Não foi possível criar o ciclo"
              message={error}
            />
          )}
          <StepPanel stepper={stepper} index={0}>
            <FormField label="Nome do ciclo" htmlFor="pc-name">
              <Input
                id="pc-name"
                maxLength={150}
                placeholder="Ex.: Desempenho 2027"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </FormField>
            <FormField label="Tipo" htmlFor="pc-type">
              <Select
                variant="underline"
                items={TYPE_ITEMS}
                value={type}
                onValueChange={setType}
              />
            </FormField>
          </StepPanel>
          <StepPanel stepper={stepper} index={1}>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Início" htmlFor="pc-start">
                <Input
                  id="pc-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </FormField>
              <FormField label="Fim" htmlFor="pc-end">
                <Input
                  id="pc-end"
                  type="date"
                  min={startDate || undefined}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </FormField>
            </div>
            <FormField
              label="Escala da nota"
              htmlFor="pc-scale"
              hint="A nota do gestor vai de 0 até este valor (3 a 10, omissão 5)."
            >
              <Input
                id="pc-scale"
                type="number"
                min={3}
                max={10}
                step={1}
                value={scale}
                onChange={(e) => setScale(e.target.value)}
              />
            </FormField>
          </StepPanel>
        </div>
        <StepFooter stepper={stepper} onCancel={onClose}>
          <Button
            onClick={handleSubmit}
            loading={create.isPending}
            disabled={incomplete || datesInvalid || scaleInvalid}
          >
            Criar ciclo
          </Button>
        </StepFooter>
      </ModalContent>
    </Modal>
  );
}
