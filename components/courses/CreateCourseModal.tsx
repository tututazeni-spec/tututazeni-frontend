// components/courses/CreateCourseModal.tsx
// Modal de criação de curso — validação (useFormValidation) + mutação
// (useApiMutation). Segue o padrão de components/employees/CreateEmployeeModal:
// o page.tsx só monta este componente quando `showCreate` é true, por isso o
// Modal fica sempre `open`; onOpenChange chama onClose (cobre o X, o clique
// fora e o Escape).
//
// O backend (POST /courses, courses.controller.ts) cria sempre o curso em
// estado DRAFT. A aba "Catálogo" (CatalogView) filtra status=PUBLISHED, por
// isso o curso recém-criado aparece só na aba "Dashboard" até ser publicado
// nos ecrãs de gestão existentes — daí o texto da descrição e do toast.
//
// Campos alinhados com a secção "1. Ao criar um novo Curso" de
// docs/06-modulo-courses.md (Informações gerais / Configuração académica /
// Organização).

'use client';

import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { useFormValidation } from '@/hooks/useFormValidation';
import { required } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { DepartmentUserPicker } from '@/components/departments/DepartmentUserPicker';
import type { DirectoryUser } from '@/components/users/types';
import type { DepartmentNode } from '@/components/departments/types';
import { CourseImageField } from './CourseImageField';
import { CertificateCriteriaField } from './CertificateCriteriaField';
import type { CourseCategoryManaged, PaginatedCourses } from './types';
import { Checkbox } from '@/components/ui/Checkbox';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

export interface CreateCourseModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

// Espelha os enums CourseLevel/CourseVisibility do Prisma (schema.prisma)
// com rótulos PT-PT.
const LEVEL_ITEMS = [
  { value: 'BEGINNER', label: 'Iniciante' },
  { value: 'INTERMEDIATE', label: 'Intermédio' },
  { value: 'ADVANCED', label: 'Avançado' },
];

const VISIBILITY_ITEMS = [
  { value: 'PUBLIC', label: 'Público' },
  { value: 'PRIVATE', label: 'Privado' },
  { value: 'EMPLOYEES_ONLY', label: 'Apenas colaboradores' },
  { value: 'SELECTED_GROUPS', label: 'Apenas grupos seleccionados' },
];

// docs/modulo_courses.md secção 2 — "Tipos" e "Modalidade".
const TYPE_ITEMS = [
  { value: 'OBRIGATORIO', label: 'Obrigatório' },
  { value: 'OPCIONAL', label: 'Opcional' },
  { value: 'COMPLIANCE', label: 'Compliance' },
  { value: 'INTEGRACAO', label: 'Integração' },
  { value: 'DESENVOLVIMENTO', label: 'Desenvolvimento' },
  { value: 'TECNICO', label: 'Técnico' },
  { value: 'COMPORTAMENTAL', label: 'Comportamental' },
  { value: 'LIDERANCA', label: 'Liderança' },
];

const MODALITY_ITEMS = [
  { value: 'ONLINE', label: 'Online' },
  { value: 'PRESENCIAL', label: 'Presencial' },
  { value: 'HIBRIDO', label: 'Híbrido' },
  { value: 'AO_VIVO', label: 'Ao vivo' },
  { value: 'AUTOAPRENDIZAGEM', label: 'Autoaprendizagem' },
];

// Listas fixas para "Área de conhecimento" e "Público-alvo" — o backend guarda
// texto livre (knowledgeArea: string, targetAudience: string[]), por isso os
// valores são os próprios rótulos.
const KNOWLEDGE_AREAS = [
  'Tecnologia',
  'Compliance e Legal',
  'Liderança e Gestão',
  'Vendas e Marketing',
  'Finanças',
  'Recursos Humanos',
  'Operações',
  'Saúde e Segurança',
  'Atendimento ao Cliente',
  'Idiomas',
  'Outra',
].map((a) => ({ value: a, label: a }));

const TARGET_AUDIENCES = [
  'Todos os colaboradores',
  'Novos colaboradores',
  'Colaboradores',
  'Líderes de equipa',
  'Gestores',
  'Diretores',
  'Recursos Humanos',
  'Estagiários',
];

const NO_DEPT = 'NONE';
const NO_PREREQUISITE = 'NONE';
const NO_SELECTION = 'NONE';

function flattenTree(
  nodes: DepartmentNode[],
  depth = 0,
): Array<{ value: string; label: string }> {
  return nodes.flatMap((n) => [
    { value: String(n.id), label: `${'— '.repeat(depth)}${n.name}` },
    ...flattenTree(n.children ?? [], depth + 1),
  ]);
}

const CREATE_COURSE_MODAL_STEPS = [
  'Informações gerais',
  'Configuração académica',
  'Organização',
] as const;

export function CreateCourseModal({
  onClose,
  onSuccess,
}: CreateCourseModalProps) {
  const {
    values: form,
    setField,
    errorMessage: validationError,
    handleSubmit: withValidation,
  } = useFormValidation(
    {
      title: '',
      shortDescription: '',
      description: '',
      category: NO_SELECTION,
      knowledgeArea: NO_SELECTION,
      internalCode: '',
      level: '',
      type: '',
      modality: '',
      language: 'pt',
      visibility: 'PUBLIC',
      workloadHours: '',
      estimatedDurationDays: '',
      startDate: '',
      endDate: '',
      thumbnailUrl: '',
      thumbnailOriginalUrl: '',
      tags: '',
      targetAudience: '',
      unit: NO_SELECTION,
      departmentId: NO_DEPT,
      passingScore: '',
      minCompletionPercent: '',
      certificateEnabled: false,
      certificateCriteria: '',
      certificateValidityDays: '',
      mandatory: false,
      requiresApproval: false,
      requiredCourseId: NO_PREREQUISITE,
    },
    {
      title: [required()],
    },
  );
  const [submitError, setSubmitError] = useState('');
  const [instructor, setInstructor] = useState<DirectoryUser | null>(null);
  const [audiences, setAudiences] = useState<string[]>([]);
  const error = validationError || submitError;

  const toggleAudience = (a: string) =>
    setAudiences((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a],
    );

  // Categorias geridas (ADMIN/RH) + categorias já usadas em cursos existentes.
  const { data: managedCategories } = useApiQuery<CourseCategoryManaged[]>(
    queryKeys.courses.categoriesManaged(),
    '/courses/categories/manage',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const { data: usedCategories } = useApiQuery<
    Array<{ category: string | null; count: number }>
  >(queryKeys.courses.categories(), '/courses/categories', {
    staleTime: STALE_TIME.SEMI_STATIC,
  });
  const categoryNames = Array.from(
    new Set([
      ...(managedCategories ?? []).filter((c) => c.isActive).map((c) => c.name),
      ...(usedCategories ?? []).map((c) => c.category).filter(Boolean),
    ] as string[]),
  ).sort((a, b) => a.localeCompare(b, 'pt'));
  const categoryItems = [
    { value: NO_SELECTION, label: 'Sem categoria' },
    ...categoryNames.map((n) => ({ value: n, label: n })),
  ];

  const { data: units } = useApiQuery<Array<{ id: number; name: string }>>(
    queryKeys.departments.units(),
    '/units',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const unitItems = [
    { value: NO_SELECTION, label: 'Sem unidade' },
    ...(units ?? []).map((u) => ({ value: u.name, label: u.name })),
  ];

  const { data: tree } = useApiQuery<DepartmentNode[]>(
    queryKeys.departments.tree(),
    '/departments/tree',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const deptItems = [
    { value: NO_DEPT, label: 'Sem departamento' },
    ...flattenTree(tree ?? []),
  ];

  const { data: existingCourses } = useApiQuery<PaginatedCourses>(
    queryKeys.courses.list({ limit: 100 }),
    '/courses?limit=100',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const prerequisiteItems = [
    { value: NO_PREREQUISITE, label: 'Nenhum' },
    ...(existingCourses?.data ?? []).map((c) => ({
      value: String(c.id),
      label: c.title,
    })),
  ];

  const createCourse = useApiMutation(
    () => {
      const payload: Record<string, unknown> = { title: form.title.trim() };
      const str = (v: string) => v.trim() || undefined;
      if (str(form.shortDescription))
        payload.shortDescription = form.shortDescription.trim();
      if (str(form.description)) payload.description = form.description.trim();
      if (form.category !== NO_SELECTION) payload.category = form.category;
      if (form.knowledgeArea !== NO_SELECTION)
        payload.knowledgeArea = form.knowledgeArea;
      if (str(form.internalCode))
        payload.internalCode = form.internalCode.trim();
      if (form.level) payload.level = form.level;
      if (form.type) payload.type = form.type;
      if (form.modality) payload.modality = form.modality;
      payload.language = form.language || 'pt';
      payload.visibility = form.visibility;
      payload.mandatory = form.mandatory;
      payload.requiresApproval = form.requiresApproval;
      payload.certificateEnabled = form.certificateEnabled;

      const hours = Number(form.workloadHours);
      if (form.workloadHours !== '' && Number.isFinite(hours) && hours >= 0) {
        payload.workloadHours = Math.trunc(hours);
      }
      const durationDays = Number(form.estimatedDurationDays);
      if (form.estimatedDurationDays !== '' && Number.isFinite(durationDays)) {
        payload.estimatedDurationDays = Math.trunc(durationDays);
      }
      const passing = Number(form.passingScore);
      if (form.passingScore !== '' && Number.isFinite(passing)) {
        payload.passingScore = Math.trunc(passing);
      }
      const minCompletion = Number(form.minCompletionPercent);
      if (form.minCompletionPercent !== '' && Number.isFinite(minCompletion)) {
        payload.minCompletionPercent = Math.trunc(minCompletion);
      }
      const certValidity = Number(form.certificateValidityDays);
      if (
        form.certificateValidityDays !== '' &&
        Number.isFinite(certValidity)
      ) {
        payload.certificateValidityDays = Math.trunc(certValidity);
      }
      if (str(form.certificateCriteria))
        payload.certificateCriteria = form.certificateCriteria.trim();

      if (form.startDate) payload.startDate = form.startDate;
      if (form.endDate) payload.endDate = form.endDate;
      if (form.unit !== NO_SELECTION) payload.unit = form.unit;
      if (form.departmentId !== NO_DEPT)
        payload.departmentId = Number(form.departmentId);
      if (form.requiredCourseId !== NO_PREREQUISITE)
        payload.requiredCourseId = Number(form.requiredCourseId);
      if (instructor) payload.primaryInstructorId = instructor.id;

      const tags = form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      if (tags.length) payload.tags = tags;
      if (audiences.length) payload.targetAudience = audiences;

      if (form.thumbnailUrl) payload.thumbnailUrl = form.thumbnailUrl;
      if (form.thumbnailUrl && form.thumbnailOriginalUrl)
        payload.thumbnailOriginalUrl = form.thumbnailOriginalUrl;
      return apiClient.post('/courses', payload);
    },
    {
      invalidateKeys: [queryKeys.courses.all],
      onSuccess: () => {
        onSuccess();
        onClose();
      },
      onError: () => setSubmitError('Erro ao criar curso. Verifique os dados.'),
    },
  );
  const loading = createCourse.isPending;

  const handleSubmit = withValidation(() => {
    setSubmitError('');
    createCourse.mutate(undefined);
  });

  const validateStep = (s: number): string => {
    if (s === 0 && !form.title.trim()) return 'Indique o título do curso.';
    return '';
  };
  const stepper = useStepper(CREATE_COURSE_MODAL_STEPS, validateStep);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title="Novo Curso"
        description="O curso é criado como rascunho. Publica-o depois na gestão de cursos."
        className="max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        <ModalSteps stepper={stepper} />
        <div className="mt-5 space-y-5">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-danger-subtle text-ink rounded-card text-sm">
              <AlertCircle size={16} strokeWidth={1.75} />
              {error}
            </div>
          )}

          <StepPanel stepper={stepper} index={0}>
            {/* Informações gerais */}
            <section className="space-y-4">
              <h3 className="m-0 text-xs font-bold uppercase tracking-wide text-ink-muted">
                Informações gerais
              </h3>

              <div className="grid grid-cols-1 gap-4">
                <FormField label="Título *" htmlFor="cc-title">
                  <Input
                    id="cc-title"
                    value={form.title}
                    onChange={(e) => setField('title', e.target.value)}
                    className="w-full"
                    placeholder="Ex: Introdução à Segurança da Informação"
                  />
                </FormField>

                <FormField
                  label="Descrição curta"
                  htmlFor="cc-shortDescription"
                >
                  <Input
                    id="cc-shortDescription"
                    value={form.shortDescription}
                    onChange={(e) =>
                      setField('shortDescription', e.target.value)
                    }
                    className="w-full"
                    placeholder="Uma frase que resume o curso"
                  />
                </FormField>

                <FormField label="Descrição" htmlFor="cc-description">
                  <Textarea
                    id="cc-description"
                    value={form.description}
                    onChange={(e) => setField('description', e.target.value)}
                    className="w-full"
                    rows={3}
                    placeholder="Objectivos, público-alvo, pré-requisitos…"
                  />
                </FormField>

                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Categoria" htmlFor="cc-category">
                    <Select
                      items={categoryItems}
                      value={form.category}
                      onValueChange={(v) => setField('category', v)}
                      className="w-full"
                    />
                  </FormField>
                  <FormField
                    label="Área de conhecimento"
                    htmlFor="cc-knowledgeArea"
                  >
                    <Select
                      items={[
                        { value: NO_SELECTION, label: 'Sem área' },
                        ...KNOWLEDGE_AREAS,
                      ]}
                      value={form.knowledgeArea}
                      onValueChange={(v) => setField('knowledgeArea', v)}
                      className="w-full"
                    />
                  </FormField>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <FormField label="Código do curso" htmlFor="cc-internalCode">
                    <Input
                      id="cc-internalCode"
                      value={form.internalCode}
                      onChange={(e) => setField('internalCode', e.target.value)}
                      className="w-full"
                      placeholder="Ex: SEC-101"
                    />
                  </FormField>
                  <FormField label="Nível" htmlFor="cc-level">
                    <Select
                      items={LEVEL_ITEMS}
                      value={form.level || undefined}
                      onValueChange={(v) => setField('level', v)}
                      className="w-full"
                      placeholder="Selecionar"
                    />
                  </FormField>
                  <FormField label="Idioma" htmlFor="cc-language">
                    <Input
                      id="cc-language"
                      value={form.language}
                      onChange={(e) => setField('language', e.target.value)}
                      className="w-full"
                      placeholder="pt"
                    />
                  </FormField>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Tipo" htmlFor="cc-type">
                    <Select
                      items={TYPE_ITEMS}
                      value={form.type || undefined}
                      onValueChange={(v) => setField('type', v)}
                      className="w-full"
                      placeholder="Selecionar"
                    />
                  </FormField>
                  <FormField label="Modalidade" htmlFor="cc-modality">
                    <Select
                      items={MODALITY_ITEMS}
                      value={form.modality || undefined}
                      onValueChange={(v) => setField('modality', v)}
                      className="w-full"
                      placeholder="Selecionar"
                    />
                  </FormField>
                </div>

                <FormField label="Visibilidade" htmlFor="cc-visibility">
                  <Select
                    items={VISIBILITY_ITEMS}
                    value={form.visibility}
                    onValueChange={(v) => setField('visibility', v)}
                    className="w-full"
                  />
                </FormField>

                <FormField
                  label="Tags (separadas por vírgula)"
                  htmlFor="cc-tags"
                >
                  <Input
                    id="cc-tags"
                    value={form.tags}
                    onChange={(e) => setField('tags', e.target.value)}
                    className="w-full"
                    placeholder="Ex: compliance, obrigatório, segurança"
                  />
                </FormField>

                <FormField label="Imagem do curso" htmlFor="cc-thumbnail">
                  <CourseImageField
                    adjustable
                    preview={{
                      title: form.title,
                      shortDescription: form.shortDescription,
                      category:
                        form.category === NO_SELECTION ? null : form.category,
                      workloadHours: Number(form.workloadHours) || null,
                    }}
                    value={form.thumbnailUrl || null}
                    onChange={(v) => setField('thumbnailUrl', v ?? '')}
                    originalValue={form.thumbnailOriginalUrl || null}
                    onOriginalChange={(v) =>
                      setField('thumbnailOriginalUrl', v ?? '')
                    }
                  />
                </FormField>
              </div>
            </section>
          </StepPanel>
          <StepPanel stepper={stepper} index={1}>
            {/* Configuração académica */}
            <section className="space-y-4 border-t border-border pt-4">
              <h3 className="m-0 text-xs font-bold uppercase tracking-wide text-ink-muted">
                Configuração académica
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <FormField label="Carga horária (h)" htmlFor="cc-workloadHours">
                  <Input
                    id="cc-workloadHours"
                    type="number"
                    min={0}
                    value={form.workloadHours}
                    onChange={(e) => setField('workloadHours', e.target.value)}
                    className="w-full"
                    placeholder="Ex: 8"
                  />
                </FormField>
                <FormField
                  label="Duração estimada (dias)"
                  htmlFor="cc-estimatedDurationDays"
                >
                  <Input
                    id="cc-estimatedDurationDays"
                    type="number"
                    min={0}
                    value={form.estimatedDurationDays}
                    onChange={(e) =>
                      setField('estimatedDurationDays', e.target.value)
                    }
                    className="w-full"
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <FormField label="Data de início" htmlFor="cc-startDate">
                  <Input
                    id="cc-startDate"
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setField('startDate', e.target.value)}
                    className="w-full"
                  />
                </FormField>
                <FormField label="Data de término" htmlFor="cc-endDate">
                  <Input
                    id="cc-endDate"
                    type="date"
                    value={form.endDate}
                    onChange={(e) => setField('endDate', e.target.value)}
                    className="w-full"
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <FormField
                  label="Nota mínima de aprovação (%)"
                  htmlFor="cc-passingScore"
                >
                  <Input
                    id="cc-passingScore"
                    type="number"
                    min={0}
                    max={100}
                    value={form.passingScore}
                    onChange={(e) => setField('passingScore', e.target.value)}
                    className="w-full"
                  />
                </FormField>
                <FormField
                  label="% mínima de conclusão"
                  htmlFor="cc-minCompletionPercent"
                >
                  <Input
                    id="cc-minCompletionPercent"
                    type="number"
                    min={0}
                    max={100}
                    value={form.minCompletionPercent}
                    onChange={(e) =>
                      setField('minCompletionPercent', e.target.value)
                    }
                    className="w-full"
                  />
                </FormField>
              </div>

              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-xs text-ink-muted">
                  <Checkbox
                    checked={form.mandatory}
                    onChange={(e) => setField('mandatory', e.target.checked)}
                    size="sm"
                  />
                  Formação obrigatória
                </label>
                <label className="flex items-center gap-2 text-xs text-ink-muted">
                  <Checkbox
                    checked={form.requiresApproval}
                    onChange={(e) =>
                      setField('requiresApproval', e.target.checked)
                    }
                    size="sm"
                  />
                  Requer aprovação para inscrição
                </label>
                <label className="flex items-center gap-2 text-xs text-ink-muted">
                  <Checkbox
                    checked={form.certificateEnabled}
                    onChange={(e) =>
                      setField('certificateEnabled', e.target.checked)
                    }
                    size="sm"
                  />
                  Emite certificado
                </label>
              </div>

              {form.certificateEnabled && (
                <div className="grid grid-cols-2 gap-3">
                  <CertificateCriteriaField
                    idPrefix="cc-certificateCriteria"
                    value={form.certificateCriteria}
                    onChange={(v) => setField('certificateCriteria', v)}
                  />
                  <FormField
                    label="Validade do certificado (dias)"
                    htmlFor="cc-certificateValidityDays"
                  >
                    <Input
                      id="cc-certificateValidityDays"
                      type="number"
                      min={0}
                      value={form.certificateValidityDays}
                      onChange={(e) =>
                        setField('certificateValidityDays', e.target.value)
                      }
                      className="w-full"
                      placeholder="Sem expiração"
                    />
                  </FormField>
                </div>
              )}
            </section>
          </StepPanel>
          <StepPanel stepper={stepper} index={2}>
            {/* Organização */}
            <section className="space-y-4 border-t border-border pt-4">
              <h3 className="m-0 text-xs font-bold uppercase tracking-wide text-ink-muted">
                Organização
              </h3>

              <DepartmentUserPicker
                label="Instrutor principal"
                htmlFor="cc-instructor"
                value={instructor}
                onChange={setInstructor}
              />

              <div className="grid grid-cols-2 gap-3">
                <FormField
                  label="Departamento responsável"
                  htmlFor="cc-department"
                >
                  <Select
                    items={deptItems}
                    value={form.departmentId}
                    onValueChange={(v) => setField('departmentId', v)}
                    className="w-full"
                  />
                </FormField>
                <FormField label="Unidade" htmlFor="cc-unit">
                  <Select
                    items={unitItems}
                    value={form.unit}
                    onValueChange={(v) => setField('unit', v)}
                    className="w-full"
                  />
                </FormField>
              </div>

              <FormField
                label="Curso pré-requisito"
                htmlFor="cc-requiredCourse"
              >
                <Select
                  items={prerequisiteItems}
                  value={form.requiredCourseId}
                  onValueChange={(v) => setField('requiredCourseId', v)}
                  className="w-full"
                />
              </FormField>

              <FormField label="Público-alvo" htmlFor="cc-targetAudience">
                <div
                  id="cc-targetAudience"
                  role="group"
                  className="flex flex-wrap gap-2"
                >
                  {TARGET_AUDIENCES.map((a) => {
                    const active = audiences.includes(a);
                    return (
                      <button
                        key={a}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleAudience(a)}
                        className={
                          active
                            ? 'rounded-full border-[1.5px] border-brand bg-brand px-3 py-1.5 text-sm text-white'
                            : 'rounded-full border-[1.5px] border-field bg-surface px-3 py-1.5 text-sm text-field-ink hover:bg-field-soft'
                        }
                      >
                        {a}
                      </button>
                    );
                  })}
                </div>
              </FormField>
            </section>
          </StepPanel>
        </div>

        <StepFooter stepper={stepper} onCancel={onClose}>
          <Button
            className="flex-1 justify-center"
            onClick={handleSubmit}
            loading={loading}
          >
            {loading ? 'A criar...' : 'Criar Curso'}
          </Button>
        </StepFooter>
      </ModalContent>
    </Modal>
  );
}
