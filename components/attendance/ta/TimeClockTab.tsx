// components/attendance/ta/TimeClockTab.tsx
// Aba 8.1 — Registo de ponto. Colaborador: «Marcar ponto». Chefia: vista de gestão da equipa.
// ADMIN/RH: terminais e importação.

'use client';

import { useHasRole } from '@/hooks/useCurrentRole';
import { TA_ADMIN_ROLES, TA_MANAGER_ROLES, TA_READ_ROLES } from './constants';
import { ClockAdmin } from './ClockAdmin';
import { ClockBoard } from './ClockBoard';
import { MyClock } from './MyClock';

export function TimeClockTab() {
  const isReader = useHasRole(TA_READ_ROLES);
  const canWrite = useHasRole(TA_MANAGER_ROLES);
  const isAdmin = useHasRole(TA_ADMIN_ROLES);
  return (
    <div className="space-y-6">
      <MyClock />
      {isReader && <ClockBoard canWrite={canWrite} />}
      {isAdmin && <ClockAdmin />}
    </div>
  );
}
