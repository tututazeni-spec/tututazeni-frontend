// components/recruitment/VacancyFormModal.tsx
// Modal "Nova vaga" / "Editar vaga" (spec 2.2). Quando vem de uma requisição aprovada
// (`fromRequisition`) herda os dados dela; sem requisição só o RH/ADMIN pode criar
// (o backend recusa os restantes perfis).

'use client';

import { platformCurrency } from '@/lib/format';
import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useDepartmentOptions } from '@/components/onboarding/planData';
import { useSaveVacancy, type VacancyInput } from '@/hooks/useRecruitment';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import { ListField } from '@/components/users/createUser/fields';
import { COUNTRY_OPTIONS } from '@/components/users/createUserOptions';
import { EmployeePicker } from './EmployeePicker';
import { MoneyInput, toDigits } from './MoneyInput';
import { ListOrManualField } from './ListOrManualField';
import { TagListField } from './TagListField';
import {
  ADDITIONAL_BENEFIT_OPTIONS,
  AVAILABILITY_OPTIONS,
  BEHAVIORAL_SKILL_OPTIONS,
  CERTIFICATION_OPTIONS,
  COMPENSATION_REGIME_OPTIONS,
  CURRENCY_OPTIONS,
  EDUCATION_FIELD_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
  LANGUAGE_OPTIONS,
  PROFESSIONAL_AREA_OPTIONS,
  PROFESSIONAL_CATEGORY_OPTIONS,
  PROVINCE_OPTIONS,
  SALARY_PERIOD_OPTIONS,
  SPECIFIC_KNOWLEDGE_OPTIONS,
  SUBSIDY_OPTIONS,
  BENEFITS_OPTIONS,
  CAREER_PROGRESSION_OPTIONS,
  COMPANY_OFFER_OPTIONS,
  TEAM_INFO_OPTIONS,
  TECHNICAL_SKILL_OPTIONS,
  WORK_REGIME_OPTIONS,
  WORK_SCHEDULE_VACANCY_OPTIONS,
} from './vacancyOptions';
import {
  CONTRACT_LABEL,
  PRIORITY_LABEL,
  REASON_LABEL,
  VISIBILITY_LABEL,
  WORK_MODE_LABEL,
} from './constants';
import type { Requisition, Vacancy } from './types';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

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
/** Lista Sim/Não → booleano (vazio = não indicado). */
const yesNo = (v: string): boolean | undefined =>
  v === 'YES' ? true : v === 'NO' ? false : undefined;
const fromBool = (v: boolean | null | undefined): string =>
  v === true ? 'YES' : v === false ? 'NO' : '';

export function Section({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="border-b border-border-strong pb-1 pt-3">
      <h3 className="font-display text-sm font-bold text-ink">{title}</h3>
      {hint && <p className="font-body text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}

const STEPS = [
  'Identificação',
  'Descrição',
  'Requisitos',
  'Localização e condições',
  'Remuneração',
  'Publicação',
] as const;

export function VacancyFormModal({
  vacancy: v,
  fromRequisition: req,
  onClose,
}: VacancyFormModalProps) {
  const notify = useToast();
  const { options: departments } = useDepartmentOptions();
  const [title, setTitle] = useState(v?.title ?? req?.title ?? '');
  const [description, setDescription] = useState(v?.description ?? '');
  const [responsibilities, setResponsibilities] = useState(
    v?.responsibilities ?? '',
  );
  const [mandatory, setMandatory] = useState(join(v?.mandatoryRequirements));
  const [desirable, setDesirable] = useState(join(v?.desirableRequirements));
  const [technical, setTechnical] = useState(
    list(v?.technicalSkills ?? req?.desiredSkills),
  );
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
  const [currency, setCurrency] = useState(v?.currency ?? platformCurrency());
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
  const [departmentId, setDepartmentId] = useState(
    (v?.departmentId ?? req?.departmentId)
      ? String(v?.departmentId ?? req?.departmentId)
      : '',
  );
  const [hiringReason, setHiringReason] = useState<string>(
    v?.hiringReason ?? req?.reason ?? '',
  );
  const [priority, setPriority] = useState<string>(
    v?.priority ?? req?.priority ?? 'MEDIUM',
  );
  const [specificKnowledge, setSpecificKnowledge] = useState(
    list(v?.specificKnowledge),
  );
  const [country, setCountry] = useState(v?.country ?? 'Angola');
  const [province, setProvince] = useState(v?.province ?? '');
  const [municipality, setMunicipality] = useState(v?.municipality ?? '');
  const [workAddress, setWorkAddress] = useState(v?.workAddress ?? '');
  const [workSchedule, setWorkSchedule] = useState(v?.workSchedule ?? '');
  const [workRegime, setWorkRegime] = useState(v?.workRegime ?? '');
  const [travel, setTravel] = useState(fromBool(v?.travelAvailability));
  const [commute, setCommute] = useState(fromBool(v?.commuteAvailability));
  const [relocation, setRelocation] = useState(
    fromBool(v?.relocationAvailability),
  );
  const [salaryPeriod, setSalaryPeriod] = useState(v?.salaryPeriod ?? '');
  const [salaryNegotiable, setSalaryNegotiable] = useState(
    v?.salaryNegotiable ?? false,
  );
  const [compRegime, setCompRegime] = useState(v?.compensationRegime ?? '');
  const [error, setError] = useState('');

  const save = useSaveVacancy(v?.id);

  const validateStep = (s: number): string => {
    if (s === 0 && !title.trim()) return 'Indique o título da vaga.';
    if (s === 2) {
      const minY = num(minExp);
      const desY = num(desiredExp);
      if (minY !== undefined && desY !== undefined && minY > desY) {
        return 'A experiência mínima não pode exceder a desejada.';
      }
    }
    if (s === 4) {
      const min = num(salaryMin);
      const max = num(salaryMax);
      if (min !== undefined && max !== undefined && min > max) {
        return 'A faixa salarial mínima não pode exceder a máxima.';
      }
    }
    if (s === 5 && openingDate && closingDate && closingDate < openingDate) {
      return 'A data de encerramento não pode ser anterior à de abertura.';
    }
    return '';
  };

  const stepper = useStepper(STEPS, validateStep);

  const submit = () => {
    setError('');
    const problem = stepper.steps.map((_, s) => validateStep(s)).find(Boolean);
    if (problem) return setError(problem);
    const min = num(salaryMin);
    const max = num(salaryMax);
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
      departmentId: num(departmentId),
      hiringReason: str(hiringReason),
      priority,
      specificKnowledge: orUndef(specificKnowledge),
      country: str(country),
      province: str(province),
      municipality: str(municipality),
      workAddress: str(workAddress),
      workSchedule: str(workSchedule),
      workRegime: str(workRegime),
      travelAvailability: yesNo(travel),
      commuteAvailability: yesNo(commute),
      relocationAvailability: yesNo(relocation),
      salaryPeriod: str(salaryPeriod),
      salaryNegotiable,
      compensationRegime: str(compRegime),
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
        <ModalSteps stepper={stepper} />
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

          <StepPanel stepper={stepper} index={0}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Código da vaga"
                htmlFor="vc-code"
                hint="Identificador automático e único."
              >
                <Input
                  id="vc-code"
                  variant="underline"
                  readOnly
                  disabled
                  value={v?.code ?? 'Gerado ao guardar'}
                />
              </FormField>
              <FormField label="Título *" htmlFor="vc-title">
                <Input
                  id="vc-title"
                  variant="underline"
                  value={title}
                  maxLength={200}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </FormField>
              <ListField
                id="vc-area"
                variant="underline"
                label="Área profissional"
                value={area}
                onChange={setArea}
                options={PROFESSIONAL_AREA_OPTIONS}
                custom
              />
              <ListField
                id="vc-category"
                variant="underline"
                label="Categoria profissional"
                value={category}
                onChange={setCategory}
                options={PROFESSIONAL_CATEGORY_OPTIONS}
                custom
              />
              <FormField label="Gestor responsável" htmlFor="vc-manager">
                <EmployeePicker
                  id="vc-manager"
                  variant="underline"
                  value={managerId}
                  onChange={setManagerId}
                />
              </FormField>
              <FormField label="Recrutador responsável" htmlFor="vc-recruiter">
                <EmployeePicker
                  id="vc-recruiter"
                  variant="underline"
                  value={recruiterId}
                  onChange={setRecruiterId}
                />
              </FormField>
              <FormField label="Departamento" htmlFor="vc-dept">
                <NativeSelect
                  id="vc-dept"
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
              <FormField label="Número de vagas" htmlFor="vc-hc">
                <Input
                  id="vc-hc"
                  variant="underline"
                  type="number"
                  min={1}
                  max={500}
                  value={headcount}
                  onChange={(e) => setHeadcount(e.target.value)}
                />
              </FormField>
              <FormField label="Tipo de contratação" htmlFor="vc-contract">
                <NativeSelect
                  id="vc-contract"
                  variant="underline"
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
              <FormField label="Motivo da contratação" htmlFor="vc-reason">
                <NativeSelect
                  id="vc-reason"
                  variant="underline"
                  className="w-full"
                  value={hiringReason}
                  onChange={(e) => setHiringReason(e.target.value)}
                >
                  <option value="">— Selecionar —</option>
                  {Object.entries(REASON_LABEL).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField label="Prioridade" htmlFor="vc-priority">
                <NativeSelect
                  id="vc-priority"
                  variant="underline"
                  className="w-full"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  {Object.entries(PRIORITY_LABEL).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
            </div>
          </StepPanel>

          <StepPanel stepper={stepper} index={1}>
            <FormField label="Resumo da oportunidade" htmlFor="vc-summary">
              <Textarea
                id="vc-summary"
                variant="underline"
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
                variant="underline"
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
                variant="underline"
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
                variant="underline"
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
                variant="underline"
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
                variant="underline"
                rows={3}
                className="w-full"
                maxLength={5000}
                value={challenges}
                onChange={(e) => setChallenges(e.target.value)}
              />
            </FormField>
            <ListOrManualField
              id="vc-team"
              variant="underline"
              label="Equipa com a qual irá trabalhar"
              options={TEAM_INFO_OPTIONS}
              value={teamInfo}
              onChange={setTeamInfo}
            />
            <ListOrManualField
              id="vc-ben"
              variant="underline"
              label="Benefícios oferecidos"
              options={BENEFITS_OPTIONS}
              value={benefits}
              onChange={setBenefits}
            />
            <ListOrManualField
              id="vc-offer"
              variant="underline"
              label="O que a empresa oferece"
              options={COMPANY_OFFER_OPTIONS}
              value={companyOffer}
              onChange={setCompanyOffer}
            />
            <ListOrManualField
              id="vc-prog"
              variant="underline"
              label="Possibilidade de progressão na carreira"
              options={CAREER_PROGRESSION_OPTIONS}
              value={progression}
              onChange={setProgression}
            />
          </StepPanel>

          <StepPanel stepper={stepper} index={2}>
            <div className="grid gap-4 sm:grid-cols-2">
              <ListField
                id="vc-edu"
                variant="underline"
                label="Escolaridade mínima"
                value={education}
                onChange={setEducation}
                options={EDUCATION_LEVEL_OPTIONS}
                custom
              />
              <ListField
                id="vc-edufield"
                variant="underline"
                label="Área de formação"
                value={educationField}
                onChange={setEducationField}
                options={EDUCATION_FIELD_OPTIONS}
                custom
              />
              <FormField label="Experiência mínima (anos)" htmlFor="vc-minexp">
                <Input
                  id="vc-minexp"
                  variant="underline"
                  type="number"
                  min={0}
                  max={60}
                  value={minExp}
                  onChange={(e) => setMinExp(e.target.value)}
                />
              </FormField>
              <FormField
                label="Experiência desejada (anos)"
                htmlFor="vc-desexp"
              >
                <Input
                  id="vc-desexp"
                  variant="underline"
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
                variant="underline"
                label="Competências técnicas"
                options={TECHNICAL_SKILL_OPTIONS}
                value={technical}
                onChange={setTechnical}
              />
              <TagListField
                id="vc-beh"
                variant="underline"
                label="Competências comportamentais"
                options={BEHAVIORAL_SKILL_OPTIONS}
                value={behavioral}
                onChange={setBehavioral}
              />
              <TagListField
                id="vc-lang"
                variant="underline"
                label="Idiomas"
                options={LANGUAGE_OPTIONS}
                value={languages}
                onChange={setLanguages}
              />
              <TagListField
                id="vc-cert"
                variant="underline"
                label="Certificações"
                options={CERTIFICATION_OPTIONS}
                value={certs}
                onChange={setCerts}
              />
            </div>
            <TagListField
              id="vc-know"
              variant="underline"
              label="Conhecimentos específicos"
              hint="Ferramentas, sistemas e metodologias."
              options={SPECIFIC_KNOWLEDGE_OPTIONS}
              value={specificKnowledge}
              onChange={setSpecificKnowledge}
            />
            <FormField
              label="Outros requisitos obrigatórios"
              htmlFor="vc-mand"
              hint="Um por linha."
            >
              <Textarea
                id="vc-mand"
                variant="underline"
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
                variant="underline"
                label="Competências técnicas"
                options={TECHNICAL_SKILL_OPTIONS}
                value={prefTechnical}
                onChange={setPrefTechnical}
              />
              <TagListField
                id="vc-pbeh"
                variant="underline"
                label="Competências comportamentais"
                options={BEHAVIORAL_SKILL_OPTIONS}
                value={prefBehavioral}
                onChange={setPrefBehavioral}
              />
              <TagListField
                id="vc-plang"
                variant="underline"
                label="Idiomas"
                options={LANGUAGE_OPTIONS}
                value={prefLanguages}
                onChange={setPrefLanguages}
              />
              <TagListField
                id="vc-pcert"
                variant="underline"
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
                variant="underline"
                rows={3}
                className="w-full"
                value={desirable}
                onChange={(e) => setDesirable(e.target.value)}
              />
            </FormField>
          </StepPanel>

          <StepPanel stepper={stepper} index={3}>
            <div className="grid gap-4 sm:grid-cols-3">
              <ListField
                id="vc-country"
                variant="underline"
                label="País"
                value={country}
                onChange={setCountry}
                options={COUNTRY_OPTIONS}
                custom
              />
              <ListField
                id="vc-province"
                variant="underline"
                label="Província"
                value={province}
                onChange={setProvince}
                options={PROVINCE_OPTIONS}
                custom
              />
              <FormField label="Município" htmlFor="vc-municipality">
                <Input
                  id="vc-municipality"
                  variant="underline"
                  value={municipality}
                  maxLength={100}
                  onChange={(e) => setMunicipality(e.target.value)}
                />
              </FormField>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Local de trabalho" htmlFor="vc-loc">
                <Input
                  id="vc-loc"
                  variant="underline"
                  value={location}
                  maxLength={200}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </FormField>
              <FormField label="Endereço" htmlFor="vc-addr">
                <Input
                  id="vc-addr"
                  variant="underline"
                  value={workAddress}
                  maxLength={300}
                  onChange={(e) => setWorkAddress(e.target.value)}
                />
              </FormField>
              <FormField label="Modalidade" htmlFor="vc-mode">
                <NativeSelect
                  id="vc-mode"
                  variant="underline"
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
              <ListField
                id="vc-regime"
                variant="underline"
                label="Regime de trabalho"
                value={workRegime}
                onChange={setWorkRegime}
                options={WORK_REGIME_OPTIONS}
              />
              <ListField
                id="vc-schedule"
                variant="underline"
                label="Horário de trabalho"
                value={workSchedule}
                onChange={setWorkSchedule}
                options={WORK_SCHEDULE_VACANCY_OPTIONS}
                custom
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <ListField
                id="vc-travel"
                variant="underline"
                label="Disponibilidade para viagens"
                value={travel}
                onChange={setTravel}
                options={AVAILABILITY_OPTIONS}
              />
              <ListField
                id="vc-commute"
                variant="underline"
                label="Disponibilidade para deslocações"
                value={commute}
                onChange={setCommute}
                options={AVAILABILITY_OPTIONS}
              />
              <ListField
                id="vc-relocation"
                variant="underline"
                label="Mudança de residência"
                value={relocation}
                onChange={setRelocation}
                options={AVAILABILITY_OPTIONS}
              />
            </div>
          </StepPanel>

          <StepPanel stepper={stepper} index={4}>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="Salário mínimo" htmlFor="vc-smin">
                <MoneyInput
                  id="vc-smin"
                  variant="underline"
                  value={salaryMin}
                  onChange={setSalaryMin}
                />
              </FormField>
              <FormField label="Salário máximo" htmlFor="vc-smax">
                <MoneyInput
                  id="vc-smax"
                  variant="underline"
                  value={salaryMax}
                  onChange={setSalaryMax}
                />
              </FormField>
              <ListField
                id="vc-currency"
                variant="underline"
                label="Moeda"
                value={currency}
                onChange={setCurrency}
                options={CURRENCY_OPTIONS}
                custom
              />
              <ListField
                id="vc-period"
                variant="underline"
                label="Periodicidade"
                value={salaryPeriod}
                onChange={setSalaryPeriod}
                options={SALARY_PERIOD_OPTIONS}
              />
              <ListField
                id="vc-comp"
                variant="underline"
                label="Regime de remuneração"
                value={compRegime}
                onChange={setCompRegime}
                options={COMPENSATION_REGIME_OPTIONS}
              />
              <div className="flex flex-col justify-end gap-2 pb-2 font-body text-sm text-ink">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={salaryNegotiable}
                    onChange={(e) => setSalaryNegotiable(e.target.checked)}
                  />
                  Salário negociável
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={salaryVisible}
                    onChange={(e) => setSalaryVisible(e.target.checked)}
                  />
                  Mostrar faixa salarial aos candidatos
                </label>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <TagListField
                id="vc-subs"
                variant="underline"
                label="Subsídios"
                options={SUBSIDY_OPTIONS}
                value={subsidies}
                onChange={setSubsidies}
              />
              <TagListField
                id="vc-xben"
                variant="underline"
                label="Benefícios adicionais"
                options={ADDITIONAL_BENEFIT_OPTIONS}
                value={extraBenefits}
                onChange={setExtraBenefits}
              />
            </div>
          </StepPanel>

          <StepPanel stepper={stepper} index={5}>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="Abertura" htmlFor="vc-open">
                <Input
                  id="vc-open"
                  variant="underline"
                  type="date"
                  value={openingDate}
                  onChange={(e) => setOpeningDate(e.target.value)}
                />
              </FormField>
              <FormField label="Encerramento" htmlFor="vc-close">
                <Input
                  id="vc-close"
                  variant="underline"
                  type="date"
                  value={closingDate}
                  onChange={(e) => setClosingDate(e.target.value)}
                />
              </FormField>
              <FormField label="Visibilidade" htmlFor="vc-vis">
                <NativeSelect
                  id="vc-vis"
                  variant="underline"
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
          </StepPanel>

          <StepFooter stepper={stepper} onCancel={onClose}>
            <Button type="button" disabled={save.isPending} onClick={submit}>
              {save.isPending ? 'A guardar…' : 'Guardar'}
            </Button>
          </StepFooter>
        </div>
      </ModalContent>
    </Modal>
  );
}
