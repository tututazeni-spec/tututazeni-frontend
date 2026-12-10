// components/avatar-training/cards.tsx
// Cartões do módulo Avatar Training, reutilizando os desenhos do módulo Cursos:
//  - CourseStyleCard (desenho do cartão de curso) → formações com avatar,
//    Sala de Formação Virtual e Simulações;
//  - NavyCard (public/images/inscrições.jpeg) → sessões disponíveis nas abas
//    Simulações, Base de Conhecimento, Avaliações, Competências e Progresso.

'use client';

import type { ReactNode } from 'react';
import {
  BookOpen,
  Bot,
  CalendarDays,
  Clock,
  Globe,
  GraduationCap,
  Hash,
  Layers,
  Repeat,
  TrendingUp,
  type LucideIcon,
  Star,
  Users,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { CourseStyleCard } from './CourseStyleCard';
import { QueryError } from '@/components/ui/QueryError';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatDate } from '@/lib/format';
import { NAVY_ACCENT } from '@/components/courses/TurmasView';
import {
  NavyBadge,
  NavyCard,
  type NavyTone,
} from '@/components/courses/NavyCard';
import { useSessionList } from './SessionPicker';
import {
  ASSIGNMENT_STATUS,
  DIFFICULTY_LABEL,
  EXPERIENCE_LABEL,
  KNOWLEDGE_STATUS_LABEL,
  PROGRAM_STATUS,
  SOURCE_LABEL,
} from './constants';
import type {
  AssignmentStatus,
  AvatarProgram,
  KnowledgeSource,
  MyAssignment,
  ProgressRow,
  ProgramStatus,
  SessionListItem,
} from './types';

export const ASSIGNMENT_TONE: Record<AssignmentStatus, NavyTone> = {
  ASSIGNED: 'info',
  IN_PROGRESS: 'info',
  COMPLETED: 'success',
  OVERDUE: 'danger',
  CANCELLED: 'neutral',
};

/** Foto dos cartões de progresso dos formandos (também usada nas sessões das abas de autoria). */

export const PROGRESS_PHOTO = '/images/progresso dos formandos.jpeg';

/** Classe dos botões de acção sobre os cartões escuros. */
export const CARD_BTN =
  'inline-flex h-8 items-center justify-center rounded-full bg-white/90 px-3 text-xs font-semibold text-brand hover:bg-surface disabled:opacity-50';
export const CARD_BTN_GHOST =
  'inline-flex h-8 items-center justify-center rounded-full bg-brand/70 px-3 text-xs font-medium text-white/90 hover:bg-white/25 hover:text-white disabled:opacity-50';

export function CardGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {children}
    </div>
  );
}

// ─── Formações com avatar (design "cursos criados") ─────────────────────────

export interface ProgramCardProps {
  program: AvatarProgram;
  footer?: ReactNode;
  onSelect: () => void;
}

const PROGRAM_DOT: Record<ProgramStatus, string> = {
  DRAFT: '#9CA3AF',
  IN_REVIEW: '#FBBF24',
  PUBLISHED: '#34D399',
  ARCHIVED: '#9CA3AF',
};

/** Formação com avatar no desenho do cartão de curso (CourseListCard). */
export function ProgramCard({
  program: p,
  footer,
  onSelect,
}: ProgramCardProps) {
  return (
    <CourseStyleCard
      statusLabel={PROGRAM_STATUS[p.status].label}
      statusColor={PROGRAM_DOT[p.status]}
      title={p.title}
      description={p.description ?? p.code}
      imageUrl={p.avatar?.imageUrl}
      imageAlt={p.avatar?.name ?? p.title}
      fallback={<Bot size={64} strokeWidth={1.25} />}
      meta={
        <>
          <span className="inline-flex min-w-0 items-center gap-2">
            <Bot size={15} strokeWidth={1.75} className="shrink-0" />
            <span className="break-words">
              {p.avatar?.name ?? 'Sem avatar'}
            </span>
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold">
            {DIFFICULTY_LABEL[p.difficulty] ?? p.difficulty}
          </span>
        </>
      }
      stats={[
        {
          icon: Clock,
          label: 'Duração',
          value: p.durationMinutes ? `${p.durationMinutes} min` : '—',
        },
        {
          icon: Layers,
          label: 'Sessões',
          value: String(p._count?.sessions ?? 0),
        },
        {
          icon: Globe,
          label: 'Idioma',
          value: `${(p.language ?? 'pt').toUpperCase()} · v${p.version}`,
        },
      ]}
      lines={[
        p.course?.title ?? 'Sem curso associado',
        EXPERIENCE_LABEL[p.experienceType],
      ]}
      footer={footer}
      onSelect={onSelect}
    />
  );
}

const ASSIGNMENT_DOT: Record<AssignmentStatus, string> = {
  ASSIGNED: '#60A5FA',
  IN_PROGRESS: '#34D399',
  COMPLETED: '#60A5FA',
  OVERDUE: '#F04438',
  CANCELLED: '#9CA3AF',
};

/** Sessão atribuída (Sala de Formação Virtual e Simulações) no desenho do cartão de curso. */
export function AssignmentCard({
  assignment: a,
  footer,
  imageUrl,
}: {
  assignment: MyAssignment;
  footer?: ReactNode;
  imageUrl?: string;
}) {
  const f = assignmentFacts(a);
  return (
    <CourseStyleCard
      statusLabel={ASSIGNMENT_STATUS[a.status].label}
      statusColor={ASSIGNMENT_DOT[a.status]}
      title={a.session.title}
      description={a.session.program.title}
      imageUrl={imageUrl}
      fallback={<Bot size={64} strokeWidth={1.25} />}
      meta={
        a.mandatory ? (
          <span className="rounded-full bg-[#DC2626] px-2.5 py-0.5 text-xs font-semibold">
            Obrigatória
          </span>
        ) : undefined
      }
      progress={{ value: f.progress, label: 'Progresso' }}
      stats={[
        { icon: Clock, label: 'Duração', value: f.duration },
        { icon: CalendarDays, label: 'Prazo', value: f.due },
        { icon: Star, label: 'Melhor nota', value: f.score },
      ]}
      lines={[EXPERIENCE_LABEL[a.session.experienceType]]}
      footer={footer}
    />
  );
}

// ─── Sessões atribuídas (Sala = cursos criados; Simulações = inscrições) ────

function assignmentFacts(a: MyAssignment) {
  const last = a.attempts[0];
  const progress = Math.max(0, Math.min(100, Math.round(last?.progress ?? 0)));
  return {
    last,
    progress,
    duration: a.session.durationMinutes
      ? `${a.session.durationMinutes} min`
      : 'Sem duração',
    due: a.dueDate ? formatDate(a.dueDate) : 'Sem prazo',
    score: last?.score != null ? String(last.score) : '—',
  };
}

// ─── Sessões disponíveis (design "inscrições") ──────────────────────────────

export interface SessionNavyCardProps {
  session: SessionListItem;
  selected?: boolean;
  onSelect: () => void;
}

export function SessionNavyCard({
  session: s,
  selected,
  onSelect,
}: SessionNavyCardProps) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onKeyDown={(ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          onSelect();
        }
      }}
      className={`rounded-panel outline-none focus-visible:ring-2 focus-visible:ring-accent ${selected ? 'ring-4 ring-accent ring-offset-2' : ''}`}
    >
      <NavyCard
        variant="photo"
        image={PROGRESS_PHOTO}
        imagePosition="right center"
        accent={NAVY_ACCENT}
        seed={s.id}
        kicker={s.program.title}
        kickerIcon={Bot}
        title={s.title}
        badge={
          <NavyBadge tone="light" large>
            {PROGRAM_STATUS[s.status].label}
          </NavyBadge>
        }
        infos={[
          {
            icon: Layers,
            value: EXPERIENCE_LABEL[s.experienceType],
            label: 'Experiência',
          },
          { icon: GraduationCap, value: `v${s.version}`, label: 'Versão' },
        ]}
        onClick={onSelect}
      />
    </div>
  );
}

/** Sessão disponível no desenho do cartão de curso; o clique escolhe a sessão. */
function SessionCourseCard({
  session: s,
  selected,
  onSelect,
  imageUrl,
  imagePosition,
}: SessionNavyCardProps & { imageUrl?: string; imagePosition?: string }) {
  return (
    <div
      aria-pressed={selected}
      className={`h-full rounded-[22px] ${selected ? 'ring-4 ring-accent ring-offset-2' : ''}`}
    >
      <CourseStyleCard
        statusLabel={PROGRAM_STATUS[s.status].label}
        imageUrl={imageUrl}
        imagePosition={imagePosition}
        statusColor={PROGRAM_DOT[s.status]}
        title={s.title}
        description={s.program.title}
        fallback={<Bot size={64} strokeWidth={1.25} />}
        stats={[
          {
            icon: Layers,
            label: 'Experiência',
            value: EXPERIENCE_LABEL[s.experienceType],
          },
          { icon: GraduationCap, label: 'Versão', value: `v${s.version}` },
        ]}
        onSelect={onSelect}
      />
    </div>
  );
}

/** Sessões disponíveis em cartões; substitui o seletor nas abas de autoria. */
export function SessionCardPicker({
  value,
  onChange,
  courseStyle = false,
  imageUrl,
  imagePosition,
}: {
  value: number | null;
  onChange: (id: number) => void;
  /** Desenho do cartão de curso (como as formações com avatar). */
  courseStyle?: boolean;
  /** Imagem à direita dos cartões (só com courseStyle). */
  imageUrl?: string;
  /** Alinhamento da imagem nos cartões (ex.: `object-right`). */
  imagePosition?: string;
}) {
  const { data, error, refetch } = useSessionList();
  if (error) return <QueryError error={error} onRetry={() => refetch()} />;
  if (!data)
    return (
      <Skeleton rows={2} itemClassName="h-40 rounded-panel bg-surface-sunken" />
    );
  if (data.length === 0)
    return (
      <p className="rounded-card border border-dashed border-border-strong bg-surface p-4 text-center font-body text-sm text-ink-faint">
        Ainda não existem sessões disponíveis.
      </p>
    );
  return (
    <section className="space-y-2" aria-label="Sessões disponíveis">
      <div
        className={
          courseStyle
            ? 'grid auto-rows-fr grid-cols-1 gap-4 lg:grid-cols-2'
            : 'grid grid-cols-1 gap-5 xl:grid-cols-2'
        }
      >
        {data.map((s) =>
          courseStyle ? (
            <SessionCourseCard
              key={s.id}
              imageUrl={imageUrl}
              imagePosition={imagePosition}
              session={s}
              selected={s.id === value}
              onSelect={() => onChange(s.id)}
            />
          ) : (
            <SessionNavyCard
              key={s.id}
              session={s}
              selected={s.id === value}
              onSelect={() => onChange(s.id)}
            />
          ),
        )}
      </div>
    </section>
  );
}

// ─── Fontes de conhecimento (mesmo desenho das sessões) ─────────────────────

export function KnowledgeSourceCard({
  source: k,
  actions,
}: {
  source: KnowledgeSource;
  actions?: ReactNode;
}) {
  return (
    <div className="relative flex flex-wrap items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B1A3A] via-[#0F1F3D] to-[#14306B] px-3 py-1.5 text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)]">
      <div
        aria-hidden
        className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[3px] border-[#2563EB] bg-gradient-to-b from-[#1D4ED8] to-[#0F1F3D] text-white shadow-[0_0_14px_rgba(37,99,235,0.55)]"
      >
        <BookOpen size={16} strokeWidth={2} />
      </div>
      <div className="relative hidden h-8 w-px bg-white/15 sm:block" />
      <div className="relative min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-white">
          {k.title ?? `${SOURCE_LABEL[k.sourceType]} ${k.sourceId}`}
        </p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
            {SOURCE_LABEL[k.sourceType]}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
            {KNOWLEDGE_STATUS_LABEL[k.status] ?? k.status}
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-white/85">
            <Hash size={13} strokeWidth={1.75} />
            <b className="text-white">{k.sourceId}</b>
            <span>Referência</span>
          </span>
        </div>
      </div>
      {actions && (
        <>
          <div className="relative hidden h-8 w-px bg-white/15 sm:block" />
          <div className="relative flex shrink-0 items-center gap-2">
            {actions}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Progresso dos formandos (um só card branco, colunas alinhadas) ─────────

// Colunas fixas: formando · sessão · estado · prazo · tentativas · nota · evolução.
const PROGRESS_COLS =
  'grid min-w-[760px] grid-cols-[minmax(170px,1.3fr)_minmax(150px,1.4fr)_110px_100px_90px_100px_90px] items-center gap-x-3';

const PROGRESS_STATUS_COLOR: Record<AssignmentStatus, string> = {
  ASSIGNED: '#2563EB',
  IN_PROGRESS: '#D97706',
  COMPLETED: '#16A765',
  OVERDUE: '#C23A52',
  CANCELLED: '#6B7280',
};

const PROGRESS_HEAD: { icon: LucideIcon; label: string }[] = [
  { icon: CalendarDays, label: 'Prazo' },
  { icon: Repeat, label: 'Tentativas' },
  { icon: Star, label: 'Melhor nota' },
  { icon: TrendingUp, label: 'Evolução' },
];

/** Todos os formandos num único card branco, em colunas alinhadas. */
export function ProgressPanel({ rows }: { rows: ProgressRow[] }) {
  return (
    <Card className="overflow-hidden bg-white">
      <div className="border-b border-border bg-brand-dark px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-white">
        Progresso dos formandos
      </div>
      <div className="overflow-x-auto px-4 pb-2">
        <div
          className={`${PROGRESS_COLS} border-b border-brand-line py-2.5 text-xs font-semibold text-[#0F1F3D]`}
        >
          <span>Formando</span>
          <span>Sessão</span>
          <span>Estado</span>
          {PROGRESS_HEAD.map((h) => (
            <span key={h.label} className="inline-flex items-center gap-1">
              <h.icon size={13} strokeWidth={1.75} />
              {h.label}
            </span>
          ))}
        </div>
        {rows.map((r) => (
          <div
            key={r.id}
            className={`${PROGRESS_COLS} border-b border-brand-line py-2.5 text-sm text-[#0F1F3D] last:border-0`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Avatar
                name={r.user?.fullName ?? '—'}
                url={r.user?.avatarUrl ?? undefined}
                size="md"
                className="shrink-0"
              />
              <span className="truncate font-bold">
                {r.user?.fullName ?? '—'}
              </span>
            </span>
            <span className="truncate">{r.session?.title ?? '—'}</span>
            <span
              className="inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
              style={{ backgroundColor: PROGRESS_STATUS_COLOR[r.status] }}
            >
              {ASSIGNMENT_STATUS[r.status].label}
            </span>
            <span className="font-bold">
              {r.dueDate ? formatDate(r.dueDate) : '—'}
            </span>
            <span className="font-bold">{r.attemptsCount}</span>
            <span className="font-bold">{r.bestScore ?? '—'}</span>
            <span className="font-bold">
              {r.evolution === null
                ? '—'
                : `${r.evolution > 0 ? '+' : ''}${r.evolution}`}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
