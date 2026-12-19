// components/evaluation360/Evaluation360View.tsx
// Vista apresentacional da página de Avaliação 360º: cabeçalho, navegação
// por separadores e o conteúdo de cada separador. Todos os dados chegam por
// props — quem os obtém é o hook hooks/useEvaluation360.ts, consumido pelo
// container em app/(platform)/evaluation360/page.tsx (mesmo padrão usado em
// components/payslips/PayslipDetailView.tsx).
//
// Extraído de page.tsx porque a página inteira (1868 linhas) estava toda
// numa única função — ver memory project_innova_component_separation_audit.

'use client';

import type {
  CompetencyScore,
  ContinuousFeedback,
  CycleInfo,
  EvaluationQuestion,
  ParticipantProfile,
  ParticipantResult,
  TabId,
} from './types';
import { OverviewTab } from './OverviewTab';
import { OverviewAdminTab } from './OverviewAdminTab';
import { EvaluationCyclesTab } from './EvaluationCyclesTab';
import { AvaliadosTab } from './AvaliadosTab';
import { AvaliadoresTab } from './AvaliadoresTab';
import { QuestionariosTab } from './QuestionariosTab';
import { ResultadosTab } from './ResultadosTab';
import { FeedbackTab } from './FeedbackTab';
import { RelatoriosTab } from './RelatoriosTab';
import { TeamReviewsTab } from './TeamReviewsTab';
import { useHasRole } from '@/hooks/useCurrentRole';
import { EVAL_OVERVIEW_ROLES, EVAL_CREATOR_ROLES } from '@/lib/roles';
import { Tabs } from '@/components/ui/Tabs';
import { BANNER_TABS_CLASS, ModuleBanner } from '@/components/ui/ModuleBanner';
import { PillTabsList, type PillTabItem } from '@/components/ui/PillTabs';
import {
  BarChart3,
  FileText,
  Layers,
  LayoutDashboard,
  LineChart,
  MessageSquare,
  Users,
  UserCog,
  ClipboardList,
  Target,
} from 'lucide-react';

const TABS: (PillTabItem & { id: TabId })[] = [
  {
    id: 'overview',
    label: 'Visão Geral',
    hint: 'O meu resultado',
    icon: LayoutDashboard,
  },
  {
    id: 'adminOverview',
    label: 'Painel Geral',
    hint: 'Visão agregada',
    icon: BarChart3,
  },
  {
    id: 'cycles',
    label: 'Avaliações 360°',
    hint: 'Ciclos de avaliação',
    icon: Layers,
  },
  { id: 'evaluated', label: 'Avaliados', hint: 'Participantes', icon: Users },
  {
    id: 'evaluators',
    label: 'Avaliadores',
    hint: 'Quem avalia',
    icon: UserCog,
  },
  {
    id: 'teamReviews',
    label: 'Desempenho',
    hint: 'Equipa, ciclos e metas',
    icon: Target,
  },
  {
    id: 'questionnaires',
    label: 'Questionários',
    hint: 'Perguntas e modelos',
    icon: FileText,
  },
  {
    id: 'results',
    label: 'Resultados',
    hint: 'Scores e análises',
    icon: LineChart,
  },
  {
    id: 'feedback',
    label: 'Feedback',
    hint: 'Comentários',
    icon: MessageSquare,
  },
  {
    id: 'reports',
    label: 'Relatórios',
    hint: 'Exportar relatórios',
    icon: ClipboardList,
  },
];

// Abas "Avaliados"/"Avaliadores" (docs/evaluation360.md §4/§5) são vistas de
// gestão do ciclo — mesmo grupo de papéis que já gere participantes/
// avaliadores nas rotas POST (EVAL_CREATOR_ROLES), não a vista pessoal.
const MANAGEMENT_TAB_IDS: TabId[] = ['evaluated', 'evaluators'];

export interface Evaluation360ViewProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  result: ParticipantResult | null;
  participant?: ParticipantProfile;
  cycle: CycleInfo | null;
  competencies: CompetencyScore[];
  feedbacks: ContinuousFeedback[];
  // Perguntas da auto-avaliação (GET /evaluation360/cycles/:id/form), já
  // calculadas pelo hook — nenhuma aba consome isto ainda.
  selfFormQuestions?: EvaluationQuestion[];
  myId?: string;
  cycleId?: string;
}

export function Evaluation360View({
  activeTab,
  onTabChange,
  result,
  participant,
  cycle,
  competencies,
  feedbacks,
  myId,
  cycleId,
}: Evaluation360ViewProps) {
  // Espelha o @Roles de GET /evaluation360/overview — só quem gere o módulo
  // vê o painel agregado; o separador pessoal "Visão Geral" fica aberto a
  // todos (ver EVAL_OVERVIEW_ROLES em lib/roles.ts).
  const canSeeOverview = useHasRole(EVAL_OVERVIEW_ROLES);
  const canManage = useHasRole(EVAL_CREATOR_ROLES);
  const visibleTabs = TABS.filter((t) => {
    if (t.id === 'adminOverview' || t.id === 'reports' || t.id === 'teamReviews')
      return canSeeOverview;
    if (MANAGEMENT_TAB_IDS.includes(t.id)) return canManage;
    return true;
  });
  const feedbackTargetId = result?.userId ?? myId;

  const renderTab = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <OverviewTab
            result={result}
            participant={participant}
            cycle={cycle}
            cycleId={cycleId}
          />
        );
      case 'adminOverview':
        return canSeeOverview ? <OverviewAdminTab /> : null;
      case 'results':
        return <ResultadosTab competencies={competencies} />;
      case 'questionnaires':
        return <QuestionariosTab />;
      case 'feedback':
        return feedbackTargetId ? <FeedbackTab feedbacks={feedbacks} /> : null;
      case 'teamReviews':
        return canSeeOverview ? <TeamReviewsTab /> : null;
      case 'reports':
        return canSeeOverview ? <RelatoriosTab /> : null;
      case 'cycles':
        return <EvaluationCyclesTab />;
      case 'evaluated':
        return canManage ? <AvaliadosTab /> : null;
      case 'evaluators':
        return canManage ? <AvaliadoresTab /> : null;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-surface font-body text-ink">
      <div className="mx-auto max-w-7xl px-6 pt-6">
        <ModuleBanner
          src="/images/avaliação 360.jpg"
          title="Avaliação 360°"
          hint={cycle ? `Ciclo: ${cycle.name}` : undefined}
        />
      </div>

      <Tabs value={activeTab} onValueChange={(v) => onTabChange(v as TabId)}>
        <div className={`mx-auto max-w-7xl ${BANNER_TABS_CLASS}`}>
          <PillTabsList items={visibleTabs} />
        </div>

        {/* Content */}
        <div className="mx-auto max-w-7xl px-6 py-6">{renderTab()}</div>
      </Tabs>
    </div>
  );
}
