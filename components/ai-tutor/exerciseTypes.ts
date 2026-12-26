// components/ai-tutor/exerciseTypes.ts
// Formatos do gerador de exercícios da Ísis (POST /ai-tutor/generate), usados na
// aba Exercícios e no construtor de testes de recrutamento.

export type ExerciseType =
  | 'QUIZ'
  | 'TRUE_FALSE'
  | 'OPEN_QUESTION'
  | 'PRACTICAL_CASE'
  | 'SIMULATION'
  | 'SCENARIO'
  | 'FLASHCARDS'
  | 'SUMMARY'
  | 'STUDY_PLAN';

export const EXERCISE_TYPES: Array<{
  id: ExerciseType;
  label: string;
  hasCount: boolean;
}> = [
  { id: 'QUIZ', label: 'Escolha múltipla', hasCount: true },
  { id: 'TRUE_FALSE', label: 'Verdadeiro/Falso', hasCount: true },
  { id: 'OPEN_QUESTION', label: 'Perguntas abertas', hasCount: true },
  { id: 'PRACTICAL_CASE', label: 'Casos práticos', hasCount: true },
  { id: 'SIMULATION', label: 'Simulações', hasCount: true },
  { id: 'SCENARIO', label: 'Cenários', hasCount: true },
  { id: 'FLASHCARDS', label: 'Flashcards', hasCount: true },
  { id: 'SUMMARY', label: 'Resumo', hasCount: false },
  { id: 'STUDY_PLAN', label: 'Plano de estudo', hasCount: false },
];

export const EXERCISE_COUNTS = [2, 5, 10, 15, 20] as const;
