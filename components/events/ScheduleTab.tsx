// components/events/ScheduleTab.tsx
// Separador "Programação" (docs/events.md secção 5) — agenda de sessões/
// actividades para eventos com várias actividades (ex.: "09:00 — Abertura",
// "09:30 — Apresentação institucional"…). O spec traz "Evento" como coluna
// própria (ao contrário de Participantes/Locais & Logística), por isso a
// listagem é cross-evento sobre GET /events/sessions (com filtro opcional
// por evento) em vez de exigir seleccionar um evento primeiro — mesmo
// padrão de components/live-classes/SessionsView.tsx. Criar/editar/eliminar
// continua aninhado em /events/:id/sessions.

'use client';

import { useState } from 'react';
import { keepPreviousData } from '@tanstack/react-query';
import {
  Building2,
  CalendarDays,
  Landmark,
  ListOrdered,
  MapPin,
  MoreVertical,
  Plus,
} from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { ADMIN_RH_GESTOR_ROLES, Role } from '@/lib/roles';
import { formatDate, formatTime } from '@/lib/format';
import { Button, IconButton } from '@/components/ui/Button';
import { useDebounce } from '@/hooks/useDebounce';
import { Combobox } from '@/components/ui/Combobox';
import { DepartmentUserPicker } from '@/components/departments/DepartmentUserPicker';
import type { DirectoryUser } from '@/components/departments/departmentFormData';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { QueryError } from '@/components/ui/QueryError';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Textarea } from '@/components/ui/Textarea';
import { SESSION_STATUS_CFG } from './constants';
import { proximityLevel, relativeLabel } from './proximity';
import { cn } from '@/lib/cn';
import {
  useDepartmentOptions,
  useEventPickerOptions,
  useUnitOptions,
} from './eventFormData';
import type { EventSession, EventSessionStatus } from './types';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';
import { MoreFilters } from '@/components/ui/MoreFilters';

interface Paginated<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

const MANAGE_ROLES: readonly Role[] = ADMIN_RH_GESTOR_ROLES;

const STATUS_ITEMS = [
  { value: 'ALL', label: 'Todos os estados' },
  ...Object.entries(SESSION_STATUS_CFG).map(([value, cfg]) => ({
    value,
    label: cfg.label,
  })),
];

interface SessionFormState {
  title: string;
  description: string;
  startAt: string;
  endAt: string;
  location: string;
  room: string;
  speaker: string;
  capacity: string;
  status: EventSessionStatus;
}

const EMPTY_FORM: SessionFormState = {
  title: '',
  description: '',
  startAt: '',
  endAt: '',
  location: '',
  room: '',
  speaker: '',
  capacity: '',
  status: 'SCHEDULED',
};

const SCHEDULE_TAB_STEPS = [
  'Sessão',
  'Horário e local',
  'Orador e estado',
] as const;

export function ScheduleTab() {
  const canManage = useHasRole(MANAGE_ROLES);
  const notify = useToast();
  const confirm = useConfirm();
  const eventOptions = useEventPickerOptions('sessions');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const [eventFilter, setEventFilter] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [departmentId, setDepartmentId] = useState('ALL');
  const [unitId, setUnitId] = useState('ALL');
  const [responsible, setResponsible] = useState<DirectoryUser | null>(null);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<EventSession | 'new' | null>(null);
  const [form, setForm] = useState<SessionFormState>(EMPTY_FORM);
  const [formEventId, setFormEventId] = useState('');

  const { options: departmentOptions } = useDepartmentOptions();
  const { options: unitOptions } = useUnitOptions();

  const params = {
    page,
    limit: 20,
    search: debouncedSearch || undefined,
    eventId: eventFilter === 'ALL' ? undefined : eventFilter,
    status: status === 'ALL' ? undefined : status,
    departmentId: departmentId === 'ALL' ? undefined : departmentId,
    unitId: unitId === 'ALL' ? undefined : unitId,
    responsibleId: responsible ? responsible.id : undefined,
  };

  const { data, isLoading, error, refetch } = useApiQuery<
    Paginated<EventSession>
  >(queryKeys.events.allSessions(params), '/events/sessions', {
    params,
    staleTime: STALE_TIME.DYNAMIC,
    placeholderData: keepPreviousData,
  });
  const sessions = data?.data ?? [];

  const invalidateKeys = [queryKeys.events.all];

  const openNew = () => {
    stepper.reset();
    setForm(EMPTY_FORM);
    setFormEventId('');
    setEditing('new');
  };
  const openEdit = (s: EventSession) => {
    stepper.reset();
    setForm({
      title: s.title,
      description: s.description ?? '',
      startAt: s.startAt.slice(0, 16),
      endAt: s.endAt.slice(0, 16),
      location: s.location ?? '',
      room: s.room ?? '',
      speaker: s.speaker ?? '',
      capacity: s.capacity ? String(s.capacity) : '',
      status: s.status,
    });
    setFormEventId(String(s.eventId));
    setEditing(s);
  };

  const save = useApiMutation(
    () => {
      const payload = {
        title: form.title,
        description: form.description || undefined,
        startAt: new Date(form.startAt).toISOString(),
        endAt: new Date(form.endAt).toISOString(),
        location: form.location || undefined,
        room: form.room || undefined,
        speaker: form.speaker || undefined,
        capacity: form.capacity ? Number(form.capacity) : undefined,
        status: form.status,
      };
      return editing !== 'new' && editing
        ? apiClient.put(
            `/events/${editing.eventId}/sessions/${editing.id}`,
            payload,
          )
        : apiClient.post(`/events/${formEventId}/sessions`, payload);
    },
    {
      invalidateKeys,
      onSuccess: () => {
        notify({ title: 'Sessão guardada', intent: 'success' });
        setEditing(null);
      },
      onError: (e) => notify({ title: e.message, intent: 'danger' }),
    },
  );

  const remove = useApiMutation(
    (s: EventSession) =>
      apiClient.delete(`/events/${s.eventId}/sessions/${s.id}`),
    {
      invalidateKeys,
      onSuccess: () => notify({ title: 'Sessão eliminada', intent: 'success' }),
      onError: (e) => notify({ title: e.message, intent: 'danger' }),
    },
  );

  async function onDelete(s: EventSession) {
    const ok = await confirm({
      title: `Eliminar "${s.title}"?`,
      message: 'Esta acção não pode ser desfeita.',
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (ok) remove.mutate(s);
  }

  const canSubmit =
    !!form.title &&
    !!form.startAt &&
    !!form.endAt &&
    (editing !== 'new' || !!formEventId);

  const validateStep = (s: number): string => {
    if (s === 0 && !form.title) return 'Indique o título da sessão.';
    if (s === 1 && (!form.startAt || !form.endAt))
      return 'Indique o início e o fim.';
    return '';
  };
  const stepper = useStepper(SCHEDULE_TAB_STEPS, validateStep);
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-end gap-3">
          <SearchInput
            variant="underline"
            placeholder="Pesquisar por nome…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-56"
          />
          <Select
            variant="underline"
            icon={MapPin}
            items={STATUS_ITEMS}
            value={status}
            onValueChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
          />
          <Select
            variant="underline"
            icon={Building2}
            items={[
              { value: 'ALL', label: 'Todos os departamentos' },
              ...departmentOptions,
            ]}
            value={departmentId}
            onValueChange={(v) => {
              setDepartmentId(v);
              setPage(1);
            }}
          />
          <MoreFilters values={[eventFilter, unitId, responsible]}>
            <Combobox
              variant="underline"
              icon={CalendarDays}
              items={[
                { value: 'ALL', label: 'Todos os eventos' },
                ...eventOptions,
              ]}
              value={eventFilter}
              onValueChange={(v) => {
                setEventFilter(v);
                setPage(1);
              }}
              placeholder="Filtrar por evento"
              searchPlaceholder="Pesquisar evento…"
              emptyText="Nenhum evento encontrado"
              className="w-64"
            />
            <Select
              variant="underline"
              icon={Landmark}
              items={[
                { value: 'ALL', label: 'Todas as unidades' },
                ...unitOptions,
              ]}
              value={unitId}
              onValueChange={(v) => {
                setUnitId(v);
                setPage(1);
              }}
            />
            <div className="w-56">
              <DepartmentUserPicker
                label="Responsável"
                htmlFor="sched-responsible"
                value={responsible}
                onChange={(u) => {
                  setResponsible(u);
                  setPage(1);
                }}
              />
            </div>
          </MoreFilters>
        </div>
        {canManage && (
          <Button size="sm" className="ml-auto shrink-0" onClick={openNew}>
            <Plus size={14} strokeWidth={1.75} />
            Nova sessão
          </Button>
        )}
      </div>

      {error ? (
        <QueryError error={error} onRetry={() => refetch()} />
      ) : isLoading ? (
        <Skeleton rows={5} />
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={ListOrdered}
          title="Sem sessões"
          description="Cria a primeira sessão de um evento com várias actividades."
        />
      ) : (
        <div className="overflow-hidden rounded-[24px] border border-brand-line bg-surface shadow-[0_8px_24px_rgba(21,47,89,0.10)]">
          {sessions.map((s) => (
            <div
              key={s.id}
              className="relative flex w-full flex-wrap items-center gap-3 border-b border-brand-line bg-surface px-5 py-3 last:border-0"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate font-body text-sm font-semibold text-brand">
                  {s.title}
                </div>
                <div className="truncate font-body text-xs text-brand-muted">
                  {s.event?.title ?? `Evento #${s.eventId}`}
                  {s.speaker && ` · Orador: ${s.speaker}`}
                  {s.responsible && ` · Resp.: ${s.responsible.fullName}`}
                </div>
              </div>
              <div className="hidden w-40 shrink-0 font-body text-xs text-brand-muted sm:block">
                {formatDate(s.startAt)} · {formatTime(s.startAt)}–
                {formatTime(s.endAt)}
              </div>
              <div className="hidden w-24 shrink-0 font-body text-xs text-brand-muted md:block">
                {s.durationMinutes}min
              </div>
              <div className="hidden w-32 shrink-0 truncate font-body text-xs text-brand-muted lg:block">
                {[s.location, s.room].filter(Boolean).join(' · ') || '—'}
              </div>
              <span
                className={cn(
                  'inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 font-body text-xs font-semibold',
                  proximityLevel(s.startAt).cls,
                )}
              >
                {relativeLabel(s.startAt)}
              </span>
              <StatusBadge
                value={s.status}
                map={SESSION_STATUS_CFG}
                variant="pill"
                className="px-2.5 font-semibold"
              />
              {canManage && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <IconButton
                      icon={MoreVertical}
                      label="Acções da sessão"
                      intent="ghost"
                      size="compact"
                      className="shrink-0"
                      type="button"
                    />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => openEdit(s)}>
                      Editar
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={
                        remove.isPending && remove.variables?.id === s.id
                      }
                      onSelect={() => onDelete(s)}
                    >
                      {remove.isPending && remove.variables?.id === s.id
                        ? 'A eliminar…'
                        : 'Eliminar'}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          ))}
        </div>
      )}

      {data && data.meta.totalPages > 1 && (
        <Pagination
          page={data.meta.page}
          totalPages={data.meta.totalPages}
          onPageChange={setPage}
        />
      )}

      {editing && (
        <Modal open onOpenChange={(open) => !open && setEditing(null)}>
          <ModalContent
            title={editing === 'new' ? 'Nova sessão' : 'Editar sessão'}
          >
            <ModalSteps stepper={stepper} />
            <div className="mt-4 space-y-4">
              <StepPanel stepper={stepper} index={0}>
                {editing === 'new' && (
                  <FormField label="Evento *" htmlFor="sched-event">
                    <Combobox
                      items={eventOptions}
                      value={formEventId}
                      onValueChange={setFormEventId}
                      placeholder="Selecionar evento…"
                      searchPlaceholder="Pesquisar evento…"
                      emptyText="Nenhum evento encontrado"
                    />
                  </FormField>
                )}
                <FormField label="Título *" htmlFor="sched-title">
                  <Input
                    id="sched-title"
                    value={form.title}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, title: e.target.value }))
                    }
                    className="w-full"
                  />
                </FormField>
                <FormField label="Descrição" htmlFor="sched-description">
                  <Textarea
                    id="sched-description"
                    value={form.description}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, description: e.target.value }))
                    }
                    rows={2}
                    className="w-full resize-none"
                  />
                </FormField>
              </StepPanel>
              <StepPanel stepper={stepper} index={1}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField label="Início *" htmlFor="sched-start">
                    <Input
                      id="sched-start"
                      type="datetime-local"
                      value={form.startAt}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, startAt: e.target.value }))
                      }
                      className="w-full"
                    />
                  </FormField>
                  <FormField label="Fim *" htmlFor="sched-end">
                    <Input
                      id="sched-end"
                      type="datetime-local"
                      value={form.endAt}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, endAt: e.target.value }))
                      }
                      className="w-full"
                    />
                  </FormField>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField label="Local" htmlFor="sched-location">
                    <Input
                      id="sched-location"
                      value={form.location}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, location: e.target.value }))
                      }
                      className="w-full"
                    />
                  </FormField>
                  <FormField label="Sala" htmlFor="sched-room">
                    <Input
                      id="sched-room"
                      value={form.room}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, room: e.target.value }))
                      }
                      className="w-full"
                    />
                  </FormField>
                </div>
              </StepPanel>
              <StepPanel stepper={stepper} index={2}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField label="Orador" htmlFor="sched-speaker">
                    <Input
                      id="sched-speaker"
                      value={form.speaker}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, speaker: e.target.value }))
                      }
                      className="w-full"
                    />
                  </FormField>
                  <FormField label="Capacidade" htmlFor="sched-capacity">
                    <Input
                      id="sched-capacity"
                      type="number"
                      min={1}
                      value={form.capacity}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, capacity: e.target.value }))
                      }
                      className="w-full"
                    />
                  </FormField>
                </div>
                <FormField label="Estado" htmlFor="sched-status">
                  <Select
                    items={Object.entries(SESSION_STATUS_CFG).map(
                      ([value, cfg]) => ({ value, label: cfg.label }),
                    )}
                    value={form.status}
                    onValueChange={(v) =>
                      setForm((f) => ({
                        ...f,
                        status: v as EventSessionStatus,
                      }))
                    }
                    className="w-full"
                  />
                </FormField>
              </StepPanel>
            </div>
            <StepFooter stepper={stepper} onCancel={() => setEditing(null)}>
              <Button
                className="flex-1 justify-center"
                disabled={!canSubmit}
                loading={save.isPending}
                onClick={() => save.mutate(undefined)}
              >
                Guardar
              </Button>
            </StepFooter>
          </ModalContent>
        </Modal>
      )}
    </div>
  );
}
