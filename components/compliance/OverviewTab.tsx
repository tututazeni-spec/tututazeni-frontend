// components/compliance/OverviewTab.tsx
// Painel resumo do módulo (documento §4): StatCards que saltam para a aba respectiva e
// avisos (AlertCard, regra 16) só quando há algo que exige acção.

'use client';

import {
  AlertTriangle,
  Archive,
  BookOpenCheck,
  CalendarClock,
  ClipboardCheck,
  FileSearch,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import { useComplianceSummary } from '@/hooks/useCompliance';
import { goToTab } from '@/lib/tabNavigation';
import { AlertCard } from '@/components/ui/AlertCard';
import { KpiCard } from '@/components/ui/KpiCard';
import { QueryBoundary } from '@/components/ui/QueryBoundary';

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

export function OverviewTab() {
  const summary = useComplianceSummary();

  return (
    <QueryBoundary
      query={summary}
      errorTitle="Não foi possível carregar o painel de conformidade"
    >
      {(s) => {
        const highRisks = s.risks.high + s.risks.critical;
        return (
          <div className="space-y-5">
            {s.obligations.overdue > 0 && (
              <AlertCard
                variant="danger"
                title="Obrigações legais em atraso"
                message={`${plural(s.obligations.overdue, 'obrigação ultrapassou', 'obrigações ultrapassaram')} o prazo. Regularize-as e junte as evidências.`}
                actionLabel="Ver obrigações →"
                onAction={() => goToTab('obligations')}
              />
            )}
            {s.incidents.authorityOverdue > 0 && (
              <AlertCard
                variant="danger"
                title="Notificação à autoridade por fazer"
                message={`${plural(s.incidents.authorityOverdue, 'violação de dados passou', 'violações de dados passaram')} o prazo de ${s.incidents.breachNotificationHours} h. Avalie e registe a notificação.`}
                actionLabel="Ver incidentes →"
                onAction={() => goToTab('incidents')}
              />
            )}
            {s.dataSubjectRequests.overdue > 0 && (
              <AlertCard
                variant="warning"
                title="Pedidos de titulares fora do prazo"
                message={`${plural(s.dataSubjectRequests.overdue, 'pedido está', 'pedidos estão')} há mais de ${s.dataSubjectRequests.responseDays} dias sem resposta.`}
                actionLabel="Ver pedidos →"
                onAction={() => goToTab('privacy')}
              />
            )}
            {s.audits.criticalWithoutRisk > 0 && (
              <AlertCard
                variant="info"
                title="Constatações críticas sem risco associado"
                message={`${plural(s.audits.criticalWithoutRisk, 'constatação crítica ainda não tem', 'constatações críticas ainda não têm')} risco registado. Sincronize na aba Riscos.`}
                actionLabel="Ver riscos →"
                onAction={() => goToTab('risks')}
              />
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard
                icon={ClipboardCheck}
                label="Obrigações em atraso"
                value={s.obligations.overdue}
                sub={`${s.obligations.pending} por cumprir`}
                intent={s.obligations.overdue > 0 ? 'danger' : 'success'}
                tab="obligations"
              />
              <KpiCard
                icon={CalendarClock}
                label="Prazos nos próximos 30 dias"
                value={s.obligations.dueNext30Days}
                intent={s.obligations.dueNext30Days > 0 ? 'warning' : 'primary'}
                tab="obligations"
              />
              <KpiCard
                icon={BookOpenCheck}
                label="Políticas por aceitar"
                value={s.policies.pendingAcceptances}
                sub={`${s.policies.published} publicadas · ${s.policies.drafts} em preparação`}
                intent={
                  s.policies.pendingAcceptances > 0 ? 'warning' : 'success'
                }
                tab="policies"
              />
              <KpiCard
                icon={AlertTriangle}
                label="Riscos altos e críticos"
                value={highRisks}
                sub={
                  s.risks.overdueReview > 0
                    ? `${s.risks.overdueReview} com revisão em atraso`
                    : undefined
                }
                intent={
                  s.risks.critical > 0
                    ? 'danger'
                    : highRisks > 0
                      ? 'warning'
                      : 'success'
                }
                tab="risks"
              />
              <KpiCard
                icon={ShieldAlert}
                label="Incidentes abertos"
                value={s.incidents.open}
                sub={
                  s.incidents.authorityPending > 0
                    ? `${s.incidents.authorityPending} a notificar à autoridade`
                    : undefined
                }
                intent={s.incidents.open > 0 ? 'warning' : 'success'}
                tab="incidents"
              />
              <KpiCard
                icon={Lock}
                label="Pedidos de titulares pendentes"
                value={s.dataSubjectRequests.open}
                sub={`Prazo de resposta: ${s.dataSubjectRequests.responseDays} dias`}
                intent={
                  s.dataSubjectRequests.overdue > 0 ? 'danger' : 'primary'
                }
                tab="privacy"
              />
              <KpiCard
                icon={FileSearch}
                label="Auditorias em curso"
                value={s.audits.inProgress}
                sub={
                  s.audits.openActions > 0
                    ? `${s.audits.openActions} ações corretivas abertas`
                    : undefined
                }
                tab="audits"
              />
              <KpiCard
                icon={Archive}
                label="Retenções legais ativas"
                value={s.retention.activeHolds}
                sub={`${s.retention.marked} marcados · ${s.retention.blocked} bloqueados`}
                intent={s.retention.activeHolds > 0 ? 'warning' : 'primary'}
                tab="retention"
              />
            </div>
          </div>
        );
      }}
    </QueryBoundary>
  );
}
