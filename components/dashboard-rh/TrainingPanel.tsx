// components/dashboard-rh/TrainingPanel.tsx
// Painel "Formação" — KPIs, top cursos e insights. Dados próprios
// (useApiQuery) + apresentação. Extraído de
// app/(platform)/dashboard-rh/page.tsx. Migrado para a fundação de design
// — mesmo padrão de components/dashboard/OrgDashboard.tsx.

'use client';

import { BarFill } from '@/components/ui/BarFill';
import { CheckCircle2, Clock } from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Skeleton } from '@/components/ui/Skeleton';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import {
  RATE_BANDS,
  SpeedometerStatCard,
} from '@/components/ui/charts/SpeedometerStatCard';
import type { TrainingData } from './types';

// Uma cor por posição; só distingue as linhas (o número está sempre em texto).
const COURSE_COLORS = ['#2B6CC4', '#2f9e63', '#e67e22', '#7c3aed', '#0891b2'];

export function TrainingPanel() {
  const { data, isLoading: loading } = useApiQuery<TrainingData>(
    queryKeys.dashboardRh.training(),
    '/dashboard-rh/training',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  if (loading)
    return (
      <Skeleton
        rows={4}
        wrapperClassName="grid grid-cols-2 md:grid-cols-4 gap-4"
        itemClassName="h-[155px] rounded-panel bg-surface-sunken"
      />
    );

  return (
    <div className="space-y-5">
      {/* KPIs — cartão estilo Udemy/MasterClass */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <NavyStatCard
          href="/trainings"
          label="Conclusões (mês)"
          value={data?.completed ?? 0}
          tone="green"
          icon={CheckCircle2}
        />
        <SpeedometerStatCard
          label="Taxa de Conclusão"
          value={data?.completionRate ?? 0}
          bands={RATE_BANDS}
          display={`${Math.round(data?.completionRate ?? 0)}%`}
        />
        <SpeedometerStatCard
          label="Formações Obrigatórias"
          value={data?.mandatoryRate ?? 0}
          bands={RATE_BANDS}
          display={`${Math.round(data?.mandatoryRate ?? 0)}%`}
        />
        <NavyStatCard
          href="/trainings"
          label="Horas Estimadas"
          value={`${data?.estimatedHours ?? 0}h`}
          tone="orange"
          icon={Clock}
        />
      </div>

      {/* Top courses */}
      {(data?.topCourses ?? []).length > 0 && (
        <div className="overflow-hidden rounded-card border border-border bg-surface p-5">
          <h4 className="-mx-5 -mt-5 mb-3 bg-brand-dark px-5 py-3 font-body font-semibold text-white">
            Top 5 Cursos
          </h4>
          <ol className="space-y-3">
            {(data?.topCourses ?? []).map((c, i, all) => {
              const title = c.course?.title ?? `Curso ${c.courseId ?? i}`;
              const max = Math.max(1, ...all.map((x) => x.count));
              return (
                <li key={c.courseId ?? i} className="flex items-start gap-3">
                  <span className="w-5 shrink-0 pt-0.5 font-body text-xs font-bold text-ink-faint">
                    #{i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className="break-words font-body text-xs font-medium text-ink"
                      title={title}
                    >
                      {title}
                    </p>
                    {c.course?.category && (
                      <p className="break-words font-body text-micro text-ink-faint">
                        {c.course.category}
                      </p>
                    )}
                    <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-border">
                      <BarFill
                        className="h-full rounded-full"
                        color={COURSE_COLORS[i % COURSE_COLORS.length]}
                        percent={(c.count / max) * 100}
                      />
                    </div>
                  </div>
                  <span className="shrink-0 whitespace-nowrap pt-0.5 font-body text-xs font-bold text-ink">
                    {c.count} inscrições
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}
