// components/reports/CatalogOutput.tsx
// Resultado dos relatórios do catálogo (GET /reports/catalog/:key): KPIs,
// tabelas e notas. O formato é o mesmo para todos os módulos.

'use client';

import { BarChart2 } from 'lucide-react';
import { AlertCard } from '@/components/ui/AlertCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import { kpiStyle } from './kpiStyle';
import { PercentGauge } from './PercentGauge';
import type { CatalogReport } from './types';

/** Linhas mostradas no ecrã por tabela; a exportação leva todas. */
const MAX_ROWS = 100;

export function CatalogOutput({ report }: { report: CatalogReport }) {
  const empty = !report.summary.length && !report.sections.length;

  return (
    <div className="space-y-4">
      {(report.notes ?? []).map((note) => (
        <AlertCard
          key={note}
          compact
          variant="info"
          title="Nota"
          message={note}
        />
      ))}

      {empty && (
        <EmptyState
          icon={BarChart2}
          title="Sem dados para o período seleccionado"
        />
      )}

      {report.summary.length > 0 && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {report.summary.map((kpi) =>
            // Sem valor não há ponteiro a mostrar: fica o cartão com «—».
            kpi.label.includes('%') && typeof kpi.value === 'number' ? (
              <PercentGauge
                key={kpi.label}
                label={kpi.label.replace(/\s*\(%\)/, '')}
                value={kpi.value}
                scale={
                  /abandono|rotatividade/i.test(kpi.label) ? 'lower' : 'higher'
                }
              />
            ) : (
              <NavyStatCard
                key={kpi.label}
                {...kpiStyle(kpi.label)}
                label={kpi.label}
                value={kpi.value ?? '—'}
              />
            ),
          )}
        </div>
      )}

      {report.sections.map((section) => (
        <section key={section.title} className="space-y-2">
          <h4 className="font-display text-sm font-semibold text-ink">
            {section.title}
          </h4>
          <Table>
            <TableHead>
              <TableRow>
                {section.columns.map((c) => (
                  <TableHeaderCell key={c.key}>{c.label}</TableHeaderCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {section.rows.slice(0, MAX_ROWS).map((row, i) => (
                <TableRow key={i}>
                  {section.columns.map((c) => (
                    <TableCell key={c.key}>{row[c.key] ?? '—'}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {section.rows.length > MAX_ROWS && (
            <p className="font-body text-xs text-ink-faint">
              A mostrar {MAX_ROWS} de {section.rows.length} linhas. Exporte para
              ver todas.
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
