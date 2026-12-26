// hooks/useAdministration.ts
// Dados do módulo 20 — Administração da Plataforma (docs/modulo-20-administracao-plataforma-empresarial.md).
// Toda a invalidação passa por queryKeys.administration.all.

import { useApiMutation, useApiQuery } from './useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import type {
  AdmOverview,
  Company,
  CompanyCreate,
  CompanyList,
  CompanyPatch,
  CustomFieldBody,
  CustomFieldDef,
  CustomFieldEntity,
  CustomFieldValues,
  Facility,
  FacilityBody,
  FeatureFlag,
  FormBody,
  FormDetail,
  FormRow,
  GeoCity,
  GeoCountry,
  GeoProvince,
  GlobalSettings,
  ImportBody,
  ImportValidation,
  ModuleDetail,
  ModuleList,
  MonitoringOverview,
  OrgUnit,
  OrgUnitBody,
  OrgUnitNode,
  Paged,
  Release,
  ReleaseBody,
  ReleaseList,
  SettingScalar,
  TemplateBody,
  TemplateDetail,
  TemplateRow,
  TemplateVariable,
  TransferEntity,
  TransferJob,
} from '@/components/administracao/types';

const BASE = '/administration';
const ALL = [queryKeys.administration.all];
const key = (area: string, params?: unknown) =>
  queryKeys.administration.area(area, params);

// ─── Painel ──────────────────────────────────────────────────────────────
export const useAdmOverview = () =>
  useApiQuery<AdmOverview>(key('overview'), `${BASE}/dashboard`, {
    staleTime: STALE_TIME.DYNAMIC,
  });

// ─── 20.1 Empresas ───────────────────────────────────────────────────────
export const useCompanies = (search?: string) =>
  useApiQuery<CompanyList>(key('companies', search), `${BASE}/companies`, {
    params: { search },
    staleTime: STALE_TIME.DYNAMIC,
  });
export const useCompany = (id: string | null) =>
  useApiQuery<Company>(key('company', id), `${BASE}/companies/${id}`, {
    enabled: !!id,
  });
export const useCreateCompany = () =>
  useApiMutation<Company, CompanyCreate>(
    (b) => apiClient.post(`${BASE}/companies`, b),
    { invalidateKeys: ALL },
  );
export const useUpdateCompany = () =>
  useApiMutation<Company, { id: string; body: CompanyPatch }>(
    ({ id, body }) => apiClient.patch(`${BASE}/companies/${id}`, body),
    { invalidateKeys: ALL },
  );
export const useSetCompanyStatus = () =>
  useApiMutation<Company, { id: string; status: string; reason: string }>(
    ({ id, ...b }) => apiClient.post(`${BASE}/companies/${id}/status`, b),
    { invalidateKeys: ALL },
  );

// ─── 20.3 Unidades ───────────────────────────────────────────────────────
export const useOrgUnits = (inactive = false) =>
  useApiQuery<{ data: OrgUnit[] }>(
    key('units', inactive),
    `${BASE}/org-units`,
    {
      params: { inactive: inactive ? 'true' : undefined },
      staleTime: STALE_TIME.DYNAMIC,
    },
  );
export const useOrgUnitTree = (inactive = false) =>
  useApiQuery<{ data: OrgUnitNode[] }>(
    key('units-tree', inactive),
    `${BASE}/org-units/tree`,
    {
      params: { inactive: inactive ? 'true' : undefined },
      staleTime: STALE_TIME.DYNAMIC,
    },
  );
export const useCreateOrgUnit = () =>
  useApiMutation<OrgUnit, OrgUnitBody>(
    (b) => apiClient.post(`${BASE}/org-units`, b),
    { invalidateKeys: ALL },
  );
export const useUpdateOrgUnit = () =>
  useApiMutation<
    OrgUnit,
    {
      id: number;
      body: Omit<Partial<OrgUnitBody>, 'parentId'> & {
        parentId?: number | null;
      };
    }
  >(({ id, body }) => apiClient.patch(`${BASE}/org-units/${id}`, body), {
    invalidateKeys: ALL,
  });
export const useDeactivateOrgUnit = () =>
  useApiMutation<OrgUnit, { id: number; moveToUnitId?: number }>(
    ({ id, moveToUnitId }) =>
      apiClient.post(`${BASE}/org-units/${id}/deactivate`, { moveToUnitId }),
    { invalidateKeys: ALL },
  );
export const useActivateOrgUnit = () =>
  useApiMutation<OrgUnit, number>(
    (id) => apiClient.post(`${BASE}/org-units/${id}/activate`),
    { invalidateKeys: ALL },
  );

// ─── 20.4 Localizações ───────────────────────────────────────────────────
export const useCountries = (bloc?: string) =>
  useApiQuery<GeoCountry[]>(
    key('countries', bloc),
    `${BASE}/locations/countries`,
    {
      params: { bloc },
      staleTime: STALE_TIME.STATIC,
    },
  );
export const useProvinces = (countryId?: string) =>
  useApiQuery<GeoProvince[]>(
    key('provinces', countryId),
    `${BASE}/locations/countries/${countryId}/provinces`,
    {
      enabled: !!countryId,
      staleTime: STALE_TIME.STATIC,
    },
  );
export const useCities = (provinceId?: string) =>
  useApiQuery<GeoCity[]>(
    key('cities', provinceId),
    `${BASE}/locations/provinces/${provinceId}/cities`,
    {
      enabled: !!provinceId,
      staleTime: STALE_TIME.STATIC,
    },
  );
export const useFacilities = (inactive = false) =>
  useApiQuery<{ data: Facility[] }>(
    key('facilities', inactive),
    `${BASE}/locations/facilities`,
    {
      params: { inactive: inactive ? 'true' : undefined },
      staleTime: STALE_TIME.DYNAMIC,
    },
  );
export const useCreateFacility = () =>
  useApiMutation<Facility, FacilityBody>(
    (b) => apiClient.post(`${BASE}/locations/facilities`, b),
    { invalidateKeys: ALL },
  );
export const useUpdateFacility = () =>
  useApiMutation<Facility, { id: string; body: Partial<FacilityBody> }>(
    ({ id, body }) =>
      apiClient.patch(`${BASE}/locations/facilities/${id}`, body),
    { invalidateKeys: ALL },
  );
export const useCreateGeo = () =>
  useApiMutation<
    unknown,
    { kind: 'countries' | 'provinces' | 'cities'; body: Record<string, string> }
  >(({ kind, body }) => apiClient.post(`${BASE}/locations/${kind}`, body), {
    invalidateKeys: ALL,
  });

// ─── 20.5 / 20.6 Configurações ───────────────────────────────────────────
export const useGlobalSettings = (enabled = true) =>
  useApiQuery<GlobalSettings>(key('global'), `${BASE}/global-settings`, {
    enabled,
    staleTime: STALE_TIME.DYNAMIC,
  });
export const useSetGlobalSetting = () =>
  useApiMutation<GlobalSettings, { key: string; value: SettingScalar }>(
    ({ key: k, value }) =>
      apiClient.put(`${BASE}/global-settings/${k}`, { value }),
    { invalidateKeys: ALL },
  );
export const useResetGlobalSetting = () =>
  useApiMutation<GlobalSettings, string>(
    (k) => apiClient.delete(`${BASE}/global-settings/${k}`),
    { invalidateKeys: ALL },
  );

export const useModules = () =>
  useApiQuery<ModuleList>(key('modules'), `${BASE}/module-settings`, {
    staleTime: STALE_TIME.DYNAMIC,
  });
export const useModuleDetail = (module: string | null) =>
  useApiQuery<ModuleDetail>(
    key('module', module),
    `${BASE}/module-settings/${module}`,
    { enabled: !!module },
  );
export const useSetModuleSetting = () =>
  useApiMutation<
    ModuleDetail,
    { module: string; key: string; value: SettingScalar }
  >(
    ({ module, key: k, value }) =>
      apiClient.put(`${BASE}/module-settings/${module}/${k}`, { value }),
    { invalidateKeys: ALL },
  );
export const useResetModuleSetting = () =>
  useApiMutation<ModuleDetail, { module: string; key: string }>(
    ({ module, key: k }) =>
      apiClient.delete(`${BASE}/module-settings/${module}/${k}`),
    { invalidateKeys: ALL },
  );
export const useSetModuleActivation = () =>
  useApiMutation<ModuleList, { subject: string; enabled: boolean }>(
    (b) => apiClient.put(`${BASE}/module-settings/activation`, b),
    { invalidateKeys: ALL },
  );

// ─── 20.7 Formulários ────────────────────────────────────────────────────
export const useForms = (status?: string) =>
  useApiQuery<{ data: FormRow[] }>(key('forms', status), `${BASE}/forms`, {
    params: { status },
    staleTime: STALE_TIME.DYNAMIC,
  });
export const useForm = (id: string | null) =>
  useApiQuery<FormDetail>(key('form', id), `${BASE}/forms/${id}`, {
    enabled: !!id,
  });
export const usePublishedForms = (module?: string) =>
  useApiQuery<{
    data: Pick<FormRow, 'id' | 'rootId' | 'version' | 'name' | 'module'>[];
  }>(key('forms-published', module), `${BASE}/forms/published`, {
    params: { module },
    staleTime: STALE_TIME.SEMI_STATIC,
  });
export const useCreateForm = () =>
  useApiMutation<FormDetail, FormBody>(
    (b) => apiClient.post(`${BASE}/forms`, b),
    { invalidateKeys: ALL },
  );
export const useUpdateForm = () =>
  useApiMutation<FormDetail, { id: string; body: Partial<FormBody> }>(
    ({ id, body }) => apiClient.patch(`${BASE}/forms/${id}`, body),
    { invalidateKeys: ALL },
  );
export const useFormAction = () =>
  useApiMutation<
    FormDetail,
    { id: string; action: 'publish' | 'versions' | 'archive' }
  >(({ id, action }) => apiClient.post(`${BASE}/forms/${id}/${action}`), {
    invalidateKeys: ALL,
  });
export const useDeleteForm = () =>
  useApiMutation<{ ok: boolean }, string>(
    (id) => apiClient.delete(`${BASE}/forms/${id}`),
    { invalidateKeys: ALL },
  );
export const useSubmitForm = () =>
  useApiMutation<
    { id: string },
    { id: string; answers: Record<string, unknown> }
  >(
    ({ id, answers }) =>
      apiClient.post(`${BASE}/forms/${id}/submissions`, { answers }),
    { invalidateKeys: ALL },
  );

// ─── 20.8 Campos personalizados ──────────────────────────────────────────
export const useCustomFields = (entity?: CustomFieldEntity, inactive = false) =>
  useApiQuery<{
    data: CustomFieldDef[];
    meta: { total: number; limitPerEntity: number };
  }>(key('fields', { entity, inactive }), `${BASE}/custom-fields`, {
    params: { entity, inactive: inactive ? 'true' : undefined },
    staleTime: STALE_TIME.DYNAMIC,
  });
export const useCreateCustomField = () =>
  useApiMutation<CustomFieldDef, CustomFieldBody>(
    (b) => apiClient.post(`${BASE}/custom-fields`, b),
    { invalidateKeys: ALL },
  );
export const useUpdateCustomField = () =>
  useApiMutation<
    CustomFieldDef,
    { id: string; body: Partial<CustomFieldBody> & { isActive?: boolean } }
  >(({ id, body }) => apiClient.patch(`${BASE}/custom-fields/${id}`, body), {
    invalidateKeys: ALL,
  });
export const useCustomFieldValues = (
  entity: CustomFieldEntity,
  entityId: string | number | null,
) =>
  useApiQuery<CustomFieldValues>(
    key('field-values', { entity, entityId }),
    `${BASE}/custom-fields/values/${entity}/${entityId}`,
    { enabled: entityId !== null && entityId !== '' },
  );
export const useSetCustomFieldValues = () =>
  useApiMutation<
    CustomFieldValues,
    {
      entity: CustomFieldEntity;
      entityId: string | number;
      values: Record<string, unknown>;
    }
  >(
    ({ entity, entityId, values }) =>
      apiClient.put(`${BASE}/custom-fields/values/${entity}/${entityId}`, {
        values,
      }),
    { invalidateKeys: ALL },
  );

// ─── 20.9 Modelos ────────────────────────────────────────────────────────
export const useTemplates = (kind?: string, locale?: string) =>
  useApiQuery<{ data: TemplateRow[] }>(
    key('templates', { kind, locale }),
    `${BASE}/templates`,
    {
      params: { kind, locale },
      staleTime: STALE_TIME.DYNAMIC,
    },
  );
export const useTemplate = (id: string | null) =>
  useApiQuery<TemplateDetail>(key('template', id), `${BASE}/templates/${id}`, {
    enabled: !!id,
  });
export const useTemplateVariables = () =>
  useApiQuery<{ data: TemplateVariable[] }>(
    key('template-vars'),
    `${BASE}/templates/variables`,
    { staleTime: STALE_TIME.STATIC },
  );
export const useCreateTemplate = () =>
  useApiMutation<TemplateRow, TemplateBody>(
    (b) => apiClient.post(`${BASE}/templates`, b),
    { invalidateKeys: ALL },
  );
export const useUpdateTemplate = () =>
  useApiMutation<
    TemplateRow,
    {
      id: string;
      body: { name?: string; subject?: string; body?: string; status?: string };
    }
  >(({ id, body }) => apiClient.patch(`${BASE}/templates/${id}`, body), {
    invalidateKeys: ALL,
  });
export const useDuplicateTemplate = () =>
  useApiMutation<TemplateRow, string>(
    (id) => apiClient.post(`${BASE}/templates/${id}/duplicate`),
    { invalidateKeys: ALL },
  );
export const useRestoreTemplate = () =>
  useApiMutation<TemplateRow, { id: string; version: number }>(
    ({ id, version }) =>
      apiClient.post(`${BASE}/templates/${id}/versions/${version}/restore`),
    { invalidateKeys: ALL },
  );
export const usePreviewTemplate = () =>
  useApiMutation<
    { html: string; locale: string },
    { body: string; locale: string }
  >((b) => apiClient.post(`${BASE}/templates/preview`, b));

// ─── 20.10 Importação / exportação ───────────────────────────────────────
export const useTransferJobs = (page = 1) =>
  useApiQuery<Paged<TransferJob>>(
    key('transfer', page),
    `${BASE}/data-transfer/jobs`,
    {
      params: { page, limit: 10 },
      staleTime: STALE_TIME.REALTIME,
      refetchInterval: (q) =>
        (q.state.data?.data ?? []).some((j) => j.status === 'RUNNING')
          ? 2000
          : false,
    },
  );
export const useTransferJob = (id: string | null) =>
  useApiQuery<TransferJob>(
    key('transfer-job', id),
    `${BASE}/data-transfer/jobs/${id}`,
    {
      enabled: !!id,
      staleTime: STALE_TIME.REALTIME,
      refetchInterval: (q) =>
        q.state.data?.status === 'RUNNING' ? 1500 : false,
    },
  );
export const useValidateImport = () =>
  useApiMutation<ImportValidation, ImportBody>(
    (b) => apiClient.post(`${BASE}/data-transfer/import/validate`, b),
    {
      invalidateKeys: ALL,
    },
  );
export const useConfirmImport = () =>
  useApiMutation<TransferJob, string>(
    (id) => apiClient.post(`${BASE}/data-transfer/jobs/${id}/confirm`),
    {
      invalidateKeys: ALL,
    },
  );
export const transferEntities: readonly TransferEntity[] = [
  'DEPARTMENTS',
  'UNITS',
  'FACILITIES',
  'USERS',
];

// ─── 20.11 Versões ───────────────────────────────────────────────────────
export const useReleases = (enabled = true) =>
  useApiQuery<ReleaseList>(key('releases'), `${BASE}/releases`, {
    enabled,
    staleTime: STALE_TIME.DYNAMIC,
  });
export const useCreateRelease = () =>
  useApiMutation<Release, ReleaseBody>(
    (b) => apiClient.post(`${BASE}/releases`, b),
    { invalidateKeys: ALL },
  );
export const useReleaseAction = () =>
  useApiMutation<Release, { id: string; action: 'publish' | 'revert' }>(
    ({ id, action }) => apiClient.post(`${BASE}/releases/${id}/${action}`),
    { invalidateKeys: ALL },
  );
export const useFeatureFlags = (enabled = true) =>
  useApiQuery<{ data: FeatureFlag[] }>(key('flags'), `${BASE}/releases/flags`, {
    enabled,
    staleTime: STALE_TIME.DYNAMIC,
  });
export const useSetFeatureFlag = () =>
  useApiMutation<
    FeatureFlag,
    { key: string; tenantId?: string; enabled: boolean; rollout?: number }
  >((b) => apiClient.put(`${BASE}/releases/flags`, b), { invalidateKeys: ALL });
export const useDeleteFeatureFlag = () =>
  useApiMutation<{ ok: boolean }, string>(
    (id) => apiClient.delete(`${BASE}/releases/flags/${id}`),
    { invalidateKeys: ALL },
  );

// ─── 20.12 Monitorização ─────────────────────────────────────────────────
export const useAdmMonitoring = (enabled = true) =>
  useApiQuery<MonitoringOverview>(key('monitoring'), `${BASE}/monitoring`, {
    enabled,
    staleTime: STALE_TIME.REALTIME,
    refetchInterval: 30_000,
  });
