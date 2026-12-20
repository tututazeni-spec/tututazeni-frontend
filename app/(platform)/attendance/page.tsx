'use client';

// Container do módulo Presenças e Horários (Time & Attendance — docs/assiduidade-horarios.md):
// gere a aba activa e delega dados e apresentação a components/attendance/ta/. As 9 abas usam
// o design system partilhado (PillTabs, Pills, KpiCard, QueryBoundary). RBAC espelha os @Roles()
// dos controllers em src/attendance/ — o utilizador só vê as abas a que o perfil dá acesso.

import { useState } from 'react';
import { Settings2 } from 'lucide-react';
import { useCurrentRole, useHasRole } from '@/hooks/useCurrentRole';
import { filterByRole } from '@/lib/roles';
import { Button } from '@/components/ui/Button';
import { BANNER_TABS_CLASS, ModuleBanner } from '@/components/ui/ModuleBanner';
import { PillTabsList } from '@/components/ui/PillTabs';
import { Tabs, TabsContent } from '@/components/ui/Tabs';
import { TA_ADMIN_ROLES, TABS } from '@/components/attendance/ta/constants';
import { CalendarTab } from '@/components/attendance/ta/CalendarTab';
import { ControlTab } from '@/components/attendance/ta/ControlTab';
import { OvertimeTab } from '@/components/attendance/ta/OvertimeTab';
import { RecordsTab } from '@/components/attendance/ta/RecordsTab';
import { RostersTab } from '@/components/attendance/ta/RostersTab';
import { SchedulesTab } from '@/components/attendance/ta/SchedulesTab';
import { SettingsModal } from '@/components/attendance/ta/SettingsModal';
import { ShiftsTab } from '@/components/attendance/ta/ShiftsTab';
import { TimeBankTab } from '@/components/attendance/ta/TimeBankTab';
import { TimeClockTab } from '@/components/attendance/ta/TimeClockTab';
import type { TaTabId } from '@/components/attendance/ta/types';

export default function AttendancePage() {
  const role = useCurrentRole();
  const isAdmin = useHasRole(TA_ADMIN_ROLES);
  const visibleTabs = filterByRole(TABS, role);
  const [tab, setTab] = useState<TaTabId>('clock');
  const [showSettings, setShowSettings] = useState(false);

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-7xl px-6 pt-6">
        <ModuleBanner
          src="/images/assiduidade.png"
          position="center 30%"
          title="Presenças e Horários"
          hint="Ponto, assiduidade, turnos, horas extra e banco de horas"
          action={
            isAdmin ? (
              <Button
                intent="onDark"
                size="md"
                onClick={() => setShowSettings(true)}
              >
                <Settings2 size={16} aria-hidden /> Definições
              </Button>
            ) : undefined
          }
        />
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as TaTabId)}>
        <div className={`mx-auto max-w-7xl ${BANNER_TABS_CLASS}`}>
          <PillTabsList items={visibleTabs} />
        </div>

        <div className="mx-auto max-w-7xl px-6 py-6">
          <TabsContent value="clock">
            <TimeClockTab />
          </TabsContent>
          <TabsContent value="records">
            <RecordsTab />
          </TabsContent>
          <TabsContent value="schedules">
            <SchedulesTab />
          </TabsContent>
          <TabsContent value="shifts">
            <ShiftsTab />
          </TabsContent>
          <TabsContent value="overtime">
            <OvertimeTab />
          </TabsContent>
          <TabsContent value="calendar">
            <CalendarTab />
          </TabsContent>
          <TabsContent value="timebank">
            <TimeBankTab />
          </TabsContent>
          <TabsContent value="rosters">
            <RostersTab />
          </TabsContent>
          <TabsContent value="control">
            <ControlTab />
          </TabsContent>
        </div>
      </Tabs>

      {isAdmin && (
        <SettingsModal
          open={showSettings}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
