// components/users/profile/PerformanceViews.tsx
// Desempenho, avaliações 360°, PDI e carreira (apresentação).

import { Scale, Star, Users } from 'lucide-react';
import { formatDate as fmtDate } from '@/lib/format';
import { Card } from '@/components/ui/Card';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import type { EvalResults } from '@/components/evaluation/types';
import type { QueryData } from '@/hooks/useUserProfileData';
import { InfoCard, LoadingRows, SectionCard, StatusPill } from './shared';
import { ptLabel } from './labels';
import {
  careerPlanRows,
  finalScoreLabel,
  qualitativeTitle,
  QUALITATIVE_KEYS,
} from './logic';
import {
  type UserEval360CycleEntry,
  type DevelopmentPlansResponse,
  type CareerProfile,
} from '../types';
import { EmptyState } from '@/components/ui/EmptyState';

export function PerformanceView({ data, isLoading }: QueryData<EvalResults>) {
  if (isLoading) return <LoadingRows />;
  if (!data || data.hasResults === false)
    return <EmptyState title="Sem avaliações de desempenho" />;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <NavyStatCard
          icon={Star}
          tone="blue"
          label="Pontuação final"
          value={data.finalScore}
          sub={data.scoreLabel}
        />
        <NavyStatCard
          icon={Users}
          tone="green"
          label="Avaliadores"
          value={data.totalEvaluators}
        />
        {data.concordance && (
          <NavyStatCard
            icon={Scale}
            tone="orange"
            label="Diferença entre auto e outros"
            value={data.concordance.gap}
            sub={data.concordance.label}
          />
        )}
      </div>
      {data.qualitative && (
        <div className="grid grid-cols-3 gap-3">
          {QUALITATIVE_KEYS.map((key) => (
            <Card key={key} className="overflow-hidden">
              <div className="bg-brand-dark px-4 py-3 text-xs font-medium uppercase tracking-wide text-white">
                {qualitativeTitle(key)}
              </div>
              <div className="p-4">
                {data.qualitative[key].length === 0 ? (
                  <div className="text-xs text-ink-faint">—</div>
                ) : (
                  <ul className="text-xs text-ink-muted space-y-1 list-disc list-inside">
                    {data.qualitative[key].map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function EvaluationsView({
  data,
  isLoading,
}: QueryData<UserEval360CycleEntry[]>) {
  if (isLoading) return <LoadingRows />;
  if (!data || data.length === 0)
    return <EmptyState title="Sem avaliações 360° registadas" />;

  return (
    <SectionCard title="Avaliações 360°">
      <Table>
        <TableHead className="bg-brand-dark [&_th]:text-white">
          <TableRow className="hover:bg-transparent">
            <TableHeaderCell>Ciclo</TableHeaderCell>
            <TableHeaderCell>Período</TableHeaderCell>
            <TableHeaderCell>Estado</TableHeaderCell>
            <TableHeaderCell>Pontuação final</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {data.map((c) => (
            <TableRow key={c.cycleId} className="hover:bg-transparent">
              <TableCell>
                <div className="text-sm font-medium font-body text-brand-dark">
                  {c.cycleName}
                </div>
                <div className="text-xs font-body text-brand-dark">
                  {c.cycleType}
                </div>
              </TableCell>
              <TableCell className="text-sm font-body text-brand-dark">
                {fmtDate(c.startDate)} — {fmtDate(c.endDate)}
              </TableCell>
              <TableCell>
                <StatusPill
                  status={c.participantStatus}
                  label={ptLabel(c.participantStatus)}
                />
              </TableCell>
              <TableCell className="text-sm font-body text-brand-dark">
                {finalScoreLabel(c.finalScore)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </SectionCard>
  );
}

export function PdiView({
  data,
  isLoading,
}: QueryData<DevelopmentPlansResponse>) {
  if (isLoading) return <LoadingRows />;
  if (!data || data.data.length === 0)
    return <EmptyState title="Sem PDI registados" />;

  return (
    <SectionCard title="Planos de desenvolvimento (PDI)">
      <Table>
        <TableHead className="bg-brand-dark [&_th]:text-white">
          <TableRow className="hover:bg-transparent">
            <TableHeaderCell>Plano</TableHeaderCell>
            <TableHeaderCell>Prioridade</TableHeaderCell>
            <TableHeaderCell>Progresso</TableHeaderCell>
            <TableHeaderCell>Período</TableHeaderCell>
            <TableHeaderCell>Estado</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {data.data.map((p) => (
            <TableRow key={p.id} className="hover:bg-transparent">
              <TableCell>
                <div className="text-sm font-medium font-body text-brand-dark">
                  {p.name}
                </div>
                <div className="text-xs font-body text-brand-dark">
                  {p.manager?.fullName ?? '—'}
                </div>
              </TableCell>
              <TableCell>
                <StatusPill status={p.priority} label={ptLabel(p.priority)} />
              </TableCell>
              <TableCell className="text-sm font-body text-brand-dark">
                {p.overallProgress}%
              </TableCell>
              <TableCell className="text-sm font-body text-brand-dark">
                {p.period ?? '—'}
              </TableCell>
              <TableCell>
                <StatusPill status={p.status} label={ptLabel(p.status)} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </SectionCard>
  );
}

export function CareerView({ data, isLoading }: QueryData<CareerProfile>) {
  if (isLoading) return <LoadingRows />;
  if (!data) return <EmptyState title="Sem dados de carreira" />;

  return (
    <div className="space-y-4">
      <InfoCard title="Plano de carreira activo" rows={careerPlanRows(data)} />
      <Card className="overflow-hidden">
        <div className="bg-brand-dark px-4 py-3 text-xs font-medium uppercase tracking-wide text-white">
          Histórico de cargos
        </div>
        {data.careerHistory.length === 0 ? (
          <EmptyState title="Sem histórico de cargos" />
        ) : (
          <Table>
            <TableHead className="bg-brand-dark [&_th]:text-white">
              <TableRow className="hover:bg-transparent">
                <TableHeaderCell>Cargo</TableHeaderCell>
                <TableHeaderCell>Início</TableHeaderCell>
                <TableHeaderCell>Fim</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.careerHistory.map((h) => (
                <TableRow key={h.id} className="hover:bg-transparent">
                  <TableCell className="text-sm font-body text-brand-dark">
                    {h.position?.title ?? '—'}
                  </TableCell>
                  <TableCell className="text-sm font-body text-brand-dark">
                    {fmtDate(h.startedAt)}
                  </TableCell>
                  <TableCell className="text-sm font-body text-brand-dark">
                    {h.endedAt ? fmtDate(h.endedAt) : 'Actual'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
      {data.successionPlan && (
        <InfoCard
          title="Plano de sucessão"
          rows={[['Posição-alvo', data.successionPlan.position?.name]]}
        />
      )}
    </div>
  );
}
