// components/career/CareerPathDetailModal.tsx
// Modal de detalhe de um Percurso de Carreira — abre ao clicar no cartão
// em "Percursos de Carreira". Mostra todos os dados do percurso e dos
// seus cargos (níveis); RH/Admin editam e guardam (PUT /career/paths/:id
// + PUT /career/paths/:id/steps). Os restantes perfis vêem só leitura.

'use client';

import { useState } from 'react';
import { AlertCircle, ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import { reportError } from '@/lib/errorReporting';
import { queryKeys } from '@/lib/queryKeys';
import { useFormValidation } from '@/hooks/useFormValidation';
import { required } from '@/lib/validation';
import { useToast } from '@/providers/ToastProvider';
import { Button, IconButton } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { CAREER_PATH_TYPE } from './constants';
import {
  useDepartmentOptions,
  useJobFamilyOptions,
  usePositionOptions,
} from './careerFormData';
import type { CareerPath } from './types';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

const TYPE_OPTIONS = Object.entries(CAREER_PATH_TYPE).map(([value, label]) => ({
  value,
  label,
}));

interface StepDraft {
  id?: number;
  positionId: string;
  isLateralMove: boolean;
  minMonthsRequired: string;
  minExperienceMonths: string;
  minPerformanceScore: string;
  certifications: string;
  // Mantidos tal como vieram do servidor — o modal não os edita.
  requiredCourseIds: number[];
  requiredCompetencyIds: number[];
}

const num = (v: number | null | undefined) => (v == null ? '' : String(v));

function toDrafts(path: CareerPath): StepDraft[] {
  return [...(path.steps ?? [])]
    .sort((a, b) => a.order - b.order)
    .map((s) => ({
      id: s.id,
      positionId: num(s.positionId),
      isLateralMove: s.isLateralMove ?? false,
      minMonthsRequired: num(s.minMonthsRequired),
      minExperienceMonths: num(s.minExperienceMonths),
      minPerformanceScore: num(s.minPerformanceScore),
      certifications: (s.certifications ?? []).join(', '),
      requiredCourseIds: s.requiredCourseIds ?? [],
      requiredCompetencyIds: s.requiredCompetencyIds ?? [],
    }));
}

export interface CareerPathDetailModalProps {
  path: CareerPath;
  canEdit: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const CAREER_PATH_DETAIL_MODAL_STEPS = ['Identificação', 'Níveis'] as const;

export function CareerPathDetailModal({
  path,
  canEdit,
  onClose,
  onSuccess,
}: CareerPathDetailModalProps) {
  const qc = useQueryClient();
  const notify = useToast();
  const { options: departmentOptions } = useDepartmentOptions();
  const { options: jobFamilyOptions } = useJobFamilyOptions();
  const { options: positionOptions } = usePositionOptions();
  const [steps, setSteps] = useState<StepDraft[]>(() => toDrafts(path));
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const {
    values: form,
    setValues: setForm,
    errorMessage: validationError,
    handleSubmit: withValidation,
  } = useFormValidation(
    {
      name: path.name ?? '',
      code: path.code ?? '',
      type: (path.type ?? '') as string,
      description: path.description ?? '',
      departmentId: num(path.departmentId ?? path.department?.id),
      jobFamilyId: num(path.jobFamilyId ?? path.jobFamily?.id),
    },
    { name: [required()], type: [required()] },
  );
  const error = validationError || submitError;
  const readOnly = !canEdit;

  const updateStep = (idx: number, patch: Partial<StepDraft>) =>
    setSteps((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    );

  const moveStep = (idx: number, dir: -1 | 1) =>
    setSteps((prev) => {
      const j = idx + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[j]] = [next[j], next[idx]];
      return next;
    });

  const handleSubmit = withValidation(async () => {
    setSubmitError('');
    const valid = steps.filter((s) => s.positionId);
    setSubmitting(true);
    try {
      await apiClient.put(`/career/paths/${path.id}`, {
        name: form.name,
        code: form.code || undefined,
        type: form.type,
        description: form.description,
        departmentId: form.departmentId ? Number(form.departmentId) : undefined,
        jobFamilyId: form.jobFamilyId ? Number(form.jobFamilyId) : undefined,
      });
      await apiClient.put(`/career/paths/${path.id}/steps`, {
        steps: valid.map((s, i) => ({
          id: s.id,
          positionId: Number(s.positionId),
          order: i + 1,
          isLateralMove: s.isLateralMove,
          minMonthsRequired: s.minMonthsRequired
            ? Number(s.minMonthsRequired)
            : undefined,
          minExperienceMonths: s.minExperienceMonths
            ? Number(s.minExperienceMonths)
            : undefined,
          minPerformanceScore: s.minPerformanceScore
            ? Number(s.minPerformanceScore)
            : undefined,
          certifications: s.certifications
            .split(',')
            .map((c) => c.trim())
            .filter(Boolean),
          requiredCourseIds: s.requiredCourseIds,
          requiredCompetencyIds: s.requiredCompetencyIds,
        })),
      });
      await qc.invalidateQueries({ queryKey: queryKeys.career.paths() });
      notify({ title: 'Percurso de carreira actualizado', intent: 'success' });
      onSuccess();
      onClose();
    } catch (e) {
      reportError(e, { source: 'CareerPathDetailModal.handleSubmit' });
      setSubmitError(e instanceof Error ? e.message : String(e));
    } finally {
      setSubmitting(false);
    }
  });

  const stepper = useStepper(CAREER_PATH_DETAIL_MODAL_STEPS);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={canEdit ? 'Editar Percurso de Carreira' : 'Percurso de Carreira'}
        className="max-h-[90vh] max-w-xl overflow-y-auto"
      >
        <ModalSteps stepper={stepper} />
        <div className="mt-4 space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink">
              <AlertCircle size={16} strokeWidth={1.75} />
              {error}
            </div>
          )}

          <StepPanel stepper={stepper} index={0}>
            <FormField label="Nome *" htmlFor="pd-name">
              <Input
                id="pd-name"
                value={form.name}
                disabled={readOnly}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
                className="w-full"
              />
            </FormField>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="Código" htmlFor="pd-code">
                <Input
                  id="pd-code"
                  value={form.code}
                  disabled={readOnly}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, code: e.target.value }))
                  }
                  className="w-full"
                />
              </FormField>
              <FormField label="Tipo *" htmlFor="pd-type">
                <Select
                  items={TYPE_OPTIONS}
                  value={form.type}
                  disabled={readOnly}
                  onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}
                  placeholder="Seleccionar…"
                  className="w-full"
                />
              </FormField>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="Departamento" htmlFor="pd-department">
                <Select
                  items={departmentOptions}
                  value={form.departmentId}
                  disabled={readOnly}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, departmentId: v }))
                  }
                  placeholder="Seleccionar…"
                  className="w-full"
                />
              </FormField>
              <FormField label="Família profissional" htmlFor="pd-family">
                <Select
                  items={jobFamilyOptions}
                  value={form.jobFamilyId}
                  disabled={readOnly}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, jobFamilyId: v }))
                  }
                  placeholder="Seleccionar…"
                  className="w-full"
                />
              </FormField>
            </div>

            <FormField label="Descrição" htmlFor="pd-description">
              <Textarea
                id="pd-description"
                value={form.description}
                disabled={readOnly}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                rows={3}
                className="w-full resize-none"
              />
            </FormField>
          </StepPanel>
          <StepPanel stepper={stepper} index={1}>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="font-body text-sm font-semibold text-ink">
                  Cargos associados (níveis)
                </span>
                {canEdit && (
                  <Button
                    intent="secondary"
                    size="sm"
                    onClick={() =>
                      setSteps((prev) => [
                        ...prev,
                        {
                          positionId: '',
                          isLateralMove: false,
                          minMonthsRequired: '',
                          minExperienceMonths: '',
                          minPerformanceScore: '',
                          certifications: '',
                          requiredCourseIds: [],
                          requiredCompetencyIds: [],
                        },
                      ])
                    }
                  >
                    <Plus size={14} strokeWidth={1.75} /> Adicionar nível
                  </Button>
                )}
              </div>
              {steps.length === 0 && (
                <p className="font-body text-sm text-ink-muted">
                  Este percurso ainda não tem cargos associados.
                </p>
              )}
              <div className="space-y-3">
                {steps.map((s, idx) => (
                  <div
                    key={s.id ?? `new-${idx}`}
                    className="rounded-card border border-border p-3"
                  >
                    <div className="mb-2 flex items-center gap-2">
                      <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary font-body text-xs font-bold text-canvas">
                        {idx + 1}
                      </span>
                      <div className="flex-1">
                        <Select
                          items={positionOptions}
                          value={s.positionId}
                          disabled={readOnly}
                          onValueChange={(v) =>
                            updateStep(idx, { positionId: v })
                          }
                          placeholder="Cargo…"
                          className="w-full"
                        />
                      </div>
                      {canEdit && (
                        <>
                          <IconButton
                            icon={ArrowUp}
                            label="Subir nível"
                            intent="ghost"
                            size="xs"
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveStep(idx, -1)}
                          />
                          <IconButton
                            icon={ArrowDown}
                            label="Descer nível"
                            intent="ghost"
                            size="xs"
                            type="button"
                            disabled={idx === steps.length - 1}
                            onClick={() => moveStep(idx, 1)}
                          />
                          <IconButton
                            icon={Trash2}
                            label="Remover nível"
                            intent="ghostDanger"
                            size="xs"
                            type="button"
                            onClick={() =>
                              setSteps((prev) =>
                                prev.filter((_, i) => i !== idx),
                              )
                            }
                          />
                        </>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <Input
                        value={s.minMonthsRequired}
                        disabled={readOnly}
                        onChange={(e) =>
                          updateStep(idx, { minMonthsRequired: e.target.value })
                        }
                        placeholder="Meses mínimos"
                        type="number"
                        className="w-full text-xs"
                      />
                      <Input
                        value={s.minExperienceMonths}
                        disabled={readOnly}
                        onChange={(e) =>
                          updateStep(idx, {
                            minExperienceMonths: e.target.value,
                          })
                        }
                        placeholder="Experiência (meses)"
                        type="number"
                        className="w-full text-xs"
                      />
                      <Input
                        value={s.minPerformanceScore}
                        disabled={readOnly}
                        onChange={(e) =>
                          updateStep(idx, {
                            minPerformanceScore: e.target.value,
                          })
                        }
                        placeholder="Desempenho mín. (1-5)"
                        type="number"
                        min={1}
                        max={5}
                        step="0.1"
                        className="w-full text-xs"
                      />
                      <Input
                        value={s.certifications}
                        disabled={readOnly}
                        onChange={(e) =>
                          updateStep(idx, { certifications: e.target.value })
                        }
                        placeholder="Certificações (vírgulas)"
                        className="w-full text-xs"
                      />
                    </div>
                    <label className="mt-2 flex items-center gap-2 text-xs text-ink-muted">
                      <Checkbox
                        checked={s.isLateralMove}
                        disabled={readOnly}
                        onChange={(e) =>
                          updateStep(idx, { isLateralMove: e.target.checked })
                        }
                        size="sm"
                      />
                      Movimento lateral (não vertical)
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </StepPanel>
        </div>

        <StepFooter
          stepper={stepper}
          onCancel={onClose}
          cancelLabel={canEdit ? 'Cancelar' : 'Fechar'}
        >
          {canEdit && (
            <Button onClick={handleSubmit} loading={submitting}>
              Guardar alterações
            </Button>
          )}
        </StepFooter>
      </ModalContent>
    </Modal>
  );
}
