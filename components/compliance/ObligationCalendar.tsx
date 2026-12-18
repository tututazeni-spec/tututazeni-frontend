// components/compliance/ObligationCalendar.tsx
// Calendário mensal de prazos (17.1). Só apresenta: os dados vêm de GET /compliance/obligations
// filtrado pelo mês em vista; clicar numa etiqueta abre a obrigação.

'use client';

import { useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { useObligations } from '@/hooks/useCompliance';
import {
  CALENDAR_CELL,
  CALENDAR_CELL_DIM,
  CalendarChip,
  CalendarNav,
  CalendarPanel,
  CalendarWeekdayCells,
} from '@/components/ui/CalendarPanel';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import type { Obligation, ObligationStatus } from './types';

const WEEKDAYS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];

const STATUS_COLOR: Record<ObligationStatus, string> = {
  PENDING: 'var(--color-warning)',
  IN_PROGRESS: 'var(--color-info)',
  FULFILLED: 'var(--color-success)',
  OVERDUE: 'var(--color-danger)',
};

const LEGEND = [
  { label: 'Pendente', color: STATUS_COLOR.PENDING },
  { label: 'Em curso', color: STATUS_COLOR.IN_PROGRESS },
  { label: 'Cumprida', color: STATUS_COLOR.FULFILLED },
  { label: 'Atrasada', color: STATUS_COLOR.OVERDUE },
];

const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function ObligationCalendar({
  onOpen,
}: {
  onOpen: (id: string) => void;
}) {
  const [cursor, setCursor] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });

  // Grelha de 6 semanas a começar na segunda-feira anterior ao dia 1.
  const days = useMemo(() => {
    const first = new Date(cursor);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
    return Array.from(
      { length: 42 },
      (_, i) =>
        new Date(start.getFullYear(), start.getMonth(), start.getDate() + i),
    );
  }, [cursor]);

  const list = useObligations({
    page: 1,
    limit: 100,
    dueFrom: days[0].toISOString(),
    dueTo: new Date(
      days[41].getFullYear(),
      days[41].getMonth(),
      days[41].getDate(),
      23,
      59,
      59,
    ).toISOString(),
  });

  const label = cursor.toLocaleDateString('pt-AO', {
    month: 'long',
    year: 'numeric',
  });
  const shift = (n: number) =>
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));

  return (
    <CalendarPanel
      icon={CalendarDays}
      title="Prazos"
      legend={LEGEND}
      nav={
        <CalendarNav
          label={label}
          onPrev={() => shift(-1)}
          onNext={() => shift(1)}
          onToday={() => {
            const n = new Date();
            setCursor(new Date(n.getFullYear(), n.getMonth(), 1));
          }}
          prevLabel="Mês anterior"
          nextLabel="Mês seguinte"
        />
      }
    >
      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar o calendário de prazos"
      >
        {({ data }) => {
          const byDay = new Map<string, Obligation[]>();
          for (const o of data) {
            if (!o.dueDate) continue;
            const k = dayKey(new Date(o.dueDate));
            byDay.set(k, [...(byDay.get(k) ?? []), o]);
          }
          const today = dayKey(new Date());
          return (
            <div className="grid grid-cols-7 gap-1.5">
              <CalendarWeekdayCells labels={WEEKDAYS} />
              {days.map((d) => {
                const k = dayKey(d);
                const inMonth = d.getMonth() === cursor.getMonth();
                const items = byDay.get(k) ?? [];
                return (
                  <div
                    key={k}
                    className={`min-h-24 space-y-1 p-1.5 ${CALENDAR_CELL} ${inMonth ? '' : CALENDAR_CELL_DIM} ${k === today ? 'ring-2 ring-brand' : ''}`}
                  >
                    <span
                      className={`font-body text-xs font-semibold ${inMonth ? 'text-ink' : 'text-ink-faint'}`}
                    >
                      {d.getDate()}
                    </span>
                    {items.slice(0, 3).map((o) => (
                      <CalendarChip
                        key={o.id}
                        color={STATUS_COLOR[o.status]}
                        title={o.title}
                        muted={o.status === 'FULFILLED'}
                        onClick={() => onOpen(o.id)}
                      >
                        {o.title}
                      </CalendarChip>
                    ))}
                    {items.length > 3 && (
                      <p className="font-body text-micro text-ink-muted">
                        +{items.length - 3} mais
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          );
        }}
      </QueryBoundary>
    </CalendarPanel>
  );
}
