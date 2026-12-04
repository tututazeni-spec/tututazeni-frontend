// components/departments/HeadPreviewPanel.tsx
// Cartão de resumo de um responsável (aba Responsáveis).

'use client';

import { UserRound } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { formatDateNumeric } from '@/lib/format';
import { PREVIEW_ACTION_BUTTON, PreviewCard } from './PreviewCard';
import type { HeadRow } from './types';

const STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'Activo',
  INACTIVE: 'Inactivo',
  ARCHIVED: 'Arquivado',
};

interface HeadPreviewPanelProps {
  row: HeadRow;
  onChangeHead?: (row: HeadRow) => void;
  onClose: () => void;
}

export function HeadPreviewPanel({
  row,
  onChangeHead,
  onClose,
}: HeadPreviewPanelProps) {
  const name = row.head?.fullName ?? 'Por atribuir';
  return (
    <PreviewCard
      ariaLabel={`Resumo de ${name}`}
      image={
        row.head?.avatarUrl ? (
          <Avatar
            name={row.head.fullName}
            url={row.head.avatarUrl}
            className="!h-full !w-full"
          />
        ) : undefined
      }
      lead={
        row.head ? null : (
          <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-[#078BFF] text-white">
            <UserRound size={24} strokeWidth={1.75} />
          </span>
        )
      }
      title={name}
      subtitle={row.position ?? 'Responsável'}
      onClose={onClose}
      fields={[
        { label: 'Departamento', value: row.departmentName },
        {
          label: 'Responsável',
          value: row.head ? row.head.fullName : 'Por atribuir',
        },
        { label: 'Cargo', value: row.position ?? '—' },
        {
          label: 'Substituto',
          value: row.deputyHead?.fullName ?? '—',
        },
        {
          label: 'Desde',
          value: row.startedAt ? formatDateNumeric(row.startedAt) : '—',
        },
        {
          label: 'Estado',
          value: STATUS_LABEL[row.status] ?? row.status,
        },
        {
          label: 'Contacto',
          value: <span className="break-all">{row.contact ?? '—'}</span>,
        },
        {
          label: 'Colaboradores',
          value: row.usersUnderResponsibility,
        },
        {
          label: 'Subdeptos',
          value: row.subdepartmentsUnderResponsibility,
        },
      ]}
      actions={
        onChangeHead && (
          <button
            type="button"
            onClick={() => onChangeHead(row)}
            className={`${PREVIEW_ACTION_BUTTON} !border-[#0F1F3D] !bg-[#0F1F3D] !text-white`}
          >
            Alterar responsável
          </button>
        )
      }
    />
  );
}
