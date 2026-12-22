'use client';

// Container do módulo 19 — Integrações e Gestão de API
// (docs/modulo-19-integracoes-gestao-api.md): gere a aba ativa e delega a apresentação a
// components/integracoes/. O RBAC espelha os @Roles() de src/integrations/.

import { useState } from 'react';
import { Lock } from 'lucide-react';
import { useCurrentRole, useHasRole } from '@/hooks/useCurrentRole';
import { filterByRole } from '@/lib/roles';
import { ApiTab } from '@/components/integracoes/ApiTab';
import { BankTab } from '@/components/integracoes/BankTab';
import { BiTab } from '@/components/integracoes/BiTab';
import { BiometricTab } from '@/components/integracoes/BiometricTab';
import { CalendarTab } from '@/components/integracoes/CalendarTab';
import { ConnectorsTab } from '@/components/integracoes/ConnectorsTab';
import { EmailTab } from '@/components/integracoes/EmailTab';
import { FinanceTab } from '@/components/integracoes/FinanceTab';
import { LmsTab } from '@/components/integracoes/LmsTab';
import { OverviewTab } from '@/components/integracoes/OverviewTab';
import { SyncTab } from '@/components/integracoes/SyncTab';
import { INT_READ_ROLES, TABS } from '@/components/integracoes/constants';
import {
  ADM_LOCALES,
  translateTo,
  useAdmLocale,
} from '@/components/integracoes/i18n';
import type { IntTabId } from '@/components/integracoes/types';
import { EmptyState } from '@/components/ui/EmptyState';
import { BANNER_TABS_CLASS, ModuleBanner } from '@/components/ui/ModuleBanner';
import { PillTabsList } from '@/components/ui/PillTabs';
import { PeriodPills } from '@/components/ui/Pills';
import { Tabs, TabsContent } from '@/components/ui/Tabs';

function TabBody({
  id,
  goTo,
}: {
  id: IntTabId;
  goTo: (tab: IntTabId) => void;
}) {
  switch (id) {
    case 'overview':
      return <OverviewTab goTo={goTo} />;
    case 'api':
      return <ApiTab />;
    case 'connectors':
      return <ConnectorsTab />;
    case 'finance':
      return <FinanceTab goTo={goTo} />;
    case 'bank':
      return <BankTab goTo={goTo} />;
    case 'email':
      return <EmailTab goTo={goTo} />;
    case 'calendar':
      return <CalendarTab />;
    case 'lms':
      return <LmsTab goTo={goTo} />;
    case 'bi':
      return <BiTab />;
    case 'biometric':
      return <BiometricTab />;
    case 'sync':
      return <SyncTab />;
  }
}

export default function IntegracoesPage() {
  const [locale, setLocale] = useAdmLocale();
  // Depende de `locale` de propósito: o React Compiler memoizaria um t() global (args constantes).
  const tr = (pt: string) => translateTo(locale, pt);
  const role = useCurrentRole();
  const canRead = useHasRole(INT_READ_ROLES);

  const visibleTabs = filterByRole(TABS, role).map((tab) => ({
    ...tab,
    label: tr(tab.label),
    hint: tab.hint ? tr(tab.hint) : tab.hint,
  }));
  const [selected, setSelected] = useState<IntTabId | null>(null);
  const tab =
    selected && visibleTabs.some((x) => x.id === selected)
      ? selected
      : (visibleTabs[0]?.id ?? 'overview');

  return (
    <div key={locale} className="min-h-screen bg-canvas" lang={locale}>
      <div className="mx-auto flex max-w-7xl justify-end px-6 pt-4">
        <PeriodPills
          label={tr('Idioma')}
          value={locale}
          onChange={setLocale}
          options={ADM_LOCALES.map((l) => ({
            value: l,
            label: l.toUpperCase(),
          }))}
        />
      </div>

      <div className="mx-auto max-w-7xl px-6 pt-3">
        <ModuleBanner
          src="/images/dashboard-rh.jpg"
          title={tr('Integrações e API')}
          hint={tr(
            'Conectores, API, banco, ERP, e-mail, calendário, LMS, BI e relógios de ponto',
          )}
        />
      </div>

      {!canRead || visibleTabs.length === 0 ? (
        <div className="mx-auto max-w-7xl px-6 py-6">
          <EmptyState
            icon={Lock}
            title={tr('Sem acesso às Integrações')}
            description={tr('O seu perfil não tem permissão para este módulo.')}
          />
        </div>
      ) : (
        <Tabs value={tab} onValueChange={(v) => setSelected(v as IntTabId)}>
          <div className={`mx-auto max-w-7xl ${BANNER_TABS_CLASS}`}>
            <PillTabsList items={visibleTabs} />
          </div>
          <div className="mx-auto max-w-7xl px-6 py-6">
            {visibleTabs.map((x) => (
              <TabsContent key={x.id} value={x.id}>
                <TabBody id={x.id} goTo={setSelected} />
              </TabsContent>
            ))}
          </div>
        </Tabs>
      )}
    </div>
  );
}
