'use client';

// Container do módulo 12 — Planeamento Estratégico da Força de Trabalho
// (docs/planeamento-forca-de-trabalho.md): gere a aba ativa e delega a apresentação a
// components/workforce-planning/. O RBAC espelha os @Roles() de src/workforce-planning/.
// Cadeia lógica: efetivos → headcount → necessidades → competências → lacunas → orçamento →
// sucessão → cenários → produtividade.

import { useState } from 'react';
import { Lock, Settings2 } from 'lucide-react';
import { useCurrentRole, useHasRole } from '@/hooks/useCurrentRole';
import { filterByRole } from '@/lib/roles';
import { HeadcountTab } from '@/components/workforce-planning/HeadcountTab';
import { HiringNeedsTab } from '@/components/workforce-planning/HiringNeedsTab';
import { HrBudgetTab } from '@/components/workforce-planning/HrBudgetTab';
import { ProductivityTab } from '@/components/workforce-planning/ProductivityTab';
import { ScenariosTab } from '@/components/workforce-planning/ScenariosTab';
import { SettingsModal } from '@/components/workforce-planning/SettingsModal';
import { SkillGapTab } from '@/components/workforce-planning/SkillGapTab';
import { SkillsPlanningTab } from '@/components/workforce-planning/SkillsPlanningTab';
import { StaffingForecastTab } from '@/components/workforce-planning/StaffingForecastTab';
import { SuccessionTab } from '@/components/workforce-planning/SuccessionTab';
import {
  TABS,
  WFP_MANAGE_ROLES,
  WFP_READ_ROLES,
} from '@/components/workforce-planning/constants';
import type { WfpTabId } from '@/components/workforce-planning/types';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { BANNER_TABS_CLASS, ModuleBanner } from '@/components/ui/ModuleBanner';
import { PillTabsList } from '@/components/ui/PillTabs';
import { Tabs, TabsContent } from '@/components/ui/Tabs';

function TabBody({ id }: { id: WfpTabId }) {
  switch (id) {
    case 'forecast':
      return <StaffingForecastTab />;
    case 'headcount':
      return <HeadcountTab />;
    case 'needs':
      return <HiringNeedsTab />;
    case 'skills':
      return <SkillsPlanningTab />;
    case 'gaps':
      return <SkillGapTab />;
    case 'budget':
      return <HrBudgetTab />;
    case 'succession':
      return <SuccessionTab />;
    case 'scenarios':
      return <ScenariosTab />;
    case 'productivity':
      return <ProductivityTab />;
  }
}

export default function WorkforcePlanningPage() {
  const role = useCurrentRole();
  const canRead = useHasRole(WFP_READ_ROLES);
  const canConfigure = useHasRole(WFP_MANAGE_ROLES);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const visibleTabs = filterByRole(TABS, role);
  const [selected, setSelected] = useState<WfpTabId | null>(null);
  const tab =
    selected && visibleTabs.some((t) => t.id === selected)
      ? selected
      : (visibleTabs[0]?.id ?? 'forecast');

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-7xl px-6 pt-6">
        <ModuleBanner
          src="/images/dashboard-rh.jpg"
          title="Planeamento da Força de Trabalho"
          hint="Quantas pessoas temos e precisamos, com que competências e a que custo"
          action={
            canConfigure ? (
              <Button intent="onDark" onClick={() => setSettingsOpen(true)}>
                <Settings2 size={16} aria-hidden /> Definições
              </Button>
            ) : undefined
          }
        />
      </div>

      {!canRead || visibleTabs.length === 0 ? (
        <div className="mx-auto max-w-7xl px-6 py-6">
          <EmptyState
            icon={Lock}
            title="Sem acesso ao Planeamento da Força de Trabalho"
            description="O seu perfil não tem permissão para este módulo."
          />
        </div>
      ) : (
        <Tabs value={tab} onValueChange={(v) => setSelected(v as WfpTabId)}>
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

      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}
