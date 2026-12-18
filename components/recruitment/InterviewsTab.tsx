// components/recruitment/InterviewsTab.tsx
// Aba 2.7 — Entrevistas: lista, calendário semanal e «minhas entrevistas».

'use client';

import { useMemo, useState } from 'react';
import { CalendarClock, ChevronLeft, ChevronRight } from 'lucide-react';
import { useInterviews } from '@/hooks/useRecruitment';
import { formatDateTime } from '@/lib/format';
import { resolveBadge } from '@/lib/statusBadge';
import { Button, IconButton } from '@/components/ui/Button';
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
import { ScheduleInterviewModal } from './ScheduleInterviewModal';
import { INTERVIEW_STATUS, INTERVIEW_TYPE_LABEL } from './constants';
import type { Interview } from './types';

type View = 'week' | 'list' | 'mine';
const VIEWS: { value: View; label: string }[] = [
  { value: 'week', label: 'Semana' },
  { value: 'list', label: 'Lista' },
  { value: 'mine', label: 'Minhas entrevistas' },
];
const PAGE_SIZE = 10;
const DAY_NAMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

/** Segunda-feira (00:00) da semana de `d`. */
function startOfWeek(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const diff = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - diff);
  return x;
}

export interface InterviewsTabProps {
  canSchedule: boolean;
}

export function InterviewsTab({ canSchedule }: InterviewsTabProps) {
  const [view, setView] = useState<View>(canSchedule ? 'week' : 'mine');
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [scheduling, setScheduling] = useState(false);

  const weekEnd = useMemo(() => {
    const e = new Date(weekStart);
    e.setDate(e.getDate() + 7);
    return e;
  }, [weekStart]);

  const query = useInterviews({
    page: view === 'week' ? 1 : page,
    limit: view === 'week' ? 100 : PAGE_SIZE,
    from: view === 'week' ? weekStart.toISOString() : undefined,
    to: view === 'week' ? weekEnd.toISOString() : undefined,
    mine: view === 'mine' ? true : undefined,
  });

  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(weekStart);
        d.setDate(d.getDate() + i);
        return d;
      }),
    [weekStart],
  );

  const shiftWeek = (delta: number) =>
    setWeekStart((w) => {
      const n = new Date(w);
      n.setDate(n.getDate() + delta * 7);
      return n;
    });

  const renderItem = (i: Interview) => {
    const st = resolveBadge(INTERVIEW_STATUS, i.status);
    return (
      <button
        key={i.id}
        type="button"
        onClick={() => setDetailId(i.id)}
        className="w-full rounded-control border border-border bg-surface p-2 text-left font-body text-xs shadow-sm hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <div className="font-semibold text-ink">
          {new Date(i.scheduledAt).toLocaleTimeString('pt-PT', {
            hour: '2-digit',
            minute: '2-digit',
          })}{' '}
          {i.candidate.fullName}
        </div>
        <div className="text-ink-muted">{INTERVIEW_TYPE_LABEL[i.type]}</div>
        <span
          className={`mt-1 inline-block rounded-pill px-2 py-0.5 text-[11px] font-semibold ${st.cls}`}
        >
          {st.label}
        </span>
      </button>
    );
  };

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
          view === 'week' ? (
            <div>
              <div className="mb-3 flex items-center justify-center gap-3">
                <IconButton
                  icon={ChevronLeft}
                  label="Semana anterior"
                  intent="ghost"
                  size="compact"
                  type="button"
                  onClick={() => shiftWeek(-1)}
                />
                <span className="font-body text-sm font-semibold text-ink">
                  {days[0].toLocaleDateString('pt-PT', {
                    day: '2-digit',
                    month: 'short',
                  })}{' '}
                  –{' '}
                  {days[6].toLocaleDateString('pt-PT', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
                <IconButton
                  icon={ChevronRight}
                  label="Semana seguinte"
                  intent="ghost"
                  size="compact"
                  type="button"
                  onClick={() => shiftWeek(1)}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
                {days.map((d) => {
                  const items = data.filter(
                    (i) =>
                      new Date(i.scheduledAt).toDateString() ===
                      d.toDateString(),
                  );
                  return (
                    <section
                      key={d.toISOString()}
                      aria-label={d.toLocaleDateString('pt-PT')}
                      className="rounded-card border border-border bg-surface-sunken p-2"
                    >
                      <h3 className="mb-2 px-1 font-body text-xs font-bold uppercase text-ink-muted">
                        {DAY_NAMES[d.getDay()]} {d.getDate()}
                      </h3>
                      <div className="space-y-2">
                        {items.length === 0 ? (
                          <p className="px-1 text-xs text-ink-muted">—</p>
                        ) : (
                          items.map(renderItem)
                        )}
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>
          ) : data.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="Sem entrevistas"
              description={
                view === 'mine'
                  ? 'Não tem entrevistas atribuídas.'
                  : 'Ainda não há entrevistas agendadas.'
              }
              action={
                canSchedule
                  ? {
                      label: 'Agendar entrevista',
                      onClick: () => setScheduling(true),
                    }
                  : undefined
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
                        className="cursor-pointer"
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
