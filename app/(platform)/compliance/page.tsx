'use client';

// Container do módulo 17 — Conformidade, Auditoria e Governação (docs/modulo-17-…md): gere o
// separador activo e delega dados e apresentação a components/compliance/. O RBAC espelha os
// @Roles() dos controllers em src/compliance/ (compliance.constants.ts): quem não é gestão vê
// só «O meu espaço» (políticas, consentimentos, reportar incidente).

import { useState } from 'react';
import { Lock } from 'lucide-react';
import { useCurrentRole, useHasRole } from '@/hooks/useCurrentRole';
import { filterByRole } from '@/lib/roles';
import {
  COMPLIANCE_AUDIT_ROLES,
  COMPLIANCE_DPO_ROLES,
  COMPLIANCE_MANAGE_ROLES,
  TABS,
} from '@/components/compliance/constants';
import { AuditsTab } from '@/components/compliance/AuditsTab';
import { AuditTrailTab } from '@/components/compliance/AuditTrailTab';
import { ConsentsTab } from '@/components/compliance/ConsentsTab';
import { IncidentsTab } from '@/components/compliance/IncidentsTab';
import { LaborLawTab } from '@/components/compliance/LaborLawTab';
import { MySpaceTab } from '@/components/compliance/MySpaceTab';
import { ObligationsTab } from '@/components/compliance/ObligationsTab';
import { OverviewTab } from '@/components/compliance/OverviewTab';
import { PoliciesTab } from '@/components/compliance/PoliciesTab';
import { PrivacyTab } from '@/components/compliance/PrivacyTab';
import { RetentionTab } from '@/components/compliance/RetentionTab';
import { RisksTab } from '@/components/compliance/RisksTab';
import type { ComplianceTabId } from '@/components/compliance/types';
import { EmptyState } from '@/components/ui/EmptyState';
import { BANNER_TABS_CLASS, ModuleBanner } from '@/components/ui/ModuleBanner';
import { PillTabsList } from '@/components/ui/PillTabs';
import { Tabs, TabsContent } from '@/components/ui/Tabs';

export default function CompliancePage() {
  const role = useCurrentRole();
  const visibleTabs = filterByRole(TABS, role);
  const canManage = useHasRole(COMPLIANCE_MANAGE_ROLES);
  const isDpo = useHasRole(COMPLIANCE_DPO_ROLES);
  const canAudit = useHasRole(COMPLIANCE_AUDIT_ROLES);

  const [selected, setSelected] = useState<ComplianceTabId | null>(null);
  // Primeira aba visível por omissão: «Painel» para a gestão, «O meu espaço» para os restantes.
  const tab =
    selected && visibleTabs.some((t) => t.id === selected)
      ? selected
      : (visibleTabs[0]?.id ?? 'my');
  const show = (id: ComplianceTabId) => visibleTabs.some((t) => t.id === id);

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-7xl px-6 pt-6">
        <ModuleBanner
          src="/images/auditoria.jpg"
          title="Conformidade e Governação"
          hint="Obrigações, políticas, privacidade, riscos e incidentes"
        />
      </div>

      {visibleTabs.length === 0 ? (
        <div className="mx-auto max-w-7xl px-6 py-6">
          <EmptyState
            icon={Lock}
            title="Sem acesso à Conformidade"
            description="O seu perfil não tem permissão para este módulo."
          />
        </div>
      ) : (
        <Tabs
          value={tab}
          onValueChange={(v) => setSelected(v as ComplianceTabId)}
        >
          <div className={`mx-auto max-w-7xl ${BANNER_TABS_CLASS}`}>
            <PillTabsList items={visibleTabs} />
          </div>

          <div className="mx-auto max-w-7xl px-6 py-6">
            {show('overview') && (
              <TabsContent value="overview">
                <OverviewTab />
              </TabsContent>
            )}
            <TabsContent value="my">
              <MySpaceTab />
            </TabsContent>
            {show('obligations') && (
              <TabsContent value="obligations">
                <ObligationsTab canManage={canManage} />
              </TabsContent>
            )}
            {show('policies') && (
              <TabsContent value="policies">
                <PoliciesTab canManage={canManage} />
              </TabsContent>
            )}
            {show('labor-law') && (
              <TabsContent value="labor-law">
                <LaborLawTab canManage={canManage} />
              </TabsContent>
            )}
            {show('privacy') && (
              <TabsContent value="privacy">
                <PrivacyTab canManage={isDpo} />
              </TabsContent>
            )}
            {show('consents') && (
              <TabsContent value="consents">
                <ConsentsTab canManage={isDpo} />
              </TabsContent>
            )}
            {show('audits') && (
              <TabsContent value="audits">
                <AuditsTab canOpenAudits={canAudit} canManageAuditors={isDpo} />
              </TabsContent>
            )}
            {show('audit-trail') && (
              <TabsContent value="audit-trail">
                <AuditTrailTab />
              </TabsContent>
            )}
            {show('risks') && (
              <TabsContent value="risks">
                <RisksTab canManage={canManage} />
              </TabsContent>
            )}
            {show('retention') && (
              <TabsContent value="retention">
                <RetentionTab canManage={canManage} />
              </TabsContent>
            )}
            {show('incidents') && (
              <TabsContent value="incidents">
                <IncidentsTab canManage={isDpo} />
              </TabsContent>
            )}
          </div>
        </Tabs>
      )}
    </div>
  );
}
