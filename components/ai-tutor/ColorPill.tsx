// components/ai-tutor/ColorPill.tsx
// Pílula com cor própria e letras brancas, usada nos estados das sessões e nos
// tipos de exercícios gerados da aba Sessões.

import type { ReactNode } from 'react';

/** Fundos sólidos de token (texto branco por cima). */
export type PillTone =
  'bg-success' | 'bg-info' | 'bg-warning' | 'bg-danger' | 'bg-ink-faint';

export function ColorPill({
  tone,
  className = '',
  children,
}: {
  tone: PillTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-pill px-3 py-0.5 font-body text-xs font-semibold text-white ${tone} ${className}`}
    >
      {children}
    </span>
  );
}

/** Estado da sessão: Activa (verde) / Encerrada (cinzento). */
export function SessionStatePill({ ended }: { ended: boolean }) {
  return (
    <ColorPill tone={ended ? 'bg-ink-faint' : 'bg-success'}>
      {ended ? 'Encerrada' : 'Activa'}
    </ColorPill>
  );
}

const EXERCISE_PILL: Record<string, { label: string; tone: PillTone }> = {
  QUIZ: { label: 'Quiz', tone: 'bg-info' },
  TRUE_FALSE: { label: 'Verdadeiro/Falso', tone: 'bg-success' },
  OPEN_QUESTION: { label: 'Perguntas abertas', tone: 'bg-warning' },
  PRACTICAL_CASE: { label: 'Caso prático', tone: 'bg-danger' },
  SIMULATION: { label: 'Simulação', tone: 'bg-danger' },
  SCENARIO: { label: 'Cenário', tone: 'bg-warning' },
  FLASHCARDS: { label: 'Flashcards', tone: 'bg-info' },
  SUMMARY: { label: 'Resumo', tone: 'bg-success' },
  STUDY_PLAN: { label: 'Plano de estudo', tone: 'bg-ink-faint' },
};

/** Tipo de exercício gerado, com nome legível e cor própria. */
export function ExerciseTypePill({
  type,
  className,
}: {
  type: string;
  className?: string;
}) {
  const cfg = EXERCISE_PILL[type] ?? { label: type, tone: 'bg-ink-faint' };
  return (
    <ColorPill tone={cfg.tone} className={className}>
      {cfg.label}
    </ColorPill>
  );
}
