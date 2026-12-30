// components/recruitment/RequisitionFormModal.tsx
// Modal "Nova requisição" / "Editar requisição" (spec 2.1). Espelha CreateRequisitionDto
// em src/recruitment/requisitions/requisitions.dto.ts. A page só monta o modal quando aberto.

'use client';

import { platformCurrency } from '@/lib/format';
import { useState } from 'react';
import { useDepartmentOptions } from '@/components/onboarding/planData';
import {
  useSaveRequisition,
  type RequisitionInput,
} from '@/hooks/useRecruitment';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { NumberedStepper } from '@/components/ui/NumberedStepper';
import { Textarea } from '@/components/ui/Textarea';
import { ListField } from '@/components/users/createUser/fields';
import { EmployeePicker } from './EmployeePicker';
import { MoneyInput, toDigits } from './MoneyInput';
import { TagListField } from './TagListField';
import {
  DESIRED_SKILL_OPTIONS,
  REQUISITION_COST_CENTER_OPTIONS,
} from './vacancyOptions';
import {
  CONTRACT_LABEL,
  PRIORITY_LABEL,
  REASON_LABEL,
  WORK_MODE_LABEL,
} from './constants';
import type { Requisition } from './types';

export interface RequisitionFormModalProps {
  requisition?: Requisition;
  onClose: () => void;
}

const STEPS = ['Posição', 'Condições', 'Perfil e justificação'] as const;

const num = (v: string): number | undefined => {
  const n = Number(v);
  return v.trim() !== '' && Number.isFinite(n) ? n : undefined;
};
const str = (v: string): string | undefined => v.trim() || undefined;

export function RequisitionFormModal({
  requisition: r,
  onClose,
}: RequisitionFormModalProps) {
  const notify = useToast();
  const { options: departments } = useDepartmentOptions();
  const { data: me } = useCurrentUser();
  const [desiredSkills, setDesiredSkills] = useState<string[]>(
    r?.desiredSkills ?? [],
  );
  const [title, setTitle] = useState(r?.title ?? '');
  const [departmentId, setDepartmentId] = useState(
    r?.departmentId ? String(r.departmentId) : '',
  );
  const [costCenter, setCostCenter] = useState(r?.costCenter ?? '');
  const [location, setLocation] = useState(r?.location ?? '');
  const [reason, setReason] = useState<string>(r?.reason ?? 'NEW_POSITION');
  const [replacedId, setReplacedId] = useState<number | undefined>(
    r?.replacedEmployeeId ?? undefined,
  );
  const [headcount, setHeadcount] = useState(String(r?.headcount ?? 1));
  const [contractType, setContractType] = useState<string>(
    r?.contractType ?? '',
  );
  const [workMode, setWorkMode] = useState<string>(r?.workMode ?? '');
  const [salaryMin, setSalaryMin] = useState(toDigits(r?.salaryMin));
  const [salaryMax, setSalaryMax] = useState(toDigits(r?.salaryMax));
  const [budget, setBudget] = useState(toDigits(r?.approvedBudget));
  const [deadline, setDeadline] = useState(r?.deadline?.slice(0, 10) ?? '');
  const [priority, setPriority] = useState<string>(r?.priority ?? 'MEDIUM');
  const [justification, setJustification] = useState(r?.justification ?? '');
  const [error, setError] = useState('');
  const [step, setStep] = useState(0);

  const save = useSaveRequisition(r?.id);

  const validateStep = (s: number): string => {
    if (s === 0) {
      if (!title.trim()) return 'Indique o título da requisição.';
      if (reason === 'REPLACEMENT' && replacedId === undefined) {
        return 'Indique o colaborador a substituir.';
      }
    }
    if (s === 1) {
      const min = num(salaryMin);
      const max = num(salaryMax);
      if (min !== undefined && max !== undefined && min > max) {
        return 'A faixa salarial mínima não pode exceder a máxima.';
      }
    }
    return '';
  };

  /** Avançar valida a etapa atual; recuar é sempre livre. */
  const goTo = (target: number) => {
    if (target > step) {
      const problem = validateStep(step);
      if (problem) return setError(problem);
    }
    setError('');
    setStep(target);
  };

  const submit = () => {
    setError('');
    for (let s = 0; s < STEPS.length; s++) {
      const problem = validateStep(s);
      if (problem) {
        setStep(s);
        return setError(problem);
      }
    }
    const body: RequisitionInput = {
      title: title.trim(),
      departmentId: num(departmentId),
      costCenter: str(costCenter),
      location: str(location),
      reason,
      replacedEmployeeId: reason === 'REPLACEMENT' ? replacedId : undefined,
      headcount: num(headcount) ?? 1,
      contractType: str(contractType),
      workMode: str(workMode),
      salaryMin: num(salaryMin),
      salaryMax: num(salaryMax),
      approvedBudget: num(budget),
      deadline: str(deadline),
      priority,
      justification: str(justification),
      desiredSkills: desiredSkills.length ? desiredSkills : undefined,
    };
    save.mutate(body, {
      onSuccess: () => {
        notify({
          title: r ? 'Requisição atualizada' : 'Requisição criada em rascunho',
          intent: 'success',
        });
        onClose();
      },
      onError: (e) =>
        setError(e.message || 'Não foi possível guardar a requisição.'),
    });
  };

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={r ? `Editar requisição ${r.code}` : 'Nova requisição de vaga'}
        description="Depois de guardar, submeta a requisição para iniciar a aprovação."
        className="max-h-[90vh] max-w-2xl overflow-y-auto"
      >
        <NumberedStepper
          ariaLabel="Etapas da requisição"
          steps={STEPS}
          current={step}
          onSelect={goTo}
        />

        <div className="mt-5 space-y-4">
          {error && (
            <AlertCard
              variant="danger"
              title="Não foi possível continuar"
              message={error}
            />
          )}

          {step === 0 && (
            <>
              <FormField label="Título da posição *" htmlFor="rq-title">
                <Input
                  id="rq-title"
                  variant="underline"
                  value={title}
                  maxLength={200}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Gestor solicitante"
                  htmlFor="rq-requester"
                  hint="É quem cria a requisição."
                >
                  <Input
                    id="rq-requester"
                    variant="underline"
                    readOnly
                    disabled
                    value={
                      !r || r.requesterId === me?.id
                        ? (me?.fullName ?? '')
                        : 'Outro solicitante'
                    }
                  />
                </FormField>
                <FormField label="Departamento solicitante" htmlFor="rq-dept">
                  <NativeSelect
                    id="rq-dept"
                    variant="underline"
                    className="w-full"
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                  >
                    <option value="">— Selecionar —</option>
                    {departments.map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label}
                      </option>
                    ))}
                  </NativeSelect>
                </FormField>
                <ListField
                  id="rq-cc"
                  variant="underline"
                  label="Centro de custos"
                  value={costCenter}
                  onChange={setCostCenter}
                  options={REQUISITION_COST_CENTER_OPTIONS}
                  custom
                />
                <FormField label="Localização" htmlFor="rq-loc">
                  <Input
                    id="rq-loc"
                    variant="underline"
                    value={location}
                    maxLength={200}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </FormField>
                <FormField label="Motivo da contratação *" htmlFor="rq-reason">
                  <NativeSelect
                    id="rq-reason"
                    variant="underline"
                    className="w-full"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  >
                    {Object.entries(REASON_LABEL).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </NativeSelect>
                </FormField>
              </div>

              {reason === 'REPLACEMENT' && (
                <FormField
                  label="Colaborador substituído *"
                  htmlFor="rq-replaced"
                >
                  <EmployeePicker
                    id="rq-replaced"
                    variant="underline"
                    value={replacedId}
                    onChange={setReplacedId}
                  />
                </FormField>
              )}
            </>
          )}

          {step === 1 && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <FormField label="Número de colaboradores" htmlFor="rq-hc">
                  <Input
                    id="rq-hc"
                    variant="underline"
                    type="number"
                    min={1}
                    max={500}
                    value={headcount}
                    onChange={(e) => setHeadcount(e.target.value)}
                  />
                </FormField>
                <FormField label="Tipo de contratação" htmlFor="rq-contract">
                  <NativeSelect
                    id="rq-contract"
                    variant="underline"
                    className="w-full"
                    value={contractType}
                    onChange={(e) => setContractType(e.target.value)}
                  >
                    <option value="">— Selecionar —</option>
                    {Object.entries(CONTRACT_LABEL).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </NativeSelect>
                </FormField>
                <FormField label="Modalidade" htmlFor="rq-mode">
                  <NativeSelect
                    id="rq-mode"
                    variant="underline"
                    className="w-full"
                    value={workMode}
                    onChange={(e) => setWorkMode(e.target.value)}
                  >
                    <option value="">— Selecionar —</option>
                    {Object.entries(WORK_MODE_LABEL).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </NativeSelect>
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <FormField
                  label={`Faixa salarial prevista — mínimo (${platformCurrency()})`}
                  htmlFor="rq-smin"
                >
                  <MoneyInput
                    id="rq-smin"
                    variant="underline"
                    value={salaryMin}
                    onChange={setSalaryMin}
                  />
                </FormField>
                <FormField
                  label={`Faixa salarial prevista — máximo (${platformCurrency()})`}
                  htmlFor="rq-smax"
                >
                  <MoneyInput
                    id="rq-smax"
                    variant="underline"
                    value={salaryMax}
                    onChange={setSalaryMax}
                  />
                </FormField>
                <FormField
                  label={`Orçamento estimado (${platformCurrency()})`}
                  htmlFor="rq-budget"
                >
                  <MoneyInput
                    id="rq-budget"
                    variant="underline"
                    value={budget}
                    onChange={setBudget}
                  />
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Data prevista de contratação"
                  htmlFor="rq-deadline"
                >
                  <Input
                    id="rq-deadline"
                    variant="underline"
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                  />
                </FormField>
                <FormField label="Prioridade" htmlFor="rq-priority">
                  <NativeSelect
                    id="rq-priority"
                    variant="underline"
                    className="w-full"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                  >
                    {Object.entries(PRIORITY_LABEL).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </NativeSelect>
                </FormField>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <TagListField
                id="rq-skills"
                variant="underline"
                label="Competências pretendidas"
                hint="Perfil profissional desejado; a vaga herda esta lista."
                options={DESIRED_SKILL_OPTIONS}
                value={desiredSkills}
                onChange={setDesiredSkills}
              />

              <FormField
                label="Justificação"
                htmlFor="rq-just"
                hint="Obrigatória para submeter a requisição."
              >
                <Textarea
                  id="rq-just"
                  variant="underline"
                  rows={4}
                  maxLength={5000}
                  className="w-full"
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                />
              </FormField>
            </>
          )}

          <div className="flex justify-between gap-2 pt-2">
            <Button intent="ghost" type="button" onClick={onClose}>
              Cancelar
            </Button>
            <div className="flex gap-2">
              {step > 0 && (
                <Button
                  intent="ghost"
                  type="button"
                  onClick={() => goTo(step - 1)}
                >
                  ← Anterior
                </Button>
              )}
              {step < STEPS.length - 1 ? (
                <Button type="button" onClick={() => goTo(step + 1)}>
                  Seguinte →
                </Button>
              ) : (
                <Button
                  type="button"
                  disabled={save.isPending}
                  onClick={submit}
                >
                  {save.isPending ? 'A guardar…' : 'Guardar'}
                </Button>
              )}
            </div>
          </div>
        </div>
      </ModalContent>
    </Modal>
  );
}
