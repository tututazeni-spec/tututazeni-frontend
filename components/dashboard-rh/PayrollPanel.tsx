// components/dashboard-rh/PayrollPanel.tsx
// Painel "Folha Salarial" — resumo bruto/líquido/deduções por período.
// Dados próprios (useApiQuery, parametrizado pelo mês seleccionado) +
// apresentação. Período no formato "AAAA-MM" (Payslip.period).

'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Input } from '@/components/ui/Input';
import { WalletStat } from '@/components/roi-impact/WalletStat';
import { Skeleton } from '@/components/ui/Skeleton';
import { DonutChart } from '@/components/ui/charts/DonutChart';
import type { PayrollData } from './types';

function currentPeriod(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

const money = (v?: number) =>
  new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 0 }).format(v ?? 0);

export function PayrollPanel() {
  const [period, setPeriod] = useState(currentPeriod());

  const { data, isLoading: loading } = useApiQuery<PayrollData>(
    queryKeys.dashboardRh.payroll(period),
    '/dashboard-rh/payroll',
    { params: { period }, staleTime: STALE_TIME.SEMI_STATIC },
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <label
          className="font-body text-xs font-medium text-ink-muted"
          htmlFor="payroll-period"
        >
          Período
        </label>
        <Input
          id="payroll-period"
          type="month"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="w-40"
        />
      </div>

      {loading ? (
        <Skeleton
          rows={4}
          wrapperClassName="grid grid-cols-2 md:grid-cols-4 gap-4"
          itemClassName="h-[155px] rounded-panel bg-surface-sunken"
        />
      ) : !data?.headcount ? (
        <p className="font-body text-sm text-ink-faint">
          Sem recibos processados para {period}.
        </p>
      ) : (
        <>
          {/* Carteiras com as mesmas cores do fecho da folha (ClosureView) */}
          <div className="grid grid-cols-2 items-start gap-4 md:grid-cols-4">
            <Link
              href="/payroll?tab=payslips"
              title="Ver detalhes"
              className="rounded-panel focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <WalletStat
                zoom
                tight
                image="/images/recibos-sem-texto.png"
                money="mixed"
                tone="blue"
                label="Recibos Processados"
                value={data.headcount}
              />
            </Link>
            <Link
              href="/payroll"
              title="Ver detalhes"
              className="rounded-panel focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <WalletStat
                zoom
                tight
                image="/images/carteira.png"
                money="bills"
                tone="blue"
                label="Massa Salarial Bruta"
                value={money(data.totalGross)}
              />
            </Link>
            <Link
              href="/payroll"
              title="Ver detalhes"
              className="rounded-panel focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <WalletStat
                zoom
                tight
                image="/images/carteira.png"
                money="stack"
                tone="green"
                label="Massa Salarial Líquida"
                value={money(data.totalNet)}
              />
            </Link>
            <Link
              href="/payroll"
              title="Ver detalhes"
              className="rounded-panel focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <WalletStat
                zoom
                tight
                image="/images/carteira-vermelha.png"
                money="coins"
                tone="red"
                label="Deduções Totais"
                value={money(data.totalDeductions)}
              />
            </Link>
          </div>
          {((data.totalNet ?? 0) > 0 || (data.totalDeductions ?? 0) > 0) && (
            <div className="flex flex-col items-center pt-8">
              <h4 className="mb-4 text-center font-body font-semibold text-brand-ink">
                Composição da Massa Salarial Bruta
              </h4>
              <DonutChart
                size={270}
                centerLabel="Bruto"
                valueFormat={money}
                data={[
                  { label: 'Líquido', value: data.totalNet ?? 0 },
                  { label: 'Deduções', value: data.totalDeductions ?? 0 },
                ]}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
