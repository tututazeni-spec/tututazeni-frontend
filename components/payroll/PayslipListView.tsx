// components/payroll/PayslipListView.tsx
// Tabela paginada de TODOS os recibos (GET /payslips, vista admin RH).
// Mesmo molde de RunListView.tsx: filtros na toolbar (estado/período/ano),
// tabela, paginação. Acção de linha "Emitir" só em rascunhos (confirm →
// PATCH /payslips/:id/issue). "+ Novo recibo" apenas chama onCreate — o
// CreatePayslipModal é propriedade de page.tsx (Task 14).
'use client';

import { useState } from 'react';
import { keepPreviousData } from '@tanstack/react-query';
import { useApiQuery, useApiMutation } from '@/hooks/useApiQuery';
import { useDebounce } from '@/hooks/useDebounce';
import { apiClient, API_URL } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { cn } from '@/lib/cn';
import { formatPayroll as fmtKz, formatDate as fmtDate } from '@/lib/format';
import { Avatar } from '@/components/ui/Avatar';
import { fmtPeriodNumeric } from '@/components/payslips/format';
import {
  PAYSLIP_STATUS_MAP,
  type PayslipStatus,
} from '@/components/payslips/types';
import { Button, IconButton, buttonVariants } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { CalendarDays, Download, Eye, MapPin } from 'lucide-react';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import type { Paginated } from './types';
import { MoreFilters } from '@/components/ui/MoreFilters';

export interface AdminPayslipRow {
  id: number;
  receiptCode: string | null;
  period: string;
  paymentDate: string | null;
  grossSalary: number;
  netSalary: number;
  status: PayslipStatus;
  user: {
    id: number;
    fullName: string;
    employeeNumber: string | null;
    avatarUrl?: string | null;
  } | null;
}

export interface PayslipListViewProps {
  onSelect: (id: number) => void;
  onCreate: () => void;
}

const STATUS_ITEMS = [
  { value: 'all', label: 'Todos os estados' },
  { value: 'DRAFT', label: PAYSLIP_STATUS_MAP.DRAFT.label },
  { value: 'ISSUED', label: PAYSLIP_STATUS_MAP.ISSUED.label },
  { value: 'ACKNOWLEDGED', label: PAYSLIP_STATUS_MAP.ACKNOWLEDGED.label },
  { value: 'DISPUTED', label: PAYSLIP_STATUS_MAP.DISPUTED.label },
];

const YEAR_ITEMS = [
  { value: 'all', label: 'Todos os anos' },
  ...Array.from({ length: 8 }, (_, i) => {
    const y = String(new Date().getFullYear() + 1 - i);
    return { value: y, label: y };
  }),
];

const COLS =
  'grid grid-cols-[minmax(0,1fr)_72px_96px_120px_120px_100px_128px] gap-2';

export function PayslipListView({ onSelect, onCreate }: PayslipListViewProps) {
  const confirm = useConfirm();
  const notify = useToast();
  const [status, setStatus] = useState('all');
  const [period, setPeriod] = useState('');
  const [year, setYear] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  // Só o cabeçalho até o utilizador mexer num filtro.
  const [filtered, setFiltered] = useState(false);
  const debouncedSearch = useDebounce(search);

  const params: Record<string, string | number> = { page, limit: 20 };
  if (status !== 'all') params.status = status;
  if (period.trim()) params.period = period.trim();
  if (year.trim() && !period.trim()) params.year = year.trim();
  if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

  const { data, isLoading, error } = useApiQuery<Paginated<AdminPayslipRow>>(
    queryKeys.payslips.adminList(params),
    '/payslips',
    {
      params,
      staleTime: STALE_TIME.DYNAMIC,
      placeholderData: keepPreviousData,
    },
  );

  const issue = useApiMutation(
    (id: number) => apiClient.patch(`/payslips/${id}/issue`),
    {
      invalidateKeys: [
        [...queryKeys.payslips.all, 'admin-list'],
        [...queryKeys.payslips.all, 'admin-detail'],
        [...queryKeys.payslips.all, 'dashboard'],
      ],
      onSuccess: () => notify({ title: 'Recibo emitido', intent: 'success' }),
      onError: (e: Error) => notify({ title: e.message, intent: 'danger' }),
      meta: { silent: true },
    },
  );

  const handleIssue = async (r: AdminPayslipRow) => {
    const ok = await confirm({
      title: 'Emitir recibo?',
      message: 'O colaborador é notificado e passa a poder ver o recibo.',
      confirmLabel: 'Emitir',
    });
    if (ok) issue.mutate(r.id);
  };

  const rows = filtered ? (data?.data ?? []) : [];
  const totalPages = data?.meta.totalPages ?? 0;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Input
          variant="underline"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setFiltered(true);
            setPage(1);
          }}
          placeholder="Nome ou nº de colaborador"
          className="w-60"
        />
        <Select
          variant="underline"
          icon={MapPin}
          items={STATUS_ITEMS}
          value={status}
          onValueChange={(v) => {
            setStatus(v);
            setFiltered(true);
            setPage(1);
          }}
          className="w-48"
        />
        <Input
          type="month"
          variant="underline"
          value={period}
          onChange={(e) => {
            setPeriod(e.target.value);
            setFiltered(true);
            setPage(1);
          }}
          aria-label="Período (mês e ano)"
          className="w-44"
        />
        <MoreFilters values={[year]}>
          <Select
            variant="underline"
            icon={CalendarDays}
            items={YEAR_ITEMS}
            value={year || 'all'}
            onValueChange={(v) => {
              setYear(v === 'all' ? '' : v);
              setFiltered(true);
              setPage(1);
            }}
            className="w-40"
          />
        </MoreFilters>
        <Button className="ml-auto" onClick={onCreate}>
          + Novo recibo
        </Button>
      </div>

      {filtered && isLoading && (
        <Skeleton
          rows={8}
          wrapperClassName="space-y-2"
          itemClassName="h-12 rounded-card bg-surface-sunken"
        />
      )}
      {error && (
        <div className="font-body text-sm text-danger">{error.message}</div>
      )}

      {filtered && !isLoading && !error && rows.length === 0 && (
        <EmptyState
          title="Sem recibos"
          description="Nenhum recibo corresponde aos filtros."
        />
      )}

      {!error && (
        <div className="overflow-hidden rounded-[18px] border border-brand-line bg-surface shadow-[0_4px_12px_rgba(21,47,89,0.10)]">
          <div>
            <div
              className={`${COLS} bg-brand-dark px-4 py-3 font-body text-xs font-bold uppercase leading-tight tracking-wide text-white`}
            >
              <div>Colaborador</div>
              <div>Período</div>
              <div>Pagamento</div>
              <div className="text-right">Bruto</div>
              <div className="text-right">Líquido</div>
              <div>Estado</div>
              <div>Acções</div>
            </div>
            {rows.map((r) => (
              <div
                key={r.id}
                className={`${COLS} cursor-pointer items-center border-b border-brand-line px-4 py-3.5 text-ink last:border-0`}
                onClick={() => onSelect(r.id)}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar
                    name={r.user?.fullName ?? '—'}
                    url={r.user?.avatarUrl ?? undefined}
                    size="lg"
                    className="shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="truncate font-body text-sm font-semibold text-ink">
                      {r.user?.fullName ?? '—'}
                    </div>
                    <div className="truncate font-body text-xs text-ink-muted">
                      {r.user?.employeeNumber ?? '—'}
                    </div>
                  </div>
                </div>
                <div className="font-body text-sm text-ink">
                  {fmtPeriodNumeric(r.period)}
                </div>
                <div className="font-body text-sm text-ink">
                  {fmtDate(r.paymentDate)}
                </div>
                <div className="font-body text-sm text-ink text-right tabular-nums">
                  {fmtKz(r.grossSalary)}
                </div>
                <div className="font-body text-sm font-semibold text-ink text-right tabular-nums">
                  {fmtKz(r.netSalary)}
                </div>
                <div>
                  <StatusBadge
                    value={r.status}
                    map={PAYSLIP_STATUS_MAP}
                    variant="plain"
                    className="!bg-transparent !px-0 font-body !text-sm"
                  />
                </div>
                <div
                  className="flex gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <IconButton
                    icon={Eye}
                    label="Ver detalhe"
                    intent="ghost"
                    size="sm"
                    className="text-ink hover:bg-transparent"
                    onClick={() => onSelect(r.id)}
                  />
                  <a
                    href={`${API_URL}/payslips/${r.id}/pdf`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Descarregar PDF"
                    title="Descarregar PDF"
                    className={cn(
                      buttonVariants({ intent: 'ghost', size: 'sm' }),
                      'aspect-square h-9 w-9 p-0 text-ink hover:bg-transparent',
                    )}
                  >
                    <Download size={16} strokeWidth={1.75} />
                  </a>
                  {r.status === 'DRAFT' && (
                    <Button
                      size="sm"
                      intent="secondary"
                      onClick={() => handleIssue(r)}
                    >
                      Emitir
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}
