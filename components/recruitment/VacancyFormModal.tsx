// components/recruitment/VacancyFormModal.tsx
// Modal "Nova vaga" / "Editar vaga" (spec 2.2). Quando vem de uma requisição aprovada
// (`fromRequisition`) herda os dados dela; sem requisição só o RH/ADMIN pode criar
// (o backend recusa os restantes perfis).

'use client';

import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useSaveVacancy, type VacancyInput } from '@/hooks/useRecruitment';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import { CONTRACT_LABEL, VISIBILITY_LABEL, WORK_MODE_LABEL } from './constants';
import type { Requisition, Vacancy } from './types';

export interface VacancyFormModalProps {
  vacancy?: Vacancy;
  fromRequisition?: Requisition;
  onClose: () => void;
}

const num = (v: string): number | undefined => {
  const n = Number(v);
  return v.trim() !== '' && Number.isFinite(n) ? n : undefined;
};
const str = (v: string): string | undefined => v.trim() || undefined;
/** Uma entrada por linha → lista (vazia = omitida). */
const lines = (v: string): string[] | undefined => {
  const out = v
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  return out.length ? out : undefined;
};
const join = (v: string[] | null | undefined): string => (v ?? []).join('\n');

export function VacancyFormModal({
  vacancy: v,
  fromRequisition: req,
  onClose,
}: VacancyFormModalProps) {
  const notify = useToast();
  const [title, setTitle] = useState(v?.title ?? req?.title ?? '');
  const [description, setDescription] = useState(v?.description ?? '');
  const [mission, setMission] = useState(v?.mission ?? '');
  const [responsibilities, setResponsibilities] = useState(
    v?.responsibilities ?? '',
  );
  const [mandatory, setMandatory] = useState(join(v?.mandatoryRequirements));
  const [desirable, setDesirable] = useState(join(v?.desirableRequirements));
  const [technical, setTechnical] = useState(join(v?.technicalSkills));
  const [behavioral, setBehavioral] = useState(join(v?.behavioralSkills));
  const [languages, setLanguages] = useState(join(v?.languages));
  const [education, setEducation] = useState(v?.education ?? '');
  const [experience, setExperience] = useState(v?.experience ?? '');
  const [benefits, setBenefits] = useState(v?.benefits ?? '');
  const [salaryMin, setSalaryMin] = useState(
    v?.salaryMin ?? req?.salaryMin ?? '',
  );
  const [salaryMax, setSalaryMax] = useState(
    v?.salaryMax ?? req?.salaryMax ?? '',
  );
  const [salaryVisible, setSalaryVisible] = useState(v?.salaryVisible ?? false);
  const [location, setLocation] = useState(v?.location ?? req?.location ?? '');
  const [workMode, setWorkMode] = useState<string>(
    v?.workMode ?? req?.workMode ?? '',
  );
  const [contractType, setContractType] = useState<string>(
    v?.contractType ?? req?.contractType ?? '',
  );
  const [openingDate, setOpeningDate] = useState(
    v?.openingDate?.slice(0, 10) ?? '',
  );
  const [closingDate, setClosingDate] = useState(
    v?.closingDate?.slice(0, 10) ?? req?.deadline?.slice(0, 10) ?? '',
  );
  const [headcount, setHeadcount] = useState(
    String(v?.headcount ?? req?.headcount ?? 1),
  );
  const [visibility, setVisibility] = useState<string>(
    v?.visibility ?? 'EXTERNAL',
  );
  const [error, setError] = useState('');

  const save = useSaveVacancy(v?.id);

  const submit = () => {
    setError('');
    if (!title.trim()) return setError('Indique o título da vaga.');
    const min = num(salaryMin);
    const max = num(salaryMax);
    if (min !== undefined && max !== undefined && min > max) {
      return setError('A faixa salarial mínima não pode exceder a máxima.');
    }
    if (openingDate && closingDate && closingDate < openingDate) {
      return setError(
        'A data de encerramento não pode ser anterior à de abertura.',
      );
    }
    const body: VacancyInput = {
      requisitionId: v ? undefined : req?.id,
      title: title.trim(),
      description: str(description),
      mission: str(mission),
      responsibilities: str(responsibilities),
      mandatoryRequirements: lines(mandatory),
      desirableRequirements: lines(desirable),
      technicalSkills: lines(technical),
      behavioralSkills: lines(behavioral),
      languages: lines(languages),
      education: str(education),
      experience: str(experience),
      benefits: str(benefits),
      salaryMin: min,
      salaryMax: max,
      salaryVisible,
      location: str(location),
      workMode: str(workMode),
      contractType: str(contractType),
      openingDate: str(openingDate),
      closingDate: str(closingDate),
      headcount: num(headcount) ?? 1,
      visibility,
    };
    save.mutate(body, {
      onSuccess: () => {
        notify({
          title: v ? 'Vaga atualizada' : 'Vaga criada em rascunho',
          intent: 'success',
        });
        onClose();
      },
      onError: (e) => setError(e.message || 'Não foi possível guardar a vaga.'),
    });
  };

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={v ? `Editar vaga ${v.code}` : 'Nova vaga'}
        description={
          req
            ? `A partir da requisição ${req.code}. Publique a vaga quando a descrição estiver completa.`
            : 'Preencha os dados da oportunidade. Pode publicá-la depois de a guardar.'
        }
        className="max-h-[90vh] max-w-3xl overflow-y-auto"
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

          <FormField label="Título *" htmlFor="vc-title">
            <Input
              id="vc-title"
              value={title}
              maxLength={200}
              onChange={(e) => setTitle(e.target.value)}
            />
          </FormField>

          <FormField
            label="Descrição"
            htmlFor="vc-desc"
            hint="Obrigatória para publicar."
          >
            <Textarea
              id="vc-desc"
              rows={4}
              className="w-full"
              maxLength={10000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Missão do cargo" htmlFor="vc-mission">
              <Textarea
                id="vc-mission"
                rows={3}
                className="w-full"
                maxLength={3000}
                value={mission}
                onChange={(e) => setMission(e.target.value)}
              />
            </FormField>
            <FormField label="Responsabilidades" htmlFor="vc-resp">
              <Textarea
                id="vc-resp"
                rows={3}
                className="w-full"
                maxLength={10000}
                value={responsibilities}
                onChange={(e) => setResponsibilities(e.target.value)}
              />
            </FormField>
            <FormField
              label="Requisitos obrigatórios"
              htmlFor="vc-mand"
              hint="Um por linha."
            >
              <Textarea
                id="vc-mand"
                rows={4}
                className="w-full"
                value={mandatory}
                onChange={(e) => setMandatory(e.target.value)}
              />
            </FormField>
            <FormField
              label="Requisitos desejáveis"
              htmlFor="vc-des"
              hint="Um por linha."
            >
              <Textarea
                id="vc-des"
                rows={4}
                className="w-full"
                value={desirable}
                onChange={(e) => setDesirable(e.target.value)}
              />
            </FormField>
            <FormField
              label="Competências técnicas"
              htmlFor="vc-tech"
              hint="Uma por linha."
            >
              <Textarea
                id="vc-tech"
                rows={3}
                className="w-full"
                value={technical}
                onChange={(e) => setTechnical(e.target.value)}
              />
            </FormField>
            <FormField
              label="Competências comportamentais"
              htmlFor="vc-beh"
              hint="Uma por linha."
            >
              <Textarea
                id="vc-beh"
                rows={3}
                className="w-full"
                value={behavioral}
                onChange={(e) => setBehavioral(e.target.value)}
              />
            </FormField>
            <FormField label="Idiomas" htmlFor="vc-lang" hint="Um por linha.">
              <Textarea
                id="vc-lang"
                rows={2}
                className="w-full"
                value={languages}
                onChange={(e) => setLanguages(e.target.value)}
              />
            </FormField>
            <FormField label="Benefícios" htmlFor="vc-ben">
              <Textarea
                id="vc-ben"
                rows={2}
                className="w-full"
                maxLength={5000}
                value={benefits}
                onChange={(e) => setBenefits(e.target.value)}
              />
            </FormField>
            <FormField label="Formação" htmlFor="vc-edu">
              <Input
                id="vc-edu"
                value={education}
                maxLength={300}
                onChange={(e) => setEducation(e.target.value)}
              />
            </FormField>
            <FormField label="Experiência" htmlFor="vc-exp">
              <Input
                id="vc-exp"
                value={experience}
                maxLength={300}
                onChange={(e) => setExperience(e.target.value)}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Salário mínimo (Kz)" htmlFor="vc-smin">
              <Input
                id="vc-smin"
                type="number"
                min={0}
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
              />
            </FormField>
            <FormField label="Salário máximo (Kz)" htmlFor="vc-smax">
              <Input
                id="vc-smax"
                type="number"
                min={0}
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
              />
            </FormField>
            <label className="flex items-end gap-2 pb-2 font-body text-sm text-ink">
              <input
                type="checkbox"
                checked={salaryVisible}
                onChange={(e) => setSalaryVisible(e.target.checked)}
              />
              Mostrar faixa salarial aos candidatos
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Localização" htmlFor="vc-loc">
              <Input
                id="vc-loc"
                value={location}
                maxLength={200}
                onChange={(e) => setLocation(e.target.value)}
              />
            </FormField>
            <FormField label="Regime" htmlFor="vc-mode">
              <NativeSelect
                id="vc-mode"
                className="w-full"
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
              >
                <option value="">— Selecionar —</option>
                {Object.entries(WORK_MODE_LABEL).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <FormField label="Tipo de contrato" htmlFor="vc-contract">
              <NativeSelect
                id="vc-contract"
                className="w-full"
                value={contractType}
                onChange={(e) => setContractType(e.target.value)}
              >
                <option value="">— Selecionar —</option>
                {Object.entries(CONTRACT_LABEL).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <FormField label="Abertura" htmlFor="vc-open">
              <Input
                id="vc-open"
                type="date"
                value={openingDate}
                onChange={(e) => setOpeningDate(e.target.value)}
              />
            </FormField>
            <FormField label="Encerramento" htmlFor="vc-close">
              <Input
                id="vc-close"
                type="date"
                value={closingDate}
                onChange={(e) => setClosingDate(e.target.value)}
              />
            </FormField>
            <FormField label="Nº de posições" htmlFor="vc-hc">
              <Input
                id="vc-hc"
                type="number"
                min={1}
                max={500}
                value={headcount}
                onChange={(e) => setHeadcount(e.target.value)}
              />
            </FormField>
            <FormField label="Visibilidade" htmlFor="vc-vis">
              <NativeSelect
                id="vc-vis"
                className="w-full"
                value={visibility}
                onChange={(e) => setVisibility(e.target.value)}
              >
                {Object.entries(VISIBILITY_LABEL).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          </div>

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
