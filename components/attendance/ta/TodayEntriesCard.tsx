// components/attendance/ta/TodayEntriesCard.tsx
//
// Card «Marcações de hoje»: vidro translúcido (igual ao da Escala da Equipa),
// título/legenda no cabeçalho e tabela com cabeçalho #0F1F3D (letras brancas),
// separadores de coluna e linhas brancas arredondadas.

import type { ReactNode } from 'react';
import { Pencil } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/cn';
import { ENTRY_SOURCE_LABEL, ENTRY_TYPE_LABEL, timeOf } from './format';
import { GlassShell } from './shared';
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
    <GlassShell>
      <div className="relative flex items-stretch gap-4">
        <div className="min-w-0 flex-1">
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-extrabold leading-tight text-[#0F1F3D] sm:text-3xl">
                Marcações de hoje
              </h2>
              <p className="mt-1 max-w-md font-body text-sm text-white">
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
    </GlassShell>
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
