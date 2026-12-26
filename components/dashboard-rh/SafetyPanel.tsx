// components/dashboard-rh/SafetyPanel.tsx
// Painel «Saúde e Segurança» do Dashboard RH: KPIs-chave dos indicadores do módulo 10 (últimos 12
// meses), com semáforo face às metas. Só agregados; nunca dados clínicos. Mesmo padrão dos outros
// painéis (dados próprios + apresentação).
'use client';

import { useMemo } from 'react';
import { AlertOctagon, CalendarX2, Eye, ShieldCheck } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { NavyStatCard, type NavyStatTone } from '@/components/ui/NavyStatCard';
import {
  RATE_BANDS,
  SpeedometerStatCard,
} from '@/components/ui/charts/SpeedometerStatCard';
import { SEMAPHORE } from '@/components/health-safety/constants';
import type { HsSemaphore } from '@/components/health-safety/types';
import { resolveBadge } from '@/lib/statusBadge';
import { useIndicatorDashboard } from '@/hooks/useHealthSafety';

// Mesmas cores do separador Indicadores do módulo: sem meta conta como verde.
const TONE: Record<HsSemaphore, NavyStatTone> = {
  GREEN: 'green',
  AMBER: 'orange',
  RED: 'red',
  NONE: 'green',
};

const day = (d: Date) => d.toISOString().slice(0, 10);

export function SafetyPanel() {
  const range = useMemo(() => {
    const to = new Date();
    return {
      from: day(new Date(to.getTime() - 365 * 86_400_000)),
      to: day(to),
    };
  }, []);
  const { data, isLoading } = useIndicatorDashboard(range);

  if (isLoading)
    return (
      <Skeleton
        rows={4}
        wrapperClassName="grid grid-cols-2 md:grid-cols-4 gap-4"
        itemClassName="h-[155px] rounded-panel bg-surface-sunken"
      />
    );
  if (!data) return null;
  const { reactive: r, preventive: p, semaphore: s } = data;
  const light = (k: string): HsSemaphore => s[k] ?? 'NONE';
  const pct = (v: number | null) => v ?? 0;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <NavyStatCard
          href="/health-safety"
          icon={AlertOctagon}
          label={`Taxa de frequência · ${resolveBadge(SEMAPHORE, light('frequencyRate')).label}`}
          value={r.frequencyRate ?? '—'}
          tone={TONE[light('frequencyRate')]}
        />
        <NavyStatCard
          href="/health-safety"
          icon={ShieldCheck}
          label={`Taxa de gravidade · ${resolveBadge(SEMAPHORE, light('severityRate')).label}`}
          value={r.severityRate ?? '—'}
          tone={TONE[light('severityRate')]}
        />
        <NavyStatCard
          href="/health-safety"
          icon={CalendarX2}
          label="Dias perdidos (12 meses)"
          value={r.lostDays}
          tone={r.lostDays > 0 ? 'orange' : 'green'}
        />
        <NavyStatCard
          href="/health-safety"
          icon={Eye}
          label="Quase-acidentes reportados"
          value={p.nearMisses}
          tone="orange"
        />
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <SpeedometerStatCard
          label="Formação obrigatória"
          value={pct(p.trainingCompliancePct)}
          bands={RATE_BANDS}
          display={`${pct(p.trainingCompliancePct)}%`}
        />
        <SpeedometerStatCard
          label="Exames em dia"
          value={pct(p.examCompliancePct)}
          bands={RATE_BANDS}
          display={`${pct(p.examCompliancePct)}%`}
        />
        <SpeedometerStatCard
          label="EPI obrigatório"
          value={pct(p.ppeCompliancePct)}
          bands={RATE_BANDS}
          display={`${pct(p.ppeCompliancePct)}%`}
        />
        <SpeedometerStatCard
          label="Ações no prazo"
          value={pct(p.actionsOnTimePct)}
          bands={RATE_BANDS}
          display={`${pct(p.actionsOnTimePct)}%`}
        />
      </div>
    </div>
  );
}
