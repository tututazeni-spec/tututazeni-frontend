// components/payroll/OverviewView.tsx
// Visão Geral do processamento salarial (docs/payroll.md §1) —
// GET /payroll/overview?period=.
'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileCheck,
  FileClock,
  Hourglass,
  Users,
} from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { formatPayroll as fmtKz } from '@/lib/format';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { AlertCard } from '@/components/ui/AlertCard';
import { KpiCard } from '@/components/ui/KpiCard';
import { WalletStat } from '@/components/roi-impact/WalletStat';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { RUN_STATUS_MAP } from './types';
import type { PayrollOverview } from './insightTypes';

import { thisMonth } from './periodOptions';

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="mb-3 font-body text-sm font-semibold uppercase tracking-wide text-ink-label">
        {title}
      </h3>
      {/* Cartas largas: um montante de 7+ dígitos em AOA (ex.: 1 234 567 AOA) tem de caber inteiro. */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {children}
      </div>
    </section>
  );
}

export function OverviewView() {
  const [period, setPeriod] = useState(thisMonth());
  const valid = /^\d{4}-(0[1-9]|1[0-2])$/.test(period);
  const { data, isLoading, error } = useApiQuery<PayrollOverview>(
    queryKeys.payroll.section('overview', period),
    '/payroll/overview',
    { params: { period }, enabled: valid, staleTime: STALE_TIME.DYNAMIC },
  );

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Input
          type="month"
          variant="underline"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          aria-label="Período (mês e ano)"
          className="w-44"
        />
        {data?.run && (
          <div className="flex items-center gap-2 font-body text-sm text-black">
            Estado da folha:
            <StatusBadge
              value={data.run.status as keyof typeof RUN_STATUS_MAP}
              map={RUN_STATUS_MAP}
              variant="pill"
              className={
                data.run.status === 'PUBLISHED'
                  ? '!bg-success !text-sm !font-normal !text-white'
                  : '!bg-transparent !px-0 !text-sm !font-normal !text-black'
              }
            />
          </div>
        )}
      </div>

      {!valid && (
        <div className="font-body text-sm text-danger">
          Período inválido — use AAAA-MM.
        </div>
      )}
      {valid && isLoading && <Skeleton rows={6} />}
      {error && (
        <div className="font-body text-sm text-danger">{error.message}</div>
      )}

      {data && (
        <div className="space-y-8">
          {data.alerts.length > 0 && (
            <div className="space-y-1">
              {data.alerts.map((a) =>
                a.code === 'EXCEPTIONS' ? (
                  <AlertCard
                    key={a.code}
                    variant="warning"
                    compact
                    navyText
                    className="w-fit max-w-full"
                    title={a.message.replace(/\.$/, '')}
                    message="Valide-os antes de fechar a folha."
                  />
                ) : (
                  <p key={a.code} className="font-body text-sm text-[#0F1F3D]">
                    {a.message}
                  </p>
                ),
              )}
            </div>
          )}

          <Section title="Colaboradores">
            <KpiCard
              tab="runs"
              icon={Users}
              label="Total"
              value={data.employees.total}
            />
            <KpiCard
              tab="runs"
              icon={CheckCircle2}
              label="Processados"
              value={data.employees.processed}
              intent="success"
            />
            <KpiCard
              tab="runs"
              icon={Clock}
              label="Pendentes"
              value={data.employees.pending}
              intent={data.employees.pending > 0 ? 'warning' : 'primary'}
            />
          </Section>

          <Section title="Recibos e pagamentos">
            <KpiCard
              tab="payslips"
              icon={FileCheck}
              label="Recibos emitidos"
              value={data.receipts.issued}
              intent="success"
            />
            <KpiCard
              tab="payslips"
              icon={FileClock}
              label="Recibos pendentes"
              value={data.receipts.pending}
              intent="warning"
            />
            <KpiCard
              tab="payments"
              icon={Hourglass}
              label="Pagamentos pendentes"
              value={data.pendingPayments}
              intent="warning"
            />
          </Section>

          <section>
            <h3 className="mb-3 font-body text-sm font-semibold uppercase tracking-wide text-ink-label">
              Valores
            </h3>
            <div className="grid grid-cols-2 items-start gap-6 md:grid-cols-3 xl:grid-cols-5">
              <WalletStat
                zoom
                tight
                image="/images/carteira.png"
                money="bills"
                tone="blue"
                label="Salário bruto"
                value={fmtKz(data.financials.totalGross)}
              />
              <WalletStat
                zoom
                tight
                image="/images/carteira.png"
                money="stack"
                tone="green"
                label="Salário líquido"
                value={fmtKz(data.financials.totalNet)}
                sub={
                  data.monthlyVariation?.pct != null
                    ? `${data.monthlyVariation.pct > 0 ? '+' : ''}${data.monthlyVariation.pct}%`
                    : undefined
                }
              />
              <WalletStat
                zoom
                tight
                image="/images/carteira.png"
                money="coins"
                tone="green"
                label="Remunerações"
                value={fmtKz(data.financials.totalEarnings)}
              />
              <WalletStat
                zoom
                tight
                image="/images/carteira-vermelha.png"
                money="mixed"
                tone="red"
                label="Deduções"
                value={fmtKz(data.financials.totalDeductions)}
              />
              <WalletStat
                zoom
                tight
                image="/images/carteira-vermelha.png"
                money="coins"
                tone="red"
                label="INSS"
                value={fmtKz(data.financials.totalInss)}
              />
              <WalletStat
                zoom
                tight
                image="/images/carteira-vermelha.png"
                money="coins"
                tone="red"
                label="IRT"
                value={fmtKz(data.financials.totalIrt)}
              />
              <WalletStat
                zoom
                tight
                image="/images/carteira-vermelha.png"
                money="bills"
                tone="red"
                label="Encargos patronais"
                value={fmtKz(data.financials.employerCharges)}
              />
              <WalletStat
                zoom
                tight
                image="/images/carteira-vermelha.png"
                money="fan"
                tone="red"
                label="Custo total com pessoal"
                value={fmtKz(data.financials.totalPersonnelCost)}
              />
              <WalletStat
                zoom
                tight
                image="/images/carteira-vermelha.png"
                money="fan"
                tone="red"
                label="Total a pagar"
                value={fmtKz(data.financials.totalPayable)}
              />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
