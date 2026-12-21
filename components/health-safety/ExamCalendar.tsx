// components/health-safety/ExamCalendar.tsx
// Calendário de exames ocupacionais (10.2): por mês, agrupado por dia. Mostra só «Exame ocupacional»
// (sem motivo clínico); o exame conta como ausência justificada. Gestores veem a sua equipa.
'use client';

import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button, IconButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { useExamCalendar } from '@/hooks/useHealthSafety';
import { formatDate } from '@/lib/format';
import type { ExamCalendarEntry } from './types';

const MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const iso = (d: Date) => d.toISOString().slice(0, 10);

function groupByDay(
  rows: ExamCalendarEntry[],
): [string, ExamCalendarEntry[]][] {
  const map = new Map<string, ExamCalendarEntry[]>();
  for (const r of rows) {
    const k = r.date.slice(0, 10);
    map.set(k, [...(map.get(k) ?? []), r]);
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
}

export function ExamCalendar() {
  const now = new Date();
  const [cursor, setCursor] = useState({
    y: now.getUTCFullYear(),
    m: now.getUTCMonth(),
  });
  const range = useMemo(
    () => ({
      from: iso(new Date(Date.UTC(cursor.y, cursor.m, 1))),
      to: iso(new Date(Date.UTC(cursor.y, cursor.m + 1, 0, 23, 59))),
    }),
    [cursor],
  );
  const q = useExamCalendar(range);
  const shift = (delta: number) =>
    setCursor((c) => {
      const d = new Date(Date.UTC(c.y, c.m + delta, 1));
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
    });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <IconButton
            icon={ChevronLeft}
            label="Mês anterior"
            intent="ghost"
            type="button"
            onClick={() => shift(-1)}
          />
          <h3 className="min-w-40 text-center font-display text-base font-bold text-ink">
            {MONTHS[cursor.m]} {cursor.y}
          </h3>
          <IconButton
            icon={ChevronRight}
            label="Mês seguinte"
            intent="ghost"
            type="button"
            onClick={() => shift(1)}
          />
        </div>
        <Button
          size="sm"
          intent="ghost"
          type="button"
          onClick={() =>
            setCursor({ y: now.getUTCFullYear(), m: now.getUTCMonth() })
          }
        >
          Hoje
        </Button>
      </div>
      <QueryBoundary
        query={q}
        errorTitle="Não foi possível carregar o calendário"
      >
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="Sem exames neste mês"
              description="Os exames agendados aparecem aqui, agrupados por dia."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {groupByDay(rows).map(([day, items]) => (
                <Card key={day} className="space-y-2 p-4">
                  <p className="font-display text-sm font-bold text-ink">
                    {formatDate(day)}
                  </p>
                  <ul className="space-y-1.5">
                    {items.map((r) => (
                      <li
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-2 font-body text-sm"
                      >
                        <span className="text-ink">
                          {r.fullName}
                          {r.location ? ` · ${r.location}` : ''}
                        </span>
                        {r.justifiedAbsence && (
                          <Badge intent="info">Ausência justificada</Badge>
                        )}
                      </li>
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
          )
        }
      </QueryBoundary>
      <p className="font-body text-xs text-ink-muted">
        Mostra «{'Exame ocupacional'}» sem motivo clínico. Limitado a 100 exames
        por mês.
      </p>
    </div>
  );
}
