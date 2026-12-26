// components/ui/Stepper.tsx
// Modais de formulário por etapas (regra 18 do CLAUDE.md):
//   const stepper = useStepper(STEPS, validateStep?);
//   <ModalSteps stepper={stepper} />
//   <StepPanel stepper={stepper} index={0}>…campos…</StepPanel>
//   <StepFooter stepper={stepper} onCancel={onClose}>…botão final…</StepFooter>
// Os painéis escondem-se sem desmontar, para não se perder o que foi escrito.

'use client';

import { Fragment, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { NumberedStepper } from '@/components/ui/NumberedStepper';

export interface Stepper {
  steps: readonly string[];
  step: number;
  isLast: boolean;
  /** Problema que impediu avançar (vazio quando não há). */
  error: string;
  goTo: (target: number) => void;
  next: () => void;
  back: () => void;
  reset: () => void;
  /** `onSubmit` de um <form>: Enter antes da última etapa só avança. */
  onSubmit: (submit: () => void) => (e: FormEvent) => void;
}

/** Valida os atributos nativos (required, min, type…) dos campos da etapa. */
function nativeFieldsValid(index: number): boolean {
  // O último no DOM é o do modal que está por cima.
  const panels = document.querySelectorAll(`[data-step-panel="${index}"]`);
  const panel = panels[panels.length - 1];
  if (!panel) return true;
  const fields = panel.querySelectorAll<
    HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  >('input, select, textarea');
  return Array.from(fields).every((field) => field.reportValidity());
}

export function useStepper(
  steps: readonly string[],
  /** Devolve a mensagem de erro da etapa, ou '' se estiver válida. */
  validate?: (step: number) => string,
): Stepper {
  const [current, setCurrent] = useState(0);
  const [error, setError] = useState('');
  const step = Math.min(current, steps.length - 1);

  // Avançar valida todas as etapas pelo caminho; recuar é sempre livre.
  const goTo = (target: number) => {
    for (let s = step; s < target; s++) {
      const problem = validate?.(s) ?? '';
      if (problem || !nativeFieldsValid(s)) {
        setCurrent(s);
        setError(problem);
        return;
      }
    }
    setError('');
    setCurrent(Math.max(0, Math.min(target, steps.length - 1)));
  };

  const isLast = step === steps.length - 1;

  return {
    steps,
    step,
    isLast,
    error,
    goTo,
    next: () => goTo(step + 1),
    back: () => goTo(step - 1),
    reset: () => {
      setError('');
      setCurrent(0);
    },
    onSubmit: (submit) => (e) => {
      e.preventDefault();
      if (isLast) submit();
      else goTo(step + 1);
    },
  };
}

export function ModalSteps({
  stepper,
  ariaLabel = 'Etapas do formulário',
}: {
  stepper: Stepper;
  ariaLabel?: string;
}) {
  return (
    <>
      <NumberedStepper
        ariaLabel={ariaLabel}
        steps={stepper.steps}
        current={stepper.step}
        onSelect={stepper.goTo}
      />
      {stepper.error && (
        <div className="mt-4">
          <AlertCard
            variant="danger"
            title="Não foi possível continuar"
            message={stepper.error}
          />
        </div>
      )}
    </>
  );
}

export function StepPanel({
  stepper,
  index,
  children,
}: {
  stepper: Stepper;
  index: number;
  children: ReactNode;
}) {
  return (
    <div
      data-step-panel={index}
      hidden={stepper.step !== index}
      className="space-y-4"
    >
      {children}
    </div>
  );
}

export function StepFooter({
  stepper,
  onCancel,
  cancelLabel = 'Cancelar',
  submitAlways,
  children,
}: {
  stepper: Stepper;
  onCancel: () => void;
  cancelLabel?: string;
  /** Na edição: guardar sem ter de percorrer as etapas todas. */
  submitAlways?: boolean;
  /** Botão(ões) de conclusão, visíveis na última etapa. */
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap justify-between gap-2 pt-2">
      <Button intent="ghost" type="button" onClick={onCancel}>
        {cancelLabel}
      </Button>
      <div className="flex flex-wrap justify-end gap-2">
        {stepper.step > 0 && (
          <Button
            key="back"
            intent="ghost"
            type="button"
            onClick={stepper.back}
          >
            ← Anterior
          </Button>
        )}
        {/* Chaves distintas: o React não pode reaproveitar o botão «Seguinte»
            como «submit», senão o mesmo clique guardava o formulário. */}
        {!stepper.isLast && (
          <Button
            key="next"
            type="button"
            intent={submitAlways ? 'secondary' : undefined}
            onClick={stepper.next}
          >
            Seguinte →
          </Button>
        )}
        {(stepper.isLast || submitAlways) && (
          <Fragment key="final">{children}</Fragment>
        )}
      </div>
    </div>
  );
}
