// components/attendance/ta/MyClock.tsx
// Aba 8.1 — ecrã do colaborador («Marcar ponto»): relógio em tempo real, estado, só a acção válida
// seguinte, marcações do dia, nota opcional, geolocalização com consentimento, fila offline e
// pedido de correcção (a marcação original nunca se apaga).

'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CloudOff,
  LogIn,
  LogOut,
  MapPin,
  Pencil,
  Coffee,
  Play,
  Download,
} from 'lucide-react';
import {
  downloadTaJson,
  useTa,
  useTaMutation,
} from '@/hooks/useTimeAttendance';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { FormField } from '@/components/ui/FormField';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/cn';
import { Section, TaModal, useNow } from './shared';
import {
  ENTRY_SOURCE_LABEL,
  ENTRY_TYPE_LABEL,
  REQUEST_STATUS_BADGE,
  addDaysYmd,
  fmtMin,
  timeOf,
  todayYmd,
} from './format';
import {
  flushQueue,
  nextTypesAfterQueue,
  readQueue,
  stateAfterQueue,
  writeQueue,
  type QueuedPunch,
} from './offlineQueue';
import type {
  ClockState,
  ClockStateResponse,
  CorrectionRequest,
  EntryType,
  Paginated,
  TimeEntry,
} from './types';

type PunchBody = QueuedPunch;

const STATE_LABEL: Record<
  ClockState,
  { label: string; intent: 'success' | 'warning' | 'neutral' }
> = {
  OUT: { label: 'Fora', intent: 'neutral' },
  WORKING: { label: 'Em trabalho', intent: 'success' },
  BREAK: { label: 'Em intervalo', intent: 'warning' },
};

const TYPE_ICON = {
  CLOCK_IN: LogIn,
  BREAK_START: Coffee,
  BREAK_END: Play,
  CLOCK_OUT: LogOut,
} as const;

function getPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Sem geolocalização neste dispositivo.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 8000,
    });
  });
}

export function MyClock() {
  const notify = useToast();
  const state = useTa<ClockStateResponse>('/clock/state', undefined, {
    refetchInterval: 60_000,
  });
  const punch = useTaMutation<PunchBody>('post', '/clock/punch');
  const now = useNow();
  const [note, setNote] = useState('');
  const [consent, setConsent] = useState(false);
  const [queue, setQueue] = useState<QueuedPunch[]>([]);
  const queued = queue.length;
  const [showCorrection, setShowCorrection] = useState(false);
  // O arranque e o evento «online» podem disparar quase em simultâneo: sem este trinco a mesma
  // marcação seguia duas vezes (a segunda dava 409 de duplicado).
  const flushing = useRef(false);

  const flush = useCallback(async () => {
    if (flushing.current) return;
    const q = readQueue();
    if (q.length === 0 || !navigator.onLine) return;
    flushing.current = true;
    try {
      const { sent, remaining, dropped } = await flushQueue(q, (item) =>
        punch.mutateAsync(item),
      );
      writeQueue(remaining);
      setQueue(remaining);
      if (sent > 0) {
        notify({
          title: 'Marcações sincronizadas',
          description: 'As marcações feitas sem rede foram enviadas.',
          intent: 'success',
        });
      }
      if (dropped.length > 0) {
        notify({
          title: `${dropped.length} marcação(ões) sem rede não foram aceites`,
          description: `${dropped[0].message} Se faltar alguma marcação, peça uma correcção.`,
          intent: 'danger',
        });
      }
    } finally {
      flushing.current = false;
    }
  }, [punch, notify]);

  useEffect(() => {
    setQueue(readQueue());
    void flush();
    const onOnline = () => void flush();
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const data = state.data;
  const tz = data?.timezone ?? 'Africa/Luanda';
  const clock = now.toLocaleTimeString('pt-PT', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: tz,
  });
  const dateLabel = now.toLocaleDateString('pt-PT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: tz,
  });

  // Horas trabalhadas até ao momento: valor do servidor + tempo decorrido desde a última leitura.
  const liveMinutes = useMemo(() => {
    if (!data) return 0;
    if (data.state !== 'WORKING') return data.workedMinutes;
    return (
      data.workedMinutes +
      Math.max(0, Math.floor((now.getTime() - state.dataUpdatedAt) / 60_000))
    );
  }, [data, now, state.dataUpdatedAt]);

  // Com marcações na fila, as acções válidas contam com elas (entrada em fila → só intervalo/saída),
  // senão offline dava para enfileirar duas entradas e a segunda ficava rejeitada.
  const nextTypes = useMemo(() => {
    if (!data) return [];
    if (queue.length === 0) return data.nextTypes;
    return nextTypesAfterQueue(data.state, queue).map((type) => ({
      type,
      label: ENTRY_TYPE_LABEL[type],
    }));
  }, [data, queue]);
  const shownState: ClockState = data
    ? stateAfterQueue(data.state, queue)
    : 'OUT';

  async function doPunch(type: EntryType) {
    if (!data) return;
    if (!nextTypes.some((n) => n.type === type)) return;
    const body: PunchBody = {
      type,
      source: /Mobi|Android|iPhone/i.test(navigator.userAgent)
        ? 'MOBILE'
        : 'WEB',
      note: note.trim() || undefined,
    };
    if (data.geo.enabled && consent) {
      try {
        const pos = await getPosition();
        body.latitude = pos.coords.latitude;
        body.longitude = pos.coords.longitude;
        body.consentGeo = true;
      } catch {
        if (data.geo.required) {
          notify({
            title: 'Localização necessária',
            description: 'A empresa exige a localização para marcar o ponto.',
            intent: 'danger',
          });
          return;
        }
      }
    } else if (data.geo.required) {
      notify({
        title: 'Localização necessária',
        description: 'Autorize a localização para marcar o ponto.',
        intent: 'danger',
      });
      return;
    }

    if (!navigator.onLine) {
      writeQueue([
        ...readQueue(),
        { ...body, occurredAt: new Date().toISOString(), offline: true },
      ]);
      setQueue(readQueue());
      notify({
        title: 'Marcação guardada neste dispositivo',
        description:
          'Sem rede: será enviada com a hora original quando a ligação voltar.',
        intent: 'info',
      });
      setNote('');
      return;
    }
    punch.mutate(body, {
      onSuccess: () => {
        notify({
          title: `${ENTRY_TYPE_LABEL[type]} registada`,
          intent: 'success',
        });
        setNote('');
      },
    });
  }

  return (
    <QueryBoundary
      query={state}
      errorTitle="Não foi possível carregar o seu ponto"
    >
      {(d) => (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
          <Section title="Marcar ponto" hint={dateLabel}>
            <div className="text-center">
              <p
                className="font-display text-5xl font-bold tabular-nums text-brand"
                aria-live="off"
                aria-label={`Hora actual ${clock}`}
              >
                {clock}
              </p>
              <div className="mt-2 flex items-center justify-center gap-2">
                <Badge intent={STATE_LABEL[shownState].intent}>
                  {STATE_LABEL[shownState].label}
                </Badge>
                <span className="font-body text-sm text-ink-muted">
                  Hoje:{' '}
                  <strong className="text-ink">{fmtMin(liveMinutes)}</strong>
                </span>
              </div>
            </div>

            <div className="mt-4 grid gap-2">
              {nextTypes.map((n) => {
                const Icon = TYPE_ICON[n.type];
                return (
                  <Button
                    key={n.type}
                    size="md"
                    className="w-full py-3 text-base"
                    intent={n.type === 'CLOCK_OUT' ? 'danger' : 'primary'}
                    loading={punch.isPending}
                    onClick={() => void doPunch(n.type)}
                  >
                    <Icon size={18} aria-hidden /> {n.label}
                  </Button>
                );
              })}
            </div>

            <div className="mt-3 space-y-2">
              <FormField label="Nota (opcional)" htmlFor="ta-note">
                <Input
                  id="ta-note"
                  value={note}
                  maxLength={300}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ex.: reunião externa"
                />
              </FormField>
              {d.geo.enabled && (
                <label className="flex items-start gap-2 font-body text-xs text-ink-muted">
                  <Checkbox
                    className="mt-0.5"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                  />
                  <span>
                    <MapPin size={12} className="mr-1 inline" aria-hidden />
                    Autorizo a recolha da minha localização nesta marcação, como
                    prova do local de trabalho (Lei n.º 22/11).
                    {d.geo.required && ' A empresa exige-a.'}
                  </span>
                </label>
              )}
              {queued > 0 && (
                <p className="flex items-center gap-1.5 rounded-control bg-warning-subtle px-3 py-2 font-body text-xs text-warning-ink">
                  <CloudOff size={14} aria-hidden /> {queued} marcação(ões) por
                  enviar (sem rede). Sincronizam sozinhas.
                </p>
              )}
            </div>
          </Section>

          <Section
            title="Marcações de hoje"
            hint="A marcação original nunca é apagada: as correcções ficam ligadas a ela."
            actions={
              <Button
                size="sm"
                intent="secondary"
                onClick={() => setShowCorrection(true)}
              >
                <Pencil size={14} aria-hidden /> Pedir correcção
              </Button>
            }
          >
            {d.entries.length === 0 ? (
              <EmptyState variant="inline" title="Ainda sem marcações hoje" />
            ) : (
              <ul className="divide-y divide-border">
                {d.entries.map((e) => (
                  <EntryRow key={e.id} e={e} tz={tz} />
                ))}
              </ul>
            )}
            <MyCorrections />
          </Section>

          <OwnDataExport />

          {showCorrection && (
            <CorrectionModal onClose={() => setShowCorrection(false)} />
          )}
        </div>
      )}
    </QueryBoundary>
  );
}

/** Lei n.º 22/11: o colaborador exporta todos os dados de ponto que lhe dizem respeito. */
function OwnDataExport() {
  const notify = useToast();
  const [busy, setBusy] = useState(false);

  async function exportData() {
    setBusy(true);
    try {
      await downloadTaJson('/privacy/my-data');
    } catch {
      notify({
        title: 'Não foi possível exportar os seus dados',
        intent: 'danger',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section
      title="Os meus dados"
      hint="Marcações, dias apurados, justificações, horas extra e banco de horas. A localização é anonimizada passado o prazo de retenção da empresa."
      actions={
        <Button
          size="sm"
          intent="secondary"
          loading={busy}
          onClick={() => void exportData()}
        >
          <Download size={14} aria-hidden /> Exportar os meus dados
        </Button>
      }
    >
      <p className="font-body text-sm text-ink-muted">
        Recebe um ficheiro JSON com tudo o que o ponto regista sobre si.
      </p>
    </Section>
  );
}

function EntryRow({ e, tz }: { e: TimeEntry; tz: string }) {
  return (
    <li
      className={cn(
        'flex flex-wrap items-center gap-2 py-2 font-body text-sm',
        e.superseded && 'opacity-50',
      )}
    >
      <span className="w-14 font-semibold tabular-nums text-ink">
        {timeOf(e.occurredAt, tz)}
      </span>
      <span className="text-ink">{ENTRY_TYPE_LABEL[e.type]}</span>
      <span className="text-xs text-ink-muted">
        {ENTRY_SOURCE_LABEL[e.source]}
      </span>
      {e.offline && (
        <Badge intent="info" dot={false}>
          Offline
        </Badge>
      )}
      {e.outsideLocation && (
        <Badge intent="warning" dot={false}>
          Fora do local
        </Badge>
      )}
      {e.correctsId && (
        <Badge intent="neutral" dot={false}>
          Correcção
        </Badge>
      )}
      {e.note && (
        <span className="text-xs italic text-ink-muted">«{e.note}»</span>
      )}
    </li>
  );
}

function MyCorrections() {
  const list = useTa<Paginated<CorrectionRequest>>('/clock/corrections', {
    limit: 5,
  });
  const cancelled = list.data?.data ?? [];
  if (cancelled.length === 0) return null;
  return (
    <div className="mt-4 border-t border-border pt-3">
      <h3 className="mb-2 font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
        Os meus pedidos de correcção
      </h3>
      <ul className="space-y-1.5">
        {cancelled.map((c) => (
          <li
            key={c.id}
            className="flex flex-wrap items-center gap-2 font-body text-sm"
          >
            <span className="text-ink">{c.date.slice(0, 10)}</span>
            <span className="text-ink-muted">{c.reason}</span>
            <StatusBadge
              value={c.status}
              map={REQUEST_STATUS_BADGE}
              variant="pill"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function CorrectionModal({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const [action, setAction] = useState<'ADD' | 'CHANGE' | 'VOID'>('ADD');
  const [date, setDate] = useState(todayYmd());
  const [entryId, setEntryId] = useState('');
  const [type, setType] = useState<EntryType>('CLOCK_IN');
  const [at, setAt] = useState('');
  const [reason, setReason] = useState('');
  const entries = useTa<TimeEntry[]>('/clock/entries', {
    from: addDaysYmd(todayYmd(), -30),
    to: todayYmd(),
  });
  const send = useTaMutation<Record<string, unknown>>(
    'post',
    '/clock/corrections',
  );

  const needsEntry = action !== 'ADD';
  const needsTime = action !== 'VOID';
  const valid =
    reason.trim().length > 3 &&
    (!needsEntry || entryId) &&
    (!needsTime || at) &&
    (action !== 'ADD' || at);

  return (
    <TaModal
      open
      onClose={onClose}
      title="Pedir correcção de ponto"
      description="O gestor aprova o pedido; a marcação original fica sempre registada."
      submitLabel="Enviar pedido"
      disabled={!valid}
      loading={send.isPending}
      onSubmit={() =>
        send.mutate(
          {
            date,
            action,
            entryId: needsEntry ? entryId : undefined,
            proposedType: action === 'ADD' ? type : undefined,
            proposedAt:
              needsTime && at ? new Date(at).toISOString() : undefined,
            reason: reason.trim(),
          },
          {
            onSuccess: () => {
              notify({
                title: 'Pedido enviado',
                description: 'O gestor foi notificado.',
                intent: 'success',
              });
              onClose();
            },
          },
        )
      }
    >
      <FormField label="O que quer fazer?" htmlFor="ta-corr-action">
        <NativeSelect
          id="ta-corr-action"
          value={action}
          onChange={(e) => setAction(e.target.value as typeof action)}
        >
          <option value="ADD">Acrescentar uma marcação em falta</option>
          <option value="CHANGE">Corrigir a hora de uma marcação</option>
          <option value="VOID">Anular uma marcação feita por engano</option>
        </NativeSelect>
      </FormField>
      <FormField label="Dia" htmlFor="ta-corr-date">
        <Input
          id="ta-corr-date"
          type="date"
          value={date}
          max={todayYmd()}
          onChange={(e) => setDate(e.target.value)}
        />
      </FormField>
      {needsEntry && (
        <FormField label="Marcação" htmlFor="ta-corr-entry">
          <NativeSelect
            id="ta-corr-entry"
            value={entryId}
            onChange={(e) => setEntryId(e.target.value)}
          >
            <option value="">Escolher…</option>
            {(entries.data ?? [])
              .filter((x) => !x.superseded)
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.localDate} · {timeOf(x.occurredAt)} ·{' '}
                  {ENTRY_TYPE_LABEL[x.type]}
                </option>
              ))}
          </NativeSelect>
        </FormField>
      )}
      {action === 'ADD' && (
        <FormField label="Tipo da marcação" htmlFor="ta-corr-type">
          <NativeSelect
            id="ta-corr-type"
            value={type}
            onChange={(e) => setType(e.target.value as EntryType)}
          >
            {(Object.keys(ENTRY_TYPE_LABEL) as EntryType[]).map((t) => (
              <option key={t} value={t}>
                {ENTRY_TYPE_LABEL[t]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      )}
      {needsTime && (
        <FormField label="Hora correcta" htmlFor="ta-corr-at">
          <Input
            id="ta-corr-at"
            type="datetime-local"
            value={at}
            onChange={(e) => setAt(e.target.value)}
          />
        </FormField>
      )}
      <FormField label="Justificação" htmlFor="ta-corr-reason">
        <Textarea
          id="ta-corr-reason"
          rows={3}
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
    </TaModal>
  );
}
