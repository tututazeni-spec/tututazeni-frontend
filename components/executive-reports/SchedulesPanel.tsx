// components/executive-reports/SchedulesPanel.tsx
// Separador "Relatórios Agendados" (docs/Executive_Reports.md §8): periodicidade
// semanal/mensal/trimestral/anual, destinatários, formato, hora e estado, com o
// registo de execuções. As permissões dos destinatários são revalidadas pelo
// backend no momento da entrega.

'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  CalendarClock,
  CalendarDays,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { useToast } from '@/providers/ToastProvider';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { QueryError } from '@/components/ui/QueryError';
import { RingingBell } from '@/components/ui/RingingBell';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import type {
  ExportFormat,
  ReportSchedule,
  ScheduleFrequency,
  TemplateOption,
} from './reportTypes';
import { Checkbox } from '@/components/ui/Checkbox';
import { formatDateTimeNumeric } from '@/lib/format';

const FREQUENCY_LABEL: Record<ScheduleFrequency, string> = {
  WEEKLY: 'Semanal',
  MONTHLY: 'Mensal',
  QUARTERLY: 'Trimestral',
  ANNUAL: 'Anual',
};
const FORMAT_LABEL: Record<ExportFormat, string> = {
  PDF: 'PDF',
  XLSX: 'Excel',
  CSV: 'CSV',
};
const WEEKDAYS = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];
const RUN_INTENT: Record<string, 'success' | 'warning' | 'danger' | 'neutral'> =
  {
    SUCCESS: 'success',
    PARTIAL: 'warning',
    NO_RECIPIENTS: 'warning',
    FAILED: 'danger',
    RUNNING: 'neutral',
  };
const RUN_LABEL: Record<string, string> = {
  SUCCESS: 'Entregue',
  PARTIAL: 'Entrega parcial',
  NO_RECIPIENTS: 'Sem destinatários elegíveis',
  FAILED: 'Falhou',
  RUNNING: 'A executar',
};

const LABEL_CLS = 'mb-1 block font-body text-sm font-bold text-ink-label';
const FIELD_CLS = 'h-8 min-h-8 w-full border-brand-muted/30 py-0';

interface NamedOption {
  id: number;
  name: string;
}

interface UserOption {
  id: number;
  fullName: string;
  role?: { name?: string } | string | null;
}

const ALL = 'ALL';
const ELIGIBLE = ['ADMIN', 'RH', 'DIRECTOR'];
function roleName(u: UserOption): string | null {
  if (!u.role) return null;
  return typeof u.role === 'string' ? u.role : (u.role.name ?? null);
}

function when(iso: string | null) {
  return iso ? formatDateTimeNumeric(iso) : '—';
}

function ScheduleForm({ onDone }: { onDone: () => void }) {
  const notify = useToast();
  const [name, setName] = useState('');
  const [templateCode, setTemplateCode] = useState('EXEC_MONTHLY');
  const [frequency, setFrequency] = useState<ScheduleFrequency>('MONTHLY');
  const [hour, setHour] = useState(8);
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [dayOfMonth, setDayOfMonth] = useState(1);
  const [format, setFormat] = useState<ExportFormat>('PDF');
  const [recipients, setRecipients] = useState<number[]>([]);
  const [departmentId, setDepartmentId] = useState(ALL);
  const [unitId, setUnitId] = useState(ALL);

  const templatesQ = useApiQuery<TemplateOption[]>(
    queryKeys.executiveReports.reportTemplates(),
    '/executive-reports/report-templates',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const deptParams = { limit: 200 };
  const deptsQ = useApiQuery<{ data: NamedOption[] }>(
    queryKeys.departments.list(deptParams),
    '/departments',
    { params: deptParams, staleTime: STALE_TIME.SEMI_STATIC },
  );
  const unitsQ = useApiQuery<NamedOption[]>(
    queryKeys.departments.units(),
    '/units',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  // Os filtros só afinam a lista mostrada: quem já foi selecionado mantém-se.
  const userParams = {
    limit: 200,
    ...(departmentId !== ALL && { departmentId: Number(departmentId) }),
    ...(unitId !== ALL && { unitId: Number(unitId) }),
  };
  const usersQ = useApiQuery<{ data: UserOption[] }>(
    ['executive-reports', 'recipients-picker', departmentId, unitId],
    '/users',
    { params: userParams, staleTime: STALE_TIME.SEMI_STATIC },
  );
  const users = (usersQ.data?.data ?? []).filter((u) => {
    const r = roleName(u);
    return r === null || ELIGIBLE.includes(r);
  });

  const create = useApiMutation(
    (_: void) =>
      apiClient.post('/executive-reports/schedules', {
        name: name.trim(),
        ...(templateCode.startsWith('CUSTOM:')
          ? { templateId: Number(templateCode.split(':')[1]) }
          : { templateCode }),
        frequency,
        hour,
        ...(frequency === 'WEEKLY' ? { dayOfWeek } : { dayOfMonth }),
        format,
        recipientIds: recipients,
      }),
    {
      invalidateKeys: [queryKeys.executiveReports.schedules()],
      onSuccess: () => {
        notify({ title: 'Agendamento criado', intent: 'success' });
        onDone();
      },
      onError: (e) => notify({ title: e.message, intent: 'danger' }),
    },
  );

  const toggleRecipient = (id: number) =>
    setRecipients((cur) =>
      cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id],
    );

  const submit = () => {
    if (name.trim().length < 3)
      return notify({
        title: 'Indique um nome com pelo menos 3 caracteres',
        intent: 'danger',
      });
    if (recipients.length === 0)
      return notify({
        title: 'Selecione pelo menos um destinatário',
        intent: 'danger',
      });
    create.mutate();
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex h-[60px] items-center bg-brand-dark px-[30px]">
        <h2 className="font-display text-[22px] font-bold text-white">
          Relatórios agendados
        </h2>
      </div>

      <div className="px-[26px] pb-4 pt-5">
        <div className="grid gap-x-7 gap-y-[18px] md:grid-cols-[358fr_323fr_294fr]">
          <div>
            <label htmlFor="sc-name" className={LABEL_CLS}>
              Nome
            </label>
            <Input
              id="sc-name"
              className={FIELD_CLS}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ex.: Relatório mensal à Direcção"
            />
          </div>
          <div>
            <label htmlFor="sc-template" className={LABEL_CLS}>
              Modelo
            </label>
            <Select
              id="sc-template"
              className={FIELD_CLS}

              value={templateCode}
              onValueChange={setTemplateCode}
              items={(templatesQ.data ?? []).map((t) => ({
                value: t.code,
                label: t.name,
              }))}
            />
          </div>
          <div>
            <label htmlFor="sc-format" className={LABEL_CLS}>
              Formato
            </label>
            <Select
              id="sc-format"
              className={FIELD_CLS}

              value={format}
              onValueChange={(v) => setFormat(v as ExportFormat)}
              items={[
                { value: 'PDF', label: 'PDF' },
                { value: 'XLSX', label: 'Excel' },
                { value: 'CSV', label: 'CSV' },
              ]}
            />
          </div>
          <div>
            <label htmlFor="sc-freq" className={LABEL_CLS}>
              Periodicidade
            </label>
            <Select
              id="sc-freq"
              className={FIELD_CLS}

              value={frequency}
              onValueChange={(v) => setFrequency(v as ScheduleFrequency)}
              items={Object.entries(FREQUENCY_LABEL).map(([value, label]) => ({
                value,
                label,
              }))}
            />
          </div>
          {frequency === 'WEEKLY' ? (
            <div>
              <label htmlFor="sc-dow" className={LABEL_CLS}>
                Dia da semana
              </label>
              <Select
                id="sc-dow"
                className={FIELD_CLS}

                value={String(dayOfWeek)}
                onValueChange={(v) => setDayOfWeek(Number(v))}
                items={WEEKDAYS.map((label, i) => ({
                  value: String(i),
                  label,
                }))}
              />
            </div>
          ) : (
            <div>
              <label htmlFor="sc-dom" className={LABEL_CLS}>
                Dia do mês (1-28)
              </label>
              <Input
                id="sc-dom"
                className={FIELD_CLS}
                type="number"
                min={1}
                max={28}
                value={dayOfMonth}
                onChange={(e) =>
                  setDayOfMonth(
                    Math.min(28, Math.max(1, Number(e.target.value))),
                  )
                }
              />
            </div>
          )}
          <div>
            <label htmlFor="sc-hour" className={LABEL_CLS}>
              Hora de execução
            </label>
            <Input
              id="sc-hour"
              className={FIELD_CLS}
              type="number"
              min={0}
              max={23}
              value={hour}
              onChange={(e) =>
                setHour(Math.min(23, Math.max(0, Number(e.target.value))))
              }
            />
          </div>
          <div>
            <label htmlFor="sc-dept" className={LABEL_CLS}>
              Departamento
            </label>
            <Select
              id="sc-dept"
              className={FIELD_CLS}
              value={departmentId}
              onValueChange={setDepartmentId}
              items={[
                { value: ALL, label: 'Todos os departamentos' },
                ...(deptsQ.data?.data ?? []).map((o) => ({
                  value: String(o.id),
                  label: o.name,
                })),
              ]}
            />
          </div>
          <div>
            <label htmlFor="sc-unit" className={LABEL_CLS}>
              Unidade
            </label>
            <Select
              id="sc-unit"
              className={FIELD_CLS}
              value={unitId}
              onValueChange={setUnitId}
              items={[
                { value: ALL, label: 'Todas as unidades' },
                ...(unitsQ.data ?? []).map((o) => ({
                  value: String(o.id),
                  label: o.name,
                })),
              ]}
            />
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-2 font-body text-sm font-bold text-ink-label">
            Destinatários ({recipients.length} selecionados)
          </div>
          <div className="scroll-navy grid max-h-52 content-start gap-x-7 overflow-y-auto px-1 md:grid-cols-[559fr_473fr]">
            {users.map((u) => (
              <label
                key={u.id}
                className="flex h-5 items-center gap-3 font-body text-sm text-ink-label"
              >
                <Checkbox
                  checked={recipients.includes(u.id)}
                  onChange={() => toggleRecipient(u.id)}
                />
                {u.fullName}
                {roleName(u) && (
                  <span className="-ml-1.5 text-[11px] text-ink-muted">
                    {roleName(u)}
                  </span>
                )}
              </label>
            ))}
            {users.length === 0 && (
              <span className="font-body text-xs text-ink-muted">
                {usersQ.isLoading
                  ? 'A carregar…'
                  : 'Sem utilizadores elegíveis.'}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brand-line bg-brand-soft py-2 pl-[22px] pr-5">
        <p className="flex items-center gap-2 font-body text-xs text-ink-label">
          <RingingBell className="text-info" />
          As permissões de cada destinatário são validadas de novo no momento da
          entrega.
        </p>
        <div className="ml-auto flex gap-3">
          <Button
            intent="secondary"
            size="md"
            className="h-[34px] min-w-[98px] border-brand-muted/30 font-bold"
            onClick={onDone}
          >
            Cancelar
          </Button>
          <Button
            size="md"
            loading={create.isPending}
            className="h-[34px] min-w-[145px] font-bold"
            onClick={submit}
          >
            Criar agendamento
          </Button>
        </div>
      </div>
    </Card>
  );
}

export function SchedulesPanel() {
  const notify = useToast();
  const [creating, setCreating] = useState(false);
  const q = useApiQuery<ReportSchedule[]>(
    queryKeys.executiveReports.schedules(),
    '/executive-reports/schedules',
    { staleTime: STALE_TIME.DYNAMIC },
  );
  const templatesQ = useApiQuery<TemplateOption[]>(
    queryKeys.executiveReports.reportTemplates(),
    '/executive-reports/report-templates',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const templateName = (s: ReportSchedule) => {
    const code = s.templateCode ?? `CUSTOM:${s.templateId}`;
    const found = templatesQ.data?.find((t) => t.code === code);
    return found?.name ?? (s.templateId ? 'Modelo personalizado' : 'Modelo');
  };
  const onError = (e: Error) => notify({ title: e.message, intent: 'danger' });
  const invalidate = [queryKeys.executiveReports.schedules()];

  const toggle = useApiMutation(
    (s: ReportSchedule) =>
      apiClient.patch(`/executive-reports/schedules/${s.id}`, {
        active: !s.active,
      }),
    {
      invalidateKeys: invalidate,
      onError,
      optimistic: {
        key: queryKeys.executiveReports.schedules(),
        update: (prev: ReportSchedule[] | undefined, s) =>
          prev?.map((x) => (x.id === s.id ? { ...x, active: !s.active } : x)),
      },
    },
  );
  const runNow = useApiMutation(
    (id: number) => apiClient.post(`/executive-reports/schedules/${id}/run`),
    {
      invalidateKeys: [queryKeys.executiveReports.all],
      onSuccess: () =>
        notify({ title: 'Execução concluída', intent: 'success' }),
      onError,
    },
  );
  const remove = useApiMutation(
    (id: number) => apiClient.delete(`/executive-reports/schedules/${id}`),
    { invalidateKeys: invalidate, onError },
  );

  if (q.isLoading)
    return (
      <Skeleton
        rows={3}
        wrapperClassName="space-y-4"
        itemClassName="h-28 rounded-card bg-surface-sunken"
      />
    );
  if (q.error)
    return <QueryError error={q.error} onRetry={() => q.refetch()} />;

  const schedules = q.data ?? [];

  return (
    <div className="space-y-4">
      {creating ? (
        <ScheduleForm onDone={() => setCreating(false)} />
      ) : (
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-ink">
            Relatórios agendados
          </h2>
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus size={14} strokeWidth={1.75} />
            Novo agendamento
          </Button>
        </div>
      )}

      {schedules.length === 0 && !creating && (
        <EmptyState
          icon={CalendarClock}
          title="Sem relatórios agendados"
          description="Crie um agendamento para receber relatórios recorrentes automaticamente."
        />
      )}

      {schedules.map((s) => {
        const last = s.runs[0];
        return (
          <Card
            key={s.id}
            className="relative flex min-h-[112px] flex-wrap items-center gap-3 overflow-hidden rounded-panel border-brand-line bg-gradient-to-r from-surface to-brand-soft py-3 pr-4 pl-4 sm:pl-44"
          >
            <div
              aria-hidden
              className="absolute inset-y-0 left-0 hidden w-40 sm:block"
            >
              <Image
                src="/images/agendamento-ilustracao.png"
                alt=""
                fill
                sizes="160px"
                className="object-cover object-left"
              />
            </div>
            <Badge
              solid
              intent={s.active ? 'success' : 'neutral'}
              className="absolute right-4 top-3 text-white"
            >
              {s.active ? 'Activo' : 'Pausado'}
            </Badge>

            <div className="min-w-0 flex-1 border-l border-brand-muted pl-5">
              <div className="flex flex-wrap items-center gap-3 pr-24">
                <span className="font-display text-lg font-bold leading-tight text-brand-ink">
                  {s.name}
                </span>
              </div>
              <p className="mt-1 font-body text-sm text-brand-ink">
                {FREQUENCY_LABEL[s.frequency]} às {s.hour}h - {templateName(s)}{' '}
                - {FORMAT_LABEL[s.format] ?? s.format} - {s.recipientIds.length}{' '}
                destinatário(s)
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-body text-xs text-brand-ink">
                <span className="flex items-center gap-1.5">
                  <CalendarDays size={15} strokeWidth={2} aria-hidden />
                  Próxima execução: {when(s.nextRunAt)}
                </span>
                <span aria-hidden className="h-4 w-px bg-brand-muted" />
                <span className="flex items-center gap-1.5">
                  <RefreshCw size={15} strokeWidth={2} aria-hidden />
                  Última: {when(s.lastRunAt)}
                </span>
                {last && (
                  <Badge
                    solid
                    intent={RUN_INTENT[last.status] ?? 'neutral'}
                    className="text-white"
                  >
                    {RUN_LABEL[last.status] ?? 'Estado desconhecido'}
                  </Badge>
                )}
                {last && last.rejected.length > 0 && (
                  <span className="text-warning-ink">
                    {last.rejected.length} destinatário(s) sem permissão actual
                  </span>
                )}
                {last?.errorMessage && (
                  <span className="text-danger-ink">
                    Não foi possível concluir a execução.
                  </span>
                )}
              </div>
            </div>

            <div className="relative ml-auto flex gap-3 self-end">
              <Button
                size="sm"
                className="h-9 rounded-pill px-4"
                loading={runNow.isPending && runNow.variables === s.id}
                disabled={runNow.isPending}
                onClick={() => runNow.mutate(s.id)}
              >
                <Play size={14} fill="currentColor" aria-hidden />
                Executar agora
              </Button>
              <Button
                intent="ghost"
                size="sm"
                className="h-9 rounded-pill border border-brand-line bg-brand-soft px-4 text-brand-ink"
                onClick={() => toggle.mutate(s)}
              >
                {s.active ? (
                  <Pause size={14} fill="currentColor" aria-hidden />
                ) : (
                  <Play size={14} fill="currentColor" aria-hidden />
                )}
                {s.active ? 'Pausar' : 'Reactivar'}
              </Button>
              <Button
                intent="ghost"
                size="sm"
                className="h-9 w-9 rounded-pill border border-brand-line bg-brand-soft p-0 text-brand-ink"
                aria-label={`Eliminar ${s.name}`}
                onClick={() => remove.mutate(s.id)}
              >
                <Trash2 size={15} strokeWidth={2} />
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
