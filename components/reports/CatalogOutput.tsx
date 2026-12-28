// components/reports/CatalogOutput.tsx
// Resultado dos relatórios do catálogo (GET /reports/catalog/:key): KPIs,
// tabelas e notas. O formato é o mesmo para todos os módulos.

'use client';

import { BarChart2 } from 'lucide-react';
import { AlertCard } from '@/components/ui/AlertCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { WalletStat } from '@/components/roi-impact/WalletStat';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import { DonutStatCard } from '@/components/ui/charts/DonutStatCard';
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
import { formatAmount } from '@/lib/format';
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
  'Indicadores reativos — Custo': { deduction: true },
  'Orçamento total previsto': { deduction: false },
  'Orçamento total realizado': { deduction: true },
  'Principais indicadores — Benefício total': { deduction: false },
  'Principais indicadores — Custo total': { deduction: true },
  'Principais indicadores — Custo por formando': { deduction: true },
  'Principais indicadores — Custo por hora': { deduction: true },
  'Custos — Total': { deduction: true },
  'Custos — Custo por participante': { deduction: true },
  'Custos — Custo por hora': { deduction: true },
  'Custos — Orçamento previsto': { deduction: false },
  'Custos — Orçamento': { deduction: false },
  'Custos — Custo real': { deduction: true },
};

/** Carteiras que não tornam o relatório salarial. */
const NON_PAYROLL_WALLETS = new Set([
  'Indicadores reativos — Custo',
  'Orçamento total previsto',
  'Orçamento total realizado',
  'Principais indicadores — Benefício total',
  'Principais indicadores — Custo total',
  'Principais indicadores — Custo por formando',
  'Principais indicadores — Custo por hora',
  'Custos — Total',
  'Custos — Custo por participante',
  'Custos — Custo por hora',
  'Custos — Orçamento previsto',
  'Custos — Orçamento',
  'Custos — Custo real',
]);

/** Colunas de orçamento e ROI: são dinheiro em qualquer relatório. */
const BUDGET_COLUMNS = new Set([
  'plannedBudget',
  'realizedBudget',
  'variance',
  'computedBenefit',
  'computedCost',
  'totalBenefit',
  'totalCost',
  'budget',
  'actualCost',
  'cost',
]);

/** Indicadores em dinheiro que não usam carteira. */
const MONEY_CARDS = new Set(['Custo por contratação', 'Custo total']);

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

/** O semáforo do ROI chega como bola de cor: mostrar em palavras. */
const ROI_STATUS: Record<
  string,
  { value: string; sub: string; tone: 'green' | 'orange' | 'red' }
> = {
  '🟢': {
    value: 'Lucro elevado',
    sub: 'O benefício é pelo menos o dobro do custo',
    tone: 'green',
  },
  '🟡': {
    value: 'Lucro moderado',
    sub: 'O benefício cobre o custo, mas não chega ao dobro',
    tone: 'orange',
  },
  '🔴': {
    value: 'Prejuízo',
    sub: 'O benefício é menor do que o custo',
    tone: 'red',
  },
};

const STATUS_LABEL = 'Principais indicadores — Estado';
const SUMMARY_LABEL = 'Principais indicadores — Síntese';
const ALERT_BY_TONE = {
  green: 'success',
  orange: 'warning',
  red: 'danger',
  info: 'info',
} as const;

/** Percentagens do planeamento desenhadas em rosca. */
const DONUTS = new Set(['Taxa de ocupação', 'Rotatividade (12 meses)']);

/** «12,5 %» → 12.5; «—» → null (sem dados). */
function toPercent(value: Kpi['value']) {
  if (value == null) return null;
  const n = Number(String(value).replace('%', '').replace(',', '.').trim());
  return Number.isNaN(n) ? null : n;
}

// Disposição da folha: estas carteiras sobem para a linha de Colaboradores e
// Recibos; as restantes ficam em baixo por esta ordem.
const TOP_WALLETS = [
  'Total líquido',
  'Total ilíquido',
  'Indicadores reativos — Custo',
  'Orçamento total previsto',
  'Orçamento total realizado',
];
// Os montantes de ROI e de custos ocupam uma linha própria, de ponta a ponta.
const ROW_WALLETS = [
  'Principais indicadores — Benefício total',
  'Principais indicadores — Custo total',
  'Principais indicadores — Custo por formando',
  'Principais indicadores — Custo por hora',
  'Custos — Total',
  'Custos — Custo por participante',
  'Custos — Custo por hora',
  'Custos — Orçamento previsto',
  'Custos — Orçamento',
  'Custos — Custo real',
];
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

/** O custo dos acidentes chega como texto («1234.00»). */
function toAmount(value: Kpi['value']) {
  if (value == null) return '—';
  const n = Number(value);
  return Number.isNaN(n) ? value : formatAmount(n);
}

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
      value={toAmount(value)}
    />
  );
}

function formatCell(
  key: string,
  value: string | number | null | undefined,
  payroll: boolean,
) {
  const money = BUDGET_COLUMNS.has(key) || (payroll && MONEY_COLUMNS.has(key));
  if (money && typeof value === 'number') return formatAmount(value);
  return value ?? '—';
}

export function CatalogOutput({ report }: { report: CatalogReport }) {
  const empty = !report.summary.length && !report.sections.length;
  const topWallets = pickWallets(report.summary, TOP_WALLETS);
  const wallets = pickWallets(report.summary, BOTTOM_WALLETS);
  const rowWallets = pickWallets(report.summary, ROW_WALLETS);
  const payroll = [...topWallets, ...rowWallets, ...wallets].some(
    (k) => !NON_PAYROLL_WALLETS.has(k.label),
  );
  const cards = report.summary.filter(
    (k) => !(k.label in WALLETS) && k.label !== SUMMARY_LABEL,
  );
  // A síntese é uma frase: vai num aviso a toda a largura, não num cartão.
  const narrative = report.summary.find((k) => k.label === SUMMARY_LABEL);
  const status = report.summary.find((k) => k.label === STATUS_LABEL);
  const variant =
    ALERT_BY_TONE[ROI_STATUS[String(status?.value)]?.tone ?? 'info'];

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

      {narrative?.value != null && (
        <AlertCard
          variant={variant}
          title="Resumo do investimento"
          message={String(narrative.value)}
        />
      )}

      {empty && (
        <EmptyState
          icon={BarChart2}
          title="Sem dados para o período seleccionado"
        />
      )}

      {(cards.length > 0 || topWallets.length > 0) && (
        <div className="grid grid-cols-2 items-start gap-4 md:grid-cols-4">
          {cards.map((kpi) =>
            kpi.label === STATUS_LABEL && ROI_STATUS[String(kpi.value)] ? (
              <NavyStatCard
                key={kpi.label}
                {...kpiStyle(kpi.label)}
                {...ROI_STATUS[String(kpi.value)]}
                label="Resultado do investimento"
              />
            ) : DONUTS.has(kpi.label) ? (
              <DonutStatCard
                key={kpi.label}
                label={kpi.label}
                value={toPercent(kpi.value)}
              />
            ) : kpi.label.includes('%') && typeof kpi.value !== 'string' ? (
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
                value={
                  MONEY_CARDS.has(kpi.label)
                    ? toAmount(kpi.value)
                    : (kpi.value ?? '—')
                }
              />
            ),
          )}
          {topWallets.map((kpi) => (
            <MoneyWallet key={kpi.label} {...kpi} />
          ))}
        </div>
      )}

      {rowWallets.length > 0 && (
        <div className="grid grid-cols-2 items-end gap-4 md:grid-cols-4">
          {rowWallets.map((kpi) => (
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
          {/* Tabela de leitura: sem realce nem cursor de texto. Com duas
              colunas, largura fixa a meio: a 2.ª fica alinhada entre tabelas. */}
          <Table
            className={
              section.columns.length === 2
                ? 'table-fixed cursor-default'
                : 'cursor-default'
            }
          >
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
