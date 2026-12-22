// components/attendance/ta/MyClock.tsx
// Aba 8.1 — ecrã do colaborador («Marcar ponto»): relógio em tempo real, estado, só a acção válida
// seguinte, marcações do dia, nota opcional, geolocalização com consentimento, fila offline e
// pedido de correcção (a marcação original nunca se apaga).

'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  CloudOff,
  LogIn,
  LogOut,
  MapPin,
  Coffee,
  Play,
  Download,
} from 'lucide-react';
import {
  downloadTaMyData,
  useTa,
  useTaMutation,
} from '@/hooks/useTimeAttendance';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { Checkbox } from '@/components/ui/Checkbox';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { FormField } from '@/components/ui/FormField';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ArtCard } from './ArtCard';
import { TodayEntriesCard } from './TodayEntriesCard';
import { cn } from '@/lib/cn';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import {
  Section,
  SimpleTable,
  TD,
  TaModal,
  balanceClass,
  useNow,
} from './shared';
import {
  ENTRY_TYPE_LABEL,
  DAY_STATUS_SOLID,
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
  DaysResponse,
  EntryType,
  Paginated,
  TimeEntry,
} from './types';

type PunchBody = QueuedPunch;

const STATE_LABEL: Record<
  ClockState,
  { label: string; intent: 'success' | 'warning' | 'danger' }
> = {
  OUT: { label: 'Fora', intent: 'danger' },
  WORKING: { label: 'Em trabalho', intent: 'success' },
  BREAK: { label: 'Em intervalo', intent: 'warning' },
};

const MANUAL_NOTE = '__manual__';

const NOTE_PRESETS = [
  'Reunião externa',
  'Visita a cliente',
  'Formação fora da empresa',
  'Trabalho remoto',
  'Deslocação em serviço',
  'Consulta médica',
  'Diligência bancária ou administrativa',
  'Entrada antecipada',
  'Saída antecipada',
  'Atraso por trânsito',
  'Esquecimento de marcação anterior',
  'Horas extra autorizadas',
  'Almoço de trabalho',
  'Falha do equipamento de ponto',
  'Substituição de colega',
] as const;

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
  /** '' = sem nota; MANUAL_NOTE = texto livre; senão, uma das NOTE_PRESETS. */
  const [notePreset, setNotePreset] = useState('');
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
      setNotePreset('');
      return;
    }
    punch.mutate(body, {
      onSuccess: () => {
        notify({
          title: `${ENTRY_TYPE_LABEL[type]} registada`,
          intent: 'success',
        });
        setNote('');
        setNotePreset('');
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
          <section className="relative overflow-hidden rounded-[28px] border-2 border-white/80 p-4 shadow-[0_10px_40px_rgba(30,64,140,0.18)]">
            {/* Fundo: salão desfocado, como no desenho (ponto.jpg) */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 scale-110 bg-cover bg-center blur-2xl"
              style={{ backgroundImage: 'url(/images/assiduidade.png)' }}
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/70 via-white/55 to-info-subtle/80"
            />

            <div className="relative rounded-[24px] border border-white/80 bg-white/35 px-4 pb-5 pt-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md">
              <div className="text-center">
                <span
                  aria-hidden
                  style={{
                    backgroundImage:
                      'linear-gradient(180deg, #4f94f5 0%, #2563d8 100%)',
                  }}
                  className="mx-auto flex h-[60px] w-[60px] items-center justify-center rounded-[16px] text-white shadow-[0_6px_14px_rgba(37,99,216,0.35)]"
                >
                  <CalendarDays size={32} strokeWidth={1.8} />
                </span>
                <h2 className="mt-3 font-display text-[28px] font-extrabold leading-tight text-brand">
                  Marcar ponto
                </h2>
                <p className="font-body text-lg text-brand/80">{dateLabel}</p>
                <p
                  className="font-display text-[64px] font-extrabold leading-none tabular-nums text-brand"
                  aria-live="off"
                  aria-label={`Hora actual ${clock}`}
                >
                  {clock}
                </p>
                <div className="mt-4 flex items-center justify-center gap-4">
                  <Badge
                    solid
                    intent={STATE_LABEL[shownState].intent}
                    className="px-4 py-1.5 text-lg"
                  >
                    {STATE_LABEL[shownState].label}
                  </Badge>
                  <span aria-hidden className="h-7 w-px bg-brand/25" />
                  <span className="font-body text-lg font-bold text-brand">
                    Hoje: {fmtMin(liveMinutes)}
                  </span>
                </div>
              </div>

              <div
                className={cn(
                  'mt-4 grid gap-3',
                  nextTypes.length > 1 && 'grid-cols-2',
                )}
              >
                {nextTypes.map((n) => {
                  const Icon = TYPE_ICON[n.type];
                  return (
                    <Button
                      key={n.type}
                      size="md"
                      className={cn(
                        'w-full !rounded-[16px] py-4 text-base font-bold shadow-[0_6px_14px_rgba(15,31,61,0.25)]',
                        '!text-white',
                        n.type !== 'CLOCK_OUT' && '!bg-brand',
                      )}
                      style={
                        n.type === 'CLOCK_OUT'
                          ? { backgroundColor: '#c0291d' }
                          : undefined
                      }
                      intent={n.type === 'CLOCK_OUT' ? 'danger' : 'primary'}
                      loading={punch.isPending}
                      onClick={() => void doPunch(n.type)}
                    >
                      <Icon size={22} aria-hidden /> {n.label}
                    </Button>
                  );
                })}
              </div>
            </div>

            <div className="relative mt-9 space-y-2">
              <div className="relative">
                <label
                  htmlFor="ta-note-preset"
                  className="absolute -top-[26px] left-5 z-10 px-1 font-body text-base font-medium text-brand"
                >
                  Nota (opcional)
                </label>
                <NativeSelect
                  id="ta-note-preset"
                  className="w-full [&_select]:rounded-[24px] [&_select]:border-2 [&_select]:border-white/90 [&_select]:bg-white/50 [&_select]:px-5 [&_select]:py-4 [&_select]:text-lg [&_select]:font-semibold [&_select]:text-brand [&_select]:shadow-sm [&_select]:backdrop-blur-sm"
                  value={notePreset}
                  onChange={(e) => {
                    const v = e.target.value;
                    setNotePreset(v);
                    setNote(v === MANUAL_NOTE ? '' : v);
                  }}
                >
                  <option value="">Sem nota</option>
                  {NOTE_PRESETS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                  <option value={MANUAL_NOTE}>
                    Outro (escrever manualmente)
                  </option>
                </NativeSelect>
              </div>
              {notePreset === MANUAL_NOTE && (
                <FormField label="Nota manual" htmlFor="ta-note">
                  <Input
                    id="ta-note"
                    value={note}
                    maxLength={300}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Escreva a sua nota"
                  />
                </FormField>
              )}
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
          </section>

          <TodayEntriesCard
            entries={d.entries}
            tz={tz}
            onRequestCorrection={() => setShowCorrection(true)}
          >
            <MyCorrections />
          </TodayEntriesCard>

          <MyDailyRecord date={d.today} />

          <OwnDataExport />

          {showCorrection && (
            <CorrectionModal onClose={() => setShowCorrection(false)} />
          )}
        </div>
      )}
    </QueryBoundary>
  );
}

/** Apuramento do próprio dia — mesma tabela da aba Assiduidade. */
function MyDailyRecord({ date }: { date: string }) {
  const me = useCurrentUser();
  const days = useTa<DaysResponse>(
    '/records/days',
    { date, userId: me.data?.id },
    { enabled: Boolean(me.data?.id) },
  );
  const rows = days.data?.data ?? [];

  return (
    <Section
      title="Apuramento diário"
      hint="Calculado a partir do horário e das suas marcações."
      className="lg:col-span-2"
    >
      {days.isLoading ? (
        <p className="font-body text-sm text-ink-muted">A carregar…</p>
      ) : days.isError ? (
        <EmptyState
          variant="inline"
          title="Não foi possível carregar o apuramento"
        />
      ) : rows.length === 0 ? (
        <EmptyState variant="inline" title="Ainda sem apuramento para hoje" />
      ) : (
        <SimpleTable
          caption="Apuramento diário"
          columns={[
            'Colaborador',
            'Estado',
            'Entrada',
            'Saída',
            'Previstas',
            'Trabalhadas',
            'Atraso',
            'Extra',
            'Saldo',
          ]}
        >
          {rows.map((r) => (
            <tr key={r.id}>
              <td className={`${TD} font-semibold`}>{r.userName}</td>
              <td className={TD}>
                <StatusBadge
                  value={r.status}
                  map={DAY_STATUS_SOLID}
                  variant="pill"
                />
              </td>
              <td className={`${TD} tabular-nums`}>{timeOf(r.firstIn)}</td>
              <td className={`${TD} tabular-nums`}>{timeOf(r.lastOut)}</td>
              <td className={`${TD} tabular-nums`}>
                {fmtMin(r.expectedMinutes)}
              </td>
              <td className={`${TD} tabular-nums`}>
                {fmtMin(r.workedMinutes)}
              </td>
              <td className={`${TD} tabular-nums`}>
                {r.lateMinutes ? `${r.lateMinutes} min` : '—'}
              </td>
              <td className={`${TD} tabular-nums`}>
                {r.overtimeMinutes ? fmtMin(r.overtimeMinutes) : '—'}
              </td>
              <td
                className={`${TD} tabular-nums ${balanceClass(r.balanceMinutes)}`}
              >
                {fmtMin(r.balanceMinutes)}
              </td>
            </tr>
          ))}
        </SimpleTable>
      )}
    </Section>
  );
}

/** Lei n.º 22/11: o colaborador exporta todos os dados de ponto que lhe dizem respeito. */
function OwnDataExport() {
  const notify = useToast();
  const [busy, setBusy] = useState(false);

  async function exportData(format: 'json' | 'pdf') {
    setBusy(true);
    try {
      await downloadTaMyData(format);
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
    <ArtCard
      className="lg:col-span-2"
      title="Os meus dados"
      description="Marcações, dias apurados, justificações, horas extra e banco de horas. A localização é anonimizada passado o prazo de retenção da empresa."
    >
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              intent="secondary"
              loading={busy}
              className="cursor-pointer !rounded-pill border-2 border-brand !bg-white px-5 py-1.5 text-sm font-bold !text-brand shadow-sm transition duration-200 hover:-translate-y-0.5 hover:!bg-brand hover:!text-white hover:shadow-md active:translate-y-0"
            >
              <Download size={16} aria-hidden /> Exportar os meus dados
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onSelect={() => void exportData('json')}>
              Exportar JSON
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void exportData('pdf')}>
              Exportar PDF
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <p className="font-body text-xs text-brand/80">
          Recebe um ficheiro (JSON ou PDF) com tudo o que o ponto regista sobre
          si.
        </p>
      </div>
    </ArtCard>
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
