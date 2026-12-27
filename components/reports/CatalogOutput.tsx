// components/reports/CatalogOutput.tsx
// Resultado dos relatórios do catálogo (GET /reports/catalog/:key): KPIs,
// tabelas e notas. O formato é o mesmo para todos os módulos.

'use client';

import { BarChart2 } from 'lucide-react';
import { AlertCard } from '@/components/ui/AlertCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { WalletStat } from '@/components/roi-impact/WalletStat';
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
import { formatAmount } from './utils';
import type { CatalogReport } from './types';

/** Linhas mostradas no ecrã por tabela; a exportação leva todas. */
const MAX_ROWS = 100;

/**
 * Montantes salariais: desenho de carteira do payroll (WalletStat), com a
 * carteira vermelha nos descontos e no custo para a empresa.
 */
const WALLETS: Record<string, { deduction: boolean }> = {
  'Total ilíquido': { deduction: false },
  'Total líquido': { deduction: false },
  'Custo para a empresa': { deduction: true },
  'Valor total': { deduction: false },
  'Total de descontos': { deduction: true },
  'Segurança Social (INSS)': { deduction: true },
  IRT: { deduction: true },
};

// Colunas em dinheiro das tabelas salariais (chaves do backend). Só valem nos
// relatórios com carteiras: noutros, «overtime» são horas.
const MONEY_COLUMNS = new Set([
  'totalGross',
  'totalDeductions',
  'totalNet',
  'totalEmployerCost',
  'baseSalary',
  'allowances',
  'overtime',
  'bonuses',
  'totalEarnings',
  'inss',
  'irt',
  'other',
  'totalAmount',
]);

type Kpi = CatalogReport['summary'][number];

// Disposição da folha: estas carteiras sobem para a linha de Colaboradores e
// Recibos; as restantes ficam em baixo por esta ordem.
const TOP_WALLETS = ['Total líquido', 'Total ilíquido'];
const BOTTOM_WALLETS = [
  'IRT',
  'Custo para a empresa',
  'Total de descontos',
  'Segurança Social (INSS)',
  'Valor total',
];

/** Carteiras presentes no resumo, pela ordem pedida. */
const pickWallets = (summary: Kpi[], order: string[]) =>
  order.flatMap((label) => summary.filter((k) => k.label === label));

function MoneyWallet({ label, value }: Kpi) {
  const { deduction } = WALLETS[label];
  return (
    <WalletStat
      zoom
      tight
      image={
        deduction ? '/images/carteira-vermelha.png' : '/images/carteira.png'
      }
      money="bills"
      tone={deduction ? 'red' : 'blue'}
      label={label}
      value={typeof value === 'number' ? formatAmount(value) : (value ?? '—')}
    />
  );
}

function formatCell(
  key: string,
  value: string | number | null | undefined,
  payroll: boolean,
) {
  if (payroll && MONEY_COLUMNS.has(key) && typeof value === 'number')
    return formatAmount(value);
  return value ?? '—';
}

export function CatalogOutput({ report }: { report: CatalogReport }) {
  const empty = !report.summary.length && !report.sections.length;
  const topWallets = pickWallets(report.summary, TOP_WALLETS);
  const wallets = pickWallets(report.summary, BOTTOM_WALLETS);
  const payroll = topWallets.length > 0 || wallets.length > 0;
  const cards = report.summary.filter((k) => !(k.label in WALLETS));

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

      {(cards.length > 0 || topWallets.length > 0) && (
        <div className="grid grid-cols-2 items-start gap-4 md:grid-cols-4">
          {cards.map((kpi) =>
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
          {topWallets.map((kpi) => (
            <MoneyWallet key={kpi.label} {...kpi} />
          ))}
        </div>
      )}

      {wallets.length > 0 && (
        <div className="grid grid-cols-1 items-start gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {wallets.map((kpi) => (
            <MoneyWallet key={kpi.label} {...kpi} />
          ))}
        </div>
      )}

      {report.sections.map((section) => (
        <section key={section.title} className="space-y-2">
          <h4 className="font-display text-sm font-semibold text-ink">
            {section.title}
          </h4>
          {/* Tabela de leitura: sem realce nem cursor de texto. */}
          <Table className="cursor-default">
            <TableHead>
              <TableRow className="select-none hover:bg-transparent">
                {section.columns.map((c) => (
                  <TableHeaderCell key={c.key}>{c.label}</TableHeaderCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {section.rows.slice(0, MAX_ROWS).map((row, i) => (
                <TableRow key={i} className="hover:bg-transparent">
                  {section.columns.map((c) => (
                    <TableCell key={c.key}>
                      {formatCell(c.key, row[c.key], payroll)}
                    </TableCell>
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
