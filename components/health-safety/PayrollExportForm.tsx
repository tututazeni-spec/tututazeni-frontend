// components/health-safety/PayrollExportForm.tsx
// Exportação das baixas por acidente de trabalho para o Payroll (CSV; só Admin/RH, validado no servidor).
'use client';

import { useState } from 'react';
import { FormModal } from '@/components/compliance/shared';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { downloadPayrollExport } from '@/hooks/useHealthSafety';
import { errMsg } from './HsParts';

const day = (d: Date) => d.toISOString().slice(0, 10);

export function PayrollExportForm({ onClose }: { onClose: () => void }) {
  const today = new Date();
  const [from, setFrom] = useState(
    day(new Date(today.getTime() - 31 * 86_400_000)),
  );
  const [to, setTo] = useState(day(today));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  return (
    <FormModal
      title="Exportar baixas para o Payroll"
      description="Ficheiro CSV com as baixas por acidente do período, para o processamento salarial."
      submitLabel="Exportar"
      onClose={onClose}
      pending={pending}
      error={error}
      onSubmit={() => {
        if (!from || !to || from > to)
          return setError('Indique um período válido.');
        setError('');
        setPending(true);
        downloadPayrollExport({ from, to })
          .then(onClose)
          .catch((e: unknown) =>
            setError(errMsg(e, 'Não foi possível exportar.')),
          )
          .finally(() => setPending(false));
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="De" htmlFor="px-from">
          <Input
            id="px-from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </FormField>
        <FormField label="Até" htmlFor="px-to">
          <Input
            id="px-to"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </FormField>
      </div>
    </FormModal>
  );
}
