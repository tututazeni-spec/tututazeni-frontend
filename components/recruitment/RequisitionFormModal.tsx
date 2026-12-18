// components/recruitment/RequisitionFormModal.tsx
// Modal "Nova requisição" / "Editar requisição" (spec 2.1). Espelha CreateRequisitionDto
// em src/recruitment/requisitions/requisitions.dto.ts. A page só monta o modal quando aberto.

'use client';

import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useDepartmentOptions } from '@/components/onboarding/planData';
import {
  useSaveRequisition,
  type RequisitionInput,
} from '@/hooks/useRecruitment';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import { EmployeePicker } from './EmployeePicker';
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
  const [salaryMin, setSalaryMin] = useState(r?.salaryMin ?? '');
  const [salaryMax, setSalaryMax] = useState(r?.salaryMax ?? '');
  const [budget, setBudget] = useState(r?.approvedBudget ?? '');
  const [deadline, setDeadline] = useState(r?.deadline?.slice(0, 10) ?? '');
  const [priority, setPriority] = useState<string>(r?.priority ?? 'MEDIUM');
  const [justification, setJustification] = useState(r?.justification ?? '');
  const [error, setError] = useState('');

  const save = useSaveRequisition(r?.id);

  const submit = () => {
    setError('');
    if (!title.trim()) return setError('Indique o título da requisição.');
    if (reason === 'REPLACEMENT' && replacedId === undefined) {
      return setError('Indique o colaborador a substituir.');
    }
    const min = num(salaryMin);
    const max = num(salaryMax);
    if (min !== undefined && max !== undefined && min > max) {
      return setError('A faixa salarial mínima não pode exceder a máxima.');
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
      salaryMin: min,
      salaryMax: max,
      approvedBudget: num(budget),
      deadline: str(deadline),
      priority,
      justification: str(justification),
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
        <div className="mt-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink"
            >
              <AlertCircle size={16} strokeWidth={1.75} />
              {error}
            </div>
          )}

          <FormField label="Título da vaga *" htmlFor="rq-title">
            <Input
              id="rq-title"
              value={title}
              maxLength={200}
              onChange={(e) => setTitle(e.target.value)}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Departamento" htmlFor="rq-dept">
              <NativeSelect
                id="rq-dept"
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
            <FormField label="Centro de custo" htmlFor="rq-cc">
              <Input
                id="rq-cc"
                value={costCenter}
                maxLength={100}
                onChange={(e) => setCostCenter(e.target.value)}
              />
            </FormField>
            <FormField label="Localização" htmlFor="rq-loc">
              <Input
                id="rq-loc"
                value={location}
                maxLength={200}
                onChange={(e) => setLocation(e.target.value)}
              />
            </FormField>
            <FormField label="Motivo *" htmlFor="rq-reason">
              <NativeSelect
                id="rq-reason"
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
            <FormField label="Colaborador substituído *" htmlFor="rq-replaced">
              <EmployeePicker
                id="rq-replaced"
                value={replacedId}
                onChange={setReplacedId}
              />
            </FormField>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Nº de vagas" htmlFor="rq-hc">
              <Input
                id="rq-hc"
                type="number"
                min={1}
                max={500}
                value={headcount}
                onChange={(e) => setHeadcount(e.target.value)}
              />
            </FormField>
            <FormField label="Tipo de contrato" htmlFor="rq-contract">
              <NativeSelect
                id="rq-contract"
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
            <FormField label="Regime" htmlFor="rq-mode">
              <NativeSelect
                id="rq-mode"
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
            <FormField label="Salário mínimo (Kz)" htmlFor="rq-smin">
              <Input
                id="rq-smin"
                type="number"
                min={0}
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
              />
            </FormField>
            <FormField label="Salário máximo (Kz)" htmlFor="rq-smax">
              <Input
                id="rq-smax"
                type="number"
                min={0}
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
              />
            </FormField>
            <FormField label="Orçamento aprovado (Kz)" htmlFor="rq-budget">
              <Input
                id="rq-budget"
                type="number"
                min={0}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Data limite" htmlFor="rq-deadline">
              <Input
                id="rq-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </FormField>
            <FormField label="Prioridade" htmlFor="rq-priority">
              <NativeSelect
                id="rq-priority"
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

          <FormField
            label="Justificação"
            htmlFor="rq-just"
            hint="Obrigatória para submeter a requisição."
          >
            <Textarea
              id="rq-just"
              rows={4}
              maxLength={5000}
              className="w-full"
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button intent="ghost" type="button" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="button" disabled={save.isPending} onClick={submit}>
              {save.isPending ? 'A guardar…' : 'Guardar'}
            </Button>
          </div>
        </div>
      </ModalContent>
    </Modal>
  );
}
