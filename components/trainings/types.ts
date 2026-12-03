// components/trainings/types.ts
// Tipos do domínio de treinamentos (catálogo, detalhe, os meus
// treinamentos, dashboard admin). Extraído de
// app/(platform)/trainings/page.tsx.

export type TrainingType =
  | 'PRESENTIAL'
  | 'ONLINE'
  | 'HYBRID'
  | 'VIRTUAL_ROOM'
  | 'ELEARNING'
  | 'WORKSHOP'
  | 'SEMINAR'
  | 'COACHING'
  | 'MENTORING';
export type TrainingLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type TrainingStatus =
  'DRAFT' | 'PUBLISHED' | 'ARCHIVED' | 'CANCELLED' | 'COMPLETED';
export type TrainingPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TrainingPlanPeriod =
  'ANNUAL' | 'QUARTERLY' | 'SEMIANNUAL' | 'EXTRAORDINARY';
export type TrainingPlanStatus =
  'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'PUBLISHED' | 'ARCHIVED';
export type ParticipantStatus =
  | 'WAITLIST'
  | 'PENDING_APPROVAL'
  | 'REGISTERED'
  | 'ATTENDED'
  | 'ABSENT'
  | 'CANCELLED'
  | 'REJECTED'
  | 'COMPLETED';
export type TrainingAssessmentRole =
  | 'INITIAL'
  | 'FINAL'
  | 'SATISFACTION_SURVEY'
  | 'INSTRUCTOR_EVALUATION'
  | 'ORGANIZATION_EVALUATION'
  | 'APPLICABILITY_EVALUATION'
  | 'POST_TRAINING_EFFECTIVENESS';
export type TrainingInstructorType = 'INTERNAL' | 'EXTERNAL';
export type TrainingInstructorStatus = 'ACTIVE' | 'INACTIVE';
export type TrainingResourceKind =
  | 'ROOM'
  | 'EQUIPMENT'
  | 'MATERIAL'
  | 'CATERING'
  | 'TRANSPORT'
  | 'ACCOMMODATION'
  | 'OTHER';
export type TrainingResourceStatus =
  'AVAILABLE' | 'UNAVAILABLE' | 'MAINTENANCE';

export interface TrainingDocument {
  id: number;
  name: string;
  fileUrl: string;
  category: string | null;
  createdAt: string;
  uploadedBy: { id: number; fullName: string } | null;
}

export interface TrainingCompetencyLink {
  id: number;
  competency: { id: number; name: string };
}

export interface TrainingCoInstructorLink {
  id: number;
  user: { id: number; fullName: string; avatarUrl: string | null };
}

export interface TrainingAssessmentLink {
  id: number;
  role: TrainingAssessmentRole;
  assessment: { id: number; title: string; type: string; status: string };
}

export interface Training {
  id: number;
  title: string;
  code: string | null;
  shortDescription: string | null;
  description: string | null;
  objectives: string | null;
  targetAudience: string | null;
  type: TrainingType;
  level: TrainingLevel;
  status: TrainingStatus;
  category: string | null;
  thematicArea: string | null;
  tags: string[];
  language: string;
  workloadHours: number | null;
  thumbnailUrl: string | null;
  colorIndex: number | null;
  prerequisites: string | null;
  trainingEntity: string | null;
  classDescription: string | null;
  modalityDetails: string | null;
  mandatory: boolean;
  passingScore: number;
  issueCertificate: boolean;
  completionMode: TrainingCompletionMode;
  minAttendancePercent: number;
  cost: number | null;
  completionDeadlineDays: number | null;
  startDate: string | null;
  endDate: string | null;
  schedule: string | null;
  roomLocation: string | null;
  capacity: number | null;
  plannedSessionsCount: number | null;
  requiresApproval: boolean;
  requiredResources: string[];
  instructorCost: number | null;
  materialCost: number | null;
  transportCost: number | null;
  foodCost: number | null;
  lodgingCost: number | null;
  otherCosts: number | null;
  plannedBudget: number | null;
  cancellationReason: string | null;
  priority: TrainingPriority;
  responsibleId: number | null;
  trainingPlanId: number | null;
  courseId: number | null;
  learningPathId: number | null;
  targetDeptIds: number[];
  targetUnitIds: number[];
  targetPositionIds: number[];
  totalCost?: number;
  canManage?: boolean;
  /** Sessões em que o utilizador autenticado já está inscrito. */
  mySessionIds?: number[];
  /** Participações do utilizador com a janela de entrada calculada no servidor. */
  myParticipations?: MyParticipation[];
  publishedAt: string | null;
  instructor: {
    id: number;
    fullName: string;
    avatarUrl: string | null;
    position: { name: string } | null;
  } | null;
  externalInstructorId?: number | null;
  externalInstructor?: {
    id: number;
    name: string;
    entity: string | null;
    photoUrl?: string | null;
    user?: { avatarUrl: string | null } | null;
  } | null;
  responsible?: { id: number; fullName: string } | null;
  createdBy: { id: number; fullName: string } | null;
  coInstructors?: TrainingCoInstructorLink[];
  competencies?: TrainingCompetencyLink[];
  documents?: TrainingDocument[];
  assessmentLinks?: TrainingAssessmentLink[];
  avgRating?: number;
  sessions?: Session[];
  ratings?: Rating[];
  _count: { sessions: number; participants: number; ratings: number };
}

export interface TrainingResults {
  trainingId: number;
  title: string;
  enrolled: number;
  participants: number;
  completed: number;
  completionRate: number;
  attendanceRate: number;
  avgScore: number | null;
  approvalRate: number | null;
  satisfaction: number;
  responseRate: number;
  nps: number | null;
  totalCost: number;
  costPerParticipant: number;
}

export interface Session {
  id: number;
  title?: string | null;
  sessionDate: string;
  sessionEndDate: string | null;
  durationMinutes: number;
  modality: string;
  location: string | null;
  meetingUrl: string | null;
  maxParticipants: number;
  waitlistEnabled: boolean;
  /** false = rascunho: invisível e sem inscrições até ser publicada. */
  published?: boolean;
  _count: { participants: number };
}

export interface MyParticipation {
  sessionId: number;
  status: ParticipantStatus;
  joinedAt: string | null;
  joinOpensAt: string;
  joinClosesAt: string;
}

/** Resposta de POST /trainings/sessions/:id/join. */
export interface JoinSessionResult {
  sessionId: number;
  trainingId: number;
  status: ParticipantStatus;
  joinedAt: string;
  late: boolean;
  destination:
    | { type: 'MEETING'; url: string }
    | { type: 'COURSE'; route: string }
    | { type: 'CHECKIN' };
  courseRoute?: string;
}

/** Como a conclusão é decidida para efeitos de certificado. */
export type TrainingCompletionMode = 'MANUAL' | 'ATTENDANCE' | 'HYBRID';

export interface Participant {
  id: number;
  status: ParticipantStatus;
  finalScore: number | null;
  attendedHours: number | null;
  completedAt: string | null;
  createdAt: string;
  /** Certificado desta formação para o participante (o mais recente), se já foi emitido. */
  certificate?: { id: number; status: string } | null;
  user: {
    id: number;
    fullName: string;
    email: string;
    avatarUrl: string | null;
    department: { name: string } | null;
  };
}

export interface Rating {
  id: number;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: { id: number; fullName: string; avatarUrl: string | null };
}

export interface Dashboard {
  trainings: {
    total: number;
    planned: number;
    scheduled: number;
    inProgress: number;
    completed: number;
    cancelled: number;
    mandatory: number;
    activeClasses: number;
  };
  participants: { registered: number; inTraining: number; completed: number };
  upcomingSessions: {
    id: number;
    trainingId: number;
    title: string;
    date: string;
    location: string | null;
  }[];
  activeInstructors: number;
  roomsInUse: number;
  completionRate: number;
  participationRate: number;
  avgRating: number;
  hoursPerEmployee: number;
  costPerParticipant: number;
  costPerHour: number;
  approvalRate: number;
  budgetExecutionRate: number;
  planExecutionRate: number;
  topTrainings: Training[];
}

// ─── Plano de Formação (docs/trainings-detalhado.md pt.2) ────────────────────

export interface TrainingPlan {
  id: number;
  name: string;
  code: string | null;
  year: number;
  period: TrainingPlanPeriod;
  imageUrl?: string | null;
  description: string | null;
  objectives: string | null;
  identifiedNeeds: string | null;
  strategicPriorities: string | null;
  targetDeptIds: number[];
  targetUnitIds: number[];
  targetPositionIds: number[];
  targetAudience: string | null;
  expectedParticipants: number | null;
  expectedHours: number | null;
  modality: TrainingType | null;
  plannedBudget: number | null;
  priority: TrainingPriority;
  responsibleId: number | null;
  approverId: number | null;
  startDate: string | null;
  endDate: string | null;
  status: TrainingPlanStatus;
  submittedAt: string | null;
  approvedAt: string | null;
  rejectedAt: string | null;
  rejectionReason: string | null;
  publishedAt: string | null;
  archivedAt: string | null;
  notes: string | null;
  responsible: { id: number; fullName: string } | null;
  approver: { id: number; fullName: string } | null;
  createdBy: { id: number; fullName: string } | null;
  competencies?: { id: number; competency: { id: number; name: string } }[];
  trainings?: Array<
    Pick<
      Training,
      | 'id'
      | 'title'
      | 'status'
      | 'type'
      | 'startDate'
      | 'endDate'
      | 'plannedBudget'
      | 'workloadHours'
    > & { cost: number | null; _count: { participants: number } }
  >;
  _count?: { trainings: number };
}

export interface TrainingPlanExecution {
  planned: {
    participants: number;
    hours: number;
    budget: number;
    trainingsCount: number;
  };
  realized: {
    participants: number;
    hours: number;
    budget: number;
    trainingsCount: number;
    completedTrainings: number;
  };
  executionRate: {
    participants: number | null;
    hours: number | null;
    budget: number | null;
    trainings: number | null;
  };
}

// ─── Calendário (docs/trainings-detalhado.md pt.4) ───────────────────────────

export interface CalendarEvent {
  kind: 'session' | 'training';
  id: number;
  trainingId: number;
  title: string;
  trainingType: TrainingType;
  status: TrainingStatus;
  colorIndex: number | null;
  start: string | null;
  end: string | null;
  modality: string | null;
  location: string | null;
  instructor: { id: number; fullName: string } | null;
  participants: number;
  maxParticipants: number | null;
}

export interface CalendarResponse {
  from: string;
  to: string;
  events: CalendarEvent[];
}

/** Campos mínimos para desenhar o cartão da formação (/trainings/my devolve só estes). */
export type TrainingCardData = Pick<
  Training,
  'id' | 'title' | 'thumbnailUrl' | 'type' | 'workloadHours'
> &
  Partial<
    Pick<
      Training,
      | 'level'
      | 'category'
      | 'mandatory'
      | 'shortDescription'
      | 'issueCertificate'
      | 'instructor'
      | 'status'
      | 'colorIndex'
      | 'courseId'
      | '_count'
      | 'avgRating'
    >
  >;

export interface MyTrainingEntry {
  id: number;
  status: ParticipantStatus;
  finalScore: number | null;
  joinedAt?: string | null;
  joinOpensAt?: string | null;
  joinClosesAt?: string | null;
  session?: {
    id: number;
    sessionDate: string;
    modality: string;
    meetingUrl: string | null;
    training: TrainingCardData;
  } | null;
}

// ─── Formadores (docs/trainings-detalhado.md pt.7) ───────────────────────────

export interface Trainer {
  id: number;
  type: TrainingInstructorType;
  userId: number | null;
  name: string;
  entity: string | null;
  nif: string | null;
  email: string | null;
  phone: string | null;
  specialties: string[];
  trainingAreas: string[];
  competencyIds: number[];
  certifications: string | null;
  professionalExperience: string | null;
  trainerExperience: string | null;
  availability: string | null;
  hourlyCost: number | null;
  documentUrl: string | null;
  photoUrl?: string | null;
  status: TrainingInstructorStatus;
  notes: string | null;
  user?: { id: number; fullName: string; avatarUrl: string | null } | null;
  stats?: {
    trainingsAssigned: number;
    sessionsAssigned: number;
    hoursMinistered: number;
    avgRating: number;
  };
  trainings?: Array<
    Pick<
      Training,
      'id' | 'title' | 'status' | 'startDate' | 'endDate' | 'workloadHours'
    > & {
      _count: { sessions: number };
    }
  >;
}

// ─── Recursos & Logística (docs/trainings-detalhado.md pt.8) ────────────────

export interface ResourceBooking {
  id: number;
  resourceId: number;
  trainingId: number | null;
  sessionId: number | null;
  startAt: string;
  endAt: string;
  releasedAt: string | null;
  training?: { id: number; title: string } | null;
  session?: { id: number; sessionDate: string } | null;
  resource?: { id: number; name: string; kind: TrainingResourceKind };
}

export interface TrainingResourceItem {
  id: number;
  kind: TrainingResourceKind;
  name: string;
  code: string | null;
  category: string | null;
  location: string | null;
  unitId: number | null;
  capacity: number | null;
  quantity: number;
  equipment: string[];
  cost: number | null;
  responsibleId: number | null;
  status: TrainingResourceStatus;
  notes: string | null;
  responsible?: { id: number; fullName: string } | null;
  bookings?: ResourceBooking[];
  _count?: { bookings: number };
}

// ─── Histórico (docs/trainings-detalhado.md pt.11 — aba "Histórico") ────────

export interface TrainingHistoryEntry {
  id: number;
  action: string;
  user: { id: number; fullName: string; avatarUrl: string | null } | null;
  timestamp: string;
  metadata: Record<string, unknown> | null;
}

// ─── Relatórios (docs/trainings-detalhado.md pt.10) ──────────────────────────

export interface TrainingReportFilters {
  year?: number;
  departmentId?: number;
  unitId?: number;
  category?: string;
  modality?: TrainingType;
  instructorId?: number;
  trainingPlanId?: number;
}

export interface TrainingReport {
  totals: {
    trainings: number;
    planned: number;
    published: number;
    completed: number;
    cancelled: number;
  };
  participants: {
    enrolled: number;
    attended: number;
    completed: number;
    notCompleted: number;
    cancelled: number;
    participationRate: number;
    completionRate: number;
  };
  hours: {
    total: number;
    byDepartment: { department: string; hours: number }[];
  };
  byCategory: { category: string; count: number }[];
  byModality: { modality: string; count: number }[];
  byInstructor: { instructor: string; count: number }[];
  costs: {
    total: number;
    perParticipant: number;
    perHour: number;
    budgetPlanned: number;
    budgetExecutionRate: number;
  };
  satisfaction: {
    avgRating: number | null;
    nps: number | null;
    responses: number;
  };
  efficacy: { approvalRate: number; scoredParticipants: number };
  competenciesDeveloped: number;
  certificatesIssued: number;
  planExecution: { plans: number; executed: number; rate: number };
}

export type View =
  | 'catalog'
  | 'detail'
  | 'my-trainings'
  | 'dashboard'
  | 'manage'
  | 'manage-detail'
  | 'plans'
  | 'plan-detail'
  | 'calendar'
  | 'trainers'
  | 'resources'
  | 'reports'
  | 'certificates';

// view e selectedId eram dois useState separados sempre definidos em conjunto
// — um único estado torna "detail sem id" irrepresentável.
export type Nav =
  | { view: Exclude<View, 'detail' | 'manage-detail' | 'plan-detail'> }
  | { view: 'detail'; selectedId: number }
  | { view: 'manage-detail'; selectedId: number }
  | { view: 'plan-detail'; selectedId: number };
