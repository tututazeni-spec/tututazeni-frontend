// hooks/useWorkforcePlanning.ts
// Dados do módulo 12 — Planeamento da Força de Trabalho (docs/planeamento-forca-de-trabalho.md).
// Toda a invalidação passa por queryKeys.workforcePlanning.all.

import { useApiMutation, useApiQuery } from './useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import type {
  AiSummary,
  ReportKind,
  ApprovedVsRealRow,
  BudgetCompare,
  BudgetDetail,
  BudgetRow,
  BudgetVsActual,
  CompetencyOption,
  CreateNeedBody,
  CreatePlanBody,
  CreateScenarioBody,
  CsvExport,
  DepartmentOption,
  GapAnalysisDetail,
  GapAnalysisRow,
  GapPeople,
  HeadcountCheck,
  HeadcountCurrent,
  HeadcountException,
  HeadcountGroupBy,
  HeadcountKpis,
  HeadcountMovements,
  HeadcountSnapshot,
  HiringNeed,
  NeedAction,
  NeedKpis,
  NeedsConsolidated,
  NineBoxCell,
  Page,
  PlanCompare,
  PlanVersionDetail,
  PlanVsActual,
  PositionPlanLine,
  MovementLine,
  ProductivityByDepartment,
  ProductivityDashboard,
  ProductivityMetric,
  ScenarioCompare,
  ScenarioDetail,
  ScenarioRow,
  SkillRequirement,
  SkillsOverview,
  SuccessionAlerts,
  SuccessionOverview,
  SuccessionPipeline,
  SuggestionKind,
  SuggestionStatus,
  WfpJob,
  WfpOverview,
  WfpPlan,
  WfpSettings,
  WfpSettingsPatch,
  WfpSuggestion,
  WorkflowAction,
  ForecastFactors,
  RatioConfig,
  WfpForecastMethod,
  MetricKind,
  SkillScope,
  SkillStrategy,
  SkillTrend,
  GapStatus,
  BudgetCategory,
} from '@/components/workforce-planning/types';

const BASE = '/workforce-planning';
const ALL = [queryKeys.workforcePlanning.all];
const key = (area: string, params?: unknown) =>
  queryKeys.workforcePlanning.area(area, params);

// ─── Base ────────────────────────────────────────────────────────────────

export const useWfpSettings = (enabled = true) =>
  useApiQuery<WfpSettings>(key('settings'), `${BASE}/settings`, {
    enabled,
    staleTime: STALE_TIME.SEMI_STATIC,
  });

export const useUpdateWfpSettings = () =>
  useApiMutation<WfpSettings, WfpSettingsPatch>(
    (body) => apiClient.patch<WfpSettings>(`${BASE}/settings`, body),
    { invalidateKeys: ALL },
  );

export interface WfpLookups {
  departments: DepartmentOption[];
  positions: { id: number; name: string; departmentId: number | null }[];
  competencies: (CompetencyOption & { isCritical: boolean })[];
}

export const useWfpLookups = (enabled = true) =>
  useApiQuery<WfpLookups>(key('lookups'), `${BASE}/overview/lookups`, {
    enabled,
    staleTime: STALE_TIME.SEMI_STATIC,
  });

export const useWfpOverview = (enabled = true) =>
  useApiQuery<WfpOverview>(key('overview'), `${BASE}/overview`, {
    enabled,
    staleTime: STALE_TIME.DYNAMIC,
  });

// ─── Headcount (12.2) ────────────────────────────────────────────────────

export const useHeadcountKpis = () =>
  useApiQuery<HeadcountKpis>(key('headcount-kpis'), `${BASE}/headcount/kpis`);

export const useHeadcountCurrent = (groupBy: HeadcountGroupBy) =>
  useApiQuery<HeadcountCurrent>(
    key('headcount-current', groupBy),
    `${BASE}/headcount/current`,
    { params: { groupBy } },
  );

export const useApprovedVsReal = () =>
  useApiQuery<{ rows: ApprovedVsRealRow[] }>(
    key('approved-vs-real'),
    `${BASE}/headcount/approved-vs-real`,
  );

export const useHeadcountMovements = (from?: string, to?: string) =>
  useApiQuery<HeadcountMovements>(
    key('headcount-movements', { from, to }),
    `${BASE}/headcount/movements`,
    { params: { from, to } },
  );

export const useHeadcountSnapshots = (departmentId?: number) =>
  useApiQuery<{ rows: HeadcountSnapshot[] }>(
    key('snapshots', departmentId),
    `${BASE}/headcount/snapshots`,
    { params: { departmentId } },
  );

export const useTakeSnapshot = () =>
  useApiMutation<{ period: string; headcount: number }, void>(
    () => apiClient.post(`${BASE}/headcount/snapshots`),
    { invalidateKeys: ALL },
  );

export const useHeadcountCheck = (
  departmentId: number | undefined,
  quantity: number,
) =>
  useApiQuery<HeadcountCheck>(
    key('headcount-check', { departmentId, quantity }),
    `${BASE}/headcount/check`,
    { params: { departmentId, quantity }, enabled: departmentId !== undefined },
  );

export const useHeadcountExceptions = () =>
  useApiQuery<HeadcountException[]>(
    key('exceptions'),
    `${BASE}/headcount/exceptions`,
  );

export const useDecideException = () =>
  useApiMutation<
    HeadcountException,
    { id: string; approve: boolean; note?: string }
  >(
    ({ id, ...body }) =>
      apiClient.post(`${BASE}/headcount/exceptions/${id}/decide`, body),
    { invalidateKeys: ALL },
  );

// ─── Planos (12.1) ───────────────────────────────────────────────────────

export const useWfpPlans = () =>
  useApiQuery<WfpPlan[]>(key('plans'), `${BASE}/plans`);

export const useCreatePlan = () =>
  useApiMutation<WfpPlan, CreatePlanBody>(
    (body) => apiClient.post<WfpPlan>(`${BASE}/plans`, body),
    { invalidateKeys: ALL },
  );

export const usePlanVersion = (versionId: string | null) =>
  useApiQuery<PlanVersionDetail>(
    key('plan-version', versionId),
    `${BASE}/plans/versions/${versionId}`,
    { enabled: !!versionId },
  );

export const usePlanVsActual = (versionId: string | null) =>
  useApiQuery<PlanVsActual>(
    key('plan-vs-actual', versionId),
    `${BASE}/plans/versions/${versionId}/vs-actual`,
    { enabled: !!versionId },
  );

export const usePlanCompare = (a: string | null, b: string | null) =>
  useApiQuery<PlanCompare>(
    key('plan-compare', { a, b }),
    `${BASE}/plans/versions/${a}/compare/${b}`,
    { enabled: !!a && !!b && a !== b },
  );

export const useUpdateFactors = () =>
  useApiMutation<
    unknown,
    {
      versionId: string;
      factors?: ForecastFactors;
      ratioConfig?: RatioConfig;
      notes?: string;
      label?: string;
    }
  >(
    ({ versionId, ...body }) =>
      apiClient.put(`${BASE}/plans/versions/${versionId}/factors`, body),
    { invalidateKeys: ALL },
  );

export const useRunForecast = () =>
  useApiMutation<
    { lines: number; movements: number; method: string },
    { versionId: string; method?: WfpForecastMethod }
  >(
    ({ versionId, method }) =>
      apiClient.post(`${BASE}/plans/versions/${versionId}/forecast`, {
        method,
      }),
    { invalidateKeys: ALL },
  );

export const useReplaceLines = () =>
  useApiMutation<unknown, { versionId: string; lines: PositionPlanLine[] }>(
    ({ versionId, lines }) =>
      apiClient.put(`${BASE}/plans/versions/${versionId}/positions`, {
        lines: lines.map((l) => ({
          departmentId: l.departmentId ?? undefined,
          positionId: l.positionId ?? undefined,
          period: l.period,
          currentHeadcount: l.currentHeadcount,
          plannedHeadcount: l.plannedHeadcount,
          notes: l.notes ?? undefined,
        })),
      }),
    { invalidateKeys: ALL },
  );

export const useReplaceMovements = () =>
  useApiMutation<unknown, { versionId: string; movements: MovementLine[] }>(
    ({ versionId, movements }) =>
      apiClient.put(`${BASE}/plans/versions/${versionId}/movements`, {
        movements: movements.map((m) => ({
          departmentId: m.departmentId ?? undefined,
          positionId: m.positionId ?? undefined,
          period: m.period,
          type: m.type,
          quantity: m.quantity,
          reason: m.reason ?? undefined,
        })),
      }),
    { invalidateKeys: ALL },
  );

export const useVersionAction = () =>
  useApiMutation<
    { id: string; status: string },
    { versionId: string; action: WorkflowAction; comment?: string }
  >(
    ({ versionId, ...body }) =>
      apiClient.post(`${BASE}/plans/versions/${versionId}/action`, body),
    { invalidateKeys: ALL },
  );

export const useCloneVersion = () =>
  useApiMutation<{ id: string; version: number }, string>(
    (versionId) => apiClient.post(`${BASE}/plans/versions/${versionId}/clone`),
    { invalidateKeys: ALL },
  );

// ─── Necessidades (12.3) ─────────────────────────────────────────────────

export const useNeeds = (params: {
  status?: string;
  search?: string;
  page?: number;
}) =>
  useApiQuery<Page<HiringNeed>>(key('needs', params), `${BASE}/needs`, {
    params,
  });

export const useNeedKpis = () =>
  useApiQuery<NeedKpis>(key('need-kpis'), `${BASE}/needs/kpis`);

export const useNeedsConsolidated = () =>
  useApiQuery<NeedsConsolidated>(
    key('needs-consolidated'),
    `${BASE}/needs/consolidated`,
  );

export const useCreateNeed = () =>
  useApiMutation<HiringNeed, CreateNeedBody>(
    (body) => apiClient.post<HiringNeed>(`${BASE}/needs`, body),
    { invalidateKeys: ALL },
  );

export const useNeedAction = () =>
  useApiMutation<
    HiringNeed,
    { id: string; action: NeedAction; comment?: string }
  >(({ id, ...body }) => apiClient.post(`${BASE}/needs/${id}/action`, body), {
    invalidateKeys: ALL,
  });

export const useGenerateNeeds = () =>
  useApiMutation<{ generated: number }, { planVersionId: string }>(
    (body) => apiClient.post(`${BASE}/needs/generate`, body),
    { invalidateKeys: ALL },
  );

export const useCreateRequisition = () =>
  useApiMutation<
    { requisition: { id: string; code: string } },
    { id: string; location?: string; exceptionJustification?: string }
  >(
    ({ id, ...body }) =>
      apiClient.post(`${BASE}/needs/${id}/create-requisition`, body),
    { invalidateKeys: ALL },
  );

// ─── Competências (12.4) ─────────────────────────────────────────────────

export const useSkillRequirements = () =>
  useApiQuery<{ rows: SkillRequirement[] }>(
    key('skill-requirements'),
    `${BASE}/skills/requirements`,
  );

export const useSkillsOverview = () =>
  useApiQuery<SkillsOverview>(
    key('skills-overview'),
    `${BASE}/skills/overview`,
  );

export interface SkillRequirementBody {
  competencyId: number;
  scope?: SkillScope;
  positionId?: number;
  departmentId?: number;
  initiative?: string;
  requiredLevel: number;
  requiredCount: number;
  horizonDate: string;
  trend?: SkillTrend;
  strategy?: SkillStrategy;
  strategicImpact?: number;
  acquisitionHard?: number;
  notes?: string;
}

export const useCreateSkillRequirement = () =>
  useApiMutation<SkillRequirement, SkillRequirementBody>(
    (body) => apiClient.post(`${BASE}/skills/requirements`, body),
    { invalidateKeys: ALL },
  );

export const useDeleteSkillRequirement = () =>
  useApiMutation<unknown, string>(
    (id) => apiClient.delete(`${BASE}/skills/requirements/${id}`),
    { invalidateKeys: ALL },
  );

// ─── Lacunas (12.5) ──────────────────────────────────────────────────────

export const useGapAnalyses = () =>
  useApiQuery<GapAnalysisRow[]>(
    key('gap-analyses'),
    `${BASE}/skill-gaps/analyses`,
  );

export const useGapAnalysis = (id: string | null) =>
  useApiQuery<GapAnalysisDetail>(
    key('gap-analysis', id),
    `${BASE}/skill-gaps/analyses/${id}`,
    { enabled: !!id },
  );

export const useRunGapAnalysis = () =>
  useApiMutation<{ id: string }, { name: string; departmentId?: number }>(
    (body) => apiClient.post(`${BASE}/skill-gaps/analyses`, body),
    { invalidateKeys: ALL },
  );

export const useUpdateGapItem = () =>
  useApiMutation<
    unknown,
    {
      id: string;
      strategy?: SkillStrategy;
      dueDate?: string;
      estimatedCost?: number;
      status?: GapStatus;
      notes?: string;
    }
  >(
    ({ id, ...body }) =>
      apiClient.patch(`${BASE}/skill-gaps/items/${id}`, body),
    { invalidateKeys: ALL },
  );

export const useGapPeople = (itemId: string | null) =>
  useApiQuery<GapPeople>(
    key('gap-people', itemId),
    `${BASE}/skill-gaps/items/${itemId}/people`,
    { enabled: !!itemId },
  );

export const useSuggest = () =>
  useApiMutation<
    { suggestion: WfpSuggestion; hiringNeedId: string | null },
    { itemId: string; kind: SuggestionKind; detail?: string }
  >(
    ({ itemId, ...body }) =>
      apiClient.post(`${BASE}/skill-gaps/items/${itemId}/suggest`, body),
    { invalidateKeys: ALL },
  );

export const useSuggestions = (status?: SuggestionStatus) =>
  useApiQuery<WfpSuggestion[]>(
    key('suggestions', status),
    `${BASE}/skill-gaps/suggestions`,
    { params: { status } },
  );

export const useDecideSuggestion = () =>
  useApiMutation<unknown, { id: string; accept: boolean }>(
    ({ id, accept }) =>
      apiClient.post(`${BASE}/skill-gaps/suggestions/${id}/decide`, { accept }),
    { invalidateKeys: ALL },
  );

// ─── Orçamento (12.6) ────────────────────────────────────────────────────

export const useBudgets = (enabled = true) =>
  useApiQuery<{ rows: BudgetRow[] }>(key('budgets'), `${BASE}/budgets`, {
    enabled,
  });

export const useBudget = (id: string | null, currency?: string) =>
  useApiQuery<BudgetDetail>(
    key('budget', { id, currency }),
    `${BASE}/budgets/${id}`,
    { enabled: !!id, params: { currency } },
  );

export const useBudgetVsActual = (id: string | null) =>
  useApiQuery<BudgetVsActual>(
    key('budget-vs-actual', id),
    `${BASE}/budgets/${id}/vs-actual`,
    { enabled: !!id },
  );

export const useBudgetCompare = (a: string | null, b: string | null) =>
  useApiQuery<BudgetCompare>(
    key('budget-compare', { a, b }),
    `${BASE}/budgets/compare/${a}/${b}`,
    { enabled: !!a && !!b && a !== b },
  );

export const useCreateBudget = () =>
  useApiMutation<
    BudgetRow,
    {
      name: string;
      fiscalYear: number;
      currency?: string;
      isForecast?: boolean;
    }
  >((body) => apiClient.post(`${BASE}/budgets`, body), { invalidateKeys: ALL });

export const useSetAssumptions = () =>
  useApiMutation<
    unknown,
    { id: string; assumptions: { key: string; value: number; note?: string }[] }
  >(
    ({ id, assumptions }) =>
      apiClient.put(`${BASE}/budgets/${id}/assumptions`, { assumptions }),
    { invalidateKeys: ALL },
  );

export const useReplaceBudgetLines = () =>
  useApiMutation<
    unknown,
    {
      id: string;
      lines: {
        departmentId?: number;
        category: BudgetCategory;
        month: number;
        amount: number;
        note?: string;
      }[];
    }
  >(
    ({ id, lines }) => apiClient.put(`${BASE}/budgets/${id}/lines`, { lines }),
    { invalidateKeys: ALL },
  );

export const useProjectBudget = () =>
  useApiMutation<
    { lines: number; basePeriod: string; hires: number; exits: number },
    { id: string; basePeriod?: string }
  >(
    ({ id, ...body }) => apiClient.post(`${BASE}/budgets/${id}/project`, body),
    { invalidateKeys: ALL },
  );

export const useBudgetAction = () =>
  useApiMutation<
    { id: string; status: string },
    { id: string; action: WorkflowAction; comment?: string }
  >(({ id, ...body }) => apiClient.post(`${BASE}/budgets/${id}/action`, body), {
    invalidateKeys: ALL,
  });

export const useCloneBudget = () =>
  useApiMutation<BudgetRow, { id: string; forecast?: boolean }>(
    ({ id, forecast }) =>
      apiClient.post(`${BASE}/budgets/${id}/clone`, undefined, {
        params: { forecast: forecast ? 'true' : undefined },
      }),
    { invalidateKeys: ALL },
  );

export const exportBudgetCsv = (id: string) =>
  apiClient.get<CsvExport>(`${BASE}/budgets/${id}/export`);

// ─── Sucessão (12.7) ─────────────────────────────────────────────────────

export const useSuccessionOverview = (enabled = true) =>
  useApiQuery<SuccessionOverview>(
    key('succession'),
    `${BASE}/succession/overview`,
    {
      enabled,
    },
  );

export const useSuccessionAlerts = (enabled = true) =>
  useApiQuery<SuccessionAlerts>(
    key('succession-alerts'),
    `${BASE}/succession/alerts`,
    {
      enabled,
    },
  );

export const useNineBox = (enabled = true) =>
  useApiQuery<{ minGroupSize: number; cells: NineBoxCell[] }>(
    key('nine-box'),
    `${BASE}/succession/nine-box`,
    { enabled },
  );

export const useSuccessionPipeline = (id: number | null) =>
  useApiQuery<SuccessionPipeline>(
    key('succession-pipeline', id),
    `${BASE}/succession/positions/${id}`,
    { enabled: id !== null },
  );

export const useSaveContingency = () =>
  useApiMutation<
    unknown,
    { id: number; actions: string; knowledgeTransfer?: string }
  >(
    ({ id, ...body }) =>
      apiClient.put(`${BASE}/succession/positions/${id}/contingency`, body),
    { invalidateKeys: ALL },
  );

// ─── Cenários (12.8) ─────────────────────────────────────────────────────

export const useScenarios = () =>
  useApiQuery<{ rows: ScenarioRow[] }>(key('scenarios'), `${BASE}/scenarios`);

export const useScenario = (id: string | null) =>
  useApiQuery<ScenarioDetail>(key('scenario', id), `${BASE}/scenarios/${id}`, {
    enabled: !!id,
  });

export const useScenarioCompare = (ids: string[]) =>
  useApiQuery<ScenarioCompare>(
    key('scenario-compare', ids),
    `${BASE}/scenarios/compare`,
    { enabled: ids.length >= 2, params: { ids: ids.join(',') } },
  );

export const useCreateScenario = () =>
  useApiMutation<ScenarioRow, CreateScenarioBody>(
    (body) => apiClient.post(`${BASE}/scenarios`, body),
    { invalidateKeys: ALL },
  );

export const useUpdateScenario = () =>
  useApiMutation<
    unknown,
    { id: string; assumptions: { key: string; value: number }[] }
  >(({ id, ...body }) => apiClient.patch(`${BASE}/scenarios/${id}`, body), {
    invalidateKeys: ALL,
  });

export const useComputeScenario = () =>
  useApiMutation<{ jobId: string }, string>(
    (id) => apiClient.post(`${BASE}/scenarios/${id}/compute`),
    { invalidateKeys: ALL },
  );

export const useScenarioJob = (jobId: string | null) =>
  useApiQuery<WfpJob>(
    key('scenario-job', jobId),
    `${BASE}/scenarios/jobs/${jobId}`,
    {
      enabled: !!jobId,
      refetchInterval: (q) => {
        const s = q.state.data?.status;
        return s === 'DONE' || s === 'FAILED' ? false : 1500;
      },
    },
  );

export const useChooseScenario = () =>
  useApiMutation<unknown, { id: string; decisionNote: string }>(
    ({ id, decisionNote }) =>
      apiClient.post(`${BASE}/scenarios/${id}/choose`, { decisionNote }),
    { invalidateKeys: ALL },
  );

export const usePromoteScenario = () =>
  useApiMutation<{ planVersionId: string }, { id: string; planId: string }>(
    ({ id, planId }) =>
      apiClient.post(`${BASE}/scenarios/${id}/promote`, { planId }),
    { invalidateKeys: ALL },
  );

export const useCloneScenario = () =>
  useApiMutation<ScenarioRow, string>(
    (id) => apiClient.post(`${BASE}/scenarios/${id}/clone`),
    { invalidateKeys: ALL },
  );

export const exportScenarioCsv = (id: string) =>
  apiClient.get<CsvExport>(`${BASE}/scenarios/${id}/export`);

// ─── Produtividade (12.9) ────────────────────────────────────────────────

export const useProductivityMetrics = () =>
  useApiQuery<{ rows: ProductivityMetric[] }>(
    key('metrics'),
    `${BASE}/productivity/metrics`,
  );

export const useProductivityDashboard = (params: {
  from?: string;
  to?: string;
  metricId?: string;
}) =>
  useApiQuery<ProductivityDashboard>(
    key('productivity', params),
    `${BASE}/productivity/dashboard`,
    { params },
  );

export const useProductivityByDepartment = (metricId: string | null) =>
  useApiQuery<ProductivityByDepartment>(
    key('productivity-dept', metricId),
    `${BASE}/productivity/metrics/${metricId}/by-department`,
    { enabled: !!metricId },
  );

export const useCreateMetric = () =>
  useApiMutation<
    ProductivityMetric,
    {
      name: string;
      kind: MetricKind;
      unit: string;
      target?: number;
      departmentId?: number;
    }
  >((body) => apiClient.post(`${BASE}/productivity/metrics`, body), {
    invalidateKeys: ALL,
  });

export const useUpsertPoints = () =>
  useApiMutation<
    unknown,
    {
      id: string;
      points: { period: string; departmentId?: number; value: number }[];
    }
  >(
    ({ id, points }) =>
      apiClient.put(`${BASE}/productivity/metrics/${id}/points`, { points }),
    { invalidateKeys: ALL },
  );

export const useImportPointsCsv = () =>
  useApiMutation<
    { upserted: number; rejected: number },
    { id: string; csv: string }
  >(
    ({ id, csv }) =>
      apiClient.post(`${BASE}/productivity/metrics/${id}/import`, { csv }),
    { invalidateKeys: ALL },
  );

// ─── Exportação e resumos com IA ─────────────────────────────────────────

export const useAiSummary = () =>
  useApiMutation<AiSummary, { kind: ReportKind; id?: string }>((body) =>
    apiClient.post<AiSummary>(`${BASE}/ai/summary`, body),
  );
