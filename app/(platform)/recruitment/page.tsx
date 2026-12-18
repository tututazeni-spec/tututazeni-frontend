'use client';

// Container do módulo Recrutamento (docs/recrutamento.md): gere o separador activo e
// delega dados e apresentação a components/recruitment/. Só as abas já implementadas
// aparecem; as restantes entram com as suas fases. RBAC espelha @Roles() dos
// controllers em src/recruitment/ (RECRUITMENT_READ_ROLES) — o utilizador sem perfil
// vê uma mensagem em vez de pedidos que dariam 403.

import { useState } from 'react';
import { Lock } from 'lucide-react';
import { useCurrentRole, useHasRole } from '@/hooks/useCurrentRole';
import { filterByRole } from '@/lib/roles';
import {
  RECRUITMENT_ADMIN_ROLES,
  RECRUITMENT_MANAGER_ROLES,
  TABS,
} from '@/components/recruitment/constants';
import { ApplicationsTab } from '@/components/recruitment/ApplicationsTab';
import { AssessmentsTab } from '@/components/recruitment/AssessmentsTab';
import { CandidatesTab } from '@/components/recruitment/CandidatesTab';
import { InterviewsTab } from '@/components/recruitment/InterviewsTab';
import { AnalyticsTab } from '@/components/recruitment/AnalyticsTab';
import { OffersTab } from '@/components/recruitment/OffersTab';
import { ReferralsTab } from '@/components/recruitment/ReferralsTab';
import { TalentPoolTab } from '@/components/recruitment/TalentPoolTab';
import { PortalSettingsTab } from '@/components/recruitment/PortalSettingsTab';
import { RequisitionsTab } from '@/components/recruitment/RequisitionsTab';
import { VacanciesTab } from '@/components/recruitment/VacanciesTab';
import type {
  RecruitmentTabId,
  Requisition,
} from '@/components/recruitment/types';
import { EmptyState } from '@/components/ui/EmptyState';
import { BANNER_TABS_CLASS, ModuleBanner } from '@/components/ui/ModuleBanner';
import { PillTabsList } from '@/components/ui/PillTabs';
import { Tabs, TabsContent } from '@/components/ui/Tabs';

export default function RecruitmentPage() {
  const role = useCurrentRole();
  const visibleTabs = filterByRole(TABS, role);
  const canCreate = useHasRole(RECRUITMENT_MANAGER_ROLES);
  const isAdmin = useHasRole(RECRUITMENT_ADMIN_ROLES);

  const [tab, setTab] = useState<RecruitmentTabId>('requisitions');
  // Requisição aprovada que o utilizador quer transformar em vaga.
  const [vacancySource, setVacancySource] = useState<Requisition | null>(null);

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-7xl px-6 pt-6">
        <ModuleBanner
          src="/images/candidatura.jpg"
          title="Recrutamento"
          hint="Da requisição à contratação"
        />
      </div>

      {visibleTabs.length === 0 ? (
        <div className="mx-auto max-w-7xl px-6 py-6">
          <EmptyState
            icon={Lock}
            title="Sem acesso ao Recrutamento"
            description="O seu perfil não tem permissão para este módulo."
          />
        </div>
      ) : (
        <Tabs value={tab} onValueChange={(v) => setTab(v as RecruitmentTabId)}>
          <div className={`mx-auto max-w-7xl ${BANNER_TABS_CLASS}`}>
            <PillTabsList items={visibleTabs} />
          </div>

          <div className="mx-auto max-w-7xl px-6 py-6">
            <TabsContent value="requisitions">
              <RequisitionsTab
                canCreate={canCreate}
                onCreateVacancy={(r) => {
                  setVacancySource(r);
                  setTab('vacancies');
                }}
              />
            </TabsContent>
            <TabsContent value="vacancies">
              <VacanciesTab
                canCreateDirect={isAdmin}
                fromRequisition={vacancySource}
                onFromRequisitionHandled={() => setVacancySource(null)}
              />
            </TabsContent>
            <TabsContent value="candidates">
              <CandidatesTab canCreate={isAdmin} />
            </TabsContent>
            <TabsContent value="applications">
              <ApplicationsTab />
            </TabsContent>
            <TabsContent value="interviews">
              <InterviewsTab canSchedule={isAdmin} />
            </TabsContent>
            {visibleTabs.some((t) => t.id === 'assessments') && (
              <TabsContent value="assessments">
                <AssessmentsTab canManage={isAdmin} />
              </TabsContent>
            )}
            {visibleTabs.some((t) => t.id === 'offers') && (
              <TabsContent value="offers">
                <OffersTab canManage={isAdmin} />
              </TabsContent>
            )}
            {isAdmin && (
              <TabsContent value="talent">
                <TalentPoolTab />
              </TabsContent>
            )}
            {canCreate && (
              <TabsContent value="referrals">
                <ReferralsTab />
              </TabsContent>
            )}
            {visibleTabs.some((t) => t.id === 'analytics') && (
              <TabsContent value="analytics">
                <AnalyticsTab />
              </TabsContent>
            )}
            {isAdmin && (
              <TabsContent value="portal">
                <PortalSettingsTab />
              </TabsContent>
            )}
          </div>
        </Tabs>
      )}
    </div>
  );
}
