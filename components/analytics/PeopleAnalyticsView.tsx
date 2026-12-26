// components/analytics/PeopleAnalyticsView.tsx
// Separador "Pessoas" — GET /analytics/people, com drill-down por
// departamento via GET /analytics/departments/:id (modal). Ambos os
// endpoints já existiam no backend sem nenhum consumidor no frontend.

'use client';

import { BarFill } from '@/components/ui/BarFill';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useApiQuery } from '@/hooks/useApiQuery';
import { colorAt } from '@/lib/chartColors';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Card, CardBody } from '@/components/ui/Card';
import { UserMinus, UserPlus, Users } from 'lucide-react';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import {
  RATE_BANDS,
  SpeedometerStatCard,
  TURNOVER_BANDS,
  TURNOVER_MAX,
} from '@/components/ui/charts/SpeedometerStatCard';
import type { DepartmentAnalytics, PeopleAnalytics } from './types';
import { EmptyState } from '@/components/ui/EmptyState';

// Barra azul-marinho (#0F1F3D) — o ProgressBar partilhado só tem cores de
// intenção (accent = laranja), por isso estes cards desenham a sua.
function NavyBar({ value, color }: { value: number; color?: string }) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 w-full rounded-pill bg-surface-sunken"
    >
      <BarFill
        className="h-full rounded-pill bg-brand transition-[width]"
        percent={clamped}
        style={{ ...(color ? { backgroundColor: color } : {}) }}
      />
    </div>
  );
}

// Espelha o enum Gender em prisma/schema.prisma; 'N/D' é o fallback do
// próprio backend (analytics.service.ts#getPeopleAnalytics) para género nulo.
const GENDER_COLORS: Record<string, string> = {
  MALE: '#2563EB',
  FEMALE: '#EC4899',
  NON_BINARY: '#7C3AED',
  PREFER_NOT_TO_SAY: '#F28C28',
  'N/D': '#64748b',
};

const GENDER_LABELS: Record<string, string> = {
  MALE: 'Masculino',
  FEMALE: 'Feminino',
  NON_BINARY: 'Não-binário',
  PREFER_NOT_TO_SAY: 'Prefere não dizer',
  'N/D': 'Não definido',
};

// Gráfico de colunas: uma cor por género, com o total por cima de cada uma.
function GenderChart({ gender }: { gender: Record<string, number> }) {
  const entries = Object.entries(gender);
  const max = Math.max(1, ...entries.map(([, count]) => count));

  if (entries.length === 0) {
    return <EmptyState variant="inline" title="Sem dados de género" />;
  }

  return (
    <div className="flex items-end justify-around gap-3 font-body">
      {entries.map(([key, count], i) => (
        <div key={key} className="flex min-w-0 flex-1 flex-col items-center">
          <span className="mb-1 text-sm font-bold tabular-nums text-ink">
            {count}
          </span>
          <div className="flex h-40 w-full items-end justify-center border-b border-border">
            <motion.div
              className="w-10 rounded-t-md"
              style={{ backgroundColor: GENDER_COLORS[key] ?? colorAt(i) }}
              initial={{ height: 0 }}
              whileInView={{ height: `${(count / max) * 100}%` }}
              viewport={{ once: false }}
              transition={{ duration: 0.9, delay: i * 0.15, ease: 'easeOut' }}
            />
          </div>
          <span className="mt-2 text-center text-xs font-medium text-ink">
            {GENDER_LABELS[key] ?? key}
          </span>
        </div>
      ))}
    </div>
  );
}

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-card bg-surface-sunken p-3">
      <div className="mb-1 font-body text-xs text-ink-faint">{label}</div>
      <div className="font-body text-xl font-bold tabular-nums text-ink">
        {value}
      </div>
    </div>
  );
}

function DepartmentDetail({ departmentId }: { departmentId: number }) {
  const { data, isLoading } = useApiQuery<DepartmentAnalytics>(
    queryKeys.analyticsPage.department(departmentId),
    `/analytics/departments/${departmentId}`,
    { staleTime: STALE_TIME.SEMI_STATIC },
  );

  if (isLoading || !data) return <Skeleton rows={3} />;

  return (
    <div className="mt-4 space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Tile label="Colaboradores" value={data.headcount} />
        <Tile label="Cursos concluídos" value={data.completedCourses} />
        <Tile label="Performance média" value={data.avgPerformanceScore} />
        <Tile
          label="Adopção de PDI"
          value={`${data.pdiAdoptionRate}% (${data.activePDIs} activos)`}
        />
      </div>
      {data.topCompetencies.length > 0 && (
        <div>
          <div className="mb-2 font-body text-xs font-medium uppercase tracking-wide text-ink-label">
            Top competências
          </div>
          <div className="space-y-2">
            {data.topCompetencies.map((c) => (
              <div key={c.name} className="flex items-center gap-3">
                <div className="w-32 truncate text-xs text-ink-muted">
                  {c.name}
                </div>
                <div className="flex-1">
                  <NavyBar value={Math.round((c.avgLevel / 5) * 100)} />
                </div>
                <div className="w-16 flex-shrink-0 text-right font-body text-xs tabular-nums text-ink">
                  {c.avgLevel}/5
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function PeopleAnalyticsView() {
  const [openDeptId, setOpenDeptId] = useState<number | null>(null);
  const { data, isLoading } = useApiQuery<PeopleAnalytics>(
    queryKeys.analyticsPage.people(),
    '/analytics/people',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );

  if (isLoading || !data) return <Skeleton rows={5} />;

  const openDept = data.byDepartment.find((d) => d.id === openDeptId);

  return (
    <div className="space-y-5">
      {/* Headcount */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <NavyStatCard
          href="/users"
          icon={Users}
          label="Colaboradores activos"
          value={data.headcount.total}
          tone="blue"
          hover={false}
        />
        <NavyStatCard
          href="/history?tab=movements"
          icon={UserPlus}
          label="Admitidos (período)"
          value={data.headcount.hired}
          tone="green"
          hover={false}
        />
        <NavyStatCard
          href="/history?tab=movements"
          icon={UserMinus}
          label="Saídas (período)"
          value={data.headcount.terminated}
          tone="red"
          hover={false}
        />
        <SpeedometerStatCard
          label="Taxa de rotatividade"
          value={data.headcount.turnoverRate}
          max={TURNOVER_MAX}
          labelClassName="text-black"
          hover={false}
          bands={TURNOVER_BANDS}
          display={`${Math.round(data.headcount.turnoverRate)}%`}
        />
      </div>
      {data.headcount.onLeave > 0 && (
        <div className="rounded-control border border-info/30 bg-info-subtle px-4 py-2.5 text-sm text-ink">
          {data.headcount.onLeave} colaboradores de licença
        </div>
      )}

      {/* Diversidade */}
      <Card className="overflow-hidden">
        <div className="border-b border-border bg-brand-dark px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-white">
          Diversidade — género
        </div>
        <CardBody>
          <GenderChart gender={data.diversity.gender} />
        </CardBody>
      </Card>

      {/* Departamentos */}
      <Card className="overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
          Colaboradores por departamento — clicar para detalhe
        </div>
        {data.byDepartment.map((d, idx) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setOpenDeptId(d.id)}
            className="flex w-full items-center gap-4 px-4 py-3 border-b border-border last:border-0 text-left"
          >
            <div className="text-sm font-medium text-ink w-48 truncate">
              {d.name}
            </div>
            <div className="flex-1">
              <NavyBar
                value={Math.round(
                  (d.count / Math.max(data.headcount.total, 1)) * 100,
                )}
                color={colorAt(idx)}
              />
            </div>
            <div className="font-body text-sm font-bold tabular-nums text-ink w-8 text-right">
              {d.count}
            </div>
          </button>
        ))}
      </Card>

      {/* Cargos */}
      <Card className="overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
          Top cargos
        </div>
        {data.byPosition.map((p) => (
          <div
            key={p.id}
            className="flex items-center gap-4 px-4 py-3 border-b border-border last:border-0"
          >
            <div className="text-sm font-medium text-ink flex-1 truncate">
              {p.name}
            </div>
            <div className="font-body text-sm font-bold tabular-nums text-ink">
              {p.count}
            </div>
          </div>
        ))}
        {data.byPosition.length === 0 && (
          <EmptyState variant="inline" title="Sem dados de cargos" />
        )}
      </Card>

      <Modal
        open={openDeptId !== null}
        onOpenChange={(o) => !o && setOpenDeptId(null)}
      >
        <ModalContent title={openDept?.name ?? 'Departamento'}>
          {openDeptId !== null && (
            <DepartmentDetail departmentId={openDeptId} />
          )}
        </ModalContent>
      </Modal>
    </div>
  );
}
