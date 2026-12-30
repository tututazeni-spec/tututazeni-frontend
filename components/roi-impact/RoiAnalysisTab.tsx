// components/roi-impact/RoiAnalysisTab.tsx
// Tab "ROI da Formação" (docs/roi-impact.md §2): tabela de análises +
// "Nova Análise de ROI". Participantes/custo/benefício vêm resolvidos pelo
// backend a partir da iniciativa de origem — esta tab nunca duplica esses
// valores, só apresenta o que a API devolve.

'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import {
  BarChart3,
  Clock,
  Info,
  MoreVertical,
  Plus,
  Trash2,
  TrendingUp,
  TriangleAlert,
  Users,
  Wallet,
} from 'lucide-react';
import { useApiQuery, useApiMutation } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Pagination';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import {
  LiveListCard,
  LIVE_BTN_PRIMARY,
} from '@/components/live-classes/LiveListCard';
import {
  fmt$,
  INITIATIVE_TYPE_LABELS,
  ANALYSIS_STATUS_LABELS,
  CONFIDENCE_LABELS,
} from './utils';
import type { RoiAnalysisListData } from './types';

const NewRoiAnalysisWizard = dynamic(() =>
  import('./NewRoiAnalysisWizard').then((m) => m.NewRoiAnalysisWizard),
);

// Cor do ponto no selo de estado da análise.
const STATUS_COLOR: Record<string, string> = {
  VALIDADO: '#16A765',
  CALCULADO: '#1267B8',
  REVISTO: '#1267B8',
  DADOS_INSUFICIENTES: '#F28C28',
  EM_MEDICAO: '#7B5CD6',
  EM_PREPARACAO: '#64748B',
  ARQUIVADO: '#64748B',
};

const PAGE_SIZE = 10;

export function RoiAnalysisTab() {
  const notify = useToast();
  const confirm = useConfirm();
  const [wizardOpen, setWizardOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const { data, isLoading: loading } = useApiQuery<RoiAnalysisListData>(
    queryKeys.roiImpact.analyses(),
    '/roi-impact/analyses',
    { staleTime: STALE_TIME.DYNAMIC },
  );

  const approve = useApiMutation(
    (id: number) =>
      apiClient.post(`/roi-impact/analyses/${id}/approve`, {
        status: 'VALIDADO',
      }),
    {
      invalidateKeys: [
        queryKeys.roiImpact.analyses(),
        queryKeys.roiImpact.executive(),
      ],
      onSuccess: () => notify({ title: 'Análise validada', intent: 'success' }),
      onError: (e) =>
        notify({
          title: 'Erro ao validar',
          description: e.message,
          intent: 'danger',
        }),
    },
  );

  const remove = useApiMutation(
    (id: number) => apiClient.delete(`/roi-impact/analyses/${id}`),
    {
      invalidateKeys: [
        queryKeys.roiImpact.analyses(),
        queryKeys.roiImpact.executive(),
      ],
      onSuccess: () => notify({ title: 'Análise apagada', intent: 'success' }),
      onError: (e) =>
        notify({
          title: 'Erro ao apagar',
          description: e.message,
          intent: 'danger',
        }),
    },
  );

  const askRemove = async (id: number, name: string) => {
    if (
      await confirm({
        title: `Apagar a análise "${name}"?`,
        message: 'Esta ação não pode ser desfeita.',
        confirmLabel: 'Apagar',
        destructive: true,
      })
    ) {
      remove.mutate(id);
    }
  };

  if (loading)
    return (
      <Skeleton
        rows={4}
        wrapperClassName="space-y-3"
        itemClassName="h-14 rounded-card bg-surface-sunken"
      />
    );

  const analyses = data?.analyses ?? [];
  const q = query.trim().toLowerCase();
  const filtered = q
    ? analyses.filter((a) => a.name.toLowerCase().includes(q))
    : analyses;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="font-body text-sm text-ink-muted">
          {data?.total ?? 0} análise(s) — Quanto custou? O que mudou? Valeu a
          pena?
        </p>
        <Button size="sm" onClick={() => setWizardOpen(true)}>
          <Plus size={14} strokeWidth={1.75} className="mr-1" />
          Nova Análise de ROI
        </Button>
      </div>

      <Input
        variant="underline"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setPage(1);
        }}
        placeholder="Pesquisar iniciativa…"
        className="w-64"
      />

      {filtered.length === 0 ? (
        <EmptyState
          title="Sem resultados"
          description="Cria a primeira análise para começar a medir o retorno de uma iniciativa."
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {pageRows.map((a) => (
            <LiveListCard
              key={a.id}
              fullText
              collapsible
              stateLabel={ANALYSIS_STATUS_LABELS[a.status] ?? a.status}
              stateColor={STATUS_COLOR[a.status] ?? '#94A3B8'}
              title={a.name}
              subtitle={[
                INITIATIVE_TYPE_LABELS[a.initiativeType] ?? a.initiativeType,
                a.initiative,
              ]
                .filter(Boolean)
                .join(' - ')}
              thumbnailUrl="/images/roi.jpeg"
              imageAlt={`Análise de ROI ${a.name}`}
              stats={[
                {
                  icon: Users,
                  label: 'Participantes',
                  value: String(a.participants ?? '—'),
                },
                {
                  icon: BarChart3,
                  label: 'ROI',
                  value: a.roiPercent != null ? `${a.roiPercent}%` : '—',
                },
                {
                  icon: Clock,
                  label: 'Payback',
                  value:
                    a.paybackMonths != null ? `${a.paybackMonths} meses` : '—',
                },
                {
                  icon:
                    a.status === 'DADOS_INSUFICIENTES' ? TriangleAlert : Info,
                  label: 'Confiança',
                  value: a.confidenceLevel
                    ? (CONFIDENCE_LABELS[a.confidenceLevel] ??
                      a.confidenceLevel)
                    : '—',
                },
              ]}
              lines={[
                {
                  icon: Wallet,
                  text: `Custo total: ${fmt$(a.totalCost)}${
                    a.costPerParticipant != null
                      ? ` (${fmt$(a.costPerParticipant)} / partic.)`
                      : ''
                  }`,
                },
                {
                  icon: TrendingUp,
                  text: `Benefício realizado: ${
                    a.realizedBenefit != null ? fmt$(a.realizedBenefit) : '—'
                  }`,
                },
              ]}
              menu={
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      aria-label={`Ações da análise ${a.name}`}
                      className="rounded-full p-2 text-white hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <MoreVertical size={18} strokeWidth={1.75} />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      disabled={remove.isPending && remove.variables === a.id}
                      onSelect={() => askRemove(a.id, a.name)}
                    >
                      <Trash2
                        size={13}
                        strokeWidth={1.75}
                        className="mr-2 inline"
                      />
                      Apagar
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              }
              footer={
                a.status === 'CALCULADO' ? (
                  <button
                    type="button"
                    className={LIVE_BTN_PRIMARY}
                    disabled={approve.isPending}
                    onClick={() => approve.mutate(a.id)}
                  >
                    Validar
                  </button>
                ) : undefined
              }
            />
          ))}
        </div>
      )}
      <Pagination
        page={currentPage}
        totalPages={totalPages}
        onPageChange={setPage}
      />

      {wizardOpen && (
        <NewRoiAnalysisWizard onClose={() => setWizardOpen(false)} />
      )}
    </div>
  );
}
