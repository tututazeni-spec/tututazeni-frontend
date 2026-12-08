// components/competencies/ReportsView.tsx
// Separador "Relatórios" (docs/módulo_competencies.md §9) — os 14
// relatórios pedidos são todos derivados no backend a partir de
// UserCompetency no momento da leitura (GET /competencies/reports/overview),
// sem tabela própria (mesma filosofia de §7/§8). Filtros (Período, Unidade,
// Departamento, Subdepartamento, Cargo, Competência, Categoria, Nível
// hierárquico, Estado) + exportação CSV, mesmo padrão de
// components/trainings/ReportsView.tsx.

'use client';

import { BarFill } from '@/components/ui/BarFill';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { downloadCsvAsPdf, downloadFromApi } from '@/lib/download';
import { useToast } from '@/providers/ToastProvider';
import { useState } from 'react';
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
import { Card } from '@/components/ui/Card';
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

const ALL = 'ALL';

// Cabeçalho dos cards de relatório: #0F1F3D a 60%, letra branca, sem hover.
const CARD_HEADER_CLASS =
  'border-b border-border bg-brand-dark px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-white';

// Paleta para as listas em que cada competência tem a sua própria cor.
const BAR_COLORS = [
  '#1685FF',
  '#22B8A7',
  '#9B35D5',
  '#FF9C2A',
  '#E5484D',
  '#30A46C',
  '#E93D82',
  '#5B5BD6',
  '#00A2C7',
  '#F5D90A',
];

interface RankedListProps {
  rows: { label: string; value: number; sub?: string }[];
  empty: string;
  valueLabel?: (v: number) => string;
  /** true = cada linha usa uma cor diferente da paleta. */
  colorful?: boolean;
}

function RankedList({ rows, empty, valueLabel, colorful }: RankedListProps) {
  if (rows.length === 0) {
    return (
      <p className="px-4 py-6 text-center font-body text-sm text-ink-faint">
        {empty}
      </p>
    );
  }
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <div className="space-y-2 p-4">
      {rows.map((r, i) => (
        <div key={r.label} className="flex items-center gap-3">
          <span
            className="w-32 shrink-0 truncate font-body text-xs text-ink-muted"
            title={r.label}
          >
            {r.label}
          </span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-sunken">
            <BarFill
              className={`h-full rounded-full ${colorful ? '' : 'bg-primary'}`}
              percent={Math.round((r.value / max) * 100)}
              style={{
                ...(colorful
                  ? { backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }
                  : {}),
              }}
            />
          </div>
          <span className="w-16 shrink-0 text-right font-mono text-xs text-ink-faint">
            {valueLabel ? valueLabel(r.value) : r.value}
            {r.sub ? (
              <span className="ml-1 text-ink-faint/70">{r.sub}</span>
            ) : null}
          </span>
        </div>
      ))}
    </div>
  );
}

interface GroupTableProps {
  title: string;
  rows: CompetencyReportGroup[] | CompetencyReportGapGroup[];
  kind: 'competencies' | 'gaps';
}

function GroupTable({ title, rows, kind }: GroupTableProps) {
  return (
    <Card className="overflow-hidden p-0">
      <div className={CARD_HEADER_CLASS}>{title}</div>
      {kind === 'competencies' ? (
        <RankedList
          rows={(rows as CompetencyReportGroup[]).map((r) => ({
            label: r.label,
            value: r.totalCompetencies,
            sub: `nv. ${r.avgLevel}`,
          }))}
          empty="Sem dados"
        />
      ) : (
        <RankedList
          rows={(rows as CompetencyReportGapGroup[]).map((r) => ({
            label: r.label,
            value: r.count,
            sub: `lacuna méd. ${r.avgGap}`,
          }))}
          empty="Sem lacunas"
        />
      )}
    </Card>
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
            icon={Landmark}
            items={[{ value: ALL, label: 'Todas as unidades' }, ...unitOptions]}
            value={unitId}
            onValueChange={setUnitId}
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
            icon={Layers}
            items={[
              { value: ALL, label: 'Todas as competências' },
              ...competencyOptions,
            ]}
            value={competencyId}
            onValueChange={setCompetencyId}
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
              rows={data.porDepartamento}
              kind="competencies"
            />
            <GroupTable
              title="Competências por cargo"
              rows={data.porCargo}
              kind="competencies"
            />
            <GroupTable
              title="Competências por unidade"
              rows={data.porUnidade}
              kind="competencies"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <GroupTable
              title="Lacunas por departamento"
              rows={data.gapsPorDepartamento}
              kind="gaps"
            />
            <GroupTable
              title="Lacunas por cargo"
              rows={data.gapsPorCargo}
              kind="gaps"
            />
          </div>

          <GroupTable
            title="Competências por nível hierárquico"
            rows={data.porNivelHierarquico}
            kind="competencies"
          />

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="overflow-hidden p-0">
              <div className={CARD_HEADER_CLASS}>Competências críticas</div>
              <RankedList
                rows={data.competenciasCriticas.map((c) => ({
                  label: c.name,
                  value: c.usersWithGap,
                  sub: `nv. ${c.avgLevel}`,
                }))}
                empty="Sem competências críticas"
              />
            </Card>
            <Card className="overflow-hidden p-0">
              <div className={CARD_HEADER_CLASS}>
                Competências mais desenvolvidas
              </div>
              <RankedList
                rows={data.maisDesenvolvidas.map((c) => ({
                  label: c.name,
                  value: c.usersAssessed,
                }))}
                empty="Sem dados"
                colorful
              />
            </Card>
          </div>

          <Card className="overflow-hidden p-0">
            <div className={CARD_HEADER_CLASS}>
              Competências com maior défice
            </div>
            <RankedList
              rows={data.maiorDefice.map((c) => ({
                label: c.name,
                value: c.totalGap,
              }))}
              empty="Sem défices identificados"
              colorful
            />
          </Card>
        </>
      )}
    </div>
  );
}
