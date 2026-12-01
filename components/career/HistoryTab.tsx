// components/career/HistoryTab.tsx
// Separador "Histórico" — composição só-leitura de GET /career/me/history
// (ou /career/users/:id/history para RH/Gestor/Admin a consultar outro
// colaborador): cargos, mudanças organizacionais, planos de carreira
// (passados+actuais), candidaturas internas e certificados.

'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  Award,
  Briefcase,
  FileText,
  GitCommitHorizontal,
  Send,
  X,
} from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { EXECUTIVE_ROLES, isRoleAllowed, type Role } from '@/lib/roles';
import { cn } from '@/lib/cn';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { DepartmentUserPicker } from '@/components/departments/DepartmentUserPicker';
import type { DirectoryUser } from '@/components/users/types';
import type { CareerHistory } from './types';
import {
  CAREER_PLAN_STATUS_BG,
  careerPlanStatusLabel,
} from './plans/constants';
import {
  APPLICATION_STATUS_BG,
  APPLICATION_STATUS_LABEL,
  CERTIFICATE_TYPE_LABEL,
  ORG_CHANGE_BG,
  ORG_CHANGE_LABEL,
  type ApplicationStatus,
} from './constants';
import { LinkButton } from '@/components/ui/LinkButton';
import { IconButton } from '@/components/ui/Button';

function fmt(date: string | null | undefined): string {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('pt-AO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

// Selo de estado: cor sólida e letras brancas (padrão dos estados do módulo).
function StatusPill({ bg, children }: { bg: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-full px-3 py-1 font-body text-xs font-bold text-white',
        bg,
      )}
    >
      {children}
    </span>
  );
}

interface SectionProps {
  icon: typeof Briefcase;
  title: string;
  count: number;
  children: ReactNode;
}

function Section({ icon: Icon, title, count, children }: SectionProps) {
  return (
    <Card className="overflow-hidden p-0">
      <div className="flex items-center gap-1.5 bg-brand-dark px-4 py-3 font-body text-sm font-semibold text-white">
        <Icon size={16} strokeWidth={1.75} className="text-white" />
        {title}
        <span className="ml-auto font-body text-xs font-normal text-white/80">
          {count}
        </span>
      </div>
      {count === 0 ? (
        <div className="px-4 py-6 text-center font-body text-xs text-[#0F1F3D]">
          Sem registos
        </div>
      ) : (
        <div className="divide-y divide-border">{children}</div>
      )}
    </Card>
  );
}

export function HistoryTab() {
  const { data: me } = useCurrentUser();
  const canLookup = isRoleAllowed(
    EXECUTIVE_ROLES,
    me?.role?.name as Role | undefined,
  );
  const [employee, setEmployee] = useState<DirectoryUser | null>(null);
  const [showPicker, setShowPicker] = useState(false);

  const { data: history, isLoading: loading } = useApiQuery<CareerHistory>(
    queryKeys.career.history(employee?.id),
    employee ? `/career/users/${employee.id}/history` : '/career/me/history',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );

  return (
    <div>
      {canLookup && (
        <div className="mb-4">
          {employee ? (
            <div className="flex items-center gap-2 rounded-control border border-primary bg-primary-subtle px-3 py-2">
              <span className="font-body text-xs text-primary">
                A ver histórico de:
              </span>
              <span className="font-body text-sm font-medium text-ink">
                {employee.fullName}
              </span>
              <IconButton
                icon={X}
                label="Voltar à minha carreira"
                intent="ghost"
                size="xs"
                className="ml-auto"
                type="button"
                onClick={() => setEmployee(null)}
              />
            </div>
          ) : showPicker ? (
            <DepartmentUserPicker
              label="Ver histórico de outro colaborador"
              htmlFor="history-employee-picker"
              value={employee}
              onChange={(u) => {
                setEmployee(u);
                setShowPicker(false);
              }}
            />
          ) : (
            <LinkButton
              type="button"
              onClick={() => setShowPicker(true)}
              className="font-body text-xs font-medium"
            >
              Ver histórico de outro colaborador
            </LinkButton>
          )}
        </div>
      )}

      {loading ? (
        <Skeleton rows={4} />
      ) : !history ? (
        <EmptyState
          title="Histórico indisponível"
          description="Não foi possível carregar o histórico."
        />
      ) : (
        <HistoryContent history={history} />
      )}
    </div>
  );
}

function HistoryContent({ history }: { history: CareerHistory }) {
  const { positionHistory, orgChanges, plans, applications, certificates } =
    history;
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Section icon={Briefcase} title="Cargos" count={positionHistory.length}>
        {positionHistory.map((p) => (
          <div key={p.id} className="flex items-center gap-3 px-4 py-2.5">
            <div className="h-2 w-2 flex-shrink-0 rounded-full bg-primary" />
            <div className="flex-1">
              <div className="font-body text-sm font-medium text-ink">
                {p.position?.title}
              </div>
              <div className="font-body text-xs text-[#0F1F3D]">
                {fmt(p.startedAt)}{' '}
                {p.endedAt ? `→ ${fmt(p.endedAt)}` : '(actual)'}
              </div>
            </div>
          </div>
        ))}
      </Section>

      <Section
        icon={GitCommitHorizontal}
        title="Movimentações"
        count={orgChanges.length}
      >
        {orgChanges.map((c) => (
          <div key={c.id} className="px-4 py-2.5">
            <div className="flex items-center gap-2">
              <StatusPill bg={ORG_CHANGE_BG[c.changeType] ?? 'bg-[#64748B]'}>
                {ORG_CHANGE_LABEL[c.changeType] ?? c.changeType}
              </StatusPill>
              <span className="font-body text-xs text-[#0F1F3D]">
                {fmt(c.effectiveDate)}
              </span>
            </div>
            <div className="mt-1 font-body text-xs text-[#0F1F3D]">
              {c.fromDepartment?.name ?? c.fromPosition?.name ?? '—'} →{' '}
              {c.toDepartment?.name ?? c.toPosition?.name ?? '—'}
            </div>
          </div>
        ))}
      </Section>

      <Section icon={FileText} title="Planos de Carreira" count={plans.length}>
        {plans.map((p) => (
          <div key={p.id} className="flex items-center gap-3 px-4 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="truncate font-body text-sm font-medium text-ink">
                {p.title}
              </div>
              <div className="font-body text-xs text-[#0F1F3D]">
                {p.currentRole?.name ?? '—'} → {p.targetRole?.name ?? '—'}
              </div>
            </div>
            <StatusPill
              bg={
                CAREER_PLAN_STATUS_BG[
                  p.status as keyof typeof CAREER_PLAN_STATUS_BG
                ] ?? 'bg-[#64748B]'
              }
            >
              {careerPlanStatusLabel(p.status)}
            </StatusPill>
          </div>
        ))}
      </Section>

      <Section
        icon={Send}
        title="Candidaturas Internas"
        count={applications.length}
      >
        {applications.map((a) => (
          <div key={a.id} className="flex items-center gap-3 px-4 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="truncate font-body text-sm font-medium text-ink">
                {a.vacancy.title}
              </div>
              <div className="font-body text-xs text-[#0F1F3D]">
                {fmt(a.appliedAt)}
              </div>
            </div>
            <StatusPill
              bg={
                APPLICATION_STATUS_BG[a.status as ApplicationStatus] ??
                'bg-[#64748B]'
              }
            >
              {APPLICATION_STATUS_LABEL[a.status as ApplicationStatus] ??
                a.status}
            </StatusPill>
          </div>
        ))}
      </Section>

      <Section icon={Award} title="Certificados" count={certificates.length}>
        {certificates.map((c) => (
          <div key={c.id} className="flex items-center gap-3 px-4 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="truncate font-body text-sm font-medium text-ink">
                {c.course?.title ??
                  c.program?.name ??
                  CERTIFICATE_TYPE_LABEL[c.type] ??
                  c.type}
              </div>
              <div className="font-body text-xs text-[#0F1F3D]">
                {fmt(c.issuedAt)}
              </div>
            </div>
          </div>
        ))}
      </Section>
    </div>
  );
}
