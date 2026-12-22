// components/integracoes/OverviewTab.tsx
// Painel inicial de /integracoes: só agregados (sem dados pessoais) e atalhos para as abas.
'use client';

import {
  Activity,
  Banknote,
  Fingerprint,
  KeyRound,
  Plug,
  RefreshCw,
} from 'lucide-react';
import { AlertCard } from '@/components/ui/AlertCard';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { useIntOverview } from '@/hooks/useIntegrations';
import { ENTITY_LABEL } from './constants';
import { t } from './i18n';
import { StatCard, StatGrid, timeLabel } from './shared';
import type { IntTabId } from './types';

export function OverviewTab({ goTo }: { goTo: (tab: IntTabId) => void }) {
  const q = useIntOverview();
  return (
    <QueryBoundary
      query={q}
      errorTitle={t('Não foi possível carregar o painel de integrações.')}
    >
      {(d) => (
        <div className="space-y-4">
          {d.errorConnectors > 0 && (
            <AlertCard
              variant="danger"
              title={t('Conectores com erro')}
              message={t(
                '{n} conector(es) foram suspensos por falhas repetidas. Verifique as credenciais e teste a ligação.',
                { n: d.errorConnectors },
              )}
              actionLabel={t('Ver conectores')}
              onAction={() => goTo('connectors')}
            />
          )}
          {d.unmatchedPunches > 0 && (
            <AlertCard
              variant="warning"
              title={t('Marcações sem colaborador')}
              message={t(
                '{n} marcação(ões) de relógios aguardam correspondência com um colaborador.',
                { n: d.unmatchedPunches },
              )}
              actionLabel={t('Resolver')}
              onAction={() => goTo('biometric')}
            />
          )}
          {d.connectors === 0 && (
            <AlertCard
              variant="info"
              title={t('Integrações desligadas')}
              message={t(
                'Ainda não há conectores configurados. A plataforma funciona normalmente sem integrações.',
              )}
              actionLabel={t('Configurar')}
              onAction={() => goTo('connectors')}
            />
          )}
          <StatGrid>
            <StatCard
              icon={Plug}
              label={t('Conectores ativos')}
              value={`${d.activeConnectors}/${d.connectors}`}
              tone="blue"
            />
            <StatCard
              icon={RefreshCw}
              label={t('Sincronizações com erro (7 dias)')}
              value={String(d.failedJobs7d)}
              tone={d.failedJobs7d > 0 ? 'orange' : 'green'}
            />
            <StatCard
              icon={Activity}
              label={t('Última sincronização')}
              value={d.lastSyncAt ? timeLabel(d.lastSyncAt) : '—'}
              sub={
                d.lastSyncEntity
                  ? t(ENTITY_LABEL[d.lastSyncEntity] ?? d.lastSyncEntity)
                  : undefined
              }
            />
            <StatCard
              icon={KeyRound}
              label={t('Chamadas à API hoje')}
              value={String(d.apiCallsToday)}
            />
            {d.paymentsPendingSend !== null && (
              <StatCard
                icon={Banknote}
                label={t('Pagamentos por aprovar/enviar')}
                value={String(d.paymentsPendingSend)}
                tone={d.paymentsPendingSend > 0 ? 'orange' : 'green'}
              />
            )}
            <StatCard
              icon={Fingerprint}
              label={t('Relógios offline')}
              value={String(d.devicesOffline)}
              tone={d.devicesOffline > 0 ? 'orange' : 'green'}
            />
          </StatGrid>
        </div>
      )}
    </QueryBoundary>
  );
}
