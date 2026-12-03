// components/trainings/ManageTrainingView.tsx
// Workspace de gestão de uma formação — separadores Visão geral, Planeamento,
// Sessões, Participantes, Operação, Avaliação, Custos e Resultados. Mesmo
// padrão de components/leadership/ProgramWorkspace.tsx: uma leitura
// partilhada (findOne) alimenta o cabeçalho/Visão geral, cada separador tem
// o seu próprio ficheiro e as suas próprias mutações.

'use client';

import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { PeriodPills } from '@/components/ui/Pills';
import { TrainingHeaderBar } from './TrainingHeaderBar';
import { SessionsTab } from './manage/SessionsTab';
import { ParticipantsTab } from './manage/ParticipantsTab';
import { OperationTab } from './manage/OperationTab';
import { AssessmentsTab } from './manage/AssessmentsTab';
import { CostsTab } from './manage/CostsTab';
import { ResultsTab } from './manage/ResultsTab';
import { FormadoresTab } from './manage/FormadoresTab';
import { DocumentsTab } from './manage/DocumentsTab';
import { HistoryTab } from './manage/HistoryTab';
import type { Training } from './types';

const TABS = [
  { value: 'sessions', label: 'Sessões' },
  { value: 'participants', label: 'Participantes' },
  { value: 'formadores', label: 'Formadores' },
  { value: 'operation', label: 'Operação' },
  { value: 'assessments', label: 'Avaliação' },
  { value: 'costs', label: 'Custos' },
  { value: 'results', label: 'Resultados' },
  { value: 'documents', label: 'Documentos' },
  { value: 'history', label: 'Histórico' },
] as const;

type TabValue = (typeof TABS)[number]['value'];

interface ManageTrainingViewProps {
  trainingId: number;
  onBack: () => void;
}

export function ManageTrainingView({
  trainingId,
  onBack,
}: ManageTrainingViewProps) {
  const [tab, setTab] = useState<TabValue>('sessions');
  const { data: training, isLoading } = useApiQuery<Training>(
    queryKeys.trainings.detail(trainingId),
    `/trainings/${trainingId}`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

  return (
    <div>
      <Button intent="ghost" size="sm" onClick={onBack} className="mb-4">
        <ArrowLeft size={14} strokeWidth={1.75} />
        Voltar à gestão
      </Button>

      {isLoading || !training ? (
        <Skeleton
          rows={4}
          wrapperClassName="space-y-3"
          itemClassName="skeleton-shimmer h-16 rounded-card"
        />
      ) : (
        <>
          <div className="mb-5">
            <TrainingHeaderBar training={training} />
          </div>

          <PeriodPills
            label="Separadores da formação"
            options={TABS}
            idleClassName="text-black"
            value={tab}
            onChange={setTab}
            className="mb-4"
          />

          {tab === 'sessions' && <SessionsTab training={training} />}
          {tab === 'participants' && <ParticipantsTab training={training} />}
          {tab === 'formadores' && <FormadoresTab training={training} />}
          {tab === 'operation' && <OperationTab training={training} />}
          {tab === 'assessments' && <AssessmentsTab training={training} />}
          {tab === 'costs' && <CostsTab training={training} />}
          {tab === 'results' && <ResultsTab trainingId={training.id} />}
          {tab === 'documents' && <DocumentsTab training={training} />}
          {tab === 'history' && <HistoryTab trainingId={training.id} />}
        </>
      )}
    </div>
  );
}
