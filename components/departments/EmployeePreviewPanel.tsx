// components/departments/EmployeePreviewPanel.tsx
// Cartão de resumo de um colaborador (aba Colaboradores).

'use client';

import { CONTRACT_LABELS } from '@/components/employees/constants';
import { Avatar } from '@/components/ui/Avatar';
import { formatDateNumeric } from '@/lib/format';
import { PreviewCard } from './PreviewCard';
import type { EmployeeRow } from './types';

interface EmployeePreviewPanelProps {
  row: EmployeeRow;
  onClose: () => void;
}

export function EmployeePreviewPanel({
  row,
  onClose,
}: EmployeePreviewPanelProps) {
  const contract = row.contractType
    ? ((CONTRACT_LABELS as Record<string, string>)[row.contractType] ??
      row.contractType)
    : '—';
  return (
    <PreviewCard
      ariaLabel={`Resumo de ${row.fullName}`}
      image={
        row.avatarUrl ? (
          <Avatar
            name={row.fullName}
            url={row.avatarUrl}
            className="!h-full !w-full"
          />
        ) : undefined
      }
      lead={null}
      title={row.fullName}
      subtitle={row.position?.name ?? row.email}
      onClose={onClose}
      fields={[
        {
          label: 'Colaborador',
          value: (
            <span className="flex flex-col">
              <span>{row.fullName}</span>
              <span className="break-all text-xs font-normal text-brand-muted">
                {row.email}
              </span>
            </span>
          ),
        },
        { label: 'Cargo', value: row.position?.name ?? '—' },
        {
          label: 'Departamento',
          value: row.department?.name ?? '—',
        },
        {
          label: 'Subdepartamento',
          value: row.subdepartment ?? '—',
        },
        {
          label: 'Responsável directo',
          value: row.manager?.fullName ?? '—',
        },
        { label: 'Localização', value: row.location ?? '—' },
        { label: 'Tipo de vínculo', value: contract },
        {
          label: 'Admissão',
          value: row.hireDate ? formatDateNumeric(row.hireDate) : '—',
        },
        {
          label: 'Estado',
          value: row.active ? 'Activo' : 'Inactivo',
        },
      ]}
    />
  );
}
