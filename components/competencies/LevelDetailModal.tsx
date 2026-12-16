// components/competencies/LevelDetailModal.tsx
// Ficha (só leitura) de um nível de proficiência, aberta ao clicar no card do
// nível em "Níveis de Proficiência". Desenho "Ficha Azul" (ver
// CompetencyDetailModal): cor e ilustração são as do card da competência-dona
// no catálogo.

'use client';

import type { CSSProperties } from 'react';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { CATEGORY_CFG, STATUS_CFG } from './constants';
import { FichaAzulArt } from './FichaAzulArt';
import { featuredKeyForName, featuredVisual } from './FeaturedCompetencyCard';
import { parseLevelItems } from './LevelMultiField';
import type { ProficiencyLevelWithCompetency } from './types';

const LABEL =
  'font-body text-[11px] font-semibold uppercase tracking-wide text-[#0F1F3D]/60';
const PILL =
  'rounded-full bg-[#1558B5] px-3 py-0.5 font-body text-xs font-medium text-white';

function ItemList({ text }: { text: string | null }) {
  const items = parseLevelItems(text ?? '');
  if (items.length === 0) return <>—</>;
  if (items.length === 1) return <>{items[0]}</>;
  return (
    <ul className="list-disc space-y-1 pl-4">
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
}

export interface LevelDetailModalProps {
  level: ProficiencyLevelWithCompetency;
  onClose: () => void;
}

export function LevelDetailModal({ level, onClose }: LevelDetailModalProps) {
  const score =
    level.minScore != null || level.maxScore != null
      ? `${level.minScore ?? '—'}–${level.maxScore ?? '—'} pts`
      : '—';
  const featured = featuredKeyForName(level.competency.name);
  const visual = featuredVisual(featured ?? 'adaptability');

  const sections: Array<{ label: string; text: string | null }> = [
    { label: 'Comportamentos esperados', text: level.expectedBehaviors },
    { label: 'Conhecimentos demonstrados', text: level.knowledgeDemonstrated },
    { label: 'Autonomia', text: level.autonomy },
    { label: 'Complexidade das tarefas', text: level.taskComplexity },
    { label: 'Evidências observáveis', text: level.observableEvidence },
    { label: 'Critérios de avaliação', text: level.evaluationCriteria },
  ];

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={`Nível ${level.value} — ${level.name}`}
        hideHeading
        navyClose
        className="max-h-[90vh] max-w-4xl overflow-y-auto p-0 [&>button[aria-label=Fechar]]:z-20 [&>button[aria-label=Fechar]]:rounded-full [&>button[aria-label=Fechar]]:bg-[#0F1F3D] [&>button[aria-label=Fechar]]:p-1.5 [&>button[aria-label=Fechar]]:shadow-md"
        style={{ background: visual.t.background } as CSSProperties}
      >
        <div className="relative grid md:grid-cols-[210px_1fr]">
          {/* Barra lateral */}
          <aside className="space-y-3 px-5 pb-2 pt-14 md:py-10 md:pr-3">
            <div
              className="rounded-2xl px-4 py-3 text-white shadow-[0_6px_16px_rgba(15,42,92,0.28)]"
              style={{ background: visual.t.arrowBg }}
            >
              <div className="font-body text-[11px] font-semibold uppercase tracking-wide text-white">
                Nível (escala 1-5)
              </div>
              <div className="mt-1 font-body text-sm font-semibold">
                {level.value}
              </div>
            </div>
            <div className="px-4 py-2">
              <div className={LABEL}>Código</div>
              <div className="mt-1 break-words font-body text-sm font-semibold text-[#0F1F3D]">
                {level.code ?? '—'}
              </div>
            </div>
            <div className="px-4 py-2">
              <div className={LABEL}>Pontuação</div>
              <div className="mt-1 font-body text-sm font-semibold text-[#0F1F3D]">
                {score}
              </div>
            </div>
            <div className="px-4 py-2">
              <div className={LABEL}>Competência</div>
              <div className="mt-1 break-words font-body text-sm font-semibold text-[#0F1F3D]">
                {level.competency.name}
              </div>
            </div>
          </aside>

          {/* Painel principal */}
          <div className="relative flex min-w-0 flex-col px-5 pb-6 md:px-8 md:pt-10">
            {featured && <FichaAzulArt visual={visual} />}

            <div className="relative z-10 md:min-h-[210px] md:max-w-[55%]">
              <h2 className="break-words font-display text-[28px] font-extrabold leading-tight text-[#0F1F3D] md:text-[34px]">
                {level.name}
              </h2>
              <p className="mt-1 font-body text-[15px] text-[#1F2937]">
                Nível {level.value} · {level.competency.name}
              </p>
              {level.description && (
                <p className="mt-2 whitespace-pre-wrap break-words font-body text-sm leading-snug text-[#374151]">
                  {level.description}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className={PILL}>
                  {STATUS_CFG[level.status]?.label ?? level.status}
                </span>
                <span className={PILL}>
                  {CATEGORY_CFG[level.competency.category]?.label ??
                    level.competency.category}
                </span>
              </div>
            </div>

            <div className="relative z-10 mt-6 grid gap-5 border-t border-[#0F1F3D]/10 pt-5 md:mt-6 md:grid-cols-3 md:gap-y-6">
              {sections.map((sec, i) => (
                <div
                  key={sec.label}
                  className={`min-w-0 ${i % 3 === 0 ? '' : 'md:border-l md:border-[#0F1F3D]/10 md:pl-4'} ${i % 3 === 2 ? '' : 'md:pr-4'}`}
                >
                  <div className={LABEL}>{sec.label}</div>
                  <div className="mt-1 break-words font-body text-sm text-[#374151]">
                    <ItemList text={sec.text} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </ModalContent>
    </Modal>
  );
}
