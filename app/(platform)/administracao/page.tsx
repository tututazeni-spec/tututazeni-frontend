'use client';

// Container do módulo 20 — Administração da Plataforma Empresarial
// (docs/modulo-20-administracao-plataforma-empresarial.md): gere a aba ativa e delega a
// apresentação a components/administracao/. O RBAC espelha os @Roles() de src/administration/;
// as abas 20.5, 20.11 e 20.12 só aparecem ao Super Admin (User.isSuperAdmin).

import { useState } from 'react';
import { Lock } from 'lucide-react';
import { useCurrentRole, useHasRole } from '@/hooks/useCurrentRole';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { filterByRole } from '@/lib/roles';
import { CompaniesTab } from '@/components/administracao/CompaniesTab';
import { CustomFieldsTab } from '@/components/administracao/CustomFieldsTab';
import { DepartmentsTab } from '@/components/administracao/DepartmentsTab';
import { FormsTab } from '@/components/administracao/FormsTab';
import { GlobalSettingsTab } from '@/components/administracao/GlobalSettingsTab';
import { LocationsTab } from '@/components/administracao/LocationsTab';
import { ModulesTab } from '@/components/administracao/ModulesTab';
import { MonitoringTab } from '@/components/administracao/MonitoringTab';
import { OverviewTab } from '@/components/administracao/OverviewTab';
import { ReleasesTab } from '@/components/administracao/ReleasesTab';
import { TemplatesTab } from '@/components/administracao/TemplatesTab';
import { TransferTab } from '@/components/administracao/TransferTab';
import { UnitsTab } from '@/components/administracao/UnitsTab';
import { ADM_READ_ROLES, TABS } from '@/components/administracao/constants';
import type { AdmTabId } from '@/components/administracao/types';
import { EmptyState } from '@/components/ui/EmptyState';
import { BANNER_TABS_CLASS, ModuleBanner } from '@/components/ui/ModuleBanner';
import { PillTabsList } from '@/components/ui/PillTabs';
import { Tabs, TabsContent } from '@/components/ui/Tabs';

function TabBody({ id }: { id: AdmTabId }) {
  switch (id) {
    case 'overview':
      return <OverviewTab />;
    case 'companies':
      return <CompaniesTab />;
    case 'departments':
      return <DepartmentsTab />;
    case 'units':
      return <UnitsTab />;
    case 'locations':
      return <LocationsTab />;
    case 'global':
      return <GlobalSettingsTab />;
    case 'modules':
      return <ModulesTab />;
    case 'forms':
      return <FormsTab />;
    case 'fields':
      return <CustomFieldsTab />;
    case 'templates':
      return <TemplatesTab />;
    case 'transfer':
      return <TransferTab />;
    case 'releases':
      return <ReleasesTab />;
    case 'monitoring':
      return <MonitoringTab />;
  }
}

export default function AdministracaoPage() {
  const role = useCurrentRole();
  const me = useCurrentUser();
  const canRead = useHasRole(ADM_READ_ROLES);
  const superAdmin = !!me.data?.isSuperAdmin;

  const visibleTabs = filterByRole(TABS, role).filter(
    (t) => !t.superAdminOnly || superAdmin,
  );
  const [selected, setSelected] = useState<AdmTabId | null>(null);
  const tab =
    selected && visibleTabs.some((t) => t.id === selected)
      ? selected
      : (visibleTabs[0]?.id ?? 'overview');

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-7xl px-6 pt-6">
        <ModuleBanner
          src="/images/dashboard-rh.jpg"
          title="Administração da Plataforma"
          hint="Empresas, estrutura, parâmetros, formulários, modelos, dados e versões"
        />
      </div>

      {!canRead || visibleTabs.length === 0 ? (
        <div className="mx-auto max-w-7xl px-6 py-6">
          <EmptyState
            icon={Lock}
            title="Sem acesso à Administração"
            description="O seu perfil não tem permissão para este módulo."
          />
        </div>
      ) : (
        <Tabs value={tab} onValueChange={(v) => setSelected(v as AdmTabId)}>
          <div className={`mx-auto max-w-7xl ${BANNER_TABS_CLASS}`}>
            <PillTabsList items={visibleTabs} />
          </div>
          <div className="mx-auto max-w-7xl px-6 py-6">
            {visibleTabs.map((t) => (
              <TabsContent key={t.id} value={t.id}>
                <TabBody id={t.id} />
              </TabsContent>
            ))}
          </div>
        </Tabs>
      )}
    </div>
  );
}
