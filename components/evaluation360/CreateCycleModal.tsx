// components/evaluation360/CreateCycleModal.tsx
// Modal "Novo Ciclo" do separador "Ciclos" da Avaliação 360º.
//
// Antes submetia para POST /evaluations/cycles — o módulo ERRADO (`evaluation`,
// singular: review de performance geral, não a 360º real). Corrigido para
// falar com o módulo evaluation360.controller.ts (`/evaluation360/cycles`),
// que tem competências/avaliadores/pesos por papel próprios.
//
// Não expõe escolha de modelo (fica sempre DEG_360, único pedido). Por
// omissão também não mostra o picker de competências: o backend
// (createCycle→attachStandardCompetencies) anexa sozinho as 8 competências
// fixas da INNOVA + 1 questão cada quando o ciclo é criado sem
// `competencies` — mas docs/evaluation360.md §3 "Competências avaliadas"
// pede para poder escolher outras do catálogo real (módulo Competencies),
// por isso há um toggle "Escolher competências específicas" que expõe esse
// picker (peso + obrigatória/opcional por competência). Quando usado, o
// backend gera a mesma questão FREQUENCY por omissão que geraria para as 8
// fixas (attachDefaultQuestions em evaluation360.service.ts), senão o ciclo
// ficava sem nenhuma questão preenchível.
//
// Também expõe Configuração/Privacidade/Ligações do §3 que já existem como
// campos reais do Eval360Cycle mas que a versão anterior deste modal não
// mostrava: anonymityMode, quorumMinimum, gracePeriodDays, linkedToPdi/
// Bonus/Okrs. Não expõe "Comunicação" (notificação inicial/lembretes/
// mensagem personalizada) nem "código"/"objetivo" separados — nenhum destes
// existe como campo em Eval360Cycle (schema.prisma); lembretes são enviados
// depois, ad-hoc, via POST /evaluation360/cycles/:id/reminders.
//
// Botão único "Criar e Distribuir" em vez do fluxo manual
// suggest→assign→approve→invite: cria o ciclo, adiciona todos os
// utilizadores activos dos departamentos escolhidos como participantes
// (addParticipantsByDepartment) e distribui automaticamente os avaliadores
// (distribute) — só ADMIN/GESTOR/RH/DIRECTOR/LIDER chegam a ver este modal
// (ver EVAL_CREATOR_ROLES em Evaluation360View.tsx).

'use client';

import { useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { useFormValidation } from '@/hooks/useFormValidation';
import { required } from '@/lib/validation';
import { useToast } from '@/providers/ToastProvider';
import { useDepartmentOptions } from './cycleData';
import type { QuestionnaireListItem } from './types';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Checkbox } from '@/components/ui/Checkbox';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

export interface CreateCycleModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

// Espelha o enum Eval360CycleType do backend (evaluation360.dto.ts).
const TYPE_LABEL: Record<string, string> = {
  TRIMESTRAL: 'Trimestral',
  SEMESTRAL: 'Semestral',
  ANUAL: 'Anual',
  PROJECT: 'Por Projecto',
  CUSTOM: 'Personalizado',
};
const TYPE_ITEMS = Object.entries(TYPE_LABEL).map(([value, label]) => ({
  value,
  label,
}));

// Duração em meses das periodicidades fixas; PROJECT/CUSTOM não têm duração
// conhecida, por isso a data de fim fica a cargo do utilizador.
const TYPE_MONTHS: Record<string, number> = {
  TRIMESTRAL: 3,
  SEMESTRAL: 6,
  ANUAL: 12,
};

// Fim = início + N meses − 1 dia (ex.: 01/01 + 3 meses → 31/03). Aritmética
// em partes numéricas para evitar desvios de fuso horário.
function computeEndDate(start: string, type: string): string {
  const months = TYPE_MONTHS[type];
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(start);
  if (!months || !m) return '';
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const lastDayOfTarget = new Date(Date.UTC(y, mo - 1 + months + 1, 0));
  const day = Math.min(d, lastDayOfTarget.getUTCDate());
  const end = new Date(Date.UTC(y, mo - 1 + months, day - 1));
  return end.toISOString().slice(0, 10);
}

// Espelha o enum EvaluatorRole do backend. Pesos por omissão pedidos: 10%
// autoavaliação, 30% gestor directo, 20% pares (mesma função), 40%
// equipa/subordinados — soma 100.
const WEIGHT_TYPES = [
  'SELF',
  'MANAGER',
  'PEER',
  'SUBORDINATE',
  'EXTERNAL',
] as const;
type WeightType = (typeof WEIGHT_TYPES)[number];
const WEIGHT_LABEL: Record<WeightType, string> = {
  SELF: 'Autoavaliação',
  MANAGER: 'Gestor directo',
  PEER: 'Pares (mesma função)',
  SUBORDINATE: 'Equipa / Subordinados',
  EXTERNAL: 'Externo',
};
const DEFAULT_WEIGHTS: Record<WeightType, string> = {
  SELF: '10',
  MANAGER: '30',
  PEER: '20',
  SUBORDINATE: '40',
  EXTERNAL: '0',
};

// Espelha o enum AnonymityMode do backend.
const ANONYMITY_LABEL: Record<string, string> = {
  ANONYMOUS: 'Anónimo (identidade do avaliador nunca é revelada)',
  SEMI_ANONYMOUS: 'Semi-anónimo (visível apenas para RH)',
  OPEN: 'Aberto (identidade visível para o avaliado)',
};
const ANONYMITY_ITEMS = Object.entries(ANONYMITY_LABEL).map(
  ([value, label]) => ({
    value,
    label,
  }),
);

interface CompetencyOption {
  id: number;
  name: string;
  category?: string;
  scaleMin?: number;
  scaleMax?: number;
}

interface CreatedCycle {
  id: string;
}

const CREATE_CYCLE_MODAL_STEPS = [
  'Ciclo',
  'Participantes',
  'Questionário',
  'Regras',
] as const;

export function CreateCycleModal({
  onClose,
  onSuccess,
}: CreateCycleModalProps) {
  const notify = useToast();
  const { options: departmentOptions, loading: departmentsLoading } =
    useDepartmentOptions();
  const {
    values: form,
    setField,
    errorMessage: validationError,
    handleSubmit: withValidation,
  } = useFormValidation(
    {
      name: '',
      type: 'SEMESTRAL',
      description: '',
      startDate: '',
      endDate: '',
    },
    { name: [required()] },
  );

  const [departmentIds, setDepartmentIds] = useState<string[]>([]);
  const [weights, setWeights] =
    useState<Record<WeightType, string>>(DEFAULT_WEIGHTS);
  const [submitError, setSubmitError] = useState('');

  // docs/evaluation360.md §3 "Configuração" + "Privacidade" — campos reais
  // do Eval360Cycle (schema.prisma), valores por omissão iguais aos do
  // modelo (@default).
  const [anonymityMode, setAnonymityMode] = useState('ANONYMOUS');
  const [quorumMinimum, setQuorumMinimum] = useState('3');
  const [gracePeriodDays, setGracePeriodDays] = useState('3');
  const [linkedToPdi, setLinkedToPdi] = useState(true);
  const [linkedToBonus, setLinkedToBonus] = useState(false);
  const [linkedToOkrs, setLinkedToOkrs] = useState(false);

  // docs/evaluation360.md §3 "Competências avaliadas" — por omissão o
  // backend anexa sozinho as 8 competências-padrão da INNOVA
  // (attachStandardCompetencies) quando `competencies` vem vazio/omitido;
  // aqui só se sobrepõe esse comportamento quando o utilizador escolhe
  // explicitamente competências específicas do catálogo real (módulo
  // Competencies — nunca uma segunda lista independente).
  const [useCustomCompetencies, setUseCustomCompetencies] = useState(false);
  const [competencySelection, setCompetencySelection] = useState<
    Record<number, { weight: string; isRequired: boolean }>
  >({});

  // Questionário (docs/evaluation360.md §6): quando escolhido, o backend
  // semeia competências + perguntas do ciclo a partir dele e ignora as
  // competências avulsas/padrão. Só os publicados são oferecidos.
  const NO_QUESTIONNAIRE = 'NONE';
  const [questionnaireId, setQuestionnaireId] = useState(NO_QUESTIONNAIRE);
  const usingQuestionnaire = questionnaireId !== NO_QUESTIONNAIRE;
  const { data: questionnairesData } = useApiQuery<{
    data: QuestionnaireListItem[];
    total: number;
  }>(
    queryKeys.evaluation360.questionnaires({
      tenantId: 'default',
      limit: '100',
      status: 'PUBLISHED',
    }),
    '/evaluation360/questionnaires',
    {
      params: { tenantId: 'default', limit: '100', status: 'PUBLISHED' },
      staleTime: STALE_TIME.DYNAMIC,
    },
  );
  const questionnaireItems = [
    {
      value: NO_QUESTIONNAIRE,
      label: 'Nenhum — usar as competências-padrão da INNOVA',
    },
    ...(questionnairesData?.data ?? []).map((q) => ({
      value: q.id,
      label: `${q.name} (${q.questionCount} perguntas)`,
    })),
  ];

  const { data: competencyCatalogue, isLoading: competenciesLoading } =
    useApiQuery<CompetencyOption[]>(
      queryKeys.evaluation360.competencies(),
      '/evaluation360/competencies',
      {
        enabled: useCustomCompetencies,
        staleTime: STALE_TIME.STATIC,
      },
    );

  const toggleCompetency = (id: number) =>
    setCompetencySelection((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = { weight: '1', isRequired: true };
      return next;
    });
  const setCompetencyWeight = (id: number, weight: string) =>
    setCompetencySelection((prev) =>
      prev[id] ? { ...prev, [id]: { ...prev[id], weight } } : prev,
    );
  const toggleCompetencyRequired = (id: number) =>
    setCompetencySelection((prev) =>
      prev[id]
        ? { ...prev, [id]: { ...prev[id], isRequired: !prev[id].isRequired } }
        : prev,
    );
  const selectedCompetencyIds = Object.keys(competencySelection).map(Number);

  const weightPayload = useMemo(
    () =>
      Object.fromEntries(
        WEIGHT_TYPES.map((type) => [
          `weight${type.charAt(0)}${type.slice(1).toLowerCase()}`,
          Number(weights[type]) || 0,
        ]),
      ) as Record<string, number>,
    [weights],
  );
  const weightTotal = WEIGHT_TYPES.reduce(
    (s, t) => s + (Number(weights[t]) || 0),
    0,
  );

  const toggleDepartment = (id: string) =>
    setDepartmentIds((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id],
    );

  const createAndDistribute = useApiMutation(
    async () => {
      const cycle = await apiClient.post<CreatedCycle>(
        '/evaluation360/cycles',
        {
          tenantId: 'default',
          name: form.name.trim(),
          model: 'DEG_360',
          type: form.type,
          startDate: form.startDate,
          endDate: form.endDate,
          ...weightPayload,
          anonymityMode,
          quorumMinimum: Number(quorumMinimum) || 3,
          gracePeriodDays: Number(gracePeriodDays) || 0,
          linkedToPdi,
          linkedToBonus,
          linkedToOkrs,
          ...(form.description.trim()
            ? { description: form.description.trim() }
            : {}),
          ...(usingQuestionnaire ? { questionnaireId } : {}),
          ...(!usingQuestionnaire &&
          useCustomCompetencies &&
          selectedCompetencyIds.length > 0
            ? {
                competencies: selectedCompetencyIds.map((id, order) => ({
                  competencyId: String(id),
                  weight: Number(competencySelection[id].weight) || 1,
                  isRequired: competencySelection[id].isRequired,
                  order,
                })),
              }
            : {}),
        },
      );
      await apiClient.post(
        `/evaluation360/cycles/${cycle.id}/participants/by-department`,
        {
          departmentIds,
        },
      );
      return apiClient.post(`/evaluation360/cycles/${cycle.id}/distribute`);
    },
    {
      // .all (não só .cycles()) — a aba "Avaliações 360°" (cyclesList, ver
      // EvaluationCyclesTab.tsx) tem uma chave própria com os filtros activos
      // que .cycles() sozinho não invalida (prefixos de queryKey diferentes).
      invalidateKeys: [queryKeys.evaluation360.all],
      onSuccess: () => {
        notify({
          title: 'Ciclo criado e distribuído',
          description:
            'Os avaliadores (autoavaliação, gestor, pares e equipa) já foram atribuídos e convidados.',
          intent: 'success',
        });
        onSuccess();
        onClose();
      },
      onError: () =>
        setSubmitError(
          'Erro ao criar/distribuir o ciclo. Verifica os dados e tenta de novo.',
        ),
    },
  );
  const loading = createAndDistribute.isPending;

  const localError = (() => {
    if (!form.startDate || !form.endDate)
      return 'Indica as datas de início e fim.';
    if (form.endDate < form.startDate)
      return 'A data de fim não pode ser anterior à de início.';
    if (departmentIds.length === 0)
      return 'Escolhe pelo menos um departamento a avaliar.';
    if (weightTotal !== 100)
      return `Os pesos por papel têm de somar 100 (soma actual: ${weightTotal}).`;
    if (
      !usingQuestionnaire &&
      useCustomCompetencies &&
      selectedCompetencyIds.length === 0
    )
      return 'Escolhe pelo menos uma competência do catálogo, ou desliga "Escolher competências específicas" para usar as 8 competências-padrão.';
    return '';
  })();

  const error = validationError || submitError || localError;

  const handleSubmit = withValidation(() => {
    setSubmitError('');
    if (localError) return;
    createAndDistribute.mutate(undefined);
  });

  const validateStep = (s: number): string => {
    if (s === 0 && !form.name.trim()) return 'Indique o nome do ciclo.';
    return '';
  };
  const stepper = useStepper(CREATE_CYCLE_MODAL_STEPS, validateStep);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title="Novo Ciclo de Avaliação 360°"
        description="Cria o ciclo com as 8 competências-padrão da INNOVA e distribui os avaliadores automaticamente."
        className="max-w-lg max-h-[90vh] overflow-y-auto"
      >
        <ModalSteps stepper={stepper} />
        <div className="mt-5 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-danger-subtle text-danger-ink rounded-card text-sm">
              <AlertCircle size={16} strokeWidth={1.75} />
              {error}
            </div>
          )}

          <StepPanel stepper={stepper} index={0}>
            <FormField label="Nome *" htmlFor="cyc-name">
              <Input
                id="cyc-name"
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                className="w-full"
                placeholder="Ex.: Avaliação 360° Semestral 2026 — S1"
              />
            </FormField>

            <FormField label="Periodicidade *" htmlFor="cyc-type">
              <Select
                items={TYPE_ITEMS}
                value={form.type || undefined}
                onValueChange={(v) => {
                  setField('type', v);
                  const end = computeEndDate(form.startDate, v);
                  if (end) setField('endDate', end);
                }}
                className="w-full"
                placeholder="Selecionar periodicidade"
              />
            </FormField>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="Início *" htmlFor="cyc-start">
                <Input
                  id="cyc-start"
                  type="date"
                  value={form.startDate}
                  onChange={(e) => {
                    setField('startDate', e.target.value);
                    const end = computeEndDate(e.target.value, form.type);
                    if (end) setField('endDate', end);
                  }}
                  className="w-full"
                />
              </FormField>
              <FormField label="Fim *" htmlFor="cyc-end">
                <Input
                  id="cyc-end"
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setField('endDate', e.target.value)}
                  className="w-full"
                />
              </FormField>
            </div>

            <FormField label="Descrição" htmlFor="cyc-description">
              <Textarea
                id="cyc-description"
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
                className="w-full"
                rows={2}
                placeholder="Âmbito, objectivos, notas para os participantes…"
              />
            </FormField>
          </StepPanel>
          <StepPanel stepper={stepper} index={1}>
            <div>
              <span className="font-body text-sm font-medium text-ink">
                Departamentos a avaliar *
              </span>
              <p className="mt-1 mb-2 font-body text-xs text-ink-muted">
                Todos os colaboradores activos destes departamentos entram como
                participantes; cada um é avaliado pelos colegas do mesmo
                departamento, pelo gestor directo e pela sua equipa.
              </p>
              <div className="max-h-40 overflow-y-auto rounded-card border border-border p-2 space-y-1">
                {departmentsLoading && <Skeleton rows={3} />}
                {!departmentsLoading && departmentOptions.length === 0 && (
                  <EmptyState
                    variant="inline"
                    title="Nenhum departamento encontrado"
                  />
                )}
                {departmentOptions.map((d) => (
                  <label
                    key={d.value}
                    className="flex items-center gap-2 rounded-control px-1 py-1 font-body text-sm text-ink hover:bg-surface-sunken"
                  >
                    <Checkbox
                      checked={departmentIds.includes(d.value)}
                      onChange={() => toggleDepartment(d.value)}
                    />
                    {d.label}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between">
                <span className="font-body text-sm font-medium text-ink">
                  Pesos por papel do avaliador
                </span>
                <span
                  className={
                    weightTotal === 100
                      ? 'font-body text-xs text-success-ink'
                      : 'font-body text-xs text-danger-ink'
                  }
                >
                  Total: {weightTotal} / 100
                </span>
              </div>
              <p className="mt-1 mb-2 font-body text-xs text-ink-muted">
                A soma tem de dar 100. Valores por omissão: 10% autoavaliação,
                30% gestor directo, 20% pares, 40% equipa/subordinados.
              </p>
              <div className="space-y-2">
                {WEIGHT_TYPES.map((type) => (
                  <div key={type} className="flex items-center gap-3">
                    <label
                      htmlFor={`cyc-w-${type}`}
                      className="flex-1 font-body text-sm text-ink-muted"
                    >
                      {WEIGHT_LABEL[type]}
                    </label>
                    <Input
                      id={`cyc-w-${type}`}
                      type="number"
                      min={0}
                      max={100}
                      value={weights[type]}
                      onChange={(e) =>
                        setWeights((w) => ({ ...w, [type]: e.target.value }))
                      }
                      className="w-24"
                    />
                  </div>
                ))}
              </div>
            </div>
          </StepPanel>
          <StepPanel stepper={stepper} index={2}>
            <FormField
              label="Questionário"
              htmlFor="cyc-questionnaire"
              hint="Usa um questionário publicado para definir as competências e perguntas do ciclo. Cria-os no separador Questionários."
            >
              <Select
                items={questionnaireItems}
                value={questionnaireId}
                onValueChange={setQuestionnaireId}
                className="w-full"
              />
            </FormField>

            {!usingQuestionnaire && (
              <div>
                <label className="flex items-center gap-2 font-body text-sm font-medium text-ink">
                  <Checkbox
                    checked={useCustomCompetencies}
                    onChange={(e) => setUseCustomCompetencies(e.target.checked)}
                  />
                  Escolher competências específicas do catálogo
                </label>
                <p className="mt-1 mb-2 font-body text-xs text-ink-muted">
                  Por omissão o ciclo usa as 8 competências-padrão da INNOVA.
                  Aqui podes escolher outras do módulo Competências e ajustar o
                  peso e se são obrigatórias.
                </p>
                {useCustomCompetencies && (
                  <div className="max-h-48 overflow-y-auto rounded-card border border-border p-2 space-y-1">
                    {competenciesLoading && <Skeleton rows={3} />}
                    {!competenciesLoading &&
                      (competencyCatalogue ?? []).length === 0 && (
                        <EmptyState
                          variant="inline"
                          title="Nenhuma competência encontrada no catálogo"
                        />
                      )}
                    {(competencyCatalogue ?? []).map((c) => {
                      const selection = competencySelection[c.id];
                      return (
                        <div
                          key={c.id}
                          className="rounded-control px-1 py-1 hover:bg-surface-sunken"
                        >
                          <label className="flex items-center gap-2 font-body text-sm text-ink">
                            <Checkbox
                              checked={!!selection}
                              onChange={() => toggleCompetency(c.id)}
                            />
                            {c.name}
                          </label>
                          {selection && (
                            <div className="mt-1 ml-6 flex items-center gap-3">
                              <label
                                htmlFor={`cyc-comp-w-${c.id}`}
                                className="font-body text-xs text-ink-muted"
                              >
                                Peso
                              </label>
                              <Input
                                id={`cyc-comp-w-${c.id}`}
                                type="number"
                                min={0}
                                value={selection.weight}
                                onChange={(e) =>
                                  setCompetencyWeight(c.id, e.target.value)
                                }
                                className="w-20"
                              />
                              <label className="flex items-center gap-2 font-body text-xs text-ink-muted">
                                <Checkbox
                                  checked={selection.isRequired}
                                  onChange={() =>
                                    toggleCompetencyRequired(c.id)
                                  }
                                />
                                Obrigatória
                              </label>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </StepPanel>
          <StepPanel stepper={stepper} index={3}>
            <FormField label="Modo de anonimato" htmlFor="cyc-anonymity">
              <Select
                items={ANONYMITY_ITEMS}
                value={anonymityMode}
                onValueChange={setAnonymityMode}
                className="w-full"
              />
            </FormField>

            <div className="grid grid-cols-2 gap-3">
              <FormField
                label="Nº mínimo p/ mostrar resultados"
                htmlFor="cyc-quorum"
                hint="Abaixo deste nº de respostas, os scores desse grupo ficam ocultos (protege o anonimato)."
              >
                <Input
                  id="cyc-quorum"
                  type="number"
                  min={1}
                  value={quorumMinimum}
                  onChange={(e) => setQuorumMinimum(e.target.value)}
                  className="w-full"
                />
              </FormField>
              <FormField
                label="Dias de tolerância após o prazo"
                htmlFor="cyc-grace"
              >
                <Input
                  id="cyc-grace"
                  type="number"
                  min={0}
                  value={gracePeriodDays}
                  onChange={(e) => setGracePeriodDays(e.target.value)}
                  className="w-full"
                />
              </FormField>
            </div>

            <div>
              <span className="font-body text-sm font-medium text-ink">
                Ligações
              </span>
              <p className="mt-1 mb-2 font-body text-xs text-ink-muted">
                Os resultados deste ciclo podem alimentar outros módulos.
              </p>
              <div className="space-y-1">
                <label className="flex items-center gap-2 font-body text-sm text-ink">
                  <Checkbox
                    checked={linkedToPdi}
                    onChange={(e) => setLinkedToPdi(e.target.checked)}
                  />
                  Gera lacunas de competência no PDI
                </label>
                <label className="flex items-center gap-2 font-body text-sm text-ink">
                  <Checkbox
                    checked={linkedToBonus}
                    onChange={(e) => setLinkedToBonus(e.target.checked)}
                  />
                  Resultado conta para bónus
                </label>
                <label className="flex items-center gap-2 font-body text-sm text-ink">
                  <Checkbox
                    checked={linkedToOkrs}
                    onChange={(e) => setLinkedToOkrs(e.target.checked)}
                  />
                  Resultado conta para OKRs
                </label>
              </div>
            </div>
          </StepPanel>
        </div>

        <StepFooter stepper={stepper} onCancel={onClose}>
          <Button
            className="flex-1 justify-center"
            onClick={handleSubmit}
            loading={loading}
          >
            {loading ? 'A criar e distribuir...' : 'Criar e Distribuir'}
          </Button>
        </StepFooter>
      </ModalContent>
    </Modal>
  );
}
