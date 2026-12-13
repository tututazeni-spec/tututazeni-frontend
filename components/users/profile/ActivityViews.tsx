// components/users/profile/ActivityViews.tsx
// Histórico e actividade (apresentação).

import { CalendarDays, CheckCircle2, Flame, Zap } from 'lucide-react';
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
import type { QueryData } from '@/hooks/useUserProfileData';
import { LoadingRows, RateGauge, StatusPill, type PillTone } from './shared';
import { ptLabel } from './labels';
import { type UserTimelineResponse, type UserActivityStats } from '../types';
import { EmptyState } from '@/components/ui/EmptyState';

// Cor própria de cada categoria (estável: depende só do nome da categoria).
const CATEGORY_TONES: PillTone[] = ['info', 'success', 'warning', 'muted'];
function categoryTone(category: string): PillTone {
  let hash = 0;
  for (const ch of category) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return CATEGORY_TONES[hash % CATEGORY_TONES.length];
}

export function HistoryView({
  data,
  isLoading,
}: QueryData<UserTimelineResponse>) {
  if (isLoading) return <LoadingRows />;
  if (!data || data.data.length === 0)
    return <EmptyState title="Sem histórico registado" />;

  return (
    <Table>
      <TableHead className="bg-brand-dark [&_th]:text-white">
        <TableRow className="hover:bg-transparent">
          <TableHeaderCell>Evento</TableHeaderCell>
          <TableHeaderCell>Módulo</TableHeaderCell>
          <TableHeaderCell>Data</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {data.data.map((e) => (
          <TableRow key={e.id} className="hover:bg-transparent">
            <TableCell>
              <span className="mr-2">{e.icon}</span>
              <span className="text-sm font-body text-brand-dark">
                {e.title ?? ptLabel(e.category)}
              </span>
              {e.milestone && (
                <span className="ml-2">
                  <StatusPill label="Marco" tone="warning" />
                </span>
              )}
            </TableCell>
            <TableCell className="text-sm font-body text-brand-dark">
              {ptLabel(e.module)}
            </TableCell>
            <TableCell className="text-sm font-body text-brand-dark">
              {fmtDate(e.timestamp)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function ActivityView({
  data,
  isLoading,
}: QueryData<UserActivityStats>) {
  if (isLoading) return <LoadingRows />;
  if (!data) return <EmptyState title="Sem dados de actividade" />;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <NavyStatCard
          icon={Flame}
          tone="orange"
          label="Sequência activa"
          value={`${data.streak} dias`}
        />
        <NavyStatCard
          icon={CalendarDays}
          tone="blue"
          label="Dias activos (1 ano)"
          value={data.activeDays}
        />
        <RateGauge label="Taxa de conclusão" value={data.completionRate} />
        <NavyStatCard
          icon={Zap}
          tone="blue"
          label="Pontos (XP)"
          value={data.xpPoints}
        />
      </div>
      <Card className="overflow-hidden">
        <div className="bg-brand-dark px-4 py-3 text-xs font-medium uppercase tracking-wide text-white">
          Actividade por categoria
        </div>
        <div className="p-5">
          {Object.keys(data.byCategory).length === 0 ? (
            <div className="text-xs text-ink-faint">
              Sem eventos no último ano
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(data.byCategory).map(([cat, count]) => (
                <StatusPill
                  key={cat}
                  tone={categoryTone(cat)}
                  label={`${ptLabel(cat)}: ${count}`}
                />
              ))}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
