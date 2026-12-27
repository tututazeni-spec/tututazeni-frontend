// components/reports/ReportOutput.tsx
// Renderização genérica do resultado de um relatório: insights,
// KPIs de resumo, distribuição por departamento e lista top.
// Extraído de app/(platform)/reports/page.tsx.
//
// As cores das barras "Por Departamento" são decorativas (distinguem linhas,
// não comunicam estado).

'use client';

import type { LucideIcon } from 'lucide-react';
import {
  BarChart2,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import { AlertCard } from '@/components/ui/AlertCard';
import { Card, CardBody } from '@/components/ui/Card';
import { Lift } from '@/components/ui/Lift';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import type { NavyStatTone } from '@/components/ui/NavyStatCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { PercentGauge } from './PercentGauge';
import type { ReportData } from './types';

const DEPARTMENT_COLORS = [
  '#2F7BF5',
  '#16A34A',
  '#F0A00A',
  '#E01E6A',
  '#0E9E92',
  '#F96C0E',
  '#A41C9E',
  '#DC1A24',
];

// Percentagens cujo nome não contém rate/pct/ratio.
const PERCENT_KEYS = new Set(['abandonment', 'pdpCoverage']);

// Tipos de competência (enum da API) mostrados por baixo do nome.
const COMPETENCY_TYPES: Record<string, string> = {
  BEHAVIORAL: 'Comportamental',
  HARD_SKILL: 'Competência técnica',
  SOFT_SKILL: 'Competência comportamental',
  CULTURE: 'Cultura',
  LEADERSHIP: 'Liderança',
  VITALITY: 'Vitalidade',
  CUSTOM: 'Personalizado',
};

interface ReportOutputProps {
  data: ReportData;
  reportKey: string;
}

// Tradução dos labels dos KPIs de summary. As chaves vêm em camelCase da
// API (src/reports/reports.service.ts) — quem não tiver entrada aqui cai
// no fallback automático (separa por maiúscula e capitaliza a 1ª letra).
const SUMMARY_LABELS: Record<string, string> = {
  // headcount
  total: 'Total',
  active: 'Activos',
  inactive: 'Inactivos',
  newHires: 'Novas Contratações',
  newHiresTrend: 'Tendência de Contratações',
  turnoverRate: 'Taxa de Rotatividade',
  // turnover
  newInPeriod: 'Admissões no Período',
  leftInPeriod: 'Saídas no Período',
  retentionRate: 'Taxa de Retenção',
  // training
  enrollments: 'Inscrições',
  completed: 'Concluídos',
  inProgress: 'Em Curso',
  cancelled: 'Cancelados',
  completionRate: 'Taxa de Conclusão',
  abandonment: 'Taxa de Abandono',
  uniqueLearners: 'Formandos Únicos',
  // engagement
  activeSurveys: 'Inquéritos Activos',
  totalResponses: 'Respostas Totais',
  participationRate: 'Taxa de Participação',
  totalUsers: 'Total de Utilizadores',
  recognitions: 'Reconhecimentos',
  feedbackCount: 'Feedbacks',
  // talent
  hiPos: 'Talentos de Alto Potencial',
  hiPoRatio: 'Rácio de Talentos de Alto Potencial',
  activePlans: 'PDIs Activos',
  completedPlans: 'PDIs Concluídos',
  pdpCoverage: 'Cobertura de PDI',
  succession: 'Planos de Sucessão',
  avgCompetency: 'Competência Média',
  avgPerformance: 'Desempenho Médio',
  // compliance
  mandatoryTotal: 'Formações Obrigatórias',
  mandatoryCompleted: 'Obrigatórias Concluídas',
  mandatoryRate: 'Taxa de Conformidade',
  auditEvents: 'Eventos de Auditoria',
  certificationsIssued: 'Certificações Emitidas',
  // platform usage
  contentViews: 'Visualizações de Conteúdo',
  avatarSessions: 'Sessões de Avatar',
  surveySubmissions: 'Respostas a Inquéritos',
  auditActions: 'Acções de Auditoria',
  activeUsers: 'Utilizadores Activos',
  // performance
  totalReviews: 'Avaliações Totais',
  avgScore: 'Pontuação Média',
  // evaluations (avaliações formais)
  totalAttempts: 'Tentativas Totais',
  passRate: 'Taxa de Aprovação',
};

const KEY_STYLE: Record<string, { icon: LucideIcon; tone: NavyStatTone }> = {
  total: { icon: Users, tone: 'blue' },
  active: { icon: UserCheck, tone: 'green' },
  inactive: { icon: UserX, tone: 'red' },
  newHires: { icon: UserPlus, tone: 'green' },
  newHiresTrend: { icon: TrendingUp, tone: 'orange' },
};

const DEFAULT_KEY_STYLE: { icon: LucideIcon; tone: NavyStatTone } = {
  icon: BarChart2,
  tone: 'blue',
};
export function ReportOutput({ data }: ReportOutputProps) {
  const summary = data.summary ?? {};

  return (
    <div className="space-y-4">
      {/* Insights */}
      {(data.insights ?? []).map((ins, i) => (
        <AlertCard
          key={i}
          compact
          variant="info"
          title="Análise"
          message={ins}
        />
      ))}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Object.entries(summary)
          .slice(0, 8)
          .map(([k, v]) => {
            if (typeof v === 'object') return null;
            const label =
              SUMMARY_LABELS[k] ??
              k
                .replace(/([A-Z])/g, ' $1')
                .replace(/^./, (c) => c.toUpperCase());
            const isPercent = PERCENT_KEYS.has(k) || /rate|pct|ratio/i.test(k);
            if (isPercent) {
              return (
                <PercentGauge
                  key={k}
                  label={label}
                  value={Number(v)}
                  scale={
                    k === 'turnoverRate'
                      ? 'turnover'
                      : k === 'abandonment'
                        ? 'lower'
                        : 'higher'
                  }
                />
              );
            }
            const style = KEY_STYLE[k] ?? DEFAULT_KEY_STYLE;
            return (
              <NavyStatCard
                key={k}
                icon={style.icon}
                tone={style.tone}
                label={label}
                value={typeof v === 'number' ? v : String(v)}
              />
            );
          })}
      </div>

      {/* By Department */}
      {(data.byDepartment ?? []).length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Por Departamento
          </div>
          <CardBody>
            <div className="space-y-2">
              {(data.byDepartment ?? []).slice(0, 8).map((d, i) => {
                const val = d.count ?? d.avgScore ?? d.completions ?? 0;
                const max = Math.max(
                  ...(data.byDepartment ?? []).map(
                    (x) => x.count ?? x.avgScore ?? x.completions ?? 0,
                  ),
                );
                return (
                  <Lift key={i} i={i} draggable={false}>
                    <div className="mb-0.5 flex justify-between text-xs">
                      <span className="truncate font-body text-ink-muted">
                        {d.department ?? d.name}
                      </span>
                      <span className="font-body font-semibold text-ink">
                        {typeof val === 'number'
                          ? val > 10
                            ? val
                            : val.toFixed(1)
                          : val}
                      </span>
                    </div>
                    <ProgressBar
                      value={max > 0 ? (val / max) * 100 : 0}
                      color={DEPARTMENT_COLORS[i % DEPARTMENT_COLORS.length]}
                      delay={i * 0.1}
                      className="h-2.5"
                      replay
                    />
                  </Lift>
                );
              })}
            </div>
          </CardBody>
        </Card>
      )}

      {/* Top list */}
      {(
        data.topPerformers ??
        data.topCourses ??
        data.skills ??
        data.topContent ??
        []
      ).length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            {data.topPerformers
              ? 'Melhores Desempenhos'
              : data.topCourses
                ? 'Top Cursos'
                : data.skills
                  ? 'Lacunas Críticas'
                  : 'Top Conteúdos'}
          </div>
          <CardBody>
            <div className="space-y-2">
              {(
                data.topPerformers ??
                data.topCourses ??
                data.skills?.slice(0, 8) ??
                data.topContent ??
                []
              ).map((item, i) => {
                const name =
                  item.user?.fullName ??
                  item.course?.title ??
                  item.competency?.name ??
                  item.content?.title ??
                  item.name ??
                  `Item ${i + 1}`;
                const val =
                  item.score ??
                  item.avgScore ??
                  item.completionRate ??
                  item.views ??
                  item.avgGap ??
                  0;
                const sub =
                  item.user?.department?.name ??
                  item.course?.category ??
                  (item.competency?.type &&
                    (COMPETENCY_TYPES[item.competency.type] ??
                      item.competency.type)) ??
                  '';
                const isGap = !!data.skills;
                const valueClass = isGap
                  ? val >= 2
                    ? 'text-danger'
                    : 'text-warning'
                  : typeof val === 'number' && val >= 70
                    ? 'text-success'
                    : 'text-ink';
                return (
                  <div key={i} className="flex items-center gap-3">
                    <span className="w-5 text-right font-body text-xs font-bold text-ink-faint">
                      #{i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-body text-xs font-medium text-ink">
                        {name}
                      </p>
                      {sub && (
                        <p className="font-body text-micro text-ink-faint">
                          {sub}
                        </p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 font-body text-sm font-bold ${valueClass}`}
                    >
                      {typeof val === 'number'
                        ? val > 10
                          ? val
                          : val.toFixed(1)
                        : val}
                      {isGap ? ' de lacuna' : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
