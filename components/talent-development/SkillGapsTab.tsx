// components/talent-development/SkillGapsTab.tsx
// Separador "Skill Gaps" — necessidades de formação + heatmap de skills
// por departamento. Dados próprios (useApiQuery) + apresentação. Extraído
// de app/(platform)/talent-development/page.tsx.
//
// Heatmap: EXCEÇÃO DOCUMENTADA à migração de paleta crua (ver nota
// "módulos com visualização de dados" no plano de rollout, Task 0). A cor
// de cada célula codifica o nível médio de skill (1–4) por departamento —
// é codificação sequencial de magnitude de dados (heatmap), não estado
// decorativo. Fica fora do escopo deste rollout.
//
// A barra de progresso da lista "Necessidades de Formação" cumpre a regra
// "ProgressBar é mono-cor" (nota 5 da recipe): o significado da cor
// (severidade do gap) já estava replicado no número "-{avgGap}" ao lado —
// esse número passa a usar o token semântico correspondente em vez da
// barra colorida.

'use client';

import { useState } from 'react';
import { Building2, Sparkles } from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { PeriodPills } from '@/components/ui/Pills';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Select } from '@/components/ui/Select';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { AlertCard } from '@/components/ui/AlertCard';
import type { SkillHeatmapRow, TrainingNeed } from './types';

const VIEW_OPTIONS = [
  { value: 'needs', label: 'Necessidades de Formação' },
  { value: 'heatmap', label: 'Mapa de Calor de Competências' },
] as const;

// Categorias vindas do backend como enum (CompetencyCategory / SkillType).
const CATEGORY_LABEL: Record<string, string> = {
  HARD_SKILL: 'Competências técnicas',
  SOFT_SKILL: 'Competências comportamentais',
  LANGUAGE: 'Idiomas',
  TOOL: 'Ferramentas',
  LEADERSHIP: 'Liderança',
  FUNCTIONAL: 'Competências funcionais',
  COMPETENCY: 'Competência',
  TECHNICAL: 'Técnica',
  BEHAVIORAL: 'Comportamental',
  CERTIFICATION: 'Certificação',
};

// Escala divergente vermelho → laranja → verde claro → verde forte, relativa
// à própria linha (habilidade): o menor nível da linha é o mais vermelho e o
// maior o mais verde. Linha sem variação (ou com um só valor) usa a escala
// absoluta 0–5.
// Colunas da lista: # | habilidade | categoria | colaboradores | barra | lacuna.
// Em ecrãs pequenos empilha: número à esquerda, restante na 2.ª coluna.
const NEEDS_GRID =
  'grid-cols-[2rem_1fr] gap-x-3 px-4 md:grid-cols-[2rem_minmax(0,2fr)_minmax(0,1.5fr)_6.5rem_minmax(0,1.5fr)_6rem]';

// Legenda do mapa de calor — mesmas cores de heatmapCellClass.
const HEATMAP_LEGEND = [
  { color: '#15803D', text: 'Nível mais alto da habilidade' },
  { color: '#4D9F2F', text: 'Nível acima da média' },
  { color: '#D97706', text: 'Nível abaixo da média' },
  { color: '#DC2626', text: 'Nível mais baixo — maior lacuna' },
  { color: '#6B7A90', text: 'Sem avaliações' },
];

function heatmapCellClass(
  level: number | null,
  min: number,
  max: number,
): string {
  // Cores cheias (100%) com letra branca.
  if (level === null) return 'bg-[#6B7A90] text-white';
  const t = max > min ? (level - min) / (max - min) : level / 5;
  if (t >= 0.75) return 'bg-[#15803D] text-white';
  if (t >= 0.5) return 'bg-[#4D9F2F] text-white';
  if (t >= 0.25) return 'bg-[#D97706] text-white';
  return 'bg-[#DC2626] text-white';
}

export function SkillGapsTab() {
  const [view, setView] = useState<'needs' | 'heatmap'>('needs');
  const [department, setDepartment] = useState('ALL');
  const [skill, setSkill] = useState('ALL');

  const needsQuery = useApiQuery<TrainingNeed[]>(
    queryKeys.talentDevelopment.trainingNeeds(),
    '/talent/training-needs',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const heatmapQuery = useApiQuery<SkillHeatmapRow[]>(
    queryKeys.talentDevelopment.skillHeatmap(),
    '/talent/skill-heatmap',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );

  // Lista completa de departamentos (não só os que já têm habilidades avaliadas).
  const deptParams = { limit: 200 };
  const departmentsQuery = useApiQuery<{
    data: { id: number; name: string }[];
  }>(queryKeys.departments.list(deptParams), '/departments', {
    params: deptParams,
    staleTime: STALE_TIME.SEMI_STATIC,
  });

  const needs = needsQuery.data ?? [];
  const heatmap = heatmapQuery.data ?? [];

  const activeQuery = view === 'needs' ? needsQuery : heatmapQuery;

  if (activeQuery.isLoading)
    return (
      <Skeleton
        rows={4}
        wrapperClassName="space-y-4"
        itemClassName="skeleton-shimmer h-20 rounded-card"
      />
    );

  const allDepts = Array.from(
    new Set([
      ...(departmentsQuery.data?.data ?? []).map((d) => d.name),
      ...heatmap.flatMap((h) => h.departments.map((d) => d.department)),
    ]),
  ).sort((a, b) => a.localeCompare(b, 'pt'));
  const departmentItems = [
    { value: 'ALL', label: 'Todos os departamentos' },
    ...allDepts.map((d) => ({ value: d, label: d })),
  ];
  // Filtro por departamento: uma só coluna e só as habilidades com dados nela.
  const depts = department === 'ALL' ? allDepts : [department];
  const skillItems = [
    { value: 'ALL', label: 'Todas as habilidades' },
    ...heatmap
      .map((h) => h.skill)
      .sort((a, b) => a.localeCompare(b, 'pt'))
      .map((n) => ({ value: n, label: n })),
  ];
  const visibleHeatmap = heatmap.filter(
    (h) =>
      (skill === 'ALL' || h.skill === skill) &&
      (department === 'ALL' ||
        h.departments.some(
          (d) => d.department === department && d.avgLevel !== null,
        )),
  );

  return (
    <div className="space-y-4">
      {/* Toggle */}
      <PeriodPills
        label="Vista"
        idleClassName="text-[#0F1F3D]"
        options={VIEW_OPTIONS}
        value={view}
        onChange={setView}
      />

      {activeQuery.isError && (
        <AlertCard
          variant="danger"
          title="Não foi possível carregar os dados"
          message={
            view === 'needs'
              ? 'As necessidades de formação não estão disponíveis agora. Tente novamente dentro de instantes.'
              : 'O mapa de calor não está disponível agora. Tente novamente dentro de instantes.'
          }
        />
      )}

      {view === 'needs' && !needsQuery.isError && (
        <>
          <div>
            <p className="font-body text-sm font-bold text-black">
              Top Habilidades Com Maior Lacunas
            </p>
            <p className="mt-0.5 font-body text-xs font-bold text-black">
              Ordenado por Média de Lacunas— colaboradores vs nível alvo
            </p>
          </div>
          <Card className="overflow-hidden">
            {needs.length > 0 && (
              <div
                className={`hidden ${NEEDS_GRID} bg-brand-dark py-2.5 font-body text-xs font-medium text-white md:grid`}
              >
                <span>#</span>
                <span>Habilidade</span>
                <span>Categoria</span>
                <span className="text-center">Colaboradores</span>
                <span>Nível de lacuna</span>
                <span className="text-right">Lacuna média</span>
              </div>
            )}
            <div className="divide-y divide-border">
              {needs.slice(0, 15).map((item, i) => {
                const name = item.skill?.name ?? item.competency?.name;
                const category = item.category
                  ? (CATEGORY_LABEL[item.category] ?? item.category)
                  : '–';
                return (
                  <div
                    key={i}
                    className={`grid ${NEEDS_GRID} items-center gap-y-1 py-3 font-body text-black`}
                  >
                    <span className="text-xs font-bold">{i + 1}</span>
                    <p className="min-w-0 truncate text-sm font-semibold">
                      {name}
                    </p>
                    <p className="col-start-2 text-xs md:col-start-auto">
                      {category}
                    </p>
                    <p className="col-start-2 text-xs md:col-start-auto md:text-center md:text-sm">
                      {item.count}
                      <span className="md:hidden"> colaboradores</span>
                    </p>
                    <div className="col-start-2 md:col-start-auto">
                      <ProgressBar
                        value={Math.max(
                          0,
                          100 - (item.avgGap / (item.maxLevel || 5)) * 100,
                        )}
                        color="#0F1F3D"
                      />
                    </div>
                    <p className="col-start-2 font-display text-lg font-bold md:col-start-auto md:text-right">
                      -{item.avgGap}
                      <span className="ml-1 font-body text-micro font-normal md:hidden">
                        lacuna média
                      </span>
                    </p>
                  </div>
                );
              })}
              {needs.length === 0 && (
                <EmptyState
                  title="Sem lacunas de habilidades registadas"
                  description="Ainda não há avaliações de habilidades suficientes para calcular lacunas."
                  className="border-none"
                />
              )}
            </div>
          </Card>
        </>
      )}

      {view === 'heatmap' && !heatmapQuery.isError && (
        <>
          <p className="font-body text-sm font-bold text-black">
            Mapa de calor de habilidades por Departamento
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              variant="underline"
              icon={Building2}
              items={departmentItems}
              value={department}
              className="text-black [&_svg]:text-black"
              onValueChange={setDepartment}
            />
            <Select
              variant="underline"
              icon={Sparkles}
              items={skillItems}
              value={skill}
              className="text-black [&_svg]:text-black"
              onValueChange={setSkill}
            />
          </div>
          <Card className="overflow-x-auto">
            <table className="min-w-full font-body text-xs">
              <thead>
                <tr>
                  <th className="bg-brand-dark px-4 py-2 text-left font-medium text-white">
                    Habilidade
                  </th>
                  {depts.map((dept) => (
                    <th
                      key={dept}
                      className="whitespace-nowrap bg-brand-dark px-3 py-2 text-center font-medium text-white"
                    >
                      {dept}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleHeatmap.map((row, i) => {
                  const levels = depts
                    .map(
                      (dept) =>
                        row.departments.find((x) => x.department === dept)
                          ?.avgLevel,
                    )
                    .filter((v): v is number => typeof v === 'number');
                  const rowMin = Math.min(...levels);
                  const rowMax = Math.max(...levels);
                  return (
                    <tr key={i}>
                      <td className="px-4 py-2 font-medium text-ink">
                        {row.skill}
                      </td>
                      {depts.map((dept) => {
                        const d = row.departments.find(
                          (x) => x.department === dept,
                        );
                        const lvl = d?.avgLevel ?? null;
                        return (
                          <td
                            key={dept}
                            className={`px-3 py-2 text-center font-semibold ${heatmapCellClass(lvl, rowMin, rowMax)}`}
                          >
                            {lvl !== null ? lvl.toFixed(1) : '–'}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {visibleHeatmap.length === 0 && (
              <EmptyState
                variant="inline"
                title="Sem dados de habilidades avaliadas"
              />
            )}
          </Card>
          <div>
            <p className="font-body text-xs font-bold text-black">
              O que significa cada cor
            </p>
            <ul className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {HEATMAP_LEGEND.map((l) => (
                <li
                  key={l.color}
                  className="flex items-center gap-2 font-body text-xs text-black"
                >
                  <span
                    aria-hidden="true"
                    className="h-3.5 w-3.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: l.color }}
                  />
                  {l.text}
                </li>
              ))}
            </ul>
            <p className="mt-2 font-body text-xs text-black">
              A cor compara cada departamento com os restantes na mesma
              habilidade; o número é o nível médio avaliado.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
