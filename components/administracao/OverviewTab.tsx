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
                  ? 'Manutenção em curso'
                  : 'Manutenção agendada'
              }
              message={`A plataforma ficará em manutenção de ${dayLabel(d.maintenance.start)} a ${dayLabel(d.maintenance.end)}.`}
            />
          )}
          <StatGrid>
            {d.stats.companies !== null && (
              <StatCard
                icon={Building2}
                label="Empresas ativas"
                value={String(d.stats.companies)}
              />
            )}
            <StatCard
              icon={Network}
              label="Departamentos ativos"
              value={String(d.stats.departments)}
              tone="blue"
            />
            <StatCard
              icon={GitBranch}
              label="Unidades ativas"
              value={String(d.stats.units)}
              tone="blue"
            />
            <StatCard
              icon={MapPin}
              label="Instalações"
              value={String(d.stats.facilities)}
              tone="green"
            />
            <StatCard
              icon={Users}
              label="Utilizadores ativos"
              value={String(d.stats.users)}
              tone="green"
            />
            <StatCard
              icon={FileUp}
              label="Importações (30 dias)"
              value={String(d.stats.importsLast30Days)}
              tone="orange"
            />
            <StatCard
              icon={ListPlus}
              label="Campos personalizados"
              value={String(d.stats.customFields)}
            />
            <StatCard
              icon={Workflow}
              label="Formulários publicados"
              value={String(d.stats.publishedForms)}
            />
            <StatCard
              icon={FileText}
              label="Modelos ativos"
              value={String(d.stats.templates)}
            />
          </StatGrid>
          <p className="font-body text-xs text-ink-muted">
            Versão da plataforma:{' '}
            <strong>{d.currentVersion ?? 'não registada'}</strong>
          </p>
        </div>
      )}
    </QueryBoundary>
  );
}
