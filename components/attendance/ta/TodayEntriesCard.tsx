// components/attendance/ta/TodayEntriesCard.tsx
//
// Card «Marcações de hoje» no desenho de public/images/hoje.jpg: fundo azul
// claro com círculos suaves, calendário+relógio à esquerda, filete vertical,
// título/legenda em navy e tabela com cabeçalho #0F1F3D (letras brancas),
// separadores de coluna e linhas brancas arredondadas.

import type { ReactNode } from 'react';
import { CalendarDays, Clock, Pencil } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/cn';
import { ENTRY_SOURCE_LABEL, ENTRY_TYPE_LABEL, timeOf } from './format';
import type { TimeEntry } from './types';

const COLS = 'grid grid-cols-[5rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,2fr)]';
const CELL =
  'px-4 py-3 [&:not(:first-child)]:border-l [&:not(:first-child)]:border-border';

export interface TodayEntriesCardProps {
  entries: TimeEntry[];
  tz: string;
  onRequestCorrection: () => void;
  /** Conteúdo extra por baixo da tabela (pedidos de correcção). */
  children?: ReactNode;
}

export function TodayEntriesCard({
  entries,
  tz,
  onRequestCorrection,
  children,
}: TodayEntriesCardProps) {
  return (
    <section className="relative overflow-hidden rounded-panel border border-info-subtle bg-gradient-to-br from-info-subtle via-white to-info-subtle p-4 shadow-sm sm:p-5">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-info/10"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-10 bottom-0 h-32 w-32 rounded-full bg-info/10"
      />

      <div className="relative flex items-stretch gap-4">
        <div
          aria-hidden
          className="relative hidden h-24 w-24 shrink-0 items-center justify-center self-center sm:flex"
        >
          <div className="absolute inset-0 rounded-full bg-info/15" />
          <CalendarDays
            size={56}
            strokeWidth={1.6}
            className="relative text-info"
          />
          <span className="absolute -bottom-1 -right-1 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-md ring-4 ring-brand">
            <Clock size={20} strokeWidth={2} className="text-brand" />
          </span>
        </div>
        <div aria-hidden className="hidden w-px bg-info/40 sm:block" />

        <div className="min-w-0 flex-1">
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-brand">
                Marcações de hoje
              </h2>
              <p className="mt-1 max-w-md font-body text-sm text-ink-muted">
                A marcação original nunca é apagada: as correcções ficam ligadas
                a ela.
              </p>
            </div>
            <Button
              size="sm"
              intent="secondary"
              onClick={onRequestCorrection}
              className="cursor-pointer !rounded-pill border border-brand !bg-white px-4 !text-brand shadow-sm transition duration-200 hover:-translate-y-0.5 hover:!bg-brand hover:!text-white hover:shadow-md active:translate-y-0"
            >
              <Pencil size={14} aria-hidden /> Pedir correcção
            </Button>
          </header>

          <div className="mt-4 overflow-hidden rounded-card shadow-sm">
            <div
              className={cn(
                COLS,
                'bg-brand font-body text-xs font-bold uppercase tracking-wide text-white',
              )}
              aria-hidden
            >
              <span className={CELL}>Hora</span>
              <span className={CELL}>Tipo</span>
              <span className={CELL}>Origem</span>
              <span className={CELL}>Observações</span>
            </div>
            {entries.length === 0 ? (
              <div className="bg-white">
                <EmptyState variant="inline" title="Ainda sem marcações hoje" />
              </div>
            ) : (
              <ul className="divide-y divide-border bg-white">
                {entries.map((e) => (
                  <EntryRow key={e.id} e={e} tz={tz} />
                ))}
              </ul>
            )}
          </div>
          {children}
        </div>
      </div>
    </section>
  );
}

function EntryRow({ e, tz }: { e: TimeEntry; tz: string }) {
  return (
    <li
      className={cn(
        COLS,
        'items-center font-body text-sm',
        e.superseded && 'opacity-50',
      )}
    >
      <span className={cn(CELL, 'text-base font-bold tabular-nums text-brand')}>
        {timeOf(e.occurredAt, tz)}
      </span>
      <span className={cn(CELL, 'text-ink')}>{ENTRY_TYPE_LABEL[e.type]}</span>
      <span className={cn(CELL, 'text-ink')}>
        {ENTRY_SOURCE_LABEL[e.source]}
      </span>
      <div className={cn(CELL, 'flex flex-wrap items-center gap-2')}>
        {e.offline && (
          <Badge solid intent="info" dot={false}>
            Offline
          </Badge>
        )}
        {e.outsideLocation && (
          <Badge solid intent="warning" dot={false}>
            Fora do local
          </Badge>
        )}
        {e.correctsId && (
          <Badge solid intent="neutral" dot={false}>
            Correcção
          </Badge>
        )}
        {e.note && (
          <span className="text-xs italic text-ink-muted">«{e.note}»</span>
        )}
      </div>
    </li>
  );
}
