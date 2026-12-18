// components/compliance/AuditsTab.tsx
// Aba 17.6 — Auditoria de RH. As auditorias, constatações, ações e o relatório são as de
// Auditoria › Auditorias e Inspeções (uma só fonte de verdade): aqui mostra-se o resumo para a
// conformidade e gere-se o acesso TEMPORÁRIO e só de leitura do auditor externo.

'use client';

import { useState } from 'react';
import { ClipboardCheck, FileSearch, ShieldAlert, Timer } from 'lucide-react';
import {
  useAuditors,
  useGrantAuditorAccess,
  useHrAuditsOverview,
  useRevokeAuditorAccess,
} from '@/hooks/useCompliance';
import { formatDate } from '@/lib/format';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { AuditsView } from '@/components/audit/AuditsView';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { KpiCard } from '@/components/ui/KpiCard';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { FormModal, SectionTitle, dayToIso } from './shared';
import type { AuditorAccess } from './types';

export interface AuditsTabProps {
  /** ADMIN/AUDITOR: acedem às auditorias detalhadas (endpoints de Auditoria). */
  canOpenAudits: boolean;
  /** ADMIN (DPO): gere o acesso dos auditores. */
  canManageAuditors: boolean;
}

export function AuditsTab({
  canOpenAudits,
  canManageAuditors,
}: AuditsTabProps) {
  const overview = useHrAuditsOverview();
  return (
    <div className="space-y-6">
      <QueryBoundary
        query={overview}
        errorTitle="Não foi possível carregar o resumo das auditorias"
      >
        {(o) => (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              icon={FileSearch}
              label="Auditorias em curso"
              value={o.inProgress}
              sub={`${o.planned} planeadas · ${o.completed} concluídas`}
            />
            <KpiCard
              icon={Timer}
              label="A realizar em 30 dias"
              value={o.dueNext30Days}
              intent="warning"
            />
            <KpiCard
              icon={ClipboardCheck}
              label="Ações corretivas abertas"
              value={o.openActions}
              sub={
                o.overdueActions > 0
                  ? `${o.overdueActions} em atraso`
                  : undefined
              }
              intent={o.overdueActions > 0 ? 'danger' : 'primary'}
            />
            <KpiCard
              icon={ShieldAlert}
              label="Constatações críticas"
              value={o.criticalFindings}
              sub={
                o.criticalWithoutRisk > 0
                  ? `${o.criticalWithoutRisk} sem risco associado`
                  : 'Todas com risco associado'
              }
              intent={o.criticalFindings > 0 ? 'danger' : 'success'}
              tab="risks"
            />
          </div>
        )}
      </QueryBoundary>

      {canManageAuditors && <AuditorAccessPanel />}

      {canOpenAudits ? (
        <section className="space-y-3">
          <SectionTitle
            title="Auditorias e inspeções"
            hint="Planeamento, constatações, ações corretivas e relatório (também em Auditoria › Auditorias)."
          />
          <AuditsView />
        </section>
      ) : (
        <p className="font-body text-sm text-ink-muted">
          O detalhe das auditorias está disponível para o administrador e para
          os auditores.
        </p>
      )}
    </div>
  );
}

function AuditorAccessPanel() {
  const list = useAuditors(true);
  const revoke = useRevokeAuditorAccess();
  const notify = useToast();
  const confirm = useConfirm();
  const [grant, setGrant] = useState<AuditorAccess | null>(null);

  const doRevoke = async (a: AuditorAccess) => {
    const ok = await confirm({
      title: 'Terminar acesso do auditor',
      message: `${a.fullName} perde o acesso de imediato.`,
      confirmLabel: 'Terminar acesso',
      destructive: true,
    });
    if (!ok) return;
    revoke.mutate(a.id, {
      onSuccess: () => notify({ title: 'Acesso terminado', intent: 'success' }),
    });
  };

  return (
    <section className="space-y-3">
      <SectionTitle
        title="Acesso dos auditores"
        hint="O auditor externo tem acesso temporário e só de leitura: defina até quando."
      />
      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar os auditores"
      >
        {(auditors) =>
          auditors.length === 0 ? (
            <EmptyState
              icon={FileSearch}
              variant="inline"
              title="Sem utilizadores com o perfil Auditor"
              description="Crie o utilizador em Utilizadores com o perfil «Auditor» e volte aqui para definir o prazo."
            />
          ) : (
            <ul className="divide-y divide-border rounded-card border border-border bg-surface">
              {auditors.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div>
                    <p className="font-body text-sm font-semibold text-ink">
                      {a.fullName}
                    </p>
                    <p className="font-body text-xs text-ink-muted">
                      {a.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-body text-xs font-semibold ${a.expired ? 'text-danger-ink' : a.temporary ? 'text-warning-ink' : 'text-ink-muted'}`}
                    >
                      {a.expired
                        ? `Expirou em ${formatDate(a.accessExpiresAt)}`
                        : a.temporary
                          ? `Acesso até ${formatDate(a.accessExpiresAt)}`
                          : 'Sem prazo'}
                    </span>
                    <Button
                      size="sm"
                      intent="secondary"
                      onClick={() => setGrant(a)}
                    >
                      Definir prazo
                    </Button>
                    {a.temporary && !a.expired && (
                      <Button
                        size="sm"
                        intent="ghostDanger"
                        loading={revoke.isPending}
                        onClick={() => void doRevoke(a)}
                      >
                        Terminar
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </QueryBoundary>
      {grant && <GrantModal auditor={grant} onClose={() => setGrant(null)} />}
    </section>
  );
}

function GrantModal({
  auditor,
  onClose,
}: {
  auditor: AuditorAccess;
  onClose: () => void;
}) {
  const notify = useToast();
  const grant = useGrantAuditorAccess();
  const [date, setDate] = useState('');
  const [error, setError] = useState('');
  const today = new Date().toISOString().slice(0, 10);

  const submit = () => {
    setError('');
    if (!date) return setError('Indique até quando o acesso é válido.');
    grant.mutate(
      { userId: auditor.id, expiresAt: dayToIso(date) as string },
      {
        onSuccess: () => {
          notify({ title: 'Prazo de acesso definido', intent: 'success' });
          onClose();
        },
        onError: (e) => setError(e.message),
      },
    );
  };

  return (
    <FormModal
      title={`Acesso de ${auditor.fullName}`}
      description="Depois desta data o auditor deixa de conseguir entrar. Máximo: 365 dias."
      onClose={onClose}
      onSubmit={submit}
      pending={grant.isPending}
      error={error}
    >
      <FormField label="Acesso válido até *" htmlFor="aud-date">
        <Input
          id="aud-date"
          type="date"
          min={today}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}
