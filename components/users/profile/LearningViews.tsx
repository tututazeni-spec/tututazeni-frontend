// components/users/profile/LearningViews.tsx
// Formação, cursos e competências (apresentação).

import {
  AlertTriangle,
  CheckCircle2,
  Hourglass,
  PlayCircle,
} from 'lucide-react';
import { formatDate as fmtDate } from '@/lib/format';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import type { QueryData } from '@/hooks/useUserProfileData';
import { LoadingRows, StatusPill } from './shared';
import { ptLabel } from './labels';
import { gapClass } from './logic';
import {
  type TrainingParticipation,
  type UserEnrollmentsResponse,
  type UserCompetencyEntry,
} from '../types';
import { EmptyState } from '@/components/ui/EmptyState';

export function TrainingView({
  data,
  isLoading,
}: QueryData<TrainingParticipation[]>) {
  if (isLoading) return <LoadingRows />;
  if (!data || data.length === 0)
    return <EmptyState title="Sem formações registadas" />;

  return (
    <Table>
      <TableHead className="bg-brand-dark [&_th]:text-white">
        <TableRow className="hover:bg-transparent">
          <TableHeaderCell>Formação</TableHeaderCell>
          <TableHeaderCell>Instrutor</TableHeaderCell>
          <TableHeaderCell>Carga horária</TableHeaderCell>
          <TableHeaderCell>Estado</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {data.map((p) => (
          <TableRow key={p.id} className="hover:bg-transparent">
            <TableCell>
              <div className="font-body text-sm font-medium text-brand-dark">
                {p.session?.training.title ?? '—'}
              </div>
              <div className="font-body text-xs text-brand-dark">
                {ptLabel(p.session?.training.type)}
              </div>
            </TableCell>
            <TableCell className="font-body text-sm text-brand-dark">
              {p.session?.training.instructor?.fullName ?? '—'}
            </TableCell>
            <TableCell className="font-body text-sm text-brand-dark">
              {p.session?.training.workloadHours ?? '—'}h
            </TableCell>
            <TableCell>
              <StatusPill status={p.status} label={ptLabel(p.status)} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function CoursesView({
  data,
  isLoading,
}: QueryData<UserEnrollmentsResponse>) {
  if (isLoading) return <LoadingRows />;
  if (!data || data.enrollments.length === 0)
    return <EmptyState title="Sem matrículas" />;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <NavyStatCard
          icon={CheckCircle2}
          tone="green"
          label="Concluídos"
          value={data.groups.completed.length}
        />
        <NavyStatCard
          icon={PlayCircle}
          tone="blue"
          label="Em curso"
          value={data.groups.inProgress.length}
        />
        <NavyStatCard
          icon={Hourglass}
          tone="orange"
          label="Não iniciados"
          value={data.groups.notStarted.length}
        />
        <NavyStatCard
          icon={AlertTriangle}
          tone="red"
          label="Atrasados"
          value={data.groups.overdue.length}
        />
      </div>
      <Table>
        <TableHead className="bg-brand-dark [&_th]:text-white">
          <TableRow className="hover:bg-transparent">
            <TableHeaderCell>Curso</TableHeaderCell>
            <TableHeaderCell>Progresso</TableHeaderCell>
            <TableHeaderCell>Prazo</TableHeaderCell>
            <TableHeaderCell>Estado</TableHeaderCell>
            <TableHeaderCell>Certificado</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {data.enrollments.map((e) => (
            <TableRow key={e.id} className="hover:bg-transparent">
              <TableCell>
                <div className="font-body text-sm font-medium text-brand-dark">
                  {e.course.title}
                </div>
                <div className="font-body text-xs text-brand-dark">
                  {e.course.category ?? '—'}
                </div>
              </TableCell>
              <TableCell className="font-body text-sm text-brand-dark">
                {e.progress ?? 0}%
              </TableCell>
              <TableCell className="font-body text-sm text-brand-dark">
                {e.deadline ? fmtDate(e.deadline) : '—'}
              </TableCell>
              <TableCell>
                <StatusPill status={e.status} label={ptLabel(e.status)} />
              </TableCell>
              <TableCell className="font-body text-sm text-brand-dark">
                {e.certificate ? fmtDate(e.certificate.issuedAt) : '—'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function CompetenciesView({
  data,
  isLoading,
}: QueryData<UserCompetencyEntry[]>) {
  if (isLoading) return <LoadingRows />;
  if (!data || data.length === 0)
    return <EmptyState title="Sem competências avaliadas" />;

  return (
    <Table>
      <TableHead className="bg-brand-dark [&_th]:text-white">
        <TableRow className="hover:bg-transparent">
          <TableHeaderCell>Competência</TableHeaderCell>
          <TableHeaderCell>Actual</TableHeaderCell>
          <TableHeaderCell>Alvo</TableHeaderCell>
          <TableHeaderCell>Lacuna</TableHeaderCell>
          <TableHeaderCell>Avaliado em</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {data.map((c) => (
          <TableRow key={c.id} className="hover:bg-transparent">
            <TableCell>
              <div className="text-sm font-medium font-body text-brand-dark">
                {c.competency.name}
              </div>
              <div className="text-xs font-body text-brand-dark">
                {ptLabel(c.competency.category)}
              </div>
            </TableCell>
            <TableCell className="text-sm font-body text-brand-dark">
              {c.currentLevel}
            </TableCell>
            <TableCell className="text-sm font-body text-brand-dark">
              {c.targetLevel ?? '—'}
            </TableCell>
            <TableCell className={`font-body text-sm ${gapClass(c.gap)}`}>
              {c.gap ?? '—'}
            </TableCell>
            <TableCell className="text-sm font-body text-brand-dark">
              {fmtDate(c.evaluatedAt)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
