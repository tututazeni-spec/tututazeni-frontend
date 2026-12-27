// components/recruitment/InterviewsTab.tsx
// Aba 2.7 — Entrevistas: lista, calendário mensal e «minhas entrevistas».

'use client';

import { useState } from 'react';
import { parseKey, todayKey } from '@/components/leave/calendarUtils';
import { useInterviews } from '@/hooks/useRecruitment';
import { formatDateTime } from '@/lib/format';
import { resolveBadge } from '@/lib/statusBadge';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import { InterviewDetailModal } from './InterviewDetailModal';
import { InterviewsMonthCalendar } from './InterviewsMonthCalendar';
import { ScheduleInterviewModal } from './ScheduleInterviewModal';
import { INTERVIEW_STATUS, INTERVIEW_TYPE_LABEL } from './constants';

type View = 'month' | 'list' | 'mine';
const VIEWS: { value: View; label: string }[] = [
  { value: 'month', label: 'Mês' },
  { value: 'list', label: 'Lista' },
  { value: 'mine', label: 'Minhas entrevistas' },
];
const PAGE_SIZE = 10;

export interface InterviewsTabProps {
  canSchedule: boolean;
}

export function InterviewsTab({ canSchedule }: InterviewsTabProps) {
  const [view, setView] = useState<View>(canSchedule ? 'month' : 'mine');
  const [monthDate, setMonthDate] = useState(todayKey);
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [scheduling, setScheduling] = useState(false);

  // Limites do mês no fuso do browser, para as horas caírem no dia certo.
  const anchor = parseKey(monthDate);
  const year = anchor.getUTCFullYear();
  const month = anchor.getUTCMonth();
  const isMonth = view === 'month';

  const query = useInterviews({
    page: isMonth ? 1 : page,
    limit: isMonth ? 100 : PAGE_SIZE,
    from: isMonth ? new Date(year, month, 1).toISOString() : undefined,
    to: isMonth
      ? new Date(year, month + 1, 0, 23, 59, 59, 999).toISOString()
      : undefined,
    mine: view === 'mine' ? true : undefined,
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PeriodPills
          label="Vista"
          options={
            canSchedule ? VIEWS : VIEWS.filter((v) => v.value === 'mine')
          }
          value={view}
          onChange={(v) => {
            setView(v);
            setPage(1);
          }}
        />
        {canSchedule && (
          <Button size="sm" onClick={() => setScheduling(true)}>
            + Agendar entrevista
          </Button>
        )}
      </div>

      <QueryBoundary
        query={query}
        errorTitle="Não foi possível carregar as entrevistas"
      >
        {({ data, meta }) =>
          view === 'month' ? (
            <div className="space-y-3">
              {meta.total > data.length && (
                <AlertCard
                  variant="warning"
                  title="Calendário incompleto"
                  message={`Só são mostradas ${data.length} das ${meta.total} entrevistas deste mês. Consulte as restantes na vista Lista.`}
                />
              )}
              <InterviewsMonthCalendar
                interviews={data}
                date={monthDate}
                onDateChange={setMonthDate}
                onSelect={setDetailId}
              />
            </div>
          ) : data.length === 0 ? (
            <EmptyState
              title="Sem entrevistas"
              description={
                view === 'mine'
                  ? 'Não tem entrevistas atribuídas.'
                  : 'Ainda não há entrevistas agendadas.'
              }
            />
          ) : (
            <>
              <Table aria-label="Entrevistas">
                <TableHead>
                  <tr>
                    <TableHeaderCell>Data e hora</TableHeaderCell>
                    <TableHeaderCell>Candidato</TableHeaderCell>
                    <TableHeaderCell>Tipo</TableHeaderCell>
                    <TableHeaderCell>Fichas</TableHeaderCell>
                    <TableHeaderCell>Estado</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {data.map((i) => {
                    const st = resolveBadge(INTERVIEW_STATUS, i.status);
                    return (
                      <TableRow
                        key={i.id}
                        className="cursor-pointer hover:bg-transparent"
                        tabIndex={0}
                        onClick={() => setDetailId(i.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') setDetailId(i.id);
                        }}
                      >
                        <TableCell>{formatDateTime(i.scheduledAt)}</TableCell>
                        <TableCell className="font-semibold">
                          {i.candidate.fullName}
                        </TableCell>
                        <TableCell>{INTERVIEW_TYPE_LABEL[i.type]}</TableCell>
                        <TableCell>
                          {i.scorecardsSubmitted}/{i.participants.length}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`rounded-pill px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}
                          >
                            {st.label}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <Pagination
                page={meta.page}
                totalPages={meta.totalPages}
                onPageChange={setPage}
              />
            </>
          )
        }
      </QueryBoundary>

      {detailId && (
        <InterviewDetailModal id={detailId} onClose={() => setDetailId(null)} />
      )}
      {scheduling && (
        <ScheduleInterviewModal onClose={() => setScheduling(false)} />
      )}
    </div>
  );
}
