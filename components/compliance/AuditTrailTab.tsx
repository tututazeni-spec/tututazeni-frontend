// components/compliance/AuditTrailTab.tsx
// Aba 17.7 — Audit Trail. É o registo único da plataforma (cadeia SHA-256, só de acrescentar,
// com antes/depois e exportação) apresentado dentro da Conformidade: não há uma segunda trilha.
// Só administrador e auditores (compliance.audit.read / export).

'use client';

import { useState } from 'react';
import { AccessView } from '@/components/audit/AccessView';
import { ChangesView } from '@/components/audit/ChangesView';
import { ExportsView } from '@/components/audit/ExportsView';
import { LogsView } from '@/components/audit/LogsView';
import { PeriodPills } from '@/components/ui/Pills';

const VIEWS = [
  { value: 'logs', label: 'Registos' },
  { value: 'changes', label: 'Alterações (antes e depois)' },
  { value: 'access', label: 'Acessos' },
  { value: 'exports', label: 'Exportações' },
] as const;

export function AuditTrailTab() {
  const [view, setView] = useState<(typeof VIEWS)[number]['value']>('logs');
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <PeriodPills
          label="Vista do audit trail"
          options={VIEWS}
          value={view}
          onChange={setView}
        />
        <p className="font-body text-xs text-ink-muted">
          Registo imutável de quem fez o quê, quando e de onde, com a cadeia de
          integridade SHA-256. Os campos sensíveis aparecem mascarados.
        </p>
      </div>
      {view === 'logs' && <LogsView />}
      {view === 'changes' && <ChangesView />}
      {view === 'access' && <AccessView />}
      {view === 'exports' && <ExportsView />}
    </div>
  );
}
