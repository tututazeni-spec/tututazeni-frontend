'use client';

// Container do módulo 11 — Relações Laborais e Gestão Disciplinar
// (docs/relacoes-laborais-disciplinar.md): gere a aba ativa e delega a apresentação a
// components/labour-relations/. O RBAC espelha os @Roles() de src/labour-relations/. A aba
// sindical só aparece se o tenant a ativou em Configuração (LrSettings.unionModuleEnabled).

import { useState } from 'react';
import { Lock } from 'lucide-react';
import { useCurrentRole, useHasRole } from '@/hooks/useCurrentRole';
import { useLrSettings } from '@/hooks/useLabourRelations';
import { filterByRole } from '@/lib/roles';
import { ComingSoonTab } from '@/components/labour-relations/ComingSoonTab';
import { DisciplinaryTab } from '@/components/labour-relations/DisciplinaryTab';
import { OccurrencesTab } from '@/components/labour-relations/OccurrencesTab';
import { SettingsTab } from '@/components/labour-relations/SettingsTab';
import { LR_READ_ROLES, TABS } from '@/components/labour-relations/constants';
import type { LrTabId } from '@/components/labour-relations/types';
import { EmptyState } from '@/components/ui/EmptyState';
import { BANNER_TABS_CLASS, ModuleBanner } from '@/components/ui/ModuleBanner';
import { PillTabsList } from '@/components/ui/PillTabs';
import { Tabs, TabsContent } from '@/components/ui/Tabs';

export default function LabourRelationsPage() {
  const role = useCurrentRole();
  const canRead = useHasRole(LR_READ_ROLES);
  const settings = useLrSettings(canRead);
  const unionOn = settings.data?.unionModuleEnabled ?? false;

  const visibleTabs = filterByRole(TABS, role).filter(
    (t) => t.id !== 'union' || unionOn,
  );

  const [selected, setSelected] = useState<LrTabId | null>(null);
  const tab =
    selected && visibleTabs.some((t) => t.id === selected)
      ? selected
      : (visibleTabs[0]?.id ?? 'relations');

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-7xl px-6 pt-6">
        <ModuleBanner
          src="/images/auditoria.jpg"
          title="Relações Laborais"
          hint="Relações, processos disciplinares, ocorrências, denúncias e políticas"
        />
      </div>

      {visibleTabs.length === 0 ? (
        <div className="mx-auto max-w-7xl px-6 py-6">
          <EmptyState
            icon={Lock}
            title="Sem acesso às Relações Laborais"
            description="O seu perfil não tem permissão para este módulo."
          />
        </div>
      ) : (
        <Tabs value={tab} onValueChange={(v) => setSelected(v as LrTabId)}>
          <div className={`mx-auto max-w-7xl ${BANNER_TABS_CLASS}`}>
            <PillTabsList items={visibleTabs} />
          </div>

          <div className="mx-auto max-w-7xl px-6 py-6">
            {visibleTabs.map((t) => (
              <TabsContent key={t.id} value={t.id}>
                {t.id === 'disciplinary' ? (
                  <DisciplinaryTab />
                ) : t.id === 'occurrences' ? (
                  <OccurrencesTab />
                ) : t.id === 'settings' ? (
                  <SettingsTab />
                ) : (
                  <ComingSoonTab title={t.label} />
                )}
              </TabsContent>
            ))}
          </div>
        </Tabs>
      )}
    </div>
  );
}
