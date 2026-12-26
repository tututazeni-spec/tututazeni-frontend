// components/compliance/shared.tsx
// Peças partilhadas pelos separadores do módulo Conformidade: modal de formulário,
// pílula de estado, linha de erro e cabeçalhos de secção. Sem lógica de negócio.

'use client';

import type { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { resolveBadge, type StatusBadgeMap } from '@/lib/statusBadge';
import { Button } from '@/components/ui/Button';
import { Modal, ModalContent } from '@/components/ui/Modal';
import {
  ModalSteps,
  StepFooter,
  type Stepper,
} from '@/components/ui/Stepper';

/** Pílula de estado a partir de um mapa label+cor (com fallback seguro). */
export function StatusPill<S extends string>({
  map,
  value,
}: {
  map: StatusBadgeMap<S>;
  value: S;
}) {
  const b = resolveBadge(map, value);
  return (
    <span
      className={`inline-flex rounded-pill px-2.5 py-0.5 text-xs font-semibold ${b.cls}`}
    >
      {b.label}
    </span>
  );
}

export function ErrorNote({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink"
    >
      <AlertCircle size={16} strokeWidth={1.75} className="shrink-0" />
      {message}
    </div>
  );
}

export interface FormModalProps {
  title: string;
  description?: string;
  onClose: () => void;
  onSubmit: () => void;
  pending?: boolean;
  error?: string;
  submitLabel?: string;
  /** Sem botão de guardar (modais só de leitura). */
  readOnly?: boolean;
  /** Botão de guardar visível mas inactivo (ex.: falta marcar «li e compreendi»). */
  submitDisabled?: boolean;
  wide?: boolean;
  /** Formulário por etapas: os filhos são `StepPanel` deste stepper. */
  stepper?: Stepper;
  children: ReactNode;
}

/** Modal de formulário: título, corpo, erro e botões Cancelar/Guardar. */
export function FormModal({
  title,
  description,
  onClose,
  onSubmit,
  pending,
  error = '',
  submitLabel = 'Guardar',
  readOnly,
  submitDisabled,
  wide,
  stepper,
  children,
}: FormModalProps) {
  const submit = () => {
    if (!readOnly) onSubmit();
  };
  const submitButton = !readOnly && (
    <Button type="submit" loading={pending} disabled={submitDisabled}>
      {pending ? 'A guardar…' : submitLabel}
    </Button>
  );
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={title}
        description={description}
        className={`max-h-[90vh] overflow-y-auto ${wide ? 'max-w-3xl' : 'max-w-2xl'}`}
      >
        {stepper && <ModalSteps stepper={stepper} />}
        <form
          className="mt-5 space-y-4"
          onSubmit={
            stepper
              ? stepper.onSubmit(submit)
              : (e) => {
                  e.preventDefault();
                  submit();
                }
          }
        >
          <ErrorNote message={error} />
          {children}
          {stepper ? (
            <StepFooter
              stepper={stepper}
              onCancel={onClose}
              cancelLabel={readOnly ? 'Fechar' : 'Cancelar'}
            >
              {submitButton}
            </StepFooter>
          ) : (
            <div className="flex justify-end gap-2 pt-2">
              <Button intent="ghost" type="button" onClick={onClose}>
                {readOnly ? 'Fechar' : 'Cancelar'}
              </Button>
              {submitButton}
            </div>
          )}
        </form>
      </ModalContent>
    </Modal>
  );
}

/** Cabeçalho de secção dentro de um separador. */
export function SectionTitle({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-base font-bold text-ink">{title}</h2>
        {hint && <p className="font-body text-xs text-ink-muted">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

/** Texto com quebras de linha preservadas (políticas, resumos). Nunca interpreta HTML. */
export function PlainText({ text }: { text: string }) {
  return (
    <p className="whitespace-pre-wrap font-body text-sm leading-relaxed text-ink">
      {text}
    </p>
  );
}

/** «a/b»: converte '' em undefined e números inválidos em undefined. */
export const optStr = (v: string): string | undefined => v.trim() || undefined;
export const optNum = (v: string): number | undefined => {
  const n = Number(v);
  return v.trim() !== '' && Number.isFinite(n) ? n : undefined;
};
export const dayToIso = (v: string): string | undefined =>
  v ? new Date(`${v}T12:00:00`).toISOString() : undefined;
