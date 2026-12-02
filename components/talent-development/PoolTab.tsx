// components/talent-development/PoolTab.tsx
// Separador "Pool de Talento" — grelha de talentos filtrável por tier +
// matriz 9-box. Dados próprios (useApiQuery) + apresentação, mesmo padrão
// auto-contido usado em components/payslips/page.tsx. Extraído de
// app/(platform)/talent-development/page.tsx.
//
// scoreIntent(): score do talento (0–5) é estado decorativo (bom/médio/
// baixo), não série de dados — mapeado para os tokens semânticos, único
// consumidor do antigo `ScoreBadge` local (por isso inlined em vez de
// virar um átomo partilhado).

'use client';

import { useMemo, useState } from 'react';
import { Briefcase, Building2 } from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { NineBoxMatrix } from './NineBoxMatrix';
import { TIER_CFG, TIER_LABEL } from './constants';
import type { NineBoxResponse, PoolMeta, TalentUser, Tier } from './types';

const TIER_SUMMARY: { label: string; key: string; tier: Tier }[] = [
  { label: TIER_LABEL.HIGH, key: 'high', tier: 'HIGH' },
  { label: TIER_LABEL.MEDIUM, key: 'medium', tier: 'MEDIUM' },
  { label: TIER_LABEL.DEVELOPING, key: 'developing', tier: 'DEVELOPING' },
];

// Cores de alerta vivas para o fundo azul-marinho dos cards de resumo
// (TIER_DOT usa tokens pensados para fundo claro — ink-faint some no azul).
const TIER_ALERT_DOT: Record<Tier, string> = {
  HIGH: 'bg-[#34D399]',
  MEDIUM: 'bg-[#FBBF24]',
  DEVELOPING: 'bg-[#FB7185]',
};

// Colunas: colaborador | departamento | progresso do PDI | pontuação | classificação.
const POOL_GRID =
  'grid-cols-1 gap-x-4 px-4 md:grid-cols-[minmax(0,2.2fr)_minmax(0,1.4fr)_minmax(0,1.6fr)_4.5rem_8.5rem]';

function buildItems(names: (string | undefined)[], allLabel: string) {
  const unique = Array.from(
    new Set(names.filter((n): n is string => !!n)),
  ).sort((a, b) => a.localeCompare(b, 'pt'));
  return [
    { value: 'ALL', label: allLabel },
    ...unique.map((n) => ({ value: n, label: n })),
  ];
}

export function PoolTab() {
  const [search, setSearch] = useState('');
  const [tier, setTier] = useState<string>('');
  const [department, setDepartment] = useState('ALL');
  const [area, setArea] = useState('ALL');

  const poolParams = { limit: 100, ...(tier ? { tier } : {}) };
  const poolQuery = useApiQuery<{ data: TalentUser[]; meta: PoolMeta }>(
    queryKeys.talentDevelopment.pool(tier),
    '/talent/pool',
    { params: poolParams, staleTime: STALE_TIME.SEMI_STATIC },
  );
  const matrixQuery = useApiQuery<NineBoxResponse>(
    queryKeys.talentDevelopment.matrix(),
    '/talent/matrix',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );

  const data = poolQuery.data ?? null;
  const matrix = matrixQuery.data ?? null;

  // A lista mostra todos os colaboradores do banco; pesquisa e filtros só a
  // restringem.
  const term = search.trim().toLowerCase();
  const all = useMemo(() => data?.data ?? [], [data]);

  const departmentItems = useMemo(
    () =>
      buildItems(
        all.map((u) => u.user.department?.name),
        'Todos os departamentos',
      ),
    [all],
  );
  const areaItems = useMemo(
    () =>
      buildItems(
        all.map((u) => u.user.position?.name),
        'Todas as áreas',
      ),
    [all],
  );

  const hasFilters = !!term || department !== 'ALL' || area !== 'ALL';
  const matches = all.filter(
    (u) =>
      (!term || u.user.fullName.toLowerCase().includes(term)) &&
      (department === 'ALL' || u.user.department?.name === department) &&
      (area === 'ALL' || u.user.position?.name === area),
  );
  const filtered = matches;

  if (poolQuery.isLoading || matrixQuery.isLoading)
    return (
      <Skeleton
        rows={4}
        wrapperClassName="space-y-4"
        itemClassName="skeleton-shimmer h-24 rounded-card"
      />
    );

  return (
    <div className="space-y-6">
      {/* Tier summary */}
      <div className="grid grid-cols-3 gap-4">
        {TIER_SUMMARY.map((t) => (
          <button
            key={t.key}
            onClick={() =>
              setTier(tier === t.key.toUpperCase() ? '' : t.key.toUpperCase())
            }
            className={`rounded-card border-2 bg-[#152F59] p-4 text-left shadow-[0_4px_14px_rgba(21,47,89,0.25)] transition-all duration-200 ease-out hover:scale-[1.06] hover:shadow-[0_10px_24px_rgba(21,47,89,0.35)] motion-reduce:hover:scale-100 ${
              tier === t.key.toUpperCase()
                ? 'border-white ring-2 ring-[#1877F2]'
                : 'border-white'
            }`}
          >
            <div
              className={`mb-2 h-3 w-3 rounded-full ring-2 ring-white ${TIER_ALERT_DOT[t.tier]}`}
            />
            <p className="font-display text-xl font-bold text-white">
              {data?.meta.tierCounts?.[t.key] ?? 0}
            </p>
            <p className="font-body text-xs text-white">{t.label}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Table */}
        <Card className="xl:col-span-2">
          <div className="grid grid-cols-1 gap-x-6 gap-y-4 border-b border-border p-4 sm:grid-cols-3">
            <SearchInput
              variant="underline"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar colaborador..."
              aria-label="Pesquisar colaborador"
              className="[&_input]:text-black [&_input]:placeholder:text-black [&_svg]:text-black"
            />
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
              icon={Briefcase}
              items={areaItems}
              value={area}
              className="text-black [&_svg]:text-black"
              onValueChange={setArea}
            />
          </div>

          <div className="max-h-[520px] overflow-y-auto">
            <div
              className={`sticky top-0 z-10 hidden ${POOL_GRID} bg-brand-dark py-2.5 font-body text-xs font-medium text-white md:grid`}
            >
              <span>Colaborador</span>
              <span>Departamento</span>
              <span>Progresso do PDI</span>
              <span className="text-center">Pontuação</span>
              <span className="text-center">Classificação</span>
            </div>
            <div className="divide-y divide-border">
              {filtered.map((t) => (
                <div
                  key={t.user.id}
                  className={`grid ${POOL_GRID} cursor-pointer items-center gap-y-2 py-3 font-body text-black`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      name={t.user.fullName}
                      url={t.user.avatarUrl}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {t.user.fullName}
                      </p>
                      <p className="truncate text-xs">
                        {t.user.position?.name ?? '–'}
                      </p>
                    </div>
                  </div>
                  <p className="truncate text-sm">
                    {t.user.department?.name ?? '–'}
                  </p>
                  <div className="flex items-center gap-2">
                    {t.activePlan ? (
                      <>
                        <ProgressBar
                          value={t.activePlan.overallProgress}
                          className="h-1.5"
                          color="#0F1F3D"
                        />
                        <span className="w-9 shrink-0 text-right text-xs font-semibold">
                          {t.activePlan.overallProgress}%
                        </span>
                      </>
                    ) : (
                      <span className="text-xs">Sem plano ativo</span>
                    )}
                  </div>
                  <span className="font-display text-sm font-bold md:text-center">
                    {t.scores.talent.toFixed(1)}
                  </span>
                  <div className="md:flex md:justify-center">
                    <StatusBadge value={t.tier} map={TIER_CFG} variant="pill" />
                  </div>
                </div>
              ))}
            </div>
            {hasFilters && matches.length === 0 && (
              <p className="px-4 py-6 text-center font-body text-xs text-ink-faint">
                Nenhum colaborador encontrado com estes filtros
              </p>
            )}
          </div>
        </Card>

        {/* 9-Box */}
        {matrix && (
          <ErrorBoundary source="talent-development.NineBoxMatrix">
            <NineBoxMatrix matrix={matrix.matrix} />
          </ErrorBoundary>
        )}
      </div>
    </div>
  );
}
