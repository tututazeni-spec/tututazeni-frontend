// components/administracao/OverviewTab.tsx
// Painel inicial de /administracao: agregados (sem dados pessoais) e atalhos para as abas.
'use client';

import {
  Building2,
  FileText,
  FileUp,
  GitBranch,
  ListPlus,
  MapPin,
  Network,
  Users,
  Workflow,
} from 'lucide-react';
import { AlertCard } from '@/components/ui/AlertCard';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { useAdmOverview } from '@/hooks/useAdministration';
import { dayLabel, StatCard, StatGrid } from './shared';

import { t } from './i18n';
export function OverviewTab() {
  const q = useAdmOverview();
  return (
    <QueryBoundary
      query={q}
      errorTitle="Não foi possível carregar o painel de administração."
    >
      {(d) => (
        <div className="space-y-4">
          {d.maintenance && (
            <AlertCard
              variant={d.maintenance.active ? 'danger' : 'warning'}
              title={
                d.maintenance.active
                  ? t('Manutenção em curso')
                  : t('Manutenção agendada')
              }
              message={t(
                'A plataforma ficará em manutenção de {from} a {to}.',
                {
                  from: dayLabel(d.maintenance.start),
                  to: dayLabel(d.maintenance.end),
                },
              )}
            />
          )}
          <StatGrid>
            {d.stats.companies !== null && (
              <StatCard
                icon={Building2}
                label={t('Empresas ativas')}
                value={String(d.stats.companies)}
              />
            )}
            <StatCard
              icon={Network}
              label={t('Departamentos ativos')}
              value={String(d.stats.departments)}
              tone="blue"
            />
            <StatCard
              icon={GitBranch}
              label={t('Unidades ativas')}
              value={String(d.stats.units)}
              tone="blue"
            />
            <StatCard
              icon={MapPin}
              label={t('Instalações')}
              value={String(d.stats.facilities)}
              tone="green"
            />
            <StatCard
              icon={Users}
              label={t('Utilizadores ativos')}
              value={String(d.stats.users)}
              tone="green"
            />
            <StatCard
              icon={FileUp}
              label={t('Importações (30 dias)')}
              value={String(d.stats.importsLast30Days)}
              tone="orange"
            />
            <StatCard
              icon={ListPlus}
              label={t('Campos personalizados')}
              value={String(d.stats.customFields)}
            />
            <StatCard
              icon={Workflow}
              label={t('Formulários publicados')}
              value={String(d.stats.publishedForms)}
            />
            <StatCard
              icon={FileText}
              label={t('Modelos ativos')}
              value={String(d.stats.templates)}
            />
          </StatGrid>
          <p className="font-body text-xs text-ink-muted">
            {t('Versão da plataforma:')}{' '}
            <strong>{d.currentVersion ?? t('não registada')}</strong>
          </p>
        </div>
      )}
    </QueryBoundary>
  );
}
