'use client';

// Container do módulo 16 — IA aplicada ao RH (docs/ia-aplicada-rh.md): gere a aba activa e delega
// dados e apresentação a components/ai-hr/. A IA sugere, o humano decide. As abas entram uma a
// uma (16.1 a 16.12 já; as restantes pela ordem do plano). O RBAC espelha AI_USER_ROLES no backend.

import { useState } from 'react';
import { Lock } from 'lucide-react';
import { useCurrentRole } from '@/hooks/useCurrentRole';
import { filterByRole } from '@/lib/roles';
import { TABS } from '@/components/ai-hr/constants';
import { RecruitmentAiTab } from '@/components/ai-hr/recruitment/RecruitmentAiTab';
import { DocumentProcessingTab } from '@/components/ai-hr/documents/DocumentProcessingTab';
import { LearningRecommendationsTab } from '@/components/ai-hr/learning/LearningRecommendationsTab';
import { SkillsIntelligenceTab } from '@/components/ai-hr/skills/SkillsIntelligenceTab';
import { PerformanceInsightsTab } from '@/components/ai-hr/performance/PerformanceInsightsTab';
import { SentimentAnalysisTab } from '@/components/ai-hr/sentiment/SentimentAnalysisTab';
import { WorkforceAnalyticsTab } from '@/components/ai-hr/workforce/WorkforceAnalyticsTab';
import { RiskDetectionTab } from '@/components/ai-hr/risk/RiskDetectionTab';
import { TalentIntelligenceTab } from '@/components/ai-hr/talent/TalentIntelligenceTab';
import { CareerRecommendationsTab } from '@/components/ai-hr/career/CareerRecommendationsTab';
import { HrAssistantTab } from '@/components/ai-hr/hr-assistant/HrAssistantTab';
import { KnowledgeAssistantTab } from '@/components/ai-hr/knowledge/KnowledgeAssistantTab';
import type { AiHrTabId } from '@/components/ai-hr/types';
import { EmptyState } from '@/components/ui/EmptyState';
import { BANNER_TABS_CLASS, ModuleBanner } from '@/components/ui/ModuleBanner';
import { PillTabsList } from '@/components/ui/PillTabs';
import { Tabs, TabsContent } from '@/components/ui/Tabs';

export default function AiHrPage() {
  const role = useCurrentRole();
  const visibleTabs = filterByRole(TABS, role);
  const [selected, setSelected] = useState<AiHrTabId | null>(null);
  const tab =
    selected && visibleTabs.some((t) => t.id === selected)
      ? selected
      : (visibleTabs[0]?.id ?? 'hr-assistant');

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-7xl px-6 pt-6">
        <ModuleBanner
          src="/images/tutor de ia.jpg"
          title="IA aplicada ao RH"
          hint="A IA apoia as pessoas de RH, chefias e colaboradores; nunca decide sobre pessoas"
        />
      </div>

      {visibleTabs.length === 0 ? (
        <div className="mx-auto max-w-7xl px-6 py-6">
          <EmptyState
            icon={Lock}
            title="Sem acesso à IA aplicada ao RH"
            description="O seu perfil não tem permissão para este módulo."
          />
        </div>
      ) : (
        <Tabs value={tab} onValueChange={(v) => setSelected(v as AiHrTabId)}>
          <div className={`mx-auto max-w-7xl ${BANNER_TABS_CLASS}`}>
            <PillTabsList items={visibleTabs} />
          </div>
          <div className="mx-auto max-w-7xl px-6 py-6">
            <TabsContent value="hr-assistant">
              <HrAssistantTab />
            </TabsContent>
            <TabsContent value="knowledge">
              <KnowledgeAssistantTab />
            </TabsContent>
            <TabsContent value="learning">
              <LearningRecommendationsTab />
            </TabsContent>
            <TabsContent value="skills">
              <SkillsIntelligenceTab />
            </TabsContent>
            <TabsContent value="talent">
              <TalentIntelligenceTab />
            </TabsContent>
            <TabsContent value="sentiment">
              <SentimentAnalysisTab />
            </TabsContent>
            <TabsContent value="performance">
              <PerformanceInsightsTab />
            </TabsContent>
            <TabsContent value="workforce">
              <WorkforceAnalyticsTab />
            </TabsContent>
            <TabsContent value="risk">
              <RiskDetectionTab />
            </TabsContent>
            <TabsContent value="career">
              <CareerRecommendationsTab />
            </TabsContent>
            <TabsContent value="documents">
              <DocumentProcessingTab />
            </TabsContent>
            <TabsContent value="recruitment">
              <RecruitmentAiTab />
            </TabsContent>
          </div>
        </Tabs>
      )}
    </div>
  );
}
