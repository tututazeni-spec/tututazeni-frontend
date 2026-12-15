// components/users/profile/shared.tsx
// Peças visuais partilhadas pelas vistas do perfil (apresentação).

import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { SpeedometerChart } from '@/components/ui/charts/SpeedometerChart';
import { RATE_BANDS } from '@/components/ui/charts/SpeedometerStatCard';

export function InfoCard({
  title,
  rows,
}: {
  title: string;
  rows: Array<[string, ReactNode]>;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="bg-brand-dark px-4 py-3 text-xs font-medium uppercase tracking-wide text-white">
        {title}
      </div>
      <div className="p-5">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex justify-between gap-4 py-1.5 border-b border-border last:border-0"
          >
            <span className="text-xs text-ink-muted">{label}</span>
            <span className="text-xs font-medium text-ink text-right">
              {value === null || value === undefined || value === ''
                ? '—'
                : value}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function LoadingRows() {
  return (
    <Skeleton
      rows={4}
      wrapperClassName="space-y-2"
      itemClassName="h-14 rounded-card bg-surface-sunken"
    />
  );
}

/** Velocímetro de uma taxa (0–100%), solto, sem cartão à volta. */
export function RateGauge({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex min-h-[155px] flex-col items-center justify-center gap-2">
      <h3 className="font-body text-xs font-medium uppercase tracking-wide text-ink-label">
        {label}
      </h3>
      <SpeedometerChart
        value={value}
        min={0}
        max={100}
        bands={RATE_BANDS}
        size={150}
        display={`${value}%`}
      />
    </div>
  );
}

/** Cartão com a faixa de título do perfil (como Estrutura/Hierarquia) e conteúdo livre. */
export function SectionCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="bg-brand-dark px-4 py-3 text-xs font-medium uppercase tracking-wide text-white">
        {title}
      </div>
      {children}
    </Card>
  );
}

export type PillTone = 'success' | 'info' | 'warning' | 'danger' | 'muted';

const TONE_BG: Record<PillTone, string> = {
  success: 'bg-success',
  info: 'bg-info',
  warning: 'bg-warning',
  danger: 'bg-danger',
  muted: 'bg-ink-muted',
};

// Cor própria de cada estado/prioridade/sensibilidade (valores da API).
const STATUS_TONE: Record<string, PillTone> = {
  // Em curso / informativos
  REGISTERED: 'info',
  ENROLLED: 'info',
  INVITED: 'info',
  SELECTED: 'info',
  CANDIDATE: 'info',
  IN_PROGRESS: 'info',
  PARTIALLY_COMPLETED: 'info',
  SUBMITTED: 'info',
  PARTIAL: 'info',
  JUSTIFIED: 'info',
  REMOTE: 'info',
  ON_LEAVE: 'info',
  HALF_DAY_AM: 'info',
  HALF_DAY_PM: 'info',
  INTERNAL: 'info',
  LOW: 'info',
  // A aguardar
  NOT_STARTED: 'warning',
  PENDING: 'warning',
  PENDING_APPROVAL: 'warning',
  WAITLIST: 'warning',
  PAUSED: 'warning',
  LATE: 'warning',
  MEDIUM: 'warning',
  CONFIDENTIAL: 'warning',
  // Positivos
  ACTIVE: 'success',
  PUBLISHED: 'success',
  ATTENDED: 'success',
  PRESENT: 'success',
  RECORDED: 'success',
  COMPLETED: 'success',
  APPROVED: 'success',
  PUBLIC: 'success',
  // Negativos
  OVERDUE: 'danger',
  EXPIRED: 'danger',
  ABSENT: 'danger',
  FAILED: 'danger',
  REJECTED: 'danger',
  AT_RISK: 'danger',
  HIGH: 'danger',
  CRITICAL: 'danger',
  RESTRICTED: 'danger',
  // Neutros
  DRAFT: 'muted',
  ARCHIVED: 'muted',
  CANCELLED: 'muted',
  CANCELED: 'muted',
  WITHDRAWN: 'muted',
  HOLIDAY: 'muted',
};

/** Pílula de estado: cor própria do valor (ou `tone` explícito), letras a branco. */
export function StatusPill({
  status,
  label,
  tone,
}: {
  status?: string | null;
  label: string;
  tone?: PillTone;
}) {
  const key = (status ?? '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
  const bg = TONE_BG[tone ?? STATUS_TONE[key] ?? 'info'];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 font-body text-xs font-medium text-white ${bg}`}
    >
      {label}
    </span>
  );
}
