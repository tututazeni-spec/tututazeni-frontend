// components/courses/AdminDashboardView.tsx
// Vista "Dashboard (Admin)" — cobre docs/06-modulo-courses.md secção
// "Dashboard Admin → Cursos". Extraído de app/(platform)/courses/page.tsx.

'use client';

import {
  BookOpen,
  CheckCircle,
  FileText,
  Pause,
  Trash2,
  GraduationCap,
  Layers,
  ListChecks,
  Users,
  Clock,
  Award,
  Star,
  CheckCircle2,
  Timer,
  Radio,
} from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Card } from '@/components/ui/Card';
import { AlertCard } from '@/components/ui/AlertCard';
import {
  RATE_BANDS,
  SpeedometerStatCard,
} from '@/components/ui/charts/SpeedometerStatCard';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import { Skeleton, fmtDuration } from './shared';
import type { AdminDashboard } from './types';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDateNumeric } from '@/lib/format';

interface AdminDashboardViewProps {
  onSelect: (id: number) => void;
}

const ALERT_TITLE = {
  warning: 'Atenção',
  danger: 'Urgente',
  info: 'Informação',
} as const;

interface CourseRankListProps {
  title: string;
  items: Array<{ id: number; title: string; value: number }>;
  suffix: string;
  onSelect: (id: number) => void;
}

function CourseRankList({
  title,
  items,
  suffix,
  onSelect,
}: CourseRankListProps) {
  return (
    <Card className="overflow-hidden">
      <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
        {title}
      </div>
      {items.length === 0 ? (
        <EmptyState variant="inline" title="Sem dados" />
      ) : (
        items.map((c, idx) => (
          <div
            key={c.id}
            className="flex items-start gap-3 px-4 py-2.5 border-b border-border last:border-0 cursor-pointer hover:bg-surface-sunken"
            onClick={() => onSelect(c.id)}
          >
            <span className="text-sm font-bold font-mono text-black w-5 text-center">
              {idx + 1}
            </span>
            <div className="flex-1 min-w-0">
              <div className="break-words text-xs font-medium text-black">
                {c.title}
              </div>
            </div>
            <div className="text-xs text-black flex-shrink-0">
              {c.value}
              {suffix}
            </div>
          </div>
        ))
      )}
    </Card>
  );
}

export function AdminDashboardView({ onSelect }: AdminDashboardViewProps) {
  const { data, isLoading } = useApiQuery<AdminDashboard>(
    queryKeys.courses.adminDashboard(),
    '/courses/admin/dashboard',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );

  if (isLoading || !data) return <Skeleton rows={3} />;

  const { counts, rates } = data;

  return (
    <div className="space-y-6">
      {/* Alertas e pendências */}
      {data.alerts.length > 0 && (
        <div className="grid grid-cols-1 items-start gap-2 md:grid-cols-2">
          {data.alerts.map((a, i) => (
            <AlertCard
              key={i}
              variant="danger"
              solid
              compact
              title={ALERT_TITLE[a.severity]}
              message={a.message}
            />
          ))}
        </div>
      )}

      {/* KPIs principais */}
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        <NavyStatCard
          tab="catalog"
          label="Total de cursos"
          value={counts.total}
          tone="blue"
          icon={BookOpen}
        />
        <NavyStatCard
          tab="catalog"
          label="Publicados"
          value={counts.published}
          tone="green"
          icon={CheckCircle}
        />
        <NavyStatCard
          tab="catalog"
          label="Rascunhos"
          value={counts.draft}
          tone="orange"
          icon={FileText}
        />
        <NavyStatCard
          tab="catalog"
          label="Em pausa"
          value={counts.paused}
          tone="orange"
          icon={Pause}
        />
        <NavyStatCard
          tab="catalog"
          label="Arquivados"
          value={counts.archived}
          tone="gray"
          icon={Trash2}
        />
        <NavyStatCard
          tab="catalog"
          label="Módulos"
          value={counts.totalModules}
          tone="blue"
          icon={Layers}
        />
        <NavyStatCard
          tab="catalog"
          label="Lições"
          value={counts.totalLessons}
          tone="blue"
          icon={ListChecks}
        />
        <NavyStatCard
          tab="inscricoes"
          label="Inscritos"
          value={counts.totalEnrollments}
          tone="blue"
          icon={Users}
        />
        <NavyStatCard
          tab="inscricoes"
          label="Formandos"
          value={counts.totalLearners}
          tone="blue"
          icon={GraduationCap}
        />
        <NavyStatCard
          tab="inscricoes"
          label="Conclusões"
          value={counts.completions}
          tone="green"
          icon={CheckCircle2}
        />
        <NavyStatCard
          tab="inscricoes"
          label="Inscrições pendentes"
          value={counts.pendingEnrollments}
          tone={counts.pendingEnrollments > 0 ? 'orange' : 'blue'}
          icon={Clock}
        />
        <NavyStatCard
          tab="certificates"
          label="Certificados emitidos"
          value={counts.certificatesIssued}
          tone="green"
          icon={Award}
        />
        <NavyStatCard
          tab="catalog"
          label="Obrigatórios / opcionais"
          value={`${counts.mandatoryCourses}/${counts.optionalCourses}`}
          tone="blue"
          icon={BookOpen}
        />
        <SpeedometerStatCard
          label="Taxa de Conclusão"
          value={rates.avgCompletionRate}
          bands={RATE_BANDS}
          display={`${Math.round(rates.avgCompletionRate)}%`}
        />
        <SpeedometerStatCard
          label="Taxa de Aprovação"
          value={rates.avgPassRate}
          bands={RATE_BANDS}
          display={`${Math.round(rates.avgPassRate)}%`}
        />
        <NavyStatCard
          tab="relatorios"
          label="Nota média"
          value={rates.avgRating || '—'}
          tone="orange"
          icon={Star}
        />
        <NavyStatCard
          tab="relatorios"
          label="Horas de aprendizagem"
          value={fmtDuration(rates.totalLearningHours)}
          tone="blue"
          icon={Timer}
        />
      </div>

      {/* Rankings */}
      <div className="grid grid-cols-1 gap-4">
        <CourseRankList
          title="Cursos mais populares"
          items={data.topCourses.map((c) => ({
            id: c.id,
            title: c.title,
            value: c.enrollments,
          }))}
          suffix=" matrículas"
          onSelect={onSelect}
        />
      </div>

      {/* Próximas sessões ao vivo */}
      {data.upcomingLiveSessions.length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide flex items-center gap-2">
            <Radio size={14} strokeWidth={1.75} /> Próximas formações/sessões
          </div>
          {data.upcomingLiveSessions.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between px-4 py-2.5 border-b border-border last:border-0"
            >
              <div>
                <div className="text-xs font-medium text-black">{s.title}</div>
                <div className="text-xs text-black">
                  {s.course.title}
                  {s.instructor ? ` · ${s.instructor}` : ''}
                </div>
              </div>
              <div className="text-xs text-black">
                {s.liveDate
                  ? new Date(s.liveDate).toLocaleString('pt', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })
                  : '—'}
              </div>
            </div>
          ))}
        </Card>
      )}

      {/* Actividade recente */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Últimas inscrições
          </div>
          {data.recentActivity.enrollments.length === 0 ? (
            <EmptyState variant="inline" title="Sem dados" />
          ) : (
            data.recentActivity.enrollments.map((e) => (
              <div
                key={e.id}
                className="px-4 py-2 border-b border-border last:border-0 text-xs"
              >
                <span className="font-medium text-black">
                  {e.user.fullName}
                </span>{' '}
                <span className="text-black">inscreveu-se em</span>{' '}
                <span className="text-black">{e.course.title}</span>
              </div>
            ))
          )}
        </Card>
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Últimas conclusões
          </div>
          {data.recentActivity.completions.length === 0 ? (
            <EmptyState variant="inline" title="Sem dados" />
          ) : (
            data.recentActivity.completions.map((e) => (
              <div
                key={e.id}
                className="px-4 py-2 border-b border-border last:border-0 text-xs"
              >
                <span className="font-medium text-black">
                  {e.user.fullName}
                </span>{' '}
                <span className="text-black">concluiu</span>{' '}
                <span className="text-black">{e.course.title}</span>
              </div>
            ))
          )}
        </Card>
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Últimas avaliações
          </div>
          {data.recentActivity.feedbacks.length === 0 ? (
            <EmptyState variant="inline" title="Sem dados" />
          ) : (
            data.recentActivity.feedbacks.map((f) => (
              <div
                key={f.id}
                className="px-4 py-2 border-b border-border last:border-0 text-xs"
              >
                <span className="font-medium text-black">
                  {f.user.fullName}
                </span>{' '}
                <span className="text-black">avaliou</span>{' '}
                <span className="text-black">{f.course.title}</span>{' '}
                <span className="text-black">({f.rating}★)</span>
              </div>
            ))
          )}
        </Card>
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Últimos certificados emitidos
          </div>
          {data.recentActivity.certificates.length === 0 ? (
            <EmptyState variant="inline" title="Sem dados" />
          ) : (
            data.recentActivity.certificates.map((c) => (
              <div
                key={c.id}
                className="px-4 py-2 border-b border-border last:border-0 text-xs"
              >
                <span className="font-medium text-black">
                  {c.user?.fullName ?? '—'}
                </span>{' '}
                <span className="text-black">certificado em</span>{' '}
                <span className="text-black">{c.course?.title ?? '—'}</span>
              </div>
            ))
          )}
        </Card>
      </div>

      {/* Recentemente criados/actualizados, próximos do término */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Recentemente criados
          </div>
          {data.recentlyCreated.map((c) => (
            <div
              key={c.id}
              className="px-4 py-2 border-b border-border last:border-0 text-xs text-black break-words cursor-pointer hover:bg-surface-sunken"
              onClick={() => onSelect(c.id)}
            >
              {c.title}
            </div>
          ))}
        </Card>
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Recentemente actualizados
          </div>
          {data.recentlyUpdated.map((c) => (
            <div
              key={c.id}
              className="px-4 py-2 border-b border-border last:border-0 text-xs text-black break-words cursor-pointer hover:bg-surface-sunken"
              onClick={() => onSelect(c.id)}
            >
              {c.title}
            </div>
          ))}
        </Card>
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Próximos do término
          </div>
          {data.endingSoon.length === 0 ? (
            <EmptyState variant="inline" title="Nenhum nos próximos 14 dias" />
          ) : (
            data.endingSoon.map((c) => (
              <div
                key={c.id}
                className="px-4 py-2 border-b border-border last:border-0 text-xs text-black break-words cursor-pointer hover:bg-surface-sunken flex items-start justify-between gap-2"
                onClick={() => onSelect(c.id)}
              >
                <span className="min-w-0 break-words">{c.title}</span>
                <span className="text-black flex-shrink-0">
                  {formatDateNumeric(c.endDate)}
                </span>
              </div>
            ))
          )}
        </Card>
      </div>
    </div>
  );
}
