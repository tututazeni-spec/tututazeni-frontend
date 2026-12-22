// components/attendance/ta/format.ts
// Formatação e datas do módulo Time & Attendance. Durações em MINUTOS; datas como 'AAAA-MM-DD'.

import type { StatusBadgeMap } from '@/lib/statusBadge';
import type {
  AlertKind,
  AssignmentScope,
  DayStatus,
  EntrySource,
  EntryType,
  OvertimeDayType,
  OvertimeStatus,
  RequestStatus,
  ScheduleType,
  ShiftKind,
  SwapStatus,
  YMD,
} from './types';

/** 510 → «8h30»; negativos com sinal. */
export function fmtMin(min: number | null | undefined): string {
  const m = Math.round(min ?? 0);
  const sign = m < 0 ? '-' : '';
  const abs = Math.abs(m);
  const h = Math.floor(abs / 60);
  const r = abs % 60;
  return r === 0 ? `${sign}${h}h` : `${sign}${h}h${String(r).padStart(2, '0')}`;
}

/** Horas decimais com 1 casa («8,5 h»). */
export function fmtHours(min: number | null | undefined): string {
  return `${((min ?? 0) / 60).toLocaleString('pt-PT', { maximumFractionDigits: 1 })} h`;
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Dia de calendário local do browser (o servidor trabalha no fuso do tenant). */
export function todayYmd(): YMD {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function addDaysYmd(ymd: YMD, days: number): YMD {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function monthRange(ymd: YMD): { from: YMD; to: YMD } {
  const [y, m] = ymd.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${y}-${pad2(m)}-01`, to: `${y}-${pad2(m)}-${pad2(last)}` };
}

export function mondayOf(ymd: YMD): YMD {
  const wd = new Date(`${ymd}T00:00:00Z`).getUTCDay();
  return addDaysYmd(ymd, -((wd + 6) % 7));
}

export function eachDayYmd(from: YMD, to: YMD): YMD[] {
  const out: YMD[] = [];
  for (let d = from; d <= to; d = addDaysYmd(d, 1)) out.push(d);
  return out;
}

export const WEEKDAY_SHORT = [
  'Dom',
  'Seg',
  'Ter',
  'Qua',
  'Qui',
  'Sex',
  'Sáb',
] as const;
export const WEEKDAY_LONG = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
] as const;

export function weekdayOfYmd(ymd: YMD): number {
  return new Date(`${ymd}T00:00:00Z`).getUTCDay();
}

/** «dd/mm» a partir de AAAA-MM-DD. */
export function shortDate(ymd: YMD): string {
  const [, m, d] = ymd.split('-');
  return `${d}/${m}`;
}

/** Hora local «HH:mm» de um instante ISO no fuso do tenant. */
export function timeOf(
  iso: string | null | undefined,
  timeZone = 'Africa/Luanda',
): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('pt-PT', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  });
}

export function dateTimeOf(
  iso: string | null | undefined,
  timeZone = 'Africa/Luanda',
): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  });
}

const OK = 'bg-success-subtle text-success-ink';
const WARN = 'bg-warning-subtle text-warning-ink';
const BAD = 'bg-danger-subtle text-danger-ink';
const INFO = 'bg-info-subtle text-info-ink';
const NEUTRAL = 'bg-surface-sunken text-ink-muted';

export const DAY_STATUS_BADGE: StatusBadgeMap<DayStatus> = {
  PRESENT: { label: 'Presente', cls: OK },
  LATE: { label: 'Atraso', cls: WARN },
  EARLY_LEAVE: { label: 'Saída antecipada', cls: WARN },
  JUSTIFIED_ABSENCE: { label: 'Falta justificada', cls: INFO },
  UNJUSTIFIED_ABSENCE: { label: 'Falta injustificada', cls: BAD },
  DAY_OFF: { label: 'Folga', cls: NEUTRAL },
  HOLIDAY: { label: 'Feriado', cls: NEUTRAL },
  LEAVE: { label: 'Férias/Licença', cls: INFO },
  INCOMPLETE: { label: 'Incompleto', cls: WARN },
};

/** Versão cheia de DAY_STATUS_BADGE: cada estado com a sua cor e letras brancas. */
export const DAY_STATUS_SOLID: StatusBadgeMap<DayStatus> = {
  PRESENT: { label: 'Presente', cls: 'bg-success text-white' },
  LATE: { label: 'Atraso', cls: 'bg-warning text-white' },
  EARLY_LEAVE: { label: 'Saída antecipada', cls: 'bg-accent-hover text-white' },
  JUSTIFIED_ABSENCE: { label: 'Falta justificada', cls: 'bg-info text-white' },
  UNJUSTIFIED_ABSENCE: {
    label: 'Falta injustificada',
    cls: 'bg-danger text-white',
  },
  DAY_OFF: { label: 'Folga', cls: 'bg-ink-muted text-white' },
  HOLIDAY: { label: 'Feriado', cls: 'bg-brand-muted text-white' },
  LEAVE: { label: 'Férias/Licença', cls: 'bg-brand text-white' },
  INCOMPLETE: { label: 'Incompleto', cls: 'bg-brand-mid text-white' },
};

export const REQUEST_STATUS_BADGE: StatusBadgeMap<RequestStatus> = {
  PENDING: { label: 'Por decidir', cls: WARN },
  APPROVED: { label: 'Aprovado', cls: OK },
  REJECTED: { label: 'Rejeitado', cls: BAD },
  CANCELLED: { label: 'Cancelado', cls: NEUTRAL },
};

export const OVERTIME_STATUS_BADGE: StatusBadgeMap<OvertimeStatus> = {
  PENDING: { label: 'Aguarda gestor', cls: WARN },
  PENDING_HR: { label: 'Aguarda RH', cls: WARN },
  APPROVED: { label: 'Aprovado', cls: OK },
  REJECTED: { label: 'Rejeitado', cls: BAD },
  RETURNED: { label: 'Devolvido', cls: INFO },
  CANCELLED: { label: 'Cancelado', cls: NEUTRAL },
};

/** Versão cheia de OVERTIME_STATUS_BADGE: cada estado com a sua cor e letras brancas. */
export const OVERTIME_STATUS_SOLID: StatusBadgeMap<OvertimeStatus> = {
  PENDING: { label: 'Aguarda gestor', cls: 'bg-warning text-white' },
  PENDING_HR: { label: 'Aguarda RH', cls: 'bg-warning text-white' },
  APPROVED: { label: 'Aprovado', cls: 'bg-success text-white' },
  REJECTED: { label: 'Rejeitado', cls: 'bg-danger text-white' },
  RETURNED: { label: 'Devolvido', cls: 'bg-info text-white' },
  CANCELLED: { label: 'Cancelado', cls: 'bg-ink-muted text-white' },
};

export const SWAP_STATUS_BADGE: StatusBadgeMap<SwapStatus> = {
  PENDING_PEER: { label: 'Aguarda o colega', cls: WARN },
  PENDING_MANAGER: { label: 'Aguarda o gestor', cls: WARN },
  APPROVED: { label: 'Aprovada', cls: OK },
  REJECTED: { label: 'Rejeitada', cls: BAD },
  CANCELLED: { label: 'Cancelada', cls: NEUTRAL },
};

export const ENTRY_TYPE_LABEL: Record<EntryType, string> = {
  CLOCK_IN: 'Entrada',
  BREAK_START: 'Início de intervalo',
  BREAK_END: 'Fim de intervalo',
  CLOCK_OUT: 'Saída',
};

export const ENTRY_SOURCE_LABEL: Record<EntrySource, string> = {
  WEB: 'Web',
  MOBILE: 'Telemóvel',
  QR: 'QR do local',
  DEVICE: 'Terminal',
  IMPORT: 'Importação',
  MANUAL: 'Manual',
};

export const SCHEDULE_TYPE_LABEL: Record<ScheduleType, string> = {
  FIXED: 'Fixo',
  FLEXIBLE: 'Flexível',
  SHIFTS: 'Por turnos',
  PART_TIME: 'Tempo parcial',
  EXEMPT: 'Isenção de horário',
};

export const SCOPE_LABEL: Record<AssignmentScope, string> = {
  COMPANY: 'Empresa',
  DEPARTMENT: 'Departamento',
  TEAM: 'Equipa',
  POSITION: 'Cargo',
  LOCATION: 'Local',
  USER: 'Individual',
};

export const SHIFT_KIND_LABEL: Record<ShiftKind, string> = {
  MORNING: 'Manhã',
  AFTERNOON: 'Tarde',
  NIGHT: 'Noite',
  OFF: 'Folga',
  ON_CALL: 'Prevenção',
};

export const DAY_TYPE_LABEL: Record<OvertimeDayType, string> = {
  WORKDAY: 'Dia útil',
  REST_DAY: 'Descanso',
  HOLIDAY: 'Feriado',
  NIGHT: 'Nocturno',
};

export const ALERT_KIND_LABEL: Record<AlertKind, string> = {
  RECURRENT_LATE: 'Atrasos recorrentes',
  CONSECUTIVE_ABSENCE: 'Faltas consecutivas',
  MISSING_ENTRY: 'Marcação em falta',
  SUSPICIOUS_ENTRY: 'Marcação suspeita',
  OVERTIME_EXCESS: 'Excesso de horas extra',
  REST_VIOLATION: 'Descanso mínimo',
  TIMEBANK_EXPIRING: 'Horas a expirar',
  TIMEBANK_LIMIT: 'Saldo fora dos limites',
};

export const HOLIDAY_KIND_LABEL: Record<string, string> = {
  NATIONAL: 'Nacional',
  LOCAL: 'Local',
  COMPANY: 'Empresa',
  BRIDGE: 'Ponte',
  CLOSURE: 'Encerramento',
};
