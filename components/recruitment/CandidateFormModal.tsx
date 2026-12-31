// components/recruitment/CandidateFormModal.tsx
// Modal "Novo candidato" (registo manual pelo RH) em 5 etapas: Pessoal, Profissional,
// Candidatura, Documentos e Observações. Exige confirmar que o candidato deu consentimento
// para o tratamento dos dados (Lei n.º 22/11) — o backend recusa sem isso.
// A vaga é opcional: sem vaga o candidato fica só no banco de candidatos; com vaga cria-se
// também a candidatura (recrutador, etapa inicial, prioridade e nota interna privada).

'use client';

import { platformCurrency } from '@/lib/format';
import { useRef, useState, type ChangeEvent } from 'react';
import { FileText, Sparkles, Trash2, Upload } from 'lucide-react';
import {
  addCandidateDocument,
  checkCandidateDuplicate,
  useCreateCandidate,
  useParseCv,
  useVacancies,
  useVacancy,
  type CandidateInput,
} from '@/hooks/useRecruitment';
import { useToast } from '@/providers/ToastProvider';
import { readFileAsDataUrl } from '@/lib/careersApi';
import { resizePortraitToDataUrl } from '@/lib/image';
import { COUNTRY_OPTIONS } from '@/lib/countries';
import { Avatar } from '@/components/ui/Avatar';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { Combobox } from '@/components/ui/Combobox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { NumberedStepper } from '@/components/ui/NumberedStepper';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import { useDepartmentOptions } from '@/components/onboarding/planData';
import { EmployeePicker } from './EmployeePicker';
import { MoneyInput } from './MoneyInput';
import { TagListField } from './TagListField';
import {
  BEHAVIORAL_SKILL_OPTIONS,
  EDUCATION_FIELD_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
  PROFESSIONAL_AREA_OPTIONS,
  TECHNICAL_SKILL_OPTIONS,
} from './vacancyOptions';
import {
  AVAILABILITY_OPTIONS,
  CANDIDATE_DOC_TYPES,
  CV_MIMES,
  DIAL_CODES,
  DOC_ACCEPT,
  EXPERIENCE_LEVEL_LABEL,
  LANGUAGE_OPTIONS,
  MAX_CV_BYTES,
  MOBILITY_OPTIONS,
  MAX_DOC_BYTES,
  PRIORITY_CHOICES,
  SOURCE_CHOICES,
} from './candidateOptions';

const SKILL_OPTIONS = [
  ...TECHNICAL_SKILL_OPTIONS,
  ...BEHAVIORAL_SKILL_OPTIONS,
].filter((o, i, all) => all.findIndex((x) => x.value === o.value) === i);

export interface CandidateFormModalProps {
  onClose: () => void;
}

interface ExtraDoc {
  id: number;
  type: string;
  fileName: string;
  dataUrl: string;
}

const STEPS = [
  'Pessoal',
  'Profissional',
  'Candidatura',
  'Documentos',
  'Observações',
] as const;

const str = (v: string): string | undefined => v.trim() || undefined;
const intOrUndef = (v: string): number | undefined =>
  v.trim() === '' ? undefined : Math.trunc(Number(v));
const digits = (v: string): string => v.replace(/\D/g, '');

export function CandidateFormModal({ onClose }: CandidateFormModalProps) {
  const notify = useToast();
  const create = useCreateCandidate();
  const parseCv = useParseCv();
  const cvInput = useRef<HTMLInputElement>(null);
  const docInput = useRef<HTMLInputElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [duplicate, setDuplicate] = useState('');
  const [saving, setSaving] = useState(false);

  // 1. Pessoal
  const [photo, setPhoto] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [dial, setDial] = useState('+244');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [country, setCountry] = useState('');
  const [residence, setResidence] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [nationality, setNationality] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');

  // 2. Profissional
  const [headline, setHeadline] = useState('');
  const [currentCompany, setCurrentCompany] = useState('');
  const [professionalArea, setProfessionalArea] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [years, setYears] = useState('');
  const [academicLevel, setAcademicLevel] = useState('');
  const [academicBackground, setAcademicBackground] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const [summary, setSummary] = useState('');
  const [expectedSalary, setExpectedSalary] = useState('');
  const [availability, setAvailability] = useState('');
  const [mobility, setMobility] = useState('');

  // 3. Candidatura
  const [vacancyId, setVacancyId] = useState('');
  const [stageId, setStageId] = useState('');
  const [recruiterId, setRecruiterId] = useState<number | undefined>();
  const [sourceKey, setSourceKey] = useState('MANUAL');
  const [sourceDetail, setSourceDetail] = useState('');
  const [priority, setPriority] = useState('');

  // 4. Documentos
  const [cv, setCv] = useState<{ name: string; dataUrl: string } | null>(null);
  const [docs, setDocs] = useState<ExtraDoc[]>([]);
  const [docType, setDocType] = useState('COVER_LETTER');
  const [docName, setDocName] = useState('');

  // 5. Observações
  const [internalNote, setInternalNote] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [rating, setRating] = useState(0);
  const [consent, setConsent] = useState(false);

  const published = useVacancies({ page: 1, limit: 100, status: 'PUBLISHED' });
  const paused = useVacancies({ page: 1, limit: 100, status: 'PAUSED' });
  const vacancy = useVacancy(vacancyId || null);
  const { options: departments } = useDepartmentOptions();
  const openVacancies = [
    ...(published.data?.data ?? []),
    ...(paused.data?.data ?? []),
  ];
  const stages = vacancy.data?.stages ?? [];
  const departmentName = vacancy.data?.departmentId
    ? (departments.find((d) => d.value === String(vacancy.data?.departmentId))
        ?.label ?? '—')
    : '—';

  const phone = digits(phoneNumber) ? `${dial} ${phoneNumber.trim()}` : '';

  const checkDuplicate = async () => {
    if (!email.trim() && !digits(phoneNumber)) return;
    try {
      const r = await checkCandidateDuplicate(email.trim(), phone);
      setDuplicate(
        r.duplicate
          ? `Já existe o candidato ${r.duplicate.fullName} com este ${r.duplicate.field === 'email' ? 'e-mail' : 'telefone'}. Reveja antes de criar um perfil repetido.`
          : '',
      );
    } catch {
      setDuplicate('');
    }
  };

  const pickPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      return setError('A fotografia deve ser uma imagem.');
    }
    try {
      setPhoto(await resizePortraitToDataUrl(file));
      setError('');
    } catch {
      setError('Não foi possível processar a fotografia.');
    }
  };

  const pickCv = async (file: File | undefined) => {
    if (!file) return;
    if (!CV_MIMES.includes(file.type)) {
      return setError('O CV deve ser um ficheiro PDF ou DOCX.');
    }
    if (file.size > MAX_CV_BYTES) {
      return setError('O CV não pode exceder 3 MB.');
    }
    setError('');
    setCv({
      name: file.name.slice(0, 200),
      dataUrl: await readFileAsDataUrl(file),
    });
  };

  const pickDoc = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_DOC_BYTES) {
      return setError('Cada documento não pode exceder 5 MB.');
    }
    if (docs.length >= 8) return setError('Máximo de 8 documentos adicionais.');
    setError('');
    const dataUrl = await readFileAsDataUrl(file);
    setDocName('');
    setDocs((d) => [
      ...d,
      {
        id: Date.now(),
        type: docType,
        fileName: (docName.trim() || file.name).slice(0, 200),
        dataUrl,
      },
    ]);
  };

  /** Só preenche campos ainda vazios — nunca apaga o que o recrutador já escreveu. */
  const fillFromCv = () => {
    if (!cv) return;
    parseCv.mutate(
      { cv: cv.dataUrl },
      {
        onSuccess: (r) => {
          if (r.fullName && !fullName) setFullName(r.fullName);
          if (r.email && !email) setEmail(r.email);
          if (r.phone && !phoneNumber) {
            const hit = [...DIAL_CODES]
              .sort((x, y) => y.code.length - x.code.length)
              .find((d) => r.phone?.startsWith(d.code));
            if (hit) setDial(hit.code);
            setPhoneNumber(
              hit ? r.phone.slice(hit.code.length).trim() : r.phone,
            );
          }
          if (r.linkedinUrl && !linkedinUrl) setLinkedinUrl(r.linkedinUrl);
          if (r.portfolioUrl && !portfolioUrl) setPortfolioUrl(r.portfolioUrl);
          if (r.headline && !headline) setHeadline(r.headline);
          if (r.yearsOfExperience !== undefined && !years)
            setYears(String(r.yearsOfExperience));
          if (r.academicLevel && !academicLevel)
            setAcademicLevel(r.academicLevel);
          if (r.skills.length) setSkills((s) => (s.length ? s : r.skills));
          if (r.languages.length)
            setLanguages((l) => (l.length ? l : r.languages));
          setError('');
          notify({
            title: 'Dados sugeridos a partir do CV',
            description:
              'Reveja e corrija os campos nas etapas anteriores antes de guardar.',
            intent: 'success',
          });
        },
        onError: (e) =>
          setError(
            e.message || 'Não foi possível ler o CV. Preencha manualmente.',
          ),
      },
    );
  };

  const validateStep = (s: number): string => {
    if (s === 0) {
      if (!fullName.trim()) return 'Indique o nome do candidato.';
      if (!/^\S+@\S+\.\S+$/.test(email.trim()))
        return 'Indique um e-mail válido.';
      if (digits(phoneNumber).length < 7) return 'Indique um telefone válido.';
      for (const [v, label] of [
        [linkedinUrl, 'LinkedIn'],
        [portfolioUrl, 'Portefólio'],
      ] as const) {
        if (v.trim() && !/^https?:\/\//i.test(v.trim()))
          return `A ligação de ${label} deve começar por http:// ou https://.`;
      }
    }
    if (s === 1) {
      const y = intOrUndef(years);
      if (y !== undefined && (!Number.isFinite(y) || y < 0 || y > 60))
        return 'Os anos de experiência devem estar entre 0 e 60.';
      if (
        expectedSalary.trim() !== '' &&
        !Number.isFinite(Number(expectedSalary))
      )
        return 'A pretensão salarial deve ser um número.';
    }
    if (s === 2 && vacancyId && !recruiterId) {
      return 'Escolha o recrutador responsável pela candidatura.';
    }
    return '';
  };

  const next = () => {
    const problem = validateStep(step);
    if (problem) return setError(problem);
    setError('');
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const submit = async () => {
    for (let s = 0; s < STEPS.length; s++) {
      const problem = validateStep(s);
      if (problem) {
        setStep(s);
        return setError(problem);
      }
    }
    if (!consent) {
      return setError(
        'Confirme que o candidato deu consentimento para o tratamento dos dados.',
      );
    }
    const choice = SOURCE_CHOICES.find((c) => c.key === sourceKey);
    const body: CandidateInput = {
      fullName: fullName.trim(),
      email: email.trim(),
      phone: str(phone),
      photoUrl: photo || undefined,
      country: str(country),
      residence: str(residence),
      linkedinUrl: str(linkedinUrl),
      portfolioUrl: str(portfolioUrl),
      nationality: str(nationality),
      documentNumber: str(documentNumber),
      headline: str(headline),
      currentCompany: str(currentCompany),
      professionalArea: str(professionalArea),
      experienceLevel: experienceLevel || undefined,
      yearsOfExperience: intOrUndef(years),
      academicLevel: str(academicLevel),
      academicBackground: str(academicBackground),
      skills: skills.length ? skills : undefined,
      languages: languages.length ? languages : undefined,
      summary: str(summary),
      expectedSalary:
        expectedSalary.trim() === '' ? undefined : Number(expectedSalary),
      availability: str(availability),
      mobility: str(mobility),
      source: choice?.source ?? 'MANUAL',
      sourceDetail: str(sourceDetail) ?? choice?.detail,
      tags: tags.length ? tags : undefined,
      initialRating: rating || undefined,
      cv: cv?.dataUrl,
      cvFileName: cv?.name,
      consentObtained: true,
      ...(vacancyId
        ? {
            vacancyId,
            stageId: stageId || undefined,
            recruiterId,
            priority: priority || undefined,
            internalNote: str(internalNote),
          }
        : {}),
    };

    setSaving(true);
    setError('');
    create.mutate(body, {
      onSuccess: async (created) => {
        let failed = 0;
        for (const d of docs) {
          try {
            await addCandidateDocument(created.id, {
              type: d.type,
              fileName: d.fileName,
              fileUrl: d.dataUrl,
              mimeType: d.dataUrl.slice(5, d.dataUrl.indexOf(';')),
            });
          } catch {
            failed += 1;
          }
        }
        setSaving(false);
        notify({
          title: 'Candidato registado',
          description: failed
            ? `${failed} documento(s) não foram anexados — adicione-os no perfil do candidato.`
            : undefined,
          intent: failed ? 'info' : 'success',
        });
        onClose();
      },
      onError: (e) => {
        setSaving(false);
        setError(e.message || 'Não foi possível registar o candidato.');
      },
    });
  };

  const busy = saving || create.isPending;

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title="Novo candidato"
        description="Registe um novo candidato no processo de recrutamento."
        className="max-h-[90vh] max-w-3xl overflow-y-auto"
      >
        <NumberedStepper
          ariaLabel="Etapas do registo"
          steps={STEPS}
          current={step}
          onSelect={(i) => {
            if (i > step) {
              const problem = validateStep(step);
              if (problem) return setError(problem);
            }
            setError('');
            setStep(i);
          }}
        />

        <div className="mt-5 space-y-4">
          {error && (
            <AlertCard
              variant="danger"
              title="Não foi possível continuar"
              message={error}
            />
          )}
          {duplicate && (
            <AlertCard
              variant="warning"
              title="Possível candidato repetido"
              message={duplicate}
            />
          )}

          {step === 0 && (
            <>
              <div className="flex items-center gap-4">
                <Avatar
                  name={fullName || 'Candidato'}
                  url={photo || undefined}
                  size="lg"
                />
                <div className="flex gap-2">
                  <Button
                    intent="ghost"
                    type="button"
                    onClick={() => photoInput.current?.click()}
                  >
                    {photo ? 'Mudar fotografia' : 'Adicionar fotografia'}
                  </Button>
                  {photo && (
                    <Button
                      intent="ghost"
                      type="button"
                      onClick={() => setPhoto('')}
                    >
                      Remover
                    </Button>
                  )}
                  <input
                    ref={photoInput}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={pickPhoto}
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Nome completo *" htmlFor="cd-name">
                  <Input
                    variant="underline"
                    id="cd-name"
                    value={fullName}
                    maxLength={200}
                    placeholder="Ex.: João Manuel"
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </FormField>
                <FormField label="E-mail *" htmlFor="cd-email">
                  <Input
                    variant="underline"
                    id="cd-email"
                    type="email"
                    value={email}
                    maxLength={200}
                    placeholder="email@exemplo.com"
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={checkDuplicate}
                  />
                </FormField>
                <FormField label="Telefone *" htmlFor="cd-phone">
                  <div className="flex gap-2">
                    <NativeSelect
                      variant="underline"
                      aria-label="Indicativo"
                      className="w-48 shrink-0"
                      value={dial}
                      onChange={(e) => setDial(e.target.value)}
                    >
                      {DIAL_CODES.map((d) => (
                        <option key={d.code} value={d.code}>
                          {d.label}
                        </option>
                      ))}
                    </NativeSelect>
                    <Input
                      variant="underline"
                      id="cd-phone"
                      type="tel"
                      value={phoneNumber}
                      maxLength={30}
                      placeholder="900 000 000"
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      onBlur={checkDuplicate}
                    />
                  </div>
                </FormField>
                <FormField label="País" htmlFor="cd-country">
                  <Combobox
                    variant="underline"
                    items={COUNTRY_OPTIONS}
                    value={country}
                    onValueChange={setCountry}
                    placeholder="Selecionar país"
                  />
                </FormField>
                <FormField label="Cidade / localização" htmlFor="cd-res">
                  <Input
                    variant="underline"
                    id="cd-res"
                    value={residence}
                    maxLength={200}
                    onChange={(e) => setResidence(e.target.value)}
                  />
                </FormField>
                <FormField label="Nacionalidade" htmlFor="cd-nat">
                  <Combobox
                    variant="underline"
                    items={COUNTRY_OPTIONS}
                    value={nationality}
                    onValueChange={setNationality}
                    placeholder="Selecionar ou escrever"
                    allowCustom
                  />
                </FormField>
                <FormField label="LinkedIn" htmlFor="cd-linkedin">
                  <Input
                    variant="underline"
                    id="cd-linkedin"
                    type="url"
                    value={linkedinUrl}
                    maxLength={300}
                    placeholder="https://linkedin.com/in/…"
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                  />
                </FormField>
                <FormField label="Portefólio / website" htmlFor="cd-portfolio">
                  <Input
                    variant="underline"
                    id="cd-portfolio"
                    type="url"
                    value={portfolioUrl}
                    maxLength={300}
                    placeholder="https://…"
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                  />
                </FormField>
                <FormField
                  label="BI / Passaporte"
                  htmlFor="cd-doc"
                  hint="Guardado cifrado; só o RH o vê."
                >
                  <Input
                    variant="underline"
                    id="cd-doc"
                    value={documentNumber}
                    maxLength={50}
                    onChange={(e) => setDocumentNumber(e.target.value)}
                    onBlur={checkDuplicate}
                  />
                </FormField>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Cargo atual" htmlFor="cd-head">
                  <Input
                    variant="underline"
                    id="cd-head"
                    value={headline}
                    maxLength={200}
                    onChange={(e) => setHeadline(e.target.value)}
                  />
                </FormField>
                <FormField label="Empresa atual" htmlFor="cd-company">
                  <Input
                    variant="underline"
                    id="cd-company"
                    value={currentCompany}
                    maxLength={200}
                    onChange={(e) => setCurrentCompany(e.target.value)}
                  />
                </FormField>
                <FormField label="Área profissional" htmlFor="cd-area">
                  <Combobox
                    variant="underline"
                    items={PROFESSIONAL_AREA_OPTIONS}
                    value={professionalArea}
                    onValueChange={setProfessionalArea}
                    placeholder="Selecionar ou escrever"
                    allowCustom
                  />
                </FormField>
                <FormField label="Nível de experiência" htmlFor="cd-exp">
                  <NativeSelect
                    variant="underline"
                    id="cd-exp"
                    className="w-full"
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                  >
                    <option value="">—</option>
                    {Object.entries(EXPERIENCE_LEVEL_LABEL).map(([k, l]) => (
                      <option key={k} value={k}>
                        {l}
                      </option>
                    ))}
                  </NativeSelect>
                </FormField>
                <FormField label="Anos de experiência" htmlFor="cd-years">
                  <Input
                    variant="underline"
                    id="cd-years"
                    type="number"
                    min={0}
                    max={60}
                    value={years}
                    onChange={(e) => setYears(e.target.value)}
                  />
                </FormField>
                <FormField label="Nível académico" htmlFor="cd-acad">
                  <Combobox
                    variant="underline"
                    items={EDUCATION_LEVEL_OPTIONS}
                    value={academicLevel}
                    onValueChange={setAcademicLevel}
                    placeholder="Selecionar nível"
                    allowCustom
                  />
                </FormField>
              </div>
              <FormField label="Formação académica" htmlFor="cd-bg">
                <Combobox
                  variant="underline"
                  items={EDUCATION_FIELD_OPTIONS}
                  value={academicBackground}
                  onValueChange={setAcademicBackground}
                  placeholder="Selecionar ou escrever (ex.: Economia)"
                  allowCustom
                />
              </FormField>
              <TagListField
                variant="underline"
                id="cd-skills"
                label="Competências principais"
                hint="Escolha da lista ou escreva outra."
                options={SKILL_OPTIONS}
                value={skills}
                onChange={setSkills}
                placeholder="Escolher ou escrever…"
              />
              <TagListField
                variant="underline"
                id="cd-langs"
                label="Idiomas"
                options={LANGUAGE_OPTIONS}
                value={languages}
                onChange={setLanguages}
              />
              <FormField label="Resumo" htmlFor="cd-sum">
                <Textarea
                  variant="underline"
                  id="cd-sum"
                  rows={3}
                  className="w-full"
                  maxLength={5000}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                />
              </FormField>
              <div className="grid gap-4 sm:grid-cols-3">
                <FormField
                  label={`Pretensão salarial (${platformCurrency()})`}
                  htmlFor="cd-sal"
                >
                  <MoneyInput
                    variant="underline"
                    id="cd-sal"
                    value={expectedSalary}
                    onChange={setExpectedSalary}
                  />
                </FormField>
                <FormField label="Disponibilidade" htmlFor="cd-avail">
                  <Combobox
                    variant="underline"
                    items={AVAILABILITY_OPTIONS}
                    value={availability}
                    onValueChange={setAvailability}
                    placeholder="Selecionar ou escrever"
                    allowCustom
                  />
                </FormField>
                <FormField label="Mobilidade" htmlFor="cd-mob">
                  <Combobox
                    variant="underline"
                    items={MOBILITY_OPTIONS}
                    value={mobility}
                    onValueChange={setMobility}
                    placeholder="Selecionar ou escrever"
                    allowCustom
                  />
                </FormField>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <p className="font-body text-sm text-ink-muted">
                Escolha uma vaga para criar também a candidatura. Sem vaga, o
                candidato fica apenas no banco de candidatos.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Vaga" htmlFor="cd-vac">
                  <NativeSelect
                    variant="underline"
                    id="cd-vac"
                    className="w-full"
                    value={vacancyId}
                    onChange={(e) => {
                      setVacancyId(e.target.value);
                      setStageId('');
                    }}
                  >
                    <option value="">Sem vaga (só banco de candidatos)</option>
                    {openVacancies.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.code} — {v.title}
                      </option>
                    ))}
                  </NativeSelect>
                </FormField>
                <FormField
                  label="Departamento"
                  htmlFor="cd-dept"
                  hint="Definido pela vaga."
                >
                  <Input
                    variant="underline"
                    id="cd-dept"
                    value={vacancyId ? departmentName : '—'}
                    readOnly
                  />
                </FormField>
                {vacancyId && (
                  <>
                    <FormField
                      label="Recrutador responsável *"
                      htmlFor="cd-rec"
                    >
                      <EmployeePicker
                        variant="underline"
                        id="cd-rec"
                        value={recruiterId}
                        onChange={setRecruiterId}
                      />
                    </FormField>
                    <FormField
                      label="Etapa inicial"
                      htmlFor="cd-stage"
                      hint="Etapas configuradas para esta vaga."
                    >
                      <NativeSelect
                        variant="underline"
                        id="cd-stage"
                        className="w-full"
                        value={stageId}
                        onChange={(e) => setStageId(e.target.value)}
                      >
                        <option value="">Primeira etapa da vaga</option>
                        {stages.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.name}
                          </option>
                        ))}
                      </NativeSelect>
                    </FormField>
                    <FormField label="Prioridade" htmlFor="cd-prio">
                      <NativeSelect
                        variant="underline"
                        id="cd-prio"
                        className="w-full"
                        value={priority}
                        onChange={(e) => setPriority(e.target.value)}
                      >
                        <option value="">—</option>
                        {PRIORITY_CHOICES.map((p) => (
                          <option key={p.value} value={p.value}>
                            {p.label}
                          </option>
                        ))}
                      </NativeSelect>
                    </FormField>
                    <FormField
                      label="Data da candidatura"
                      htmlFor="cd-date"
                      hint="Automática."
                    >
                      <Input
                        variant="underline"
                        id="cd-date"
                        value={new Date().toLocaleDateString('pt-PT')}
                        readOnly
                      />
                    </FormField>
                  </>
                )}
                <FormField label="Origem da candidatura *" htmlFor="cd-source">
                  <NativeSelect
                    variant="underline"
                    id="cd-source"
                    className="w-full"
                    value={sourceKey}
                    onChange={(e) => setSourceKey(e.target.value)}
                  >
                    {SOURCE_CHOICES.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </NativeSelect>
                </FormField>
                <FormField
                  label="Detalhe da origem"
                  htmlFor="cd-srcd"
                  hint="Ex.: nome de quem indicou."
                >
                  <Input
                    variant="underline"
                    id="cd-srcd"
                    value={sourceDetail}
                    maxLength={200}
                    onChange={(e) => setSourceDetail(e.target.value)}
                  />
                </FormField>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  void pickCv(e.dataTransfer.files?.[0]);
                }}
                className="rounded-card border-2 border-dashed border-border bg-surface-sunken p-6 text-center"
              >
                <Upload
                  className="mx-auto text-ink-muted"
                  size={24}
                  strokeWidth={1.75}
                />
                <p className="mt-2 font-body text-sm text-ink">
                  Arraste o currículo para aqui
                </p>
                <p className="font-body text-xs text-ink-muted">
                  PDF ou DOCX — até 3 MB
                </p>
                <Button
                  intent="ghost"
                  type="button"
                  className="mt-3"
                  onClick={() => cvInput.current?.click()}
                >
                  Carregar currículo
                </Button>
                <input
                  ref={cvInput}
                  type="file"
                  accept=".pdf,.docx"
                  className="hidden"
                  onChange={(e) => {
                    void pickCv(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </div>
              {cv && (
                <div className="flex items-center justify-between gap-2 rounded-card border border-border p-3">
                  <span className="flex min-w-0 items-center gap-2 font-body text-sm text-ink">
                    <FileText size={16} strokeWidth={1.75} />
                    <span className="truncate">{cv.name}</span>
                  </span>
                  <span className="flex gap-2">
                    <Button
                      type="button"
                      intent="ghost"
                      disabled={parseCv.isPending}
                      onClick={fillFromCv}
                    >
                      <Sparkles size={14} strokeWidth={1.75} />
                      {parseCv.isPending
                        ? 'A ler…'
                        : 'Preencher a partir do CV'}
                    </Button>
                    <Button
                      type="button"
                      intent="ghost"
                      onClick={() => setCv(null)}
                    >
                      Remover
                    </Button>
                  </span>
                </div>
              )}
              <p className="font-body text-xs text-ink-muted">
                O preenchimento a partir do CV é uma sugestão: só completa
                campos vazios e deve ser revisto antes de guardar.
              </p>

              <div className="space-y-2">
                <p className="font-body text-sm font-medium text-ink">
                  Outros documentos
                </p>
                <div className="flex flex-wrap items-end gap-2">
                  <FormField label="Tipo" htmlFor="cd-doctype">
                    <NativeSelect
                      variant="underline"
                      id="cd-doctype"
                      value={docType}
                      onChange={(e) => setDocType(e.target.value)}
                    >
                      {CANDIDATE_DOC_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </NativeSelect>
                  </FormField>
                  <FormField
                    label="Nome do documento"
                    htmlFor="cd-docname"
                    hint="Opcional: escreva um nome; sem nome usa o do ficheiro."
                  >
                    <Input
                      variant="underline"
                      id="cd-docname"
                      value={docName}
                      maxLength={200}
                      placeholder="Ex.: Certificado de Excel avançado"
                      onChange={(e) => setDocName(e.target.value)}
                    />
                  </FormField>
                  <Button
                    intent="ghost"
                    type="button"
                    onClick={() => docInput.current?.click()}
                  >
                    Anexar ficheiro
                  </Button>
                  <input
                    ref={docInput}
                    type="file"
                    accept={DOC_ACCEPT}
                    className="hidden"
                    onChange={pickDoc}
                  />
                </div>
                {docs.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between rounded-card border border-border p-2 font-body text-sm"
                  >
                    <span className="truncate">
                      {
                        CANDIDATE_DOC_TYPES.find((t) => t.value === d.type)
                          ?.label
                      }{' '}
                      — {d.fileName}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remover ${d.fileName}`}
                      onClick={() =>
                        setDocs((l) => l.filter((x) => x.id !== d.id))
                      }
                      className="text-ink-muted hover:text-danger-ink"
                    >
                      <Trash2 size={14} strokeWidth={1.75} />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <FormField
                label="Notas do recrutador"
                htmlFor="cd-note"
                hint={
                  vacancyId
                    ? 'Privadas: visíveis só para utilizadores autorizados, nunca para o candidato.'
                    : 'Escolha uma vaga na etapa Candidatura para guardar notas internas.'
                }
              >
                <Textarea
                  variant="underline"
                  id="cd-note"
                  rows={4}
                  className="w-full"
                  maxLength={5000}
                  disabled={!vacancyId}
                  value={internalNote}
                  onChange={(e) => setInternalNote(e.target.value)}
                />
              </FormField>
              <TagListField
                variant="underline"
                id="cd-tags"
                label="Etiquetas"
                options={[]}
                value={tags}
                onChange={setTags}
                placeholder="Escrever e carregar em Enter"
              />
              <fieldset>
                <legend className="font-body text-sm font-medium text-ink">
                  Classificação inicial (opcional)
                </legend>
                <div className="mt-2 flex gap-1" role="radiogroup">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={rating === n}
                      aria-label={`${n} de 5`}
                      onClick={() => setRating(rating === n ? 0 : n)}
                      className={
                        n <= rating
                          ? 'h-9 w-9 rounded-full bg-[#0F1F3D] font-body text-sm text-white'
                          : 'h-9 w-9 rounded-full border border-border font-body text-sm text-ink-muted hover:border-[#0F1F3D]'
                      }
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="flex items-start gap-2 rounded-card border border-border bg-surface-sunken p-3 font-body text-sm text-ink">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                <span>
                  Confirmo que o candidato foi informado e deu consentimento
                  expresso para o tratamento dos seus dados pessoais neste
                  processo de recrutamento.
                </span>
              </label>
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
                  onClick={() => {
                    setError('');
                    setStep(step - 1);
                  }}
                >
                  ← Anterior
                </Button>
              )}
              {step < STEPS.length - 1 ? (
                <Button type="button" onClick={next}>
                  Seguinte →
                </Button>
              ) : (
                <Button type="button" disabled={busy} onClick={submit}>
                  {busy ? 'A guardar…' : 'Registar candidato'}
                </Button>
              )}
            </div>
          </div>
        </div>
      </ModalContent>
    </Modal>
  );
}
