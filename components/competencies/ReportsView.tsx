// components/competencies/ReportsView.tsx
// Separador "Relatórios" (docs/módulo_competencies.md §9) — os 14
// relatórios pedidos são todos derivados no backend a partir de
// UserCompetency no momento da leitura (GET /competencies/reports/overview),
// sem tabela própria (mesma filosofia de §7/§8). Filtros (Período, Unidade,
// Departamento, Subdepartamento, Cargo, Competência, Categoria, Nível
// hierárquico, Estado) + exportação CSV, mesmo padrão de
// components/trainings/ReportsView.tsx.

'use client';

import { ExportMenu } from '@/components/ui/ExportMenu';
import { downloadCsvAsPdf, downloadFromApi } from '@/lib/download';
import { useToast } from '@/providers/ToastProvider';
import { useState, type ComponentProps } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Building2,
  CalendarCheck,
  Landmark,
  Layers,
  LayoutGrid,
  ListFilter,
  MapPin,
  Target,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { InfoPanel } from '@/components/ui/InfoPanel';
import { NavyBarList } from '@/components/ui/NavyBars';
import { Input } from '@/components/ui/Input';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { CATEGORY_CFG, POSITION_LEVEL_CFG, STATUS_CFG } from './constants';
import {
  useCompetencyOptions,
  useDepartmentOptions,
  usePositionOptions,
  useSubDepartmentOptions,
  useUnitOptions,
} from './modelFormData';
import type {
  CompetencyReport,
  CompetencyReportGapGroup,
  CompetencyReportGroup,
} from './types';
import { MoreFilters } from '@/components/ui/MoreFilters';

const ALL = 'ALL';

type PanelIcon = ComponentProps<typeof InfoPanel>['icon'];

interface RankedListProps {
  rows: { label: string; value: number; sub?: string }[];
  empty: string;
  /** true = cada linha usa uma cor diferente da paleta. */
  colorful?: boolean;
}

// Lista de barras no desenho dos cards "Formação por departamento" (Cursos):
// etiqueta à esquerda, valor (e detalhe) à direita, barra clara por baixo.
function RankedList({ rows, empty, colorful }: RankedListProps) {
  return (
    <NavyBarList
      empty={empty}
      tone={colorful ? undefined : 'blue'}
      rows={rows.map((r) => ({
        key: r.label,
        label: r.label,
        value: r.value,
        display: (
          <>
            {r.value}
            {r.sub ? (
              <span className="ml-1.5 text-xs font-normal text-white/70">
                {r.sub}
              </span>
            ) : null}
          </>
        ),
      }))}
    />
  );
}

interface GroupTableProps {
  title: string;
  icon?: PanelIcon;
  rows: CompetencyReportGroup[] | CompetencyReportGapGroup[];
  kind: 'competencies' | 'gaps';
  /** Traduz a etiqueta devolvida pelo backend (ex.: código do nível). */
  labelOf?: (label: string) => string;
}

function GroupTable({ title, icon, rows, kind, labelOf }: GroupTableProps) {
  const name = (l: string) => (labelOf ? labelOf(l) : l);
  return (
    <InfoPanel title={title} icon={icon} compact className="font-body">
      {kind === 'competencies' ? (
        <RankedList
          rows={(rows as CompetencyReportGroup[]).map((r) => ({
            label: name(r.label),
            value: r.totalCompetencies,
            sub: `nv. ${r.avgLevel}`,
          }))}
          empty="Sem dados"
        />
      ) : (
        <RankedList
          rows={(rows as CompetencyReportGapGroup[]).map((r) => ({
            label: name(r.label),
            value: r.count,
            sub: `lacuna méd. ${r.avgGap}`,
          }))}
          empty="Sem lacunas"
        />
      )}
    </InfoPanel>
  );
}

export function ReportsView() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [unitId, setUnitId] = useState(ALL);
  const [departmentId, setDepartmentId] = useState(ALL);
  const [subDepartmentId, setSubDepartmentId] = useState(ALL);
  const [positionId, setPositionId] = useState(ALL);
  const [competencyId, setCompetencyId] = useState(ALL);
  const [category, setCategory] = useState(ALL);
  const [hierarchyLevel, setHierarchyLevel] = useState(ALL);
  const [status, setStatus] = useState(ALL);

  const { options: unitOptions } = useUnitOptions();
  const { options: departmentOptions } = useDepartmentOptions();
  const { options: subDepartmentOptions } = useSubDepartmentOptions(
    departmentId === ALL ? undefined : Number(departmentId),
  );
  const { options: positionOptions } = usePositionOptions();
  const { options: competencyOptions } = useCompetencyOptions();

  const params = {
    from: from || undefined,
    to: to || undefined,
    unitId: unitId === ALL ? undefined : unitId,
    departmentId: departmentId === ALL ? undefined : departmentId,
    subDepartmentId: subDepartmentId === ALL ? undefined : subDepartmentId,
    positionId: positionId === ALL ? undefined : positionId,
    competencyId: competencyId === ALL ? undefined : competencyId,
    category: category === ALL ? undefined : category,
    hierarchyLevel: hierarchyLevel === ALL ? undefined : hierarchyLevel,
    status: status === ALL ? undefined : status,
  };

  const { data, isLoading } = useApiQuery<CompetencyReport>(
    queryKeys.competencies.reports(params),
    '/competencies/reports/overview',
    { params, staleTime: STALE_TIME.DYNAMIC },
  );

  const exportQuery = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v != null) as [string, string][],
  ).toString();

  const notify = useToast();
  const [exporting, setExporting] = useState(false);
  const exportPath = `/competencies/reports/export${exportQuery ? `?${exportQuery}` : ''}`;
  const runExport = async (format: 'csv' | 'pdf') => {
    setExporting(true);
    try {
      if (format === 'csv') {
        await downloadFromApi(exportPath, {
          fallbackName: 'relatorio-de-competencias.csv',
        });
      } else {
        await downloadCsvAsPdf(exportPath, {
          title: 'Relatório de competências',
          filename: 'relatorio-de-competencias',
        });
      }
    } catch (e) {
      notify({
        title: e instanceof Error ? e.message : 'Não foi possível exportar',
        intent: 'danger',
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="w-40"
          />
          <Input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="w-40"
          />
          <Select
            variant="underline"
            icon={Building2}
            items={[
              { value: ALL, label: 'Todos os departamentos' },
              ...departmentOptions,
            ]}
            value={departmentId}
            onValueChange={(v) => {
              setDepartmentId(v);
              setSubDepartmentId(ALL);
            }}
          />
          <Select
            variant="underline"
            icon={Layers}
            items={[
              { value: ALL, label: 'Todas as competências' },
              ...competencyOptions,
            ]}
            value={competencyId}
            onValueChange={setCompetencyId}
          />
          <MoreFilters
            values={[
              unitId,
              subDepartmentId,
              positionId,
              category,
              hierarchyLevel,
              status,
            ]}
          >
            <Select
              variant="underline"
              icon={Landmark}
              items={[
                { value: ALL, label: 'Todas as unidades' },
                ...unitOptions,
              ]}
              value={unitId}
              onValueChange={setUnitId}
            />
            <Select
              variant="underline"
              icon={Building2}
              items={[
                { value: ALL, label: 'Todos os subdepartamentos' },
                ...subDepartmentOptions,
              ]}
              value={subDepartmentId}
              onValueChange={setSubDepartmentId}
            />
            <Select
              variant="underline"
              icon={Briefcase}
              items={[
                { value: ALL, label: 'Todos os cargos' },
                ...positionOptions,
              ]}
              value={positionId}
              onValueChange={setPositionId}
            />
            <Select
              variant="underline"
              icon={LayoutGrid}
              items={[
                { value: ALL, label: 'Todas as categorias' },
                ...Object.entries(CATEGORY_CFG).map(([value, cfg]) => ({
                  value,
                  label: cfg.label,
                })),
              ]}
              value={category}
              onValueChange={setCategory}
            />
            <Select
              variant="underline"
              icon={ListFilter}
              items={[
                { value: ALL, label: 'Todos os níveis hierárquicos' },
                ...Object.entries(POSITION_LEVEL_CFG).map(([value, cfg]) => ({
                  value,
                  label: cfg.label,
                })),
              ]}
              value={hierarchyLevel}
              onValueChange={setHierarchyLevel}
            />
            <Select
              variant="underline"
              icon={MapPin}
              items={[
                { value: ALL, label: 'Todos os estados' },
                ...Object.entries(STATUS_CFG).map(([value, cfg]) => ({
                  value,
                  label: cfg.label,
                })),
              ]}
              value={status}
              onValueChange={setStatus}
            />
          </MoreFilters>
        </div>
        <div className="ml-auto">
          <ExportMenu
            formats={['csv', 'pdf']}
            loading={exporting}
            onExport={(f) => void runExport(f as 'csv' | 'pdf')}
          />
        </div>
      </div>

      {isLoading || !data ? (
        <Skeleton
          rows={3}
          wrapperClassName="space-y-3"
          itemClassName="skeleton-shimmer h-24 rounded-card"
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <NavyStatCard
              tab="catalog"
              icon={Layers}
              tone="blue"
              label="Competências"
              value={data.mapaGeral.totalCompetencies}
            />
            <NavyStatCard
              tab="catalog"
              icon={AlertTriangle}
              tone="red"
              label="Críticas"
              value={data.mapaGeral.critical}
            />
            <NavyStatCard
              tab="catalog"
              icon={Target}
              tone="blue"
              label="Estratégicas"
              value={data.mapaGeral.strategic}
            />
            <NavyStatCard
              tab="evaluations"
              icon={UserCheck}
              tone="blue"
              label="Colaboradores avaliados"
              value={data.mapaGeral.usersAssessed}
            />
            <NavyStatCard
              icon={TrendingUp}
              tone="green"
              label="Nível médio de proficiência"
              value={`${data.nivelMedioProficiencia.geral} / 5`}
            />
          </div>

          <div>
            <h3 className="mb-2 font-body text-xs font-medium uppercase tracking-wide text-ink-label">
              Lacunas de competências
            </h3>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <NavyStatCard
                tab="gaps"
                icon={Target}
                tone="orange"
                label="Lacunas identificadas"
                value={data.gaps.total}
              />
              <NavyStatCard
                tab="gaps"
                icon={Users}
                tone="red"
                label="Colaboradores com lacunas"
                value={data.gaps.usersWithGap}
              />
              <NavyStatCard
                tab="gaps"
                icon={BarChart3}
                tone="blue"
                label="Lacuna média"
                value={data.gaps.avgGap}
              />
              <NavyStatCard
                icon={TrendingDown}
                tone="red"
                label="Abaixo do nível esperado"
                value={data.colaboradoresAbaixoDoEsperado.total}
              />
            </div>
          </div>

          <div>
            <h3 className="mb-2 font-body text-xs font-medium uppercase tracking-wide text-ink-label">
              Impacto das formações na proficiência
            </h3>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <NavyStatCard
                tab="development"
                icon={CalendarCheck}
                tone="blue"
                label="Eventos com evolução"
                value={data.impactoFormacoes.events}
              />
              <NavyStatCard
                tab="development"
                icon={TrendingUp}
                tone="green"
                label="Colaboradores que melhoraram"
                value={data.impactoFormacoes.improved}
              />
              <NavyStatCard
                tab="development"
                icon={ArrowUpRight}
                tone="green"
                label="Aumento médio de nível"
                value={`+${data.impactoFormacoes.avgLevelIncrease}`}
              />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <GroupTable
              title="Competências por departamento"
              icon={Building2}
              rows={data.porDepartamento}
              kind="competencies"
            />
            <GroupTable
              title="Competências por cargo"
              icon={Briefcase}
              rows={data.porCargo}
              kind="competencies"
            />
            <GroupTable
              title="Competências por unidade"
              icon={Landmark}
              rows={data.porUnidade}
              kind="competencies"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <GroupTable
              title="Lacunas por departamento"
              icon={Building2}
              rows={data.gapsPorDepartamento}
              kind="gaps"
            />
            <GroupTable
              title="Lacunas por cargo"
              icon={Briefcase}
              rows={data.gapsPorCargo}
              kind="gaps"
            />
          </div>

          <GroupTable
            title="Competências por nível hierárquico"
            icon={ListFilter}
            rows={data.porNivelHierarquico}
            kind="competencies"
            labelOf={(l) =>
              POSITION_LEVEL_CFG[l as keyof typeof POSITION_LEVEL_CFG]?.label ??
              l
            }
          />

          <div className="grid gap-4 lg:grid-cols-2">
            <InfoPanel
              title="Competências críticas"
              icon={AlertTriangle}
              compact
              className="font-body"
            >
              <RankedList
                rows={data.competenciasCriticas.map((c) => ({
                  label: c.name,
                  value: c.usersWithGap,
                  sub: `nv. ${c.avgLevel}`,
                }))}
                empty="Sem competências críticas"
              />
            </InfoPanel>
            <InfoPanel
              title="Competências mais desenvolvidas"
              icon={TrendingUp}
              compact
              className="font-body"
            >
              <RankedList
                rows={data.maisDesenvolvidas.map((c) => ({
                  label: c.name,
                  value: c.usersAssessed,
                }))}
                empty="Sem dados"
                colorful
              />
            </InfoPanel>
          </div>

          <InfoPanel
            title="Competências com maior défice"
            icon={TrendingDown}
            compact
            className="font-body"
          >
            <RankedList
              rows={data.maiorDefice.map((c) => ({
                label: c.name,
                value: c.totalGap,
              }))}
              empty="Sem défices identificados"
              colorful
            />
          </InfoPanel>
        </>
      )}
    </div>
  );
}
