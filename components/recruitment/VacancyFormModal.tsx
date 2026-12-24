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
import { ListField } from '@/components/users/createUser/fields';
import { EmployeePicker } from './EmployeePicker';
import { MoneyInput, toDigits } from './MoneyInput';
import { TagListField } from './TagListField';
import {
  ADDITIONAL_BENEFIT_OPTIONS,
  BEHAVIORAL_SKILL_OPTIONS,
  CERTIFICATION_OPTIONS,
  CURRENCY_OPTIONS,
  EDUCATION_FIELD_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
  LANGUAGE_OPTIONS,
  PROFESSIONAL_AREA_OPTIONS,
  PROFESSIONAL_CATEGORY_OPTIONS,
  SUBSIDY_OPTIONS,
  TECHNICAL_SKILL_OPTIONS,
} from './vacancyOptions';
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
const list = (v: string[] | null | undefined): string[] => v ?? [];
const orUndef = (v: string[]): string[] | undefined =>
  v.length ? v : undefined;

function Section({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="border-b border-border-strong pb-1 pt-3">
      <h3 className="font-display text-sm font-bold text-ink">{title}</h3>
      {hint && <p className="font-body text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}

export function VacancyFormModal({
  vacancy: v,
  fromRequisition: req,
  onClose,
}: VacancyFormModalProps) {
  const notify = useToast();
  const [title, setTitle] = useState(v?.title ?? req?.title ?? '');
  const [description, setDescription] = useState(v?.description ?? '');
  const [responsibilities, setResponsibilities] = useState(
    v?.responsibilities ?? '',
  );
  const [mandatory, setMandatory] = useState(join(v?.mandatoryRequirements));
  const [desirable, setDesirable] = useState(join(v?.desirableRequirements));
  const [technical, setTechnical] = useState(list(v?.technicalSkills));
  const [behavioral, setBehavioral] = useState(list(v?.behavioralSkills));
  const [languages, setLanguages] = useState(list(v?.languages));
  const [education, setEducation] = useState(v?.education ?? '');
  const [educationField, setEducationField] = useState(v?.educationField ?? '');
  const [minExp, setMinExp] = useState(String(v?.minExperienceYears ?? ''));
  const [desiredExp, setDesiredExp] = useState(
    String(v?.desiredExperienceYears ?? ''),
  );
  const [area, setArea] = useState(v?.professionalArea ?? '');
  const [category, setCategory] = useState(v?.professionalCategory ?? '');
  const [managerId, setManagerId] = useState<number | undefined>(
    v?.hiringManagerId ?? undefined,
  );
  const [recruiterId, setRecruiterId] = useState<number | undefined>(
    v?.recruiterId ?? undefined,
  );
  const [summary, setSummary] = useState(v?.summary ?? '');
  const [daily, setDaily] = useState(v?.dailyActivities ?? '');
  const [results, setResults] = useState(v?.expectedResults ?? '');
  const [challenges, setChallenges] = useState(v?.challenges ?? '');
  const [teamInfo, setTeamInfo] = useState(v?.teamInfo ?? '');
  const [companyOffer, setCompanyOffer] = useState(v?.companyOffer ?? '');
  const [progression, setProgression] = useState(v?.careerProgression ?? '');
  const [prefTechnical, setPrefTechnical] = useState(
    list(v?.preferredTechnicalSkills),
  );
  const [prefBehavioral, setPrefBehavioral] = useState(
    list(v?.preferredBehavioralSkills),
  );
  const [prefLanguages, setPrefLanguages] = useState(
    list(v?.preferredLanguages),
  );
  const [certs, setCerts] = useState(list(v?.certifications));
  const [prefCerts, setPrefCerts] = useState(list(v?.preferredCertifications));
  const [subsidies, setSubsidies] = useState(list(v?.subsidies));
  const [extraBenefits, setExtraBenefits] = useState(
    list(v?.additionalBenefits),
  );
  const [currency, setCurrency] = useState(v?.currency ?? 'AOA');
  const [benefits, setBenefits] = useState(v?.benefits ?? '');
  const [salaryMin, setSalaryMin] = useState(
    toDigits(v?.salaryMin ?? req?.salaryMin),
  );
  const [salaryMax, setSalaryMax] = useState(
    toDigits(v?.salaryMax ?? req?.salaryMax),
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
    const minY = num(minExp);
    const desY = num(desiredExp);
    if (minY !== undefined && desY !== undefined && minY > desY) {
      return setError('A experiência mínima não pode exceder a desejada.');
    }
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
      responsibilities: str(responsibilities),
      mandatoryRequirements: lines(mandatory),
      desirableRequirements: lines(desirable),
      technicalSkills: orUndef(technical),
      behavioralSkills: orUndef(behavioral),
      languages: orUndef(languages),
      preferredTechnicalSkills: orUndef(prefTechnical),
      preferredBehavioralSkills: orUndef(prefBehavioral),
      preferredLanguages: orUndef(prefLanguages),
      certifications: orUndef(certs),
      preferredCertifications: orUndef(prefCerts),
      education: str(education),
      educationField: str(educationField),
      minExperienceYears: num(minExp),
      desiredExperienceYears: num(desiredExp),
      professionalArea: str(area),
      professionalCategory: str(category),
      hiringManagerId: managerId,
      recruiterId,
      summary: str(summary),
      dailyActivities: str(daily),
      expectedResults: str(results),
      challenges: str(challenges),
      teamInfo: str(teamInfo),
      companyOffer: str(companyOffer),
      careerProgression: str(progression),
      benefits: str(benefits),
      subsidies: orUndef(subsidies),
      additionalBenefits: orUndef(extraBenefits),
      currency,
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

          <Section title="1. Identificação" />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Código da vaga"
              htmlFor="vc-code"
              hint="Identificador automático e único."
            >
              <Input
                id="vc-code"
                readOnly
                disabled
                value={v?.code ?? 'Gerado ao guardar'}
              />
            </FormField>
            <FormField label="Título *" htmlFor="vc-title">
              <Input
                id="vc-title"
                value={title}
                maxLength={200}
                onChange={(e) => setTitle(e.target.value)}
              />
            </FormField>
            <ListField
              id="vc-area"
              label="Área profissional"
              value={area}
              onChange={setArea}
              options={PROFESSIONAL_AREA_OPTIONS}
              custom
            />
            <ListField
              id="vc-category"
              label="Categoria profissional"
              value={category}
              onChange={setCategory}
              options={PROFESSIONAL_CATEGORY_OPTIONS}
              custom
            />
            <FormField label="Gestor responsável" htmlFor="vc-manager">
              <EmployeePicker
                id="vc-manager"
                value={managerId}
                onChange={setManagerId}
              />
            </FormField>
            <FormField label="Recrutador responsável" htmlFor="vc-recruiter">
              <EmployeePicker
                id="vc-recruiter"
                value={recruiterId}
                onChange={setRecruiterId}
              />
            </FormField>
          </div>

          <Section
            title="2. Descrição da vaga"
            hint="Obrigatória para publicar. Apresenta a oportunidade aos candidatos."
          />
          <FormField label="Resumo da oportunidade" htmlFor="vc-summary">
            <Textarea
              id="vc-summary"
              rows={2}
              className="w-full"
              maxLength={1000}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </FormField>
          <FormField label="Descrição completa da função" htmlFor="vc-desc">
            <Textarea
              id="vc-desc"
              rows={4}
              className="w-full"
              maxLength={10000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FormField>
          <FormField label="Principais responsabilidades" htmlFor="vc-resp">
            <Textarea
              id="vc-resp"
              rows={3}
              className="w-full"
              maxLength={10000}
              value={responsibilities}
              onChange={(e) => setResponsibilities(e.target.value)}
            />
          </FormField>
          <FormField label="Atividades diárias" htmlFor="vc-daily">
            <Textarea
              id="vc-daily"
              rows={3}
              className="w-full"
              maxLength={5000}
              value={daily}
              onChange={(e) => setDaily(e.target.value)}
            />
          </FormField>
          <FormField
            label="Objetivos e resultados esperados"
            htmlFor="vc-results"
          >
            <Textarea
              id="vc-results"
              rows={3}
              className="w-full"
              maxLength={5000}
              value={results}
              onChange={(e) => setResults(e.target.value)}
            />
          </FormField>
          <FormField
            label="Principais desafios da função"
            htmlFor="vc-challenges"
          >
            <Textarea
              id="vc-challenges"
              rows={3}
              className="w-full"
              maxLength={5000}
              value={challenges}
              onChange={(e) => setChallenges(e.target.value)}
            />
          </FormField>
          <FormField label="Equipa com a qual irá trabalhar" htmlFor="vc-team">
            <Textarea
              id="vc-team"
              rows={3}
              className="w-full"
              maxLength={5000}
              value={teamInfo}
              onChange={(e) => setTeamInfo(e.target.value)}
            />
          </FormField>
          <FormField label="Benefícios oferecidos" htmlFor="vc-ben">
            <Textarea
              id="vc-ben"
              rows={2}
              className="w-full"
              maxLength={5000}
              value={benefits}
              onChange={(e) => setBenefits(e.target.value)}
            />
          </FormField>
          <FormField label="O que a empresa oferece" htmlFor="vc-offer">
            <Textarea
              id="vc-offer"
              rows={3}
              className="w-full"
              maxLength={5000}
              value={companyOffer}
              onChange={(e) => setCompanyOffer(e.target.value)}
            />
          </FormField>
          <FormField
            label="Possibilidade de progressão na carreira"
            htmlFor="vc-prog"
          >
            <Textarea
              id="vc-prog"
              rows={2}
              className="w-full"
              maxLength={5000}
              value={progression}
              onChange={(e) => setProgression(e.target.value)}
            />
          </FormField>

          <Section
            title="3. Requisitos"
            hint="Obrigatórios eliminam candidatos que não os cumpram; preferenciais só valorizam."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <ListField
              id="vc-edu"
              label="Escolaridade mínima"
              value={education}
              onChange={setEducation}
              options={EDUCATION_LEVEL_OPTIONS}
              custom
            />
            <ListField
              id="vc-edufield"
              label="Área de formação"
              value={educationField}
              onChange={setEducationField}
              options={EDUCATION_FIELD_OPTIONS}
              custom
            />
            <FormField label="Experiência mínima (anos)" htmlFor="vc-minexp">
              <Input
                id="vc-minexp"
                type="number"
                min={0}
                max={60}
                value={minExp}
                onChange={(e) => setMinExp(e.target.value)}
              />
            </FormField>
            <FormField label="Experiência desejada (anos)" htmlFor="vc-desexp">
              <Input
                id="vc-desexp"
                type="number"
                min={0}
                max={60}
                value={desiredExp}
                onChange={(e) => setDesiredExp(e.target.value)}
              />
            </FormField>
          </div>

          <p className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Obrigatórios
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <TagListField
              id="vc-tech"
              label="Competências técnicas"
              options={TECHNICAL_SKILL_OPTIONS}
              value={technical}
              onChange={setTechnical}
            />
            <TagListField
              id="vc-beh"
              label="Competências comportamentais"
              options={BEHAVIORAL_SKILL_OPTIONS}
              value={behavioral}
              onChange={setBehavioral}
            />
            <TagListField
              id="vc-lang"
              label="Idiomas"
              options={LANGUAGE_OPTIONS}
              value={languages}
              onChange={setLanguages}
            />
            <TagListField
              id="vc-cert"
              label="Certificações"
              options={CERTIFICATION_OPTIONS}
              value={certs}
              onChange={setCerts}
            />
          </div>
          <FormField
            label="Outros requisitos obrigatórios"
            htmlFor="vc-mand"
            hint="Um por linha."
          >
            <Textarea
              id="vc-mand"
              rows={3}
              className="w-full"
              value={mandatory}
              onChange={(e) => setMandatory(e.target.value)}
            />
          </FormField>

          <p className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Preferenciais
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <TagListField
              id="vc-ptech"
              label="Competências técnicas"
              options={TECHNICAL_SKILL_OPTIONS}
              value={prefTechnical}
              onChange={setPrefTechnical}
            />
            <TagListField
              id="vc-pbeh"
              label="Competências comportamentais"
              options={BEHAVIORAL_SKILL_OPTIONS}
              value={prefBehavioral}
              onChange={setPrefBehavioral}
            />
            <TagListField
              id="vc-plang"
              label="Idiomas"
              options={LANGUAGE_OPTIONS}
              value={prefLanguages}
              onChange={setPrefLanguages}
            />
            <TagListField
              id="vc-pcert"
              label="Certificações"
              options={CERTIFICATION_OPTIONS}
              value={prefCerts}
              onChange={setPrefCerts}
            />
          </div>
          <FormField
            label="Outros requisitos preferenciais"
            htmlFor="vc-des"
            hint="Um por linha."
          >
            <Textarea
              id="vc-des"
              rows={3}
              className="w-full"
              value={desirable}
              onChange={(e) => setDesirable(e.target.value)}
            />
          </FormField>

          <Section title="4. Localização e condições de trabalho" />
          <div className="grid gap-4 sm:grid-cols-4">
            <ListField
              id="vc-currency"
              label="Moeda de pagamento"
              value={currency}
              onChange={setCurrency}
              options={CURRENCY_OPTIONS}
              custom
            />
            <FormField label="Salário mínimo" htmlFor="vc-smin">
              <MoneyInput
                id="vc-smin"
                value={salaryMin}
                onChange={setSalaryMin}
              />
            </FormField>
            <FormField label="Salário máximo" htmlFor="vc-smax">
              <MoneyInput
                id="vc-smax"
                value={salaryMax}
                onChange={setSalaryMax}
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
          <div className="grid gap-4 sm:grid-cols-2">
            <TagListField
              id="vc-subs"
              label="Subsídios"
              options={SUBSIDY_OPTIONS}
              value={subsidies}
              onChange={setSubsidies}
            />
            <TagListField
              id="vc-xben"
              label="Benefícios adicionais"
              options={ADDITIONAL_BENEFIT_OPTIONS}
              value={extraBenefits}
              onChange={setExtraBenefits}
            />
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
