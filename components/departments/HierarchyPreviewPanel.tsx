// components/departments/HierarchyPreviewPanel.tsx
// Cartão de resumo de um colaborador na aba Hierarquia.

'use client';

import { Avatar } from '@/components/ui/Avatar';
import { PREVIEW_ACTION_BUTTON, PreviewCard } from './PreviewCard';
import type { HierarchyRow } from './types';

interface HierarchyPreviewPanelProps {
  row: HierarchyRow;
  onChangeManager?: (row: HierarchyRow) => void;
  onClose: () => void;
}

export function HierarchyPreviewPanel({
  row,
  onChangeManager,
  onClose,
}: HierarchyPreviewPanelProps) {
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
      subtitle={row.position?.name}
      onClose={onClose}
      fields={[
        {
          label: 'Colaborador',
          value: (
            <>
              {row.fullName}
              {!row.active && (
                <span className="ml-2 text-xs font-normal text-brand-muted">
                  (Inactivo)
                </span>
              )}
            </>
          ),
        },
        { label: 'Cargo', value: row.position?.name ?? '—' },
        {
          label: 'Departamento',
          value: `${row.department?.name ?? '—'}${row.subdepartment ? ` · ${row.subdepartment}` : ''}`,
        },
        {
          label: 'Responsável directo',
          value: row.manager?.fullName ?? '—',
        },
        { label: 'Nível', value: row.level },
        {
          label: 'Subordinados directos',
          value: row.directReportsCount,
        },
        {
          label: 'Subordinados indirectos',
          value: row.indirectReportsCount,
        },
        {
          label: 'Cadeia de reporte',
          value:
            row.reportingChain.length > 0
              ? row.reportingChain.join(' → ')
              : '—',
        },
      ]}
      actions={
        onChangeManager && (
          <button
            type="button"
            onClick={() => onChangeManager(row)}
            className={`${PREVIEW_ACTION_BUTTON} !border-[#0F1F3D] !bg-[#0F1F3D] !text-white`}
          >
            Alterar responsável directo
          </button>
        )
      }
    />
  );
}
