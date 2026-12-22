'use client';

// Container do módulo 10 — Saúde, Segurança e Bem-estar no Trabalho
// (docs/saude-seguranca-bem-estar.md): gere a aba ativa e delega a apresentação a
// components/health-safety/. A visibilidade das abas depende das funções efetivas do utilizador no
// módulo (GET /health-safety/settings/me), que espelham o backend (HsAccessService).

import { useState } from 'react';
import { Lock } from 'lucide-react';
import { useHsProfile } from '@/hooks/useHealthSafety';
import { ExamsTab } from '@/components/health-safety/ExamsTab';
import { IncidentsTab } from '@/components/health-safety/IncidentsTab';
import { IndicatorsTab } from '@/components/health-safety/IndicatorsTab';
import { MySummaryCard } from '@/components/health-safety/MySummaryCard';
import { OccupationalTab } from '@/components/health-safety/OccupationalTab';
import { PpeTab } from '@/components/health-safety/PpeTab';
import { RisksTab } from '@/components/health-safety/RisksTab';
import { SafetyTab } from '@/components/health-safety/SafetyTab';
import { SettingsTab } from '@/components/health-safety/SettingsTab';
import { TrainingTab } from '@/components/health-safety/TrainingTab';
import { WellbeingTab } from '@/components/health-safety/WellbeingTab';
import { TABS } from '@/components/health-safety/constants';
import type { HsTabId } from '@/components/health-safety/types';
import { EmptyState } from '@/components/ui/EmptyState';
import { BANNER_TABS_CLASS, ModuleBanner } from '@/components/ui/ModuleBanner';
import { PillTabsList } from '@/components/ui/PillTabs';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Tabs, TabsContent } from '@/components/ui/Tabs';

function TabBody({ id }: { id: HsTabId }) {
  switch (id) {
    case 'occupational':
      return <OccupationalTab />;
    case 'exams':
      return <ExamsTab />;
    case 'safety':
      return <SafetyTab />;
    case 'incidents':
      return <IncidentsTab />;
    case 'risks':
      return <RisksTab />;
    case 'ppe':
      return <PpeTab />;
    case 'training':
      return <TrainingTab />;
    case 'wellbeing':
      return <WellbeingTab />;
    case 'indicators':
      return <IndicatorsTab />;
    case 'settings':
      return <SettingsTab />;
  }
}

export default function HealthSafetyPage() {
  const profile = useHsProfile();
  const [selected, setSelected] = useState<HsTabId | null>(null);

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-7xl px-6 pt-6">
        <ModuleBanner
          src="/images/auditoria.jpg"
          title="Saúde e Segurança"
          hint="Saúde ocupacional, exames, segurança, acidentes, riscos, EPI, formação e bem-estar"
        />
      </div>
      <QueryBoundary
        query={profile}
        errorTitle="Não foi possível carregar o módulo"
      >
        {(p) => {
          const visible = TABS.filter((t) => t.visible(p));
          const tab =
            selected && visible.some((t) => t.id === selected)
              ? selected
              : (visible[0]?.id ?? 'occupational');
          if (visible.length === 0) {
            return (
              <div className="mx-auto max-w-7xl px-6 py-6">
                <EmptyState
                  icon={Lock}
                  title="Sem acesso a Saúde e Segurança"
                  description="O seu perfil não tem permissão para este módulo."
                />
              </div>
            );
          }
          return (
            <Tabs value={tab} onValueChange={(v) => setSelected(v as HsTabId)}>
              <div className={`mx-auto max-w-7xl ${BANNER_TABS_CLASS}`}>
                <PillTabsList items={visible} />
              </div>
              <div className="mx-auto max-w-7xl px-6 pt-6">
                <MySummaryCard onOpen={setSelected} />
              </div>
              <div className="mx-auto max-w-7xl px-6 py-6">
                {visible.map((t) => (
                  <TabsContent key={t.id} value={t.id}>
                    <TabBody id={t.id} />
                  </TabsContent>
                ))}
              </div>
            </Tabs>
          );
        }}
      </QueryBoundary>
    </div>
  );
}
