// components/events/ParticipantsTab.tsx
// Separador "Participantes" (docs/events.md ponto 4) — gestão das inscrições
// de UM evento seleccionado (a listagem do spec não traz "Evento" como
// coluna própria, ao contrário de Programação/Comunicação/Check-in/
// Avaliação — por isso o contexto é escolhido primeiro, não misturado entre
// eventos). Distinto do separador "Participantes" do DetailView (leitura
// simples, sem filtros/acções) por trazer filtro por departamento/unidade/
// estado/nome, aprovar/rejeitar/cancelar, adicionar/importar em massa
// (POST /events/:id/participants) e exportação CSV
// (GET /events/:id/participants/export, mesmo padrão âncora de
// components/trainings/manage/ParticipantsTab.tsx).

'use client';

import { PdfFromCsvButton } from '@/components/ui/PdfFromCsvButton';
import { useMemo, useState } from 'react';
import { keepPreviousData } from '@tanstack/react-query';
import {
  Building2,
  Download,
  Landmark,
  MapPin,
  MoreVertical,
  Plus,
  Users,
} from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { useDebounce } from '@/hooks/useDebounce';
import { useDirectoryUsers } from '@/components/enrollments/enrollData';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { formatDate, formatTime } from '@/lib/format';
import { Avatar } from '@/components/ui/Avatar';
import { Button, buttonVariants, IconButton } from '@/components/ui/Button';
import { Combobox } from '@/components/ui/Combobox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { QueryError } from '@/components/ui/QueryError';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { cn } from '@/lib/cn';
import { proximityLevel, relativeLabel } from './proximity';
import { PARTICIPANT_STATUS } from './constants';
import {
  useDepartmentOptions,
  useEventPickerOptions,
  useUnitOptions,
} from './eventFormData';
import type {
  AddParticipantsResult,
  Event,
  EventParticipantRow,
  ParticipantStatus,
} from './types';
import { Checkbox } from '@/components/ui/Checkbox';
import { MoreFilters } from '@/components/ui/MoreFilters';

interface Paginated<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

// Banners de estado desta aba: fundo na cor do estado, letra branca.
const PARTICIPANT_STATUS_SOLID: typeof PARTICIPANT_STATUS = {
  PENDING: { label: 'Pendente', cls: 'bg-warning text-white' },
  CONFIRMED: { label: 'Confirmado ✓', cls: 'bg-success text-white' },
  WAITLIST: { label: 'Lista de espera', cls: 'bg-info text-white' },
  PRESENT: { label: 'Presente', cls: 'bg-success text-white' },
  ABSENT: { label: 'Ausente', cls: 'bg-danger text-white' },
  CANCELLED: { label: 'Cancelado', cls: 'bg-ink-faint text-white' },
  NO_SHOW: { label: 'Não apareceu', cls: 'bg-danger text-white' },
  REJECTED: { label: 'Rejeitado', cls: 'bg-danger text-white' },
};

const STATUS_ITEMS = [
  { value: 'ALL', label: 'Todos os estados' },
  ...Object.entries(PARTICIPANT_STATUS).map(([value, cfg]) => ({
    value,
    label: cfg.label,
  })),
];

export function ParticipantsTab() {
  const notify = useToast();
  const confirm = useConfirm();

  const [eventId, setEventId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const [filters, setFilters] = useState({
    status: 'ALL',
    departmentId: 'ALL',
    unitId: 'ALL',
    page: 1,
  });
  const [showAdd, setShowAdd] = useState(false);

  const { options: departmentOptions } = useDepartmentOptions();
  const { options: unitOptions } = useUnitOptions();
  const eventOptions = useEventPickerOptions('participants');

  function updateFilters(patch: Partial<Omit<typeof filters, 'page'>>) {
    setFilters((f) => ({ ...f, ...patch, page: 1 }));
  }

  const params = {
    page: filters.page,
    limit: 20,
    search: debouncedSearch || undefined,
    status: filters.status === 'ALL' ? undefined : filters.status,
    departmentId:
      filters.departmentId === 'ALL' ? undefined : filters.departmentId,
    unitId: filters.unitId === 'ALL' ? undefined : filters.unitId,
  };

  const { data: event } = useApiQuery<Event>(
    queryKeys.events.detail(eventId ?? 0),
    `/events/${eventId}`,
    { enabled: !!eventId, staleTime: STALE_TIME.DYNAMIC },
  );
  const level = event ? proximityLevel(event.startAt) : null;

  const { data, isLoading, error, refetch } = useApiQuery<
    Paginated<EventParticipantRow>
  >(
    queryKeys.events.participants(eventId ?? 0, params),
    `/events/${eventId}/participants`,
    {
      params,
      enabled: !!eventId,
      staleTime: STALE_TIME.DYNAMIC,
      placeholderData: keepPreviousData,
    },
  );

  const invalidate = () => refetch();
  const onErr = (e: Error) => notify({ title: e.message, intent: 'danger' });

  const approveMutation = useApiMutation<unknown, number>(
    (userId) =>
      apiClient.patch(`/events/${eventId}/participants/${userId}/approve`, {}),
    {
      onSuccess: () => {
        invalidate();
        notify({ title: 'Inscrição aprovada', intent: 'success' });
      },
      onError: onErr,
    },
  );
  const rejectMutation = useApiMutation<unknown, number>(
    (userId) =>
      apiClient.patch(`/events/${eventId}/participants/${userId}/reject`, {}),
    {
      onSuccess: () => {
        invalidate();
        notify({ title: 'Inscrição rejeitada', intent: 'success' });
      },
      onError: onErr,
    },
  );
  const cancelMutation = useApiMutation<unknown, number>(
    (userId) =>
      apiClient.patch(`/events/${eventId}/participants/${userId}/cancel`, {}),
    {
      onSuccess: () => {
        invalidate();
        notify({ title: 'Inscrição cancelada', intent: 'success' });
      },
      onError: onErr,
    },
  );

  async function handleCancel(userId: number, name: string) {
    if (
      await confirm({
        title: `Cancelar inscrição de ${name}?`,
        message:
          'Se houver lista de espera, o próximo é promovido automaticamente.',
        confirmLabel: 'Cancelar inscrição',
        destructive: true,
      })
    )
      cancelMutation.mutate(userId);
  }

  if (!eventId) {
    return (
      <div className="space-y-4">
        <Combobox
          items={eventOptions}
          value={undefined}
          onValueChange={(v) => setEventId(Number(v))}
          placeholder="Selecionar evento"
          searchPlaceholder="Pesquisar evento…"
          emptyText="Nenhum evento encontrado"
          className="max-w-lg"
        />
        <EmptyState
          title="Escolhe um evento"
          description="Selecciona um evento acima para gerir as suas inscrições."
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Combobox
          items={eventOptions}
          value={String(eventId)}
          onValueChange={(v) => {
            setEventId(Number(v));
            setFilters((f) => ({ ...f, page: 1 }));
          }}
          placeholder="Selecionar evento"
          searchPlaceholder="Pesquisar evento…"
          emptyText="Nenhum evento encontrado"
          className="max-w-sm"
        />
        <div className="flex gap-2">
          <Button size="sm" onClick={() => setShowAdd(true)}>
            <Plus size={14} strokeWidth={1.75} />
            Adicionar/importar
          </Button>
          <a
            href={`/api/events/${eventId}/participants/export`}
            className={buttonVariants({ intent: 'ghost', size: 'sm' })}
          >
            <Download size={14} strokeWidth={1.75} />
            Exportar
          </a>
          <PdfFromCsvButton
            path={`/events/${eventId}/participants/export`}
            title="Participantes do evento"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <Input
          variant="underline"
          placeholder="Pesquisar por nome…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-56"
        />
        <Select
          variant="underline"
          icon={MapPin}
          items={STATUS_ITEMS}
          value={filters.status}
          onValueChange={(v) => updateFilters({ status: v })}
        />
        <Select
          variant="underline"
          icon={Building2}
          items={[
            { value: 'ALL', label: 'Todos os departamentos' },
            ...departmentOptions,
          ]}
          value={filters.departmentId}
          onValueChange={(v) => updateFilters({ departmentId: v })}
        />
        <MoreFilters values={[filters.unitId]}>
          <Select
            variant="underline"
            icon={Landmark}
            items={[
              { value: 'ALL', label: 'Todas as unidades' },
              ...unitOptions,
            ]}
            value={filters.unitId}
            onValueChange={(v) => updateFilters({ unitId: v })}
          />
        </MoreFilters>
        <span className="ml-auto font-body text-sm text-ink-faint">
          {data?.meta.total ?? 0} inscrições
        </span>
      </div>

      {error ? (
        <QueryError error={error} onRetry={() => refetch()} />
      ) : isLoading ? (
        <Skeleton rows={5} />
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          title="Sem participantes"
          description="Nenhuma inscrição corresponde aos filtros."
        />
      ) : (
        <div className="overflow-hidden rounded-[24px] border border-brand-line bg-surface shadow-[0_8px_24px_rgba(21,47,89,0.10)]">
          {data.data.map((p) => {
            const isApproving =
              approveMutation.isPending &&
              approveMutation.variables === p.userId;
            const isRejecting =
              rejectMutation.isPending && rejectMutation.variables === p.userId;
            const isCancelling =
              cancelMutation.isPending && cancelMutation.variables === p.userId;
            const canApprove =
              p.status === 'PENDING' || p.status === 'WAITLIST';
            const canReject = p.status === 'PENDING';
            const canCancel = !(
              ['CANCELLED', 'REJECTED', 'NO_SHOW'] as ParticipantStatus[]
            ).includes(p.status);

            return (
              <div
                key={p.id}
                className="relative flex w-full flex-wrap items-center gap-3 border-b border-brand-line bg-surface px-5 py-3 last:border-0"
              >
                <Avatar
                  name={p.user.fullName}
                  url={p.user.avatarUrl ?? undefined}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-body text-sm font-semibold text-brand">
                    {p.user.fullName}
                  </div>
                  <div className="truncate font-body text-xs text-brand-muted">
                    {p.user.position?.name ?? '—'}
                    {p.user.department && ` · ${p.user.department.name}`}
                    {p.user.unit && ` · ${p.user.unit.name}`}
                  </div>
                </div>

                <div className="hidden w-32 shrink-0 font-body text-xs text-brand-muted sm:block">
                  Inscrito {formatDate(p.registeredAt)}
                </div>
                <div className="hidden w-32 shrink-0 font-body text-xs text-brand-muted md:block">
                  {p.confirmedAt
                    ? `Confirmado ${formatDate(p.confirmedAt)}`
                    : '—'}
                </div>
                <div className="hidden w-32 shrink-0 font-body text-xs text-brand-muted lg:block">
                  {p.checkedInAt ? formatTime(p.checkedInAt) : '—'}
                  {p.checkedOutAt ? ` → ${formatTime(p.checkedOutAt)}` : ''}
                </div>
                <div className="hidden shrink-0 gap-1 xl:flex">
                  {p.hasCertificate && (
                    <span className="rounded bg-success px-1.5 py-0.5 font-body text-micro text-white">
                      Certificado
                    </span>
                  )}
                  {p.hasEvaluation && (
                    <span className="rounded bg-info px-1.5 py-0.5 font-body text-micro text-white">
                      Avaliado
                    </span>
                  )}
                </div>

                {level && event && (
                  <span
                    className={cn(
                      'inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 font-body text-xs font-semibold',
                      level.cls,
                    )}
                  >
                    {relativeLabel(event.startAt)}
                  </span>
                )}
                <StatusBadge
                  value={p.status}
                  map={PARTICIPANT_STATUS_SOLID}
                  variant="pill"
                  className="px-2.5 font-semibold"
                />

                {(canApprove || canReject || canCancel) && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <IconButton
                        icon={MoreVertical}
                        label="Acções da inscrição"
                        intent="ghost"
                        size="compact"
                        className="shrink-0"
                        type="button"
                      />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {canApprove && (
                        <DropdownMenuItem
                          disabled={isApproving}
                          onSelect={() => approveMutation.mutate(p.userId)}
                        >
                          {isApproving
                            ? 'A aprovar…'
                            : p.status === 'WAITLIST'
                              ? 'Confirmar'
                              : 'Aprovar'}
                        </DropdownMenuItem>
                      )}
                      {canReject && (
                        <DropdownMenuItem
                          disabled={isRejecting}
                          onSelect={() => rejectMutation.mutate(p.userId)}
                        >
                          {isRejecting ? 'A rejeitar…' : 'Rejeitar'}
                        </DropdownMenuItem>
                      )}
                      {canCancel && (
                        <DropdownMenuItem
                          disabled={isCancelling}
                          onSelect={() =>
                            handleCancel(p.userId, p.user.fullName)
                          }
                        >
                          {isCancelling ? 'A cancelar…' : 'Cancelar inscrição'}
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            );
          })}
        </div>
      )}

      {data && data.meta.totalPages > 1 && (
        <Pagination
          page={data.meta.page}
          totalPages={data.meta.totalPages}
          onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
        />
      )}

      {showAdd && (
        <AddParticipantsModal
          eventId={eventId}
          onClose={() => setShowAdd(false)}
          onDone={invalidate}
        />
      )}
    </div>
  );
}

// ─── Modal "Adicionar/importar participantes" ──────────────────────────────
// Cobre as duas acções do spec ("Adicionar participante" e "Importar
// participantes") com um único fluxo de selecção múltipla — mesmo padrão de
// BulkEnrollModal/trainings ParticipantsTab; um só colaborador seleccionado
// já cobre "adicionar", vários cobrem "importar".

interface AddParticipantsModalProps {
  eventId: number;
  onClose: () => void;
  onDone: () => void;
}

function AddParticipantsModal({
  eventId,
  onClose,
  onDone,
}: AddParticipantsModalProps) {
  const notify = useToast();
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [userSearch, setUserSearch] = useState('');
  const [selected, setSelected] = useState<
    Map<number, { id: number; fullName: string; avatarUrl: string | null }>
  >(new Map());
  const [result, setResult] = useState<AddParticipantsResult | null>(null);

  const { options: departmentOptions } = useDepartmentOptions();
  const { users, loading: usersLoading } = useDirectoryUsers(
    userSearch,
    deptFilter === 'ALL' ? '' : deptFilter,
    !result,
  );

  const selectedIds = useMemo(() => [...selected.keys()], [selected]);

  const toggle = (u: {
    id: number;
    fullName: string;
    avatarUrl?: string | null;
  }) =>
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(u.id)) next.delete(u.id);
      else
        next.set(u.id, {
          id: u.id,
          fullName: u.fullName,
          avatarUrl: u.avatarUrl ?? null,
        });
      return next;
    });

  // Clicar num departamento junta todos os seus colaboradores activos à
  // selecção (sem pesquisa, o diretório devolve o departamento inteiro).
  const [loadingDept, setLoadingDept] = useState<string | null>(null);
  const addDepartment = async (dept: { value: string; label: string }) => {
    setLoadingDept(dept.value);
    try {
      const members = await apiClient.get<
        Array<{ id: number; fullName: string; avatarUrl?: string | null }>
      >('/users/directory', { params: { departmentId: dept.value } });
      const valid = (members ?? []).filter((u) => u != null && u.id != null);
      if (valid.length === 0) {
        notify({
          title: `${dept.label} não tem colaboradores activos`,
          intent: 'danger',
        });
        return;
      }
      const added = valid.filter((u) => !selected.has(u.id)).length;
      setSelected((prev) => {
        const next = new Map(prev);
        for (const u of valid)
          next.set(u.id, {
            id: u.id,
            fullName: u.fullName,
            avatarUrl: u.avatarUrl ?? null,
          });
        return next;
      });
      notify({
        title: `${added} colaborador${added === 1 ? '' : 'es'} de ${dept.label} adicionado${added === 1 ? '' : 's'}`,
        intent: 'success',
      });
    } catch (e) {
      notify({ title: (e as Error).message, intent: 'danger' });
    } finally {
      setLoadingDept(null);
    }
  };

  const addMutation = useApiMutation<AddParticipantsResult, void>(
    () =>
      apiClient.post<AddParticipantsResult>(`/events/${eventId}/participants`, {
        userIds: selectedIds,
      }),
    {
      invalidateKeys: [queryKeys.events.all],
      onSuccess: (res) => setResult(res),
      onError: (e) => notify({ title: e.message, intent: 'danger' }),
    },
  );

  const canSubmit = selected.size > 0 && !addMutation.isPending && !result;

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title="Adicionar/importar participantes"
        description="Selecciona colaboradores, ou clica num departamento para juntar todos os seus colaboradores, e inscreve-os directamente no evento (sem passar por aprovação)."
        className="max-h-[90vh] max-w-2xl overflow-y-auto"
      >
        {result ? (
          <div className="mt-5 flex items-stretch gap-5 rounded-[24px] bg-gradient-to-r from-[#0B1B3B] to-[#14295A] px-6 py-5 text-white shadow-[0_8px_24px_rgba(21,47,89,0.25)]">
            <div className="hidden items-center border-r border-white/20 pr-5 sm:flex">
              <Users size={36} strokeWidth={1.75} aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-body text-base font-bold">
                {result.success} inscrito{result.success === 1 ? '' : 's'}
              </h3>
              <p className="mt-1 font-body text-sm text-white/80">
                {result.skipped} já inscrito{result.skipped === 1 ? '' : 's'} ·{' '}
                {result.errors} erro
                {result.errors === 1 ? '' : 's'} · {result.total} no total
              </p>
              {result.details.errors.length > 0 && (
                <div className="mt-3 max-h-40 space-y-1 overflow-y-auto rounded-[14px] bg-white/10 p-3 text-xs text-white">
                  {result.details.errors.map((err) => (
                    <div key={err.userId}>
                      ID {err.userId}: {err.error}
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onDone();
                    onClose();
                  }}
                  className="inline-flex min-h-[44px] items-center rounded-full bg-danger px-6 font-body text-sm font-bold text-white shadow-md transition hover:brightness-110"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-5 space-y-4">
              {departmentOptions.length > 0 && (
                <div>
                  <div className="mb-2 text-sm font-medium text-ink">
                    Adicionar por departamento
                  </div>
                  <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto">
                    {departmentOptions.map((d) => (
                      <button
                        key={d.value}
                        type="button"
                        disabled={loadingDept !== null}
                        onClick={() => addDepartment(d)}
                        className="rounded-full border border-brand-line bg-surface px-3 py-1 text-xs font-medium text-brand hover:bg-surface-sunken disabled:opacity-60"
                      >
                        {loadingDept === d.value ? '…' : d.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Select
                  variant="underline"
                  items={[
                    { value: 'ALL', label: 'Todos os departamentos' },
                    ...departmentOptions,
                  ]}
                  value={deptFilter}
                  onValueChange={setDeptFilter}
                  className="w-full"
                />
                <Input
                  variant="underline"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full"
                  placeholder="Nome ou email…"
                  autoComplete="off"
                />
              </div>

              {selected.size > 0 && (
                <div className="flex max-h-20 flex-wrap gap-1 overflow-y-auto rounded-card border border-border bg-info-subtle px-3 py-2">
                  {[...selected.values()].map((u) => (
                    <span
                      key={u.id}
                      className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-xs text-ink"
                    >
                      {u.fullName}
                    </span>
                  ))}
                </div>
              )}

              <div className="max-h-64 overflow-y-auto rounded-card border border-border">
                {usersLoading ? (
                  <div className="p-3">
                    <Skeleton rows={4} />
                  </div>
                ) : users.length === 0 ? (
                  <EmptyState
                    variant="inline"
                    title="Nenhum colaborador encontrado"
                  />
                ) : (
                  users.map((u) => (
                    <label
                      key={u.id}
                      className="flex cursor-pointer items-center gap-3 border-b border-border px-3 py-2 last:border-0 hover:bg-surface-sunken"
                    >
                      <Checkbox
                        checked={selected.has(u.id)}
                        onChange={() => toggle(u)}
                      />
                      <Avatar
                        name={u.fullName}
                        url={u.avatarUrl ?? undefined}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm text-ink">
                          {u.fullName}
                        </div>
                        <div className="truncate text-xs text-ink-faint">
                          {u.department?.name ?? u.email ?? '—'}
                        </div>
                      </div>
                    </label>
                  ))
                )}
              </div>
            </div>

            <div className="mt-6 flex gap-3 border-t border-border pt-4">
              <Button
                intent="secondary"
                className="flex-1 justify-center"
                onClick={onClose}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 justify-center"
                disabled={!canSubmit}
                loading={addMutation.isPending}
                onClick={() => addMutation.mutate(undefined)}
              >
                Inscrever {selected.size > 0 ? `(${selected.size})` : ''}
              </Button>
            </div>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}
