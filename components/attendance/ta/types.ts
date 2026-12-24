// components/attendance/ta/types.ts
// Tipos das respostas da API Time & Attendance (backend: src/attendance/*, rota `time-attendance/*`).
// Durações sempre em MINUTOS (inteiro); datas de calendário como 'AAAA-MM-DD'.

export type YMD = string;

export interface Paginated<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export type TaTabId =
  | 'clock'
  | 'records'
  | 'schedules'
  | 'shifts'
  | 'overtime'
  | 'calendar'
  | 'timebank'
  | 'rosters'
  | 'control';

// ─── Definições ───────────────────────────────────────────────────────────────
export interface TaSettings {
  id: string;
  timezone: string;
  dailyNormalMinutes: number;
  weeklyNormalMinutes: number;
  minRestBetweenShiftsMin: number;
  maxConsecutiveDays: number;
  nightStart: string;
  nightEnd: string;
  nightPremiumPct: number;
  overtimeRates: Record<string, number>;
  overtimeDailyLimitMin: number;
  overtimeWeeklyLimitMin: number;
  overtimeMonthlyLimitMin: number;
  overtimeAnnualLimitMin: number;
  overtimeHrThresholdMin: number;
  overtimeWarnPct: number;
  overtimeOverLimitPolicy: 'BLOCK' | 'REINFORCED';
  enabledMethods: EntrySource[];
  geoEnabled: boolean;
  geoRequired: boolean;
  duplicateWindowSeconds: number;
  lateToleranceMinutes: number;
  earlyLeaveToleranceMin: number;
  roundingMinutes: number;
  requireConsent: boolean;
  retentionDays: number;
  timeBankEnabled: boolean;
  timeBankMinBalanceMin: number;
  timeBankMaxBalanceMin: number;
  timeBankAllowNegative: boolean;
  timeBankExpiryDays: number;
  timeBankExpiryPolicy: 'PAY' | 'LOSE';
  swapMinNoticeHours: number;
  publishMinNoticeHours: number;
  alertLateCount: number;
  alertLateWindowDays: number;
  alertAbsenceConsecutive: number;
  alertTimeBankExpiryDays: number;
}

export interface Holiday {
  id: string;
  date: string;
  name: string;
  kind: 'NATIONAL' | 'LOCAL' | 'COMPANY' | 'BRIDGE' | 'CLOSURE';
  location: string | null;
  recurring: boolean;
  active: boolean;
}

export interface JustificationType {
  id: string;
  code: string;
  name: string;
  paid: boolean;
  requiresAttachment: boolean;
  active: boolean;
}

// ─── Registo de ponto ─────────────────────────────────────────────────────────
export type EntryType = 'CLOCK_IN' | 'BREAK_START' | 'BREAK_END' | 'CLOCK_OUT';
export type EntrySource =
  'WEB' | 'MOBILE' | 'QR' | 'DEVICE' | 'IMPORT' | 'MANUAL';
export type ClockState = 'OUT' | 'WORKING' | 'BREAK';

export interface TimeEntry {
  id: string;
  type: EntryType;
  label: string;
  occurredAt: string;
  localDate: YMD;
  source: EntrySource;
  note: string | null;
  outsideLocation: boolean;
  locationLabel: string | null;
  offline: boolean;
  suspicious: boolean;
  correctsId: string | null;
  isVoid: boolean;
  reason: string | null;
  superseded?: boolean;
}

export interface ClockStateResponse {
  now: string;
  timezone: string;
  today: YMD;
  state: ClockState;
  nextTypes: Array<{ type: EntryType; label: string }>;
  workedMinutes: number;
  entries: TimeEntry[];
  methods: EntrySource[];
  requireConsent: boolean;
  geo: {
    enabled: boolean;
    required: boolean;
    places: Array<{ id: number; name: string }>;
  };
  pendingCorrections: number;
}

export type BoardStatus = 'WORKING' | 'BREAK' | 'DONE' | 'ABSENT' | 'OFF';

export interface BoardRow {
  userId: number;
  fullName: string;
  departmentId: number | null;
  state: ClockState;
  status: BoardStatus;
  expected: boolean;
  firstIn: string | null;
  lastOut: string | null;
  entries: number;
  workedMinutes: number;
  pending: boolean;
  pendingReasons: string[];
  outsideLocation: boolean;
}

export interface BoardResponse extends Paginated<BoardRow> {
  date: YMD;
  kpis: {
    presentNow: number;
    pendingEntries: number;
    pendingCorrections: number;
    outsideLocation: number;
    absent: number;
  };
}

export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface CorrectionRequest {
  id: string;
  userId: number;
  userName: string;
  date: string;
  action: 'ADD' | 'CHANGE' | 'VOID';
  entryId: string | null;
  proposedType: EntryType | null;
  proposedAt: string | null;
  reason: string;
  status: RequestStatus;
  reviewNote: string | null;
  createdAt: string;
}

export interface ClockDevice {
  id: string;
  name: string;
  kind: string;
  location: string | null;
  keyPrefix: string;
  active: boolean;
  lastSeenAt: string | null;
}

// ─── Assiduidade ──────────────────────────────────────────────────────────────
export type DayStatus =
  | 'PRESENT'
  | 'LATE'
  | 'EARLY_LEAVE'
  | 'JUSTIFIED_ABSENCE'
  | 'UNJUSTIFIED_ABSENCE'
  | 'DAY_OFF'
  | 'HOLIDAY'
  | 'LEAVE'
  | 'INCOMPLETE';

export interface AttDay {
  id: string;
  userId: number;
  userName: string;
  departmentId: number | null;
  date: YMD;
  status: DayStatus;
  statusLabel: string;
  expectedMinutes: number;
  workedMinutes: number;
  breakMinutes: number;
  lateMinutes: number;
  earlyLeaveMinutes: number;
  overtimeMinutes: number;
  balanceMinutes: number;
  firstIn: string | null;
  lastOut: string | null;
  hasPending: boolean;
  unpaidAbsence: boolean;
  locked: boolean;
}

export interface DaysResponse extends Paginated<AttDay> {
  from: YMD;
  to: YMD;
}

export interface AttKpis {
  from: YMD;
  to: YMD;
  expectedDays: number;
  presenceRate: number;
  absenteeismRate: number;
  lateCount: number;
  unjustifiedAbsences: number;
  justifiedAbsences: number;
  incompleteDays: number;
  lateMinutes: number;
  overtimeMinutes: number;
}

export interface SheetTotals {
  days: number;
  presentDays: number;
  lateDays: number;
  unjustifiedAbsences: number;
  justifiedAbsences: number;
  expectedMinutes: number;
  workedMinutes: number;
  lateMinutes: number;
  earlyLeaveMinutes: number;
  overtimeMinutes: number;
  balanceMinutes: number;
}

export interface SheetResponse {
  user: { id: number; fullName: string; departmentId: number | null };
  from: YMD;
  to: YMD;
  days: AttDay[];
  totals: SheetTotals;
}

export interface Justification {
  id: string;
  userId: number;
  userName: string;
  userAvatarUrl?: string | null;
  date: YMD;
  kind: 'ABSENCE' | 'LATE' | 'EARLY_LEAVE';
  typeName: string | null;
  paid: boolean | null;
  reason: string;
  attachments: string[];
  status: RequestStatus;
  reviewNote: string | null;
  createdAt: string;
}

export interface PeriodClose {
  id: string;
  startDate: YMD;
  endDate: YMD;
  departmentId: number | null;
  status: 'CLOSED' | 'REOPENED';
  closedAt: string;
  closedByName: string | null;
  payrollSynced: boolean;
  reopenReason: string | null;
  reopenRequestedByName: string | null;
}

export interface ClosePreview {
  from: YMD;
  to: YMD;
  users: number;
  pendingJustifications: number;
  pendingCorrections: number;
  unapprovedOvertime: number;
  incompleteDays: number;
  unjustifiedAbsences: number;
  blockers: string[];
  canClose: boolean;
}

// ─── Horários ─────────────────────────────────────────────────────────────────
export type ScheduleType =
  'FIXED' | 'FLEXIBLE' | 'SHIFTS' | 'PART_TIME' | 'EXEMPT';

export interface ScheduleDay {
  weekday: number;
  isWorkday: boolean;
  startTime: string | null;
  endTime: string | null;
  breakStart: string | null;
  breakEnd: string | null;
  breakMinutes: number;
  breakPaid: boolean;
  expectedMinutes: number;
  flexStartFrom: string | null;
  flexStartTo: string | null;
}

export interface Schedule {
  id: string;
  name: string;
  description: string | null;
  type: ScheduleType;
  validFrom: string;
  validTo: string | null;
  toleranceMinutes: number | null;
  roundingMinutes: number | null;
  breakDeductionMode: string;
  minDailyMinutes: number | null;
  minWeeklyMinutes: number | null;
  archived: boolean;
  days: ScheduleDay[];
  assignmentCount?: number;
}

export type AssignmentScope =
  'COMPANY' | 'DEPARTMENT' | 'TEAM' | 'POSITION' | 'LOCATION' | 'USER';

export interface ScheduleAssignment {
  id: string;
  scheduleId: string;
  schedule: { id: string; name: string; type: ScheduleType };
  scope: AssignmentScope;
  scopeRefId: number | null;
  targetName: string;
  startDate: string;
  endDate: string | null;
  reason: string | null;
}

export interface WeekPreview {
  user: { id: number; fullName: string };
  days: Array<{
    date: YMD;
    holiday: string | null;
    schedule: {
      scheduleName: string;
      isWorkday: boolean;
      startTime: string | null;
      endTime: string | null;
      expectedMinutes: number;
      scope: AssignmentScope;
    } | null;
  }>;
}

export interface ScheduleConflicts {
  from: YMD;
  to: YMD;
  overlaps: Array<{
    scope: AssignmentScope;
    scopeRefId: number | null;
    assignments: string[];
  }>;
  unassigned: Array<{
    id: number;
    fullName: string;
    firstDay: YMD;
    avatarUrl?: string | null;
  }>;
  unassignedTotal: number;
}

// ─── Turnos ───────────────────────────────────────────────────────────────────
export type ShiftKind = 'MORNING' | 'AFTERNOON' | 'NIGHT' | 'OFF' | 'ON_CALL';

export interface ShiftTemplate {
  id: string;
  name: string;
  color: string;
  kind: ShiftKind;
  startTime: string;
  endTime: string;
  crossesMidnight: boolean;
  breakMinutes: number;
  active: boolean;
}

export interface Rotation {
  id: string;
  name: string;
  pattern: Array<string | null>;
  cycleLength: number;
  active: boolean;
  members: Array<{
    id: string;
    userId: number;
    fullName: string;
    startDate: string;
    endDate: string | null;
    offset: number;
  }>;
}

export interface ShiftCell {
  id: string;
  templateId: string | null;
  status: 'DRAFT' | 'PUBLISHED' | 'CANCELLED';
  source: string;
  name: string;
  color: string;
  kind: ShiftKind;
  start: string | null;
  end: string | null;
  note: string | null;
}

export interface ShiftViolation {
  date: YMD;
  rule: 'MIN_REST' | 'MAX_CONSECUTIVE' | 'WEEKLY_HOURS';
  message: string;
}

export interface ShiftGrid {
  from: YMD;
  to: YMD;
  days: Array<{ date: YMD; holiday: string | null }>;
  templates: ShiftTemplate[];
  rows: Array<{
    userId: number;
    fullName: string;
    departmentId: number | null;
    cells: Record<string, ShiftCell>;
    violations: ShiftViolation[];
    absences: Record<string, string>;
  }>;
  violationCount: number;
  draftCount: number;
}

export interface MyShift {
  id: string;
  date: YMD;
  name: string;
  kind: ShiftKind;
  color: string;
  start: string | null;
  end: string | null;
  crossesMidnight: boolean;
  note: string | null;
}

export type SwapStatus =
  'PENDING_PEER' | 'PENDING_MANAGER' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface ShiftSwap {
  id: string;
  requesterId: number;
  requesterName: string;
  peerId: number;
  peerName: string;
  requesterDate: YMD;
  peerDate: YMD;
  note: string | null;
  status: SwapStatus;
  decisionNote: string | null;
}

// ─── Horas extra e banco de horas ─────────────────────────────────────────────
export type OvertimeStatus =
  'PENDING' | 'PENDING_HR' | 'APPROVED' | 'REJECTED' | 'RETURNED' | 'CANCELLED';
export type OvertimeTarget = 'PAYMENT' | 'TIME_BANK';
export type OvertimeDayType = 'WORKDAY' | 'REST_DAY' | 'HOLIDAY' | 'NIGHT';

export interface OvertimeRequest {
  id: string;
  userId: number;
  userName: string;
  departmentName?: string | null;
  date: YMD;
  startTime: string | null;
  endTime: string | null;
  minutes: number;
  origin: 'REQUESTED' | 'DETECTED';
  dayType: OvertimeDayType;
  target: OvertimeTarget;
  reason: string;
  project: string | null;
  status: OvertimeStatus;
  rate: number | null;
  estimatedCost: number | null;
  hrRequired: boolean;
  decisionNote: string | null;
  history: Array<{
    at: string;
    by: number | null;
    action: string;
    comment?: string | null;
  }> | null;
}

export interface OvertimeKpis {
  from: YMD;
  to: YMD;
  approvedMinutes: number;
  estimatedCost: number | null;
  pendingRequests: number;
  topEmployees: Array<{
    userId: number;
    fullName: string;
    minutes: number;
    /** Só vem preenchido no 1.º lugar. */
    avatarUrl?: string | null;
  }>;
  topDepartments: Array<{ name: string; minutes: number }>;
}

export interface OvertimeUsage {
  date: YMD;
  policy: string;
  warnPct: number;
  limits: Record<
    'daily' | 'weekly' | 'monthly' | 'annual',
    { used: number; limit: number }
  >;
}

export interface TimeBankSummary {
  userId: number;
  balanceMinutes: number;
  minBalanceMinutes: number;
  maxBalanceMinutes: number;
  allowNegative: boolean;
  expiringMinutes: number;
  expiringBefore: YMD | null;
  pendingCompensations: number;
  enabled: boolean;
}

export interface LedgerEntry {
  id: string;
  date: YMD;
  type: 'CREDIT' | 'DEBIT' | 'ADJUSTMENT' | 'EXPIRATION';
  minutes: number;
  source: string;
  note: string | null;
  expiresAt: YMD | null;
  balanceAfter: number;
}

export interface Ledger {
  from: YMD;
  to: YMD;
  openingBalance: number;
  closingBalance: number;
  entries: LedgerEntry[];
}

export interface TimeBankKpis {
  totalMinutes: number;
  collaborators: number;
  aboveMax: number;
  negative: number;
  expiringSoonMinutes: number;
  expiringWindowDays: number;
}

export interface BalanceRow {
  userId: number;
  fullName: string;
  departmentId: number | null;
  balanceMinutes: number;
}

export interface Compensation {
  id: string;
  userId: number;
  userName: string;
  date: YMD;
  minutes: number;
  startTime: string | null;
  endTime: string | null;
  reason: string | null;
  status: RequestStatus;
  reviewNote: string | null;
}

// ─── Calendário ───────────────────────────────────────────────────────────────
export type CalendarKind =
  | 'LEAVE'
  | 'ABSENCE'
  | 'JUSTIFIED'
  | 'COMPENSATION'
  | 'TRAINING'
  | 'EVENT'
  | 'ABSENT'
  | 'DAY_OFF'
  | 'SHIFT';

export interface CalendarEntry {
  id: string;
  userId: number;
  userName: string;
  departmentId: number | null;
  kind: CalendarKind;
  label: string;
  color: string;
  startDate: YMD;
  endDate: YMD;
  partial: boolean;
  masked: boolean;
  detail?: string | null;
}

export interface CalendarResponse {
  view: 'MY' | 'TEAM' | 'COMPANY';
  from: YMD;
  to: YMD;
  holidays: Array<{ date: YMD; name: string; kind: string }>;
  entries: CalendarEntry[];
  legend: Array<{ kind: CalendarKind; label: string; color: string }>;
  coverage: Array<{
    date: YMD;
    departmentId: number;
    department: string;
    absent: number;
    headcount: number;
    percent: number;
    limit: number;
  }>;
}

// ─── Escalas ──────────────────────────────────────────────────────────────────
export interface CoverageRule {
  id: string;
  departmentId: number | null;
  postName: string;
  weekdays: number[];
  startTime: string;
  endTime: string;
  minPeople: number;
  idealPeople: number | null;
  maxPeople: number | null;
  requiredSkills: string[];
  active: boolean;
}

export interface RosterListItem {
  id: string;
  name: string;
  departmentId: number | null;
  startDate: YMD;
  endDate: YMD;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  version: number;
  slotCount: number;
}

export interface RosterSlot {
  id: string;
  date: YMD;
  postName: string;
  startTime: string;
  endTime: string;
  userId: number | null;
  fullName: string | null;
  status: 'ASSIGNED' | 'OPEN';
  note: string | null;
}

export type CoverageState = 'GREEN' | 'YELLOW' | 'RED' | 'OVER';

export interface CoverageCell {
  date: YMD;
  ruleId: string;
  postName: string;
  startTime: string;
  endTime: string;
  required: number;
  ideal: number | null;
  assigned: number;
  open: number;
  state: CoverageState;
}

export interface RosterDetail {
  roster: RosterListItem & { departmentId: number | null };
  slots: RosterSlot[];
  coverage: CoverageCell[];
  violations: Array<ShiftViolation & { userId: number; fullName: string }>;
  summary: {
    total: number;
    red: number;
    yellow: number;
    green: number;
    coverageRate: number;
  };
}

export interface RosterKpis {
  coverageRate: number;
  uncovered: number;
  overtimeMinutes: number;
  equityIndex: number;
  distribution: Array<{
    userId: number;
    fullName: string;
    nights: number;
    weekends: number;
    total: number;
  }>;
}

export interface Proposal {
  date: YMD;
  postName: string;
  startTime: string;
  endTime: string;
  userId: number | null;
  fullName: string | null;
}

export interface OpenSlot {
  id: string;
  rosterId: string;
  rosterName: string;
  date: YMD;
  postName: string;
  startTime: string;
  endTime: string;
  eligible: boolean;
  reasons: string[];
}

export interface Availability {
  id: string;
  date: YMD;
  kind: 'AVAILABLE' | 'PREFERRED' | 'UNAVAILABLE';
  note: string | null;
}

// ─── Controlo ─────────────────────────────────────────────────────────────────
export type AlertKind =
  | 'RECURRENT_LATE'
  | 'CONSECUTIVE_ABSENCE'
  | 'MISSING_ENTRY'
  | 'SUSPICIOUS_ENTRY'
  | 'OVERTIME_EXCESS'
  | 'REST_VIOLATION'
  | 'TIMEBANK_EXPIRING'
  | 'TIMEBANK_LIMIT';
export type AlertStatus = 'NEW' | 'IN_REVIEW' | 'RESOLVED' | 'IGNORED';

export interface AttAlert {
  id: string;
  userId: number | null;
  userName: string | null;
  kind: AlertKind;
  kindLabel: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  date: YMD;
  message: string;
  status: AlertStatus;
  resolutionNote: string | null;
}

export interface AlertsResponse extends Paginated<AttAlert> {
  counts: Partial<Record<AlertStatus, number>>;
}

export interface ReportsOverview {
  from: YMD;
  to: YMD;
  kpis: {
    presenceRate: number;
    absenteeismRate: number;
    lateCount: number;
    unjustifiedAbsences: number;
    scheduleCompliance: number;
    coverageRate: number | null;
  };
  presenceTrend: Array<{
    date: YMD;
    presenceRate: number;
    expected: number;
    absent: number;
  }>;
  absenteeismByDepartment: Array<{
    name: string;
    expected: number;
    absent: number;
    late: number;
    absenteeismRate: number;
    presenceRate: number;
  }>;
  latenessByWeekday: Array<{ weekday: number; label: string; count: number }>;
  overtimeByMonth: Array<{ month: string; hours: number }>;
  timeBankEvolution: Array<{ month: string; balanceHours: number }>;
  ranking: Array<{ name: string; presenceRate: number; expected: number }>;
  absenceReasons: Array<{ reason: string; count: number }>;
  heatmap: {
    weekdays: string[];
    rows: Array<{ department: string; counts: number[] }>;
  };
}

export interface ReportTable {
  title: string;
  columns: Array<{ key: string; label: string }>;
  rows: Array<Record<string, string | number | null>>;
}

export type ReportType =
  'ABSENTEEISM' | 'LATENESS' | 'OVERTIME' | 'TIMEBANK' | 'PAYROLL_CLOSE';

export interface CsvFile {
  filename: string;
  csv: string;
}
