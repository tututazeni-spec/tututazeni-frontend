// components/executive-reports/CustomReportsPanel.tsx
// Separador "Relatórios Personalizados" (docs/Executive_Reports.md §7 e §8):
// modelos predefinidos + construtor (módulos/indicadores, ordenação, filtros
// globais), pré-visualização, modelos reutilizáveis e geração/exportação.

'use client';

import { useState } from 'react';
import { Eye, FilePlus2, Save, Trash2 } from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { useToast } from '@/providers/ToastProvider';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { cn } from '@/lib/cn';
import { NineBoxPanel } from '@/components/development-plans/NineBoxPanel';
import { Button, IconButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { QueryError } from '@/components/ui/QueryError';
import { Skeleton } from '@/components/ui/Skeleton';
import { reportTitle } from './constants';
import { ExportButtons } from './ExportButtons';
import { ReportTemplateCard } from './ReportTemplateCard';
import { SectionTables } from './SectionTable';
import { sortColumnOptions } from './sortColumns';
import { filtersToParams } from './filtersToParams';
import type { ExecutiveFilters } from './dashboardTypes';
import type {
  BuilderSectionOption,
  GeneratedReport,
  PreviewResponse,
  TemplateOption,
} from './reportTypes';
import { NativeSelect } from '@/components/ui/NativeSelect';

export interface CustomReportsPanelProps {
  filters: ExecutiveFilters;
}

/** Botão avulso: fica navy com letra branca ao passar o cursor. */
const NAVY_HOVER = 'hover:border-brand hover:bg-brand hover:!text-white';
/** Desactivado (sem nome) também reage ao cursor; o clique continua sem efeito. */
const SHOW_HOVER_WHEN_DISABLED =
  'disabled:pointer-events-auto disabled:cursor-not-allowed hover:!opacity-100';

export function CustomReportsPanel({ filters }: CustomReportsPanelProps) {
  const notify = useToast();
  const body = filtersToParams(filters);
  const [selected, setSelected] = useState<string[]>(['kpis']);
  const [sortBy, setSortBy] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [templateName, setTemplateName] = useState('');
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [generated, setGenerated] = useState<GeneratedReport | null>(null);

  const templatesQ = useApiQuery<TemplateOption[]>(
    queryKeys.executiveReports.reportTemplates(),
    '/executive-reports/report-templates',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const catalogQ = useApiQuery<BuilderSectionOption[]>(
    queryKeys.executiveReports.builderCatalog(),
    '/executive-reports/builder/catalog',
    { staleTime: STALE_TIME.STATIC },
  );

  const sortOptions = sortColumnOptions(
    selected,
    Object.fromEntries((catalogQ.data ?? []).map((s) => [s.key, s.title])),
  );
  // Se o módulo da coluna escolhida for desseleccionado, deixa de ordenar.
  const sortColumn = sortOptions.some((o) => o.key === sortBy) ? sortBy : '';

  const config = {
    sections: selected,
    sortBy: sortColumn || undefined,
    sortDir: sortColumn ? sortDir : undefined,
  };
  const onError = (e: Error) => notify({ title: e.message, intent: 'danger' });

  const generateTemplate = useApiMutation(
    (code: string) =>
      apiClient.post<GeneratedReport>('/executive-reports/generate', {
        templateCode: code,
        filters: body,
      }),
    {
      invalidateKeys: [queryKeys.executiveReports.all],
      onSuccess: (r) => {
        setGenerated(r);
        notify({ title: 'Relatório gerado', intent: 'success' });
      },
      onError,
    },
  );
  const previewMutation = useApiMutation(
    (_: void) =>
      apiClient.post<PreviewResponse>('/executive-reports/custom/preview', {
        ...config,
        filters: body,
      }),
    {
      onSuccess: (r) => {
        setGenerated(null);
        setPreview(r);
      },
      onError,
    },
  );
  const generateCustom = useApiMutation(
    (_: void) =>
      apiClient.post<GeneratedReport>('/executive-reports/custom/generate', {
        ...config,
        filters: body,
      }),
    {
      invalidateKeys: [queryKeys.executiveReports.all],
      onSuccess: (r) => {
        setGenerated(r);
        notify({ title: 'Relatório gerado', intent: 'success' });
      },
      onError,
    },
  );
  const saveTemplate = useApiMutation(
    (_: void) =>
      apiClient.post('/executive-reports/custom/templates', {
        name: templateName.trim(),
        config: { ...config, filters: body },
      }),
    {
      invalidateKeys: [queryKeys.executiveReports.reportTemplates()],
      onSuccess: () => {
        setTemplateName('');
        notify({ title: 'Modelo guardado', intent: 'success' });
      },
      onError,
    },
  );
  const deleteTemplate = useApiMutation(
    (id: number) =>
      apiClient.delete(`/executive-reports/custom/templates/${id}`),
    {
      invalidateKeys: [queryKeys.executiveReports.reportTemplates()],
      onError,
    },
  );

  const toggle = (key: string) =>
    setSelected((cur) =>
      cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key],
    );

  if (templatesQ.isLoading || catalogQ.isLoading)
    return (
      <Skeleton
        rows={3}
        wrapperClassName="space-y-4"
        itemClassName="h-40 rounded-card bg-surface-sunken"
      />
    );
  if (templatesQ.error || catalogQ.error)
    return (
      <QueryError
        error={templatesQ.error ?? catalogQ.error}
        onRetry={() => {
          templatesQ.refetch();
          catalogQ.refetch();
        }}
      />
    );

  const templates = templatesQ.data ?? [];
  const predefined = templates.filter((t) => t.predefined);
  const saved = templates.filter((t) => !t.predefined);
  const catalog = catalogQ.data ?? [];
  const canSubmit = selected.length > 0;

  return (
    <div className="space-y-6">
      <NineBoxPanel>
        <section className="flex flex-col gap-4">
          <div className="flex items-stretch gap-4">
            <span aria-hidden="true" className="w-1 rounded-full bg-success" />
            <h2 className="m-0 font-body text-2xl font-extrabold">
              Modelos predefinidos
            </h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {predefined.map((t, i) => (
              <ReportTemplateCard
                key={t.code}
                template={t}
                index={i}
                loading={
                  generateTemplate.isPending &&
                  generateTemplate.variables === t.code
                }
                disabled={generateTemplate.isPending}
                onGenerate={(code) => generateTemplate.mutate(code)}
              />
            ))}
          </div>
        </section>
      </NineBoxPanel>

      <section className="overflow-hidden rounded-card border border-border">
        <h2 className="bg-brand-dark px-5 py-3 font-display text-lg font-semibold text-white">
          Construtor de relatório personalizado
        </h2>
        <Card className="space-y-4 rounded-none border-0 p-5 shadow-none">
          <div>
            <div className="mb-2 font-body text-xs font-medium text-ink">
              1. Módulos e indicadores
            </div>
            <div className="flex flex-wrap gap-2">
              {catalog.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => toggle(s.key)}
                  aria-pressed={selected.includes(s.key)}
                  data-keep-hover
                  className={cn(
                    'rounded-pill border px-3 py-1 font-body text-xs transition-colors',
                    'hover:border-brand hover:bg-brand hover:text-white',
                    selected.includes(s.key)
                      ? 'border-brand bg-brand text-white'
                      : 'border-border text-ink',
                  )}
                >
                  {s.title}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label
                htmlFor="cr-sort"
                className="mb-1 block font-body text-xs font-medium text-ink"
              >
                2. Ordenar por coluna (opcional)
              </label>
              <NativeSelect
                id="cr-sort"
                variant="underline"
                value={sortColumn}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full"
              >
                <option value="">Sem ordenação</option>
                {sortOptions.map((o) => (
                  <option key={o.key} value={o.key}>
                    {o.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div>
              <label
                htmlFor="cr-dir"
                className="mb-1 block font-body text-xs font-medium text-ink"
              >
                Sentido
              </label>
              <NativeSelect
                id="cr-dir"
                variant="underline"
                value={sortDir}
                onChange={(e) => setSortDir(e.target.value as 'asc' | 'desc')}
                className="w-full"
              >
                <option value="asc">Crescente</option>
                <option value="desc">Decrescente</option>
              </NativeSelect>
            </div>
            <p className="self-end font-body text-xs text-ink-faint">
              Período, unidade, departamento e restantes filtros vêm da barra de
              filtros acima.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <Button
              intent="secondary"
              size="sm"
              className={NAVY_HOVER}
              data-keep-hover
              loading={previewMutation.isPending}
              disabled={!canSubmit}
              onClick={() => previewMutation.mutate()}
            >
              <Eye size={14} strokeWidth={1.75} />
              Pré-visualizar
            </Button>
            <Button
              size="sm"
              loading={generateCustom.isPending}
              disabled={!canSubmit}
              onClick={() => generateCustom.mutate()}
            >
              <FilePlus2 size={14} strokeWidth={1.75} />
              Gerar e guardar
            </Button>
            <div className="ml-auto flex items-end gap-2">
              <Input
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="Nome do modelo"
                aria-label="Nome do modelo"
              />
              <Button
                intent="secondary"
                size="sm"
                className={cn(NAVY_HOVER, SHOW_HOVER_WHEN_DISABLED)}
                data-keep-hover
                loading={saveTemplate.isPending}
                disabled={!canSubmit || templateName.trim().length < 3}
                onClick={() => saveTemplate.mutate()}
              >
                <Save size={14} strokeWidth={1.75} />
                Guardar modelo
              </Button>
            </div>
          </div>
        </Card>

        {saved.length > 0 && (
          <div className="mt-4">
            <div className="mb-2 font-body text-xs font-medium text-ink">
              Modelos guardados
            </div>
            <div className="flex flex-wrap gap-2">
              {saved.map((t) => (
                <div
                  key={t.code}
                  className="flex items-center gap-1 rounded-pill border border-border px-3 py-1"
                >
                  <button
                    type="button"
                    className="font-body text-xs text-ink hover:text-primary"
                    onClick={() => {
                      if (t.config) setSelected(t.config.sections);
                      setSortBy(t.config?.sortBy ?? '');
                      setSortDir(t.config?.sortDir ?? 'asc');
                    }}
                  >
                    {t.name} · v{t.version}
                  </button>
                  <IconButton
                    icon={Trash2}
                    label={`Eliminar modelo ${t.name}`}
                    intent="ghostDanger"
                    size="xs"
                    type="button"
                    onClick={() => t.id && deleteTemplate.mutate(t.id)}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {generated && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink">
              {reportTitle(generated.title)}
            </h2>
            <ExportButtons reportId={generated.id} />
          </div>
          <SectionTables
            sections={generated.sections}
            omitted={generated.omitted}
          />
        </section>
      )}

      {!generated && preview && (
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold text-ink">
            Pré-visualização
          </h2>
          <SectionTables
            sections={preview.sections}
            omitted={preview.omitted}
          />
        </section>
      )}
    </div>
  );
}
