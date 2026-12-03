// components/trainings/manage/HistoryTab.tsx
// Separador "Histórico" (docs/trainings-detalhado.md pt.11 — criação,
// alterações, agendamento, inscrições, sessões, presenças, avaliações,
// conclusão). GET /trainings/:id/history lê directamente o AuditLog
// (entity='Training') — ver TrainingService.getHistory/logHistory.

'use client';

import { History } from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { formatDateTime } from '@/lib/format';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import type { TrainingHistoryEntry } from '../types';

const ACTION_LABEL: Record<string, string> = {
  CREATE: 'Formação criada',
  UPDATE: 'Formação actualizada',
  PUBLISH: 'Formação publicada',
  ARCHIVE: 'Formação arquivada',
  CANCEL: 'Formação cancelada',
  COMPLETE: 'Formação concluída',
  DELETE: 'Formação eliminada',
  SESSION_CREATE: 'Sessão agendada',
  SESSION_UPDATE: 'Sessão actualizada',
  SESSION_REMOVE: 'Sessão eliminada',
  PARTICIPANT_REGISTER: 'Inscrição',
  PARTICIPANT_CANCEL: 'Inscrição cancelada',
  PARTICIPANT_APPROVE: 'Inscrição aprovada',
  PARTICIPANT_REJECT: 'Inscrição rejeitada',
  PARTICIPANT_STATUS_UPDATE: 'Presença registada',
  PARTICIPANT_COMPLETE: 'Participante concluiu',
  BULK_ATTENDANCE: 'Presença em massa registada',
  RATE: 'Avaliação (estrelas) submetida',
  DOCUMENT_ADD: 'Documento adicionado',
  ASSESSMENT_LINK: 'Avaliação associada',
};

interface HistoryTabProps {
  trainingId: number;
}

export function HistoryTab({ trainingId }: HistoryTabProps) {
  const { data, isLoading } = useApiQuery<TrainingHistoryEntry[]>(
    queryKeys.trainings.history(trainingId),
    `/trainings/${trainingId}/history`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

  if (isLoading || !data) {
    return (
      <Skeleton
        rows={5}
        wrapperClassName="space-y-2"
        itemClassName="skeleton-shimmer h-14 rounded-card"
      />
    );
  }

  if (data.length === 0) {
    return (
      <EmptyState
        icon={History}
        title="Sem histórico"
        description="Acções sobre esta formação (criação, alterações, sessões, inscrições, presenças, avaliações, conclusão) aparecem aqui."
      />
    );
  }

  return (
    <Table>
      <TableHead>
        <tr>
          <TableHeaderCell>Data e hora</TableHeaderCell>
          <TableHeaderCell>Acção</TableHeaderCell>
          <TableHeaderCell>Utilizador</TableHeaderCell>
        </tr>
      </TableHead>
      <TableBody>
        {data.map((entry) => (
          <TableRow key={entry.id} className="hover:bg-transparent">
            <TableCell className="whitespace-nowrap font-body text-sm text-black">
              {formatDateTime(entry.timestamp)}
            </TableCell>
            <TableCell className="font-body text-sm font-semibold text-black">
              {ACTION_LABEL[entry.action] ?? entry.action}
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-3">
                <Avatar
                  name={entry.user?.fullName ?? 'Sistema'}
                  url={entry.user?.avatarUrl ?? undefined}
                  size="sm"
                  className="shrink-0"
                />
                <span className="font-body text-sm text-black">
                  {entry.user?.fullName ?? 'Sistema'}
                </span>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
