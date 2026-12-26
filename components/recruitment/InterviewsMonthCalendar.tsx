// components/recruitment/InterviewsMonthCalendar.tsx
// Calendário mensal das entrevistas, com o desenho do Calendário de Ausências
// (components/leave/AbsenceCalendarPanel.tsx): barra lateral azul marinho com a
// legenda e, à direita, a navegação sobre a grelha do mês. Só apresenta: os
// dados e o mês vêm de InterviewsTab.

'use client';

import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  monthMatrix,
  parseKey,
  periodLabel,
  shiftAnchor,
  todayKey,
} from '@/components/leave/calendarUtils';
import { WEEKDAY_SHORT } from '@/components/leave/constants';
import { Avatar } from '@/components/ui/Avatar';
import { Button, IconButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';
import { INTERVIEW_STATUS, INTERVIEW_TYPE_LABEL } from './constants';
import type { Interview, InterviewStatus } from './types';

const STATUS_COLOR: Record<InterviewStatus, string> = {
  SCHEDULED: '#2563EB',
  COMPLETED: '#16A34A',
  CANCELLED: '#64748B',
  NO_SHOW: '#DC2626',
};
const SIDEBAR_BG =
  'linear-gradient(170deg, #1E3A5F 0%, #0F1F3D 55%, #0A1630 100%)';

/** Célula base: cartão branco de cantos redondos com sombra suave. */
const CELL =
  'rounded-card border border-brand/10 bg-white shadow-[0_1px_3px_rgba(15,31,61,0.08)]';

const tint = (color: string, percent: number) =>
  `color-mix(in srgb, ${color} ${percent}%, white)`;

/** Dia local do browser em 'AAAA-MM-DD', a mesma chave da grelha. */
function localDayKey(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-PT', {
    hour: '2-digit',
    minute: '2-digit',
  });

export interface InterviewsMonthCalendarProps {
  interviews: Interview[];
  /** Qualquer dia do mês mostrado, 'AAAA-MM-DD'. */
  date: string;
  onDateChange: (date: string) => void;
  onSelect: (id: string) => void;
}

export function InterviewsMonthCalendar({
  interviews,
  date,
  onDateChange,
  onSelect,
}: InterviewsMonthCalendarProps) {
  const [openDay, setOpenDay] = useState<string | null>(null);
  const anchor = parseKey(date);
  const weeks = monthMatrix(anchor.getUTCFullYear(), anchor.getUTCMonth());
  const today = todayKey();

  const byDay = new Map<string, Interview[]>();
  for (const i of interviews) {
    const key = localDayKey(i.scheduledAt);
    byDay.set(key, [...(byDay.get(key) ?? []), i]);
  }
  const openList = openDay ? (byDay.get(openDay) ?? []) : [];

  return (
    <div className="flex flex-col overflow-hidden rounded-[24px] border border-brand/10 bg-white shadow-[0_8px_24px_rgba(15,31,61,0.12)] lg:flex-row">
      <aside
        className="flex flex-col gap-4 p-5 text-white lg:w-52 lg:shrink-0"
        style={{ background: SIDEBAR_BG }}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-card border-2 border-white">
          <CalendarDays size={22} strokeWidth={1.75} />
        </span>
        <h3 className="font-display text-2xl font-bold">Entrevistas</h3>
        <hr className="border-white/25" />
        <ul className="space-y-3">
          {(Object.keys(STATUS_COLOR) as InterviewStatus[]).map((s) => (
            <li
              key={s}
              className="flex items-center gap-2.5 font-body text-sm font-semibold"
            >
              <span
                aria-hidden
                className="h-3.5 w-3.5 shrink-0 rounded-full"
                style={{ backgroundColor: STATUS_COLOR[s] }}
              />
              {INTERVIEW_STATUS[s].label}
            </li>
          ))}
        </ul>
      </aside>

      <div className="min-w-0 flex-1 space-y-4 bg-surface-sunken p-4">
        <div className="flex flex-wrap items-center gap-3">
          <IconButton
            icon={ChevronLeft}
            label="Mês anterior"
            intent="ghost"
            type="button"
            className="rounded-full border border-brand/15 bg-white shadow-sm"
            onClick={() => onDateChange(shiftAnchor('month', date, -1))}
          />
          <h3 className="font-display text-xl font-bold text-brand">
            {periodLabel('month', date)}
          </h3>
          <IconButton
            icon={ChevronRight}
            label="Mês seguinte"
            intent="ghost"
            type="button"
            className="rounded-full border border-brand/15 bg-white shadow-sm"
            onClick={() => onDateChange(shiftAnchor('month', date, 1))}
          />
          <Button
            intent="ghost"
            size="sm"
            onClick={() => onDateChange(todayKey())}
          >
            Hoje
          </Button>
        </div>

        <div className="overflow-x-auto">
          <div className="grid min-w-[640px] grid-cols-7 gap-2">
            {WEEKDAY_SHORT.map((w) => (
              <div
                key={w}
                className="rounded-card bg-brand/[0.07] py-2 text-center font-body text-sm font-bold text-brand"
              >
                {w}
              </div>
            ))}
            {weeks.flat().map((day, idx) => {
              if (!day)
                return (
                  <div
                    key={`b${idx}`}
                    className="min-h-24 rounded-card bg-white/40"
                    aria-hidden
                  />
                );
              const list = byDay.get(day) ?? [];
              const isToday = day === today;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setOpenDay(day)}
                  aria-label={`${formatDate(day)}: ${list.length} entrevista(s)`}
                  className={cn(
                    CELL,
                    'relative flex min-h-24 flex-col overflow-hidden text-left transition-shadow hover:shadow-md',
                    isToday && list.length > 0 && 'ring-2 ring-brand',
                  )}
                  style={
                    // Com entrevistas, a cor do estado cobre o quadrado todo
                    // (o fundo serve a faixa do «+N mais»).
                    list.length > 0
                      ? {
                          background: tint(
                            STATUS_COLOR[list.slice(0, 3).at(-1)!.status],
                            38,
                          ),
                        }
                      : isToday
                        ? { background: tint(STATUS_COLOR.SCHEDULED, 14) }
                        : undefined
                  }
                >
                  <span className="absolute left-0 top-0 p-2 text-sm font-bold text-brand">
                    {Number(day.slice(8))}
                  </span>
                  {list.length > 0 && (
                    <span className="flex flex-1 flex-col">
                      {list.slice(0, 3).map((i) => (
                        <span
                          key={i.id}
                          className="flex flex-1 items-center break-words px-1.5 py-1 text-micro font-semibold leading-tight text-brand first:pt-8"
                          style={{
                            background: tint(STATUS_COLOR[i.status], 38),
                          }}
                        >
                          {timeOf(i.scheduledAt)} {i.candidate.fullName}
                        </span>
                      ))}
                    </span>
                  )}
                  {list.length > 3 && (
                    <span className="px-2 py-1 text-micro font-semibold text-brand-muted">
                      +{list.length - 3} mais
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {openDay && (
        <Modal open onOpenChange={(open) => !open && setOpenDay(null)}>
          <ModalContent
            navyHeader
            title={formatDate(openDay, {
              weekday: 'long',
              day: '2-digit',
              month: 'long',
              year: 'numeric',
            })}
            description={
              openList.length === 0
                ? 'Sem entrevistas neste dia.'
                : `${openList.length} entrevista(s) neste dia`
            }
            className="max-h-[90vh] max-w-2xl overflow-y-auto"
          >
            <div className="mt-4">
              {openList.length === 0 ? (
                <EmptyState
                  variant="inline"
                  title="Sem entrevistas neste dia"
                />
              ) : (
                <ul className="space-y-2">
                  {openList.map((i) => (
                    <li key={i.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenDay(null);
                          onSelect(i.id);
                        }}
                        className={cn(
                          CELL,
                          'flex w-full items-center gap-3 p-3 text-left text-sm hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                        )}
                        style={{
                          borderLeft: `4px solid ${STATUS_COLOR[i.status]}`,
                        }}
                      >
                        <Avatar
                          name={i.candidate.fullName}
                          url={i.candidate.photoUrl ?? undefined}
                          size="lg"
                          className="shrink-0"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-brand">
                            {i.candidate.fullName}
                          </span>
                          <span className="block text-xs text-brand-muted">
                            {INTERVIEW_TYPE_LABEL[i.type]}
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block font-semibold text-brand">
                            {timeOf(i.scheduledAt)}
                          </span>
                          <span className="block text-xs text-brand-muted">
                            {INTERVIEW_STATUS[i.status].label}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </ModalContent>
        </Modal>
      )}
    </div>
  );
}
