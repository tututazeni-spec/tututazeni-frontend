// components/attendance/ta/SettingsModal.tsx
// Definições do módulo (ADMIN/RH): regras legais e políticas por tenant — NADA fica fixo no código.
// Os valores de partida devem ser validados contra a Lei Geral do Trabalho em vigor em Angola.

'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useTa, useTaMutation } from '@/hooks/useTimeAttendance';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { FormField } from '@/components/ui/FormField';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Modal, ModalContent } from '@/components/ui/Modal';
import {
  HOLIDAY_KIND_LABEL,
  ENTRY_SOURCE_LABEL,
  shortDate,
  todayYmd,
} from './format';
import type {
  EntrySource,
  Holiday,
  JustificationType,
  TaSettings,
} from './types';

type Group =
  | 'LEGAL'
  | 'OVERTIME'
  | 'CLOCK'
  | 'TIMEBANK'
  | 'SHIFTS'
  | 'ALERTS'
  | 'HOLIDAYS'
  | 'JUSTIFICATIONS';

type NumKey = {
  [K in keyof TaSettings]: TaSettings[K] extends number ? K : never;
}[keyof TaSettings];

interface NumField {
  key: NumKey;
  label: string;
  hint?: string;
}

const NUM_FIELDS: Record<
  Exclude<Group, 'HOLIDAYS' | 'JUSTIFICATIONS'>,
  NumField[]
> = {
  LEGAL: [
    { key: 'dailyNormalMinutes', label: 'Horas normais por dia (min)' },
    { key: 'weeklyNormalMinutes', label: 'Horas normais por semana (min)' },
    {
      key: 'minRestBetweenShiftsMin',
      label: 'Descanso mínimo entre turnos (min)',
    },
    { key: 'maxConsecutiveDays', label: 'Máximo de dias de trabalho seguidos' },
    { key: 'nightPremiumPct', label: 'Acréscimo nocturno (%)' },
  ],
  OVERTIME: [
    {
      key: 'overtimeDailyLimitMin',
      label: 'Limite diário (min)',
      hint: '0 = sem limite',
    },
    { key: 'overtimeWeeklyLimitMin', label: 'Limite semanal (min)' },
    { key: 'overtimeMonthlyLimitMin', label: 'Limite mensal (min)' },
    { key: 'overtimeAnnualLimitMin', label: 'Limite anual (min)' },
    {
      key: 'overtimeHrThresholdMin',
      label: 'Acima disto precisa do RH (min)',
      hint: '0 = só ao exceder limites',
    },
    { key: 'overtimeWarnPct', label: 'Alertar a partir de (% do limite)' },
  ],
  CLOCK: [
    {
      key: 'duplicateWindowSeconds',
      label: 'Janela de marcações duplicadas (s)',
    },
    { key: 'lateToleranceMinutes', label: 'Tolerância de entrada (min)' },
    {
      key: 'earlyLeaveToleranceMin',
      label: 'Tolerância de saída antecipada (min)',
    },
    { key: 'roundingMinutes', label: 'Arredondamento (min)' },
    { key: 'retentionDays', label: 'Retenção dos registos (dias)' },
  ],
  TIMEBANK: [
    { key: 'timeBankMinBalanceMin', label: 'Saldo mínimo (min)' },
    { key: 'timeBankMaxBalanceMin', label: 'Saldo máximo (min)' },
    {
      key: 'timeBankExpiryDays',
      label: 'Prazo de validade das horas (dias)',
      hint: '0 = não expiram',
    },
  ],
  SHIFTS: [
    { key: 'swapMinNoticeHours', label: 'Antecedência mínima das trocas (h)' },
    {
      key: 'publishMinNoticeHours',
      label: 'Antecedência mínima da publicação (h)',
    },
  ],
  ALERTS: [
    { key: 'alertLateCount', label: 'Atrasos que disparam alerta' },
    { key: 'alertLateWindowDays', label: 'Janela dos atrasos (dias)' },
    { key: 'alertAbsenceConsecutive', label: 'Faltas injustificadas seguidas' },
    {
      key: 'alertTimeBankExpiryDays',
      label: 'Aviso de horas a expirar (dias)',
    },
  ],
};

const RATE_KEYS = ['WORKDAY', 'REST_DAY', 'HOLIDAY', 'NIGHT'] as const;
const RATE_LABEL: Record<(typeof RATE_KEYS)[number], string> = {
  WORKDAY: 'Dia útil',
  REST_DAY: 'Descanso',
  HOLIDAY: 'Feriado',
  NIGHT: 'Nocturno',
};

export function SettingsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [group, setGroup] = useState<Group>('LEGAL');
  const settings = useTa<TaSettings>('/settings', undefined, { enabled: open });
  return (
    <Modal open={open} onOpenChange={(o) => !o && onClose()}>
      <ModalContent
        title="Definições de Presenças e Horários"
        description="Regras legais e políticas da empresa. Os valores iniciais devem ser validados contra a Lei Geral do Trabalho em vigor."
        className="max-w-4xl"
      >
        <PeriodPills
          label="Grupo de definições"
          options={[
            { value: 'LEGAL' as Group, label: 'Regras legais' },
            { value: 'OVERTIME' as Group, label: 'Horas extra' },
            { value: 'CLOCK' as Group, label: 'Registo de ponto' },
            { value: 'TIMEBANK' as Group, label: 'Banco de horas' },
            { value: 'SHIFTS' as Group, label: 'Turnos' },
            { value: 'ALERTS' as Group, label: 'Alertas' },
            { value: 'HOLIDAYS' as Group, label: 'Feriados' },
            { value: 'JUSTIFICATIONS' as Group, label: 'Justificações' },
          ]}
          value={group}
          onChange={setGroup}
          className="mb-4"
        />
        <QueryBoundary
          query={settings}
          errorTitle="Não foi possível carregar as definições"
        >
          {(s) =>
            group === 'HOLIDAYS' ? (
              <Holidays />
            ) : group === 'JUSTIFICATIONS' ? (
              <JustificationTypes />
            ) : (
              <SettingsForm
                key={`${group}-${s.id}`}
                group={group}
                settings={s}
                onSaved={onClose}
              />
            )
          }
        </QueryBoundary>
      </ModalContent>
    </Modal>
  );
}

function SettingsForm({
  group,
  settings,
  onSaved,
}: {
  group: Exclude<Group, 'HOLIDAYS' | 'JUSTIFICATIONS'>;
  settings: TaSettings;
  onSaved: () => void;
}) {
  const notify = useToast();
  const save = useTaMutation<Record<string, unknown>>('put', '/settings');
  const [nums, setNums] = useState<Partial<Record<NumKey, string>>>({});
  const [rates, setRates] = useState<Record<string, string>>({});
  const [extra, setExtra] = useState<Partial<TaSettings>>({});
  const value = <K extends keyof TaSettings>(k: K): TaSettings[K] =>
    (extra[k] ?? settings[k]) as TaSettings[K];

  function submit() {
    const body: Record<string, unknown> = { ...extra };
    for (const f of NUM_FIELDS[group]) {
      const raw = nums[f.key];
      if (
        raw !== undefined &&
        raw.trim() !== '' &&
        Number(raw) !== settings[f.key]
      )
        body[f.key] = Number(raw);
    }
    if (group === 'OVERTIME' && Object.keys(rates).length) {
      body.overtimeRates = {
        ...settings.overtimeRates,
        ...Object.fromEntries(
          Object.entries(rates).map(([k, v]) => [k, Number(v)]),
        ),
      };
    }
    if (Object.keys(body).length === 0) {
      onSaved();
      return;
    }
    save.mutate(body, {
      onSuccess: () => {
        notify({
          title: 'Definições guardadas',
          description: 'A alteração fica registada na auditoria.',
          intent: 'success',
        });
        onSaved();
      },
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {NUM_FIELDS[group].map((f) => (
          <FormField
            key={f.key}
            label={f.label}
            htmlFor={`ta-set-${f.key}`}
            hint={f.hint}
          >
            <Input
              id={`ta-set-${f.key}`}
              type="number"
              min={0}
              value={nums[f.key] ?? String(settings[f.key])}
              onChange={(e) =>
                setNums((n) => ({ ...n, [f.key]: e.target.value }))
              }
            />
          </FormField>
        ))}
        {group === 'LEGAL' && (
          <>
            <FormField
              label="Início do período nocturno"
              htmlFor="ta-set-nstart"
            >
              <Input
                id="ta-set-nstart"
                type="time"
                value={value('nightStart')}
                onChange={(e) =>
                  setExtra((x) => ({ ...x, nightStart: e.target.value }))
                }
              />
            </FormField>
            <FormField label="Fim do período nocturno" htmlFor="ta-set-nend">
              <Input
                id="ta-set-nend"
                type="time"
                value={value('nightEnd')}
                onChange={(e) =>
                  setExtra((x) => ({ ...x, nightEnd: e.target.value }))
                }
              />
            </FormField>
            <FormField label="Fuso horário da empresa" htmlFor="ta-set-tz">
              <Input
                id="ta-set-tz"
                value={value('timezone')}
                onChange={(e) =>
                  setExtra((x) => ({ ...x, timezone: e.target.value }))
                }
              />
            </FormField>
          </>
        )}
      </div>

      {group === 'OVERTIME' && (
        <>
          <fieldset>
            <legend className="mb-1 font-body text-sm font-semibold text-ink">
              Majorações (multiplicador)
            </legend>
            <div className="grid gap-3 sm:grid-cols-4">
              {RATE_KEYS.map((k) => (
                <FormField
                  key={k}
                  label={RATE_LABEL[k]}
                  htmlFor={`ta-set-rate-${k}`}
                >
                  <Input
                    id={`ta-set-rate-${k}`}
                    inputMode="decimal"
                    value={rates[k] ?? String(settings.overtimeRates[k] ?? '')}
                    onChange={(e) =>
                      setRates((r) => ({
                        ...r,
                        [k]: e.target.value.replace(',', '.'),
                      }))
                    }
                  />
                </FormField>
              ))}
            </div>
          </fieldset>
          <FormField label="Ao exceder o limite" htmlFor="ta-set-policy">
            <NativeSelect
              id="ta-set-policy"
              value={value('overtimeOverLimitPolicy')}
              onChange={(e) =>
                setExtra((x) => ({
                  ...x,
                  overtimeOverLimitPolicy: e.target
                    .value as TaSettings['overtimeOverLimitPolicy'],
                }))
              }
            >
              <option value="REINFORCED">Exigir aprovação do RH</option>
              <option value="BLOCK">Bloquear o pedido</option>
            </NativeSelect>
          </FormField>
        </>
      )}

      {group === 'CLOCK' && (
        <div className="space-y-2">
          <fieldset>
            <legend className="mb-1 font-body text-sm font-semibold text-ink">
              Métodos de marcação activos
            </legend>
            <div className="flex flex-wrap gap-3">
              {(Object.keys(ENTRY_SOURCE_LABEL) as EntrySource[]).map((m) => (
                <label
                  key={m}
                  className="flex items-center gap-1.5 font-body text-sm text-ink"
                >
                  <Checkbox
                    checked={value('enabledMethods').includes(m)}
                    onChange={(e) =>
                      setExtra((x) => {
                        const cur = x.enabledMethods ?? settings.enabledMethods;
                        return {
                          ...x,
                          enabledMethods: e.target.checked
                            ? [...cur, m]
                            : cur.filter((v) => v !== m),
                        };
                      })
                    }
                  />
                  {ENTRY_SOURCE_LABEL[m]}
                </label>
              ))}
            </div>
          </fieldset>
          <Check
            label="Pedir localização na marcação (geolocalização)"
            checked={value('geoEnabled')}
            onChange={(v) => setExtra((x) => ({ ...x, geoEnabled: v }))}
          />
          <Check
            label="Exigir localização para marcar"
            checked={value('geoRequired')}
            onChange={(v) => setExtra((x) => ({ ...x, geoRequired: v }))}
          />
          <Check
            label="Informar e pedir consentimento (Lei n.º 22/11)"
            checked={value('requireConsent')}
            onChange={(v) => setExtra((x) => ({ ...x, requireConsent: v }))}
          />
          <RetentionPanel days={settings.retentionDays} />
        </div>
      )}

      {group === 'TIMEBANK' && (
        <div className="space-y-2">
          <Check
            label="Banco de horas activo"
            checked={value('timeBankEnabled')}
            onChange={(v) => setExtra((x) => ({ ...x, timeBankEnabled: v }))}
          />
          <Check
            label="Permitir saldo negativo"
            checked={value('timeBankAllowNegative')}
            onChange={(v) =>
              setExtra((x) => ({ ...x, timeBankAllowNegative: v }))
            }
          />
          <FormField label="Horas expiradas" htmlFor="ta-set-expiry">
            <NativeSelect
              id="ta-set-expiry"
              value={value('timeBankExpiryPolicy')}
              onChange={(e) =>
                setExtra((x) => ({
                  ...x,
                  timeBankExpiryPolicy: e.target
                    .value as TaSettings['timeBankExpiryPolicy'],
                }))
              }
            >
              <option value="LOSE">Perdem-se</option>
              <option value="PAY">Convertem-se em pagamento</option>
            </NativeSelect>
          </FormField>
        </div>
      )}

      <div className="flex justify-end gap-2 border-t border-border pt-3">
        <Button intent="secondary" onClick={onSaved}>
          Fechar
        </Button>
        <Button loading={save.isPending} onClick={submit}>
          Guardar
        </Button>
      </div>
    </div>
  );
}

interface RetentionResult {
  dryRun: boolean;
  cutoff: string;
  entries: number;
}

/** Aplica já a retenção: a localização das marcações antigas é anonimizada (a marcação fica). */
function RetentionPanel({ days }: { days: number }) {
  const notify = useToast();
  const run = useTaMutation<{ dryRun: boolean }, RetentionResult>(
    'post',
    '/privacy/retention/run',
  );

  function apply(dryRun: boolean) {
    run.mutate(
      { dryRun },
      {
        onSuccess: (r) =>
          notify({
            title: dryRun ? 'Simulação concluída' : 'Retenção aplicada',
            description:
              r.entries === 0
                ? `Nenhuma marcação anterior a ${r.cutoff} tem localização.`
                : dryRun
                  ? `${r.entries} marcação(ões) anteriores a ${r.cutoff} perderiam a localização.`
                  : `${r.entries} marcação(ões) anteriores a ${r.cutoff} ficaram sem localização.`,
            intent: 'success',
          }),
      },
    );
  }

  return (
    <div className="mt-2 space-y-2 rounded-control border border-border p-3">
      <p className="font-body text-xs text-ink-muted">
        Passados {days} dias, a localização das marcações é anonimizada
        automaticamente todas as noites. A marcação (hora e tipo) mantém-se: é
        prova laboral e alimenta a folha.
      </p>
      <div className="flex gap-2">
        <Button
          size="sm"
          intent="secondary"
          loading={run.isPending}
          onClick={() => apply(true)}
        >
          Simular
        </Button>
        <Button size="sm" loading={run.isPending} onClick={() => apply(false)}>
          Aplicar agora
        </Button>
      </div>
    </div>
  );
}

function Check({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 font-body text-sm text-ink">
      <Checkbox
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}

// ─── Feriados ─────────────────────────────────────────────────────────────────

function Holidays() {
  const notify = useToast();
  const year = new Date().getFullYear();
  const list = useTa<Holiday[]>('/settings/holidays', { year });
  const create = useTaMutation<Record<string, unknown>>(
    'post',
    '/settings/holidays',
  );
  const remove = useTaMutation<string>(
    'delete',
    (id) => `/settings/holidays/${id}`,
  );
  const [date, setDate] = useState(todayYmd());
  const [name, setName] = useState('');
  const [kind, setKind] = useState('NATIONAL');
  const [recurring, setRecurring] = useState(false);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-5">
        <FormField label="Data" htmlFor="ta-hol-date">
          <Input
            id="ta-hol-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </FormField>
        <div className="sm:col-span-2">
          <FormField label="Nome" htmlFor="ta-hol-name">
            <Input
              id="ta-hol-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>
        </div>
        <FormField label="Tipo" htmlFor="ta-hol-kind">
          <NativeSelect
            id="ta-hol-kind"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            {Object.entries(HOLIDAY_KIND_LABEL).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <div className="flex items-end gap-2">
          <label className="flex items-center gap-1 pb-3 font-body text-xs text-ink-muted">
            <Checkbox
              checked={recurring}
              onChange={(e) => setRecurring(e.target.checked)}
            />{' '}
            Anual
          </label>
          <Button
            disabled={name.trim().length < 2}
            loading={create.isPending}
            onClick={() =>
              create.mutate(
                { date, name: name.trim(), kind, recurring },
                {
                  onSuccess: () => {
                    notify({ title: 'Feriado adicionado', intent: 'success' });
                    setName('');
                  },
                },
              )
            }
          >
            Adicionar
          </Button>
        </div>
      </div>
      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar os feriados"
      >
        {(rows) => (
          <ul className="max-h-72 divide-y divide-border overflow-y-auto font-body text-sm">
            {rows.length === 0 && (
              <li className="py-2 text-ink-muted">
                Ainda sem feriados — o calendário é configurável, nada vem fixo.
              </li>
            )}
            {rows.map((h) => (
              <li key={h.id} className="flex items-center gap-3 py-1.5">
                <span className="w-14 tabular-nums text-ink-muted">
                  {shortDate(h.date.slice(0, 10))}
                </span>
                <span className="text-ink">{h.name}</span>
                <span className="text-xs text-ink-muted">
                  {HOLIDAY_KIND_LABEL[h.kind]}
                  {h.recurring ? ' · anual' : ''}
                </span>
                <Button
                  size="icon"
                  intent="ghostDanger"
                  className="ml-auto"
                  aria-label={`Remover ${h.name}`}
                  onClick={() => remove.mutate(h.id)}
                >
                  <Trash2 size={14} aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </QueryBoundary>
    </div>
  );
}

// ─── Tipos de justificação ────────────────────────────────────────────────────

function JustificationTypes() {
  const notify = useToast();
  const list = useTa<JustificationType[]>('/settings/justification-types');
  const upsert = useTaMutation<Record<string, unknown>>(
    'post',
    '/settings/justification-types',
  );
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [paid, setPaid] = useState(true);
  const [needsFile, setNeedsFile] = useState(false);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-5">
        <FormField label="Código" htmlFor="ta-jt-code" hint="A-Z, 0-9, _">
          <Input
            id="ta-jt-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
        </FormField>
        <div className="sm:col-span-2">
          <FormField label="Nome" htmlFor="ta-jt-name">
            <Input
              id="ta-jt-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>
        </div>
        <div className="flex flex-col justify-end gap-1 pb-1 font-body text-xs text-ink-muted">
          <label className="flex items-center gap-1">
            <Checkbox
              checked={paid}
              onChange={(e) => setPaid(e.target.checked)}
            />{' '}
            Com remuneração
          </label>
          <label className="flex items-center gap-1">
            <Checkbox
              checked={needsFile}
              onChange={(e) => setNeedsFile(e.target.checked)}
            />{' '}
            Exige anexo
          </label>
        </div>
        <div className="flex items-end">
          <Button
            disabled={!/^[A-Z0-9_]{2,30}$/.test(code) || name.trim().length < 2}
            loading={upsert.isPending}
            onClick={() =>
              upsert.mutate(
                {
                  code,
                  name: name.trim(),
                  paid,
                  requiresAttachment: needsFile,
                },
                {
                  onSuccess: () => {
                    notify({ title: 'Tipo guardado', intent: 'success' });
                    setCode('');
                    setName('');
                  },
                },
              )
            }
          >
            Guardar
          </Button>
        </div>
      </div>
      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar os tipos"
      >
        {(rows) => (
          <ul className="divide-y divide-border font-body text-sm">
            {rows.map((t) => (
              <li
                key={t.id}
                className="flex flex-wrap items-center gap-3 py-1.5"
              >
                <code className="text-xs text-ink-muted">{t.code}</code>
                <span
                  className={
                    t.active ? 'text-ink' : 'text-ink-muted line-through'
                  }
                >
                  {t.name}
                </span>
                <span className="text-xs text-ink-muted">
                  {t.paid ? 'com remuneração' : 'sem remuneração'}
                  {t.requiresAttachment ? ' · exige anexo' : ''}
                </span>
                <Button
                  size="xs"
                  intent="ghost"
                  className="ml-auto"
                  onClick={() =>
                    upsert.mutate({
                      code: t.code,
                      name: t.name,
                      paid: t.paid,
                      requiresAttachment: t.requiresAttachment,
                      active: !t.active,
                    })
                  }
                >
                  {t.active ? 'Desactivar' : 'Activar'}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </QueryBoundary>
    </div>
  );
}
