// components/development-plans/NineBoxEmployeeRow.tsx
// Linha do drill-down da Matriz 9 Box: colaborador + pontuações (ou a razão de
// estar fora das 9 categorias) e, para os classificados, a evolução entre
// períodos carregada só quando se abre.

'use client';

import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { formatDate } from '@/lib/format';
import { useNineBoxHistory } from '@/hooks/useNineBoxMatrix';
import type { NineBoxEmployee } from './types';

interface NineBoxEmployeeRowProps {
  employee: NineBoxEmployee;
}

export function NineBoxEmployeeRow({ employee: e }: NineBoxEmployeeRowProps) {
  const [open, setOpen] = useState(false);
  const history = useNineBoxHistory(open ? e.userId : null);

  return (
    <li className="py-2.5 font-body">
      <div className="flex items-center gap-3">
        <Avatar name={e.fullName} url={undefined} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="m-0 truncate text-sm font-semibold text-ink">
            {e.fullName}
          </p>
          <p className="m-0 truncate text-xs text-ink-muted">
            {[e.position, e.department].filter(Boolean).join(' · ') || '–'}
          </p>
        </div>
        <span className="shrink-0 text-right text-xs text-ink-muted">
          {e.classification
            ? `Perf. ${e.classification.performance} · Pot. ${e.classification.potential}`
            : e.insufficientLabel}
        </span>
        {e.classification && (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="shrink-0 rounded-control px-2 py-1 text-xs font-semibold text-brand hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {open ? 'Fechar' : 'Evolução'}
          </button>
        )}
      </div>
      {open && (
        <div className="mt-2 rounded-control bg-surface-sunken px-3 py-2 text-xs">
          {history.isLoading ? (
            <span className="text-ink-muted">A carregar…</span>
          ) : (history.data ?? []).length === 0 ? (
            <span className="text-ink-muted">
              Ainda não há histórico guardado. Usa &quot;Guardar no
              histórico&quot; na matriz.
            </span>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {(history.data ?? []).map((h) => (
                <li key={h.id} className="flex flex-wrap justify-between gap-2">
                  <span className="font-semibold text-ink">
                    {h.cycleName} · {h.label}
                  </span>
                  <span className="text-ink-muted">
                    Perf. {h.performance} · Pot. {h.potential} · v
                    {h.configVersion} · {formatDate(h.calculatedAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </li>
  );
}
