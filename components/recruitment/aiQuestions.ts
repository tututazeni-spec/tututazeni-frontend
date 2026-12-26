// components/recruitment/aiQuestions.ts
// Converte o conteúdo gerado pela Ísis em questões de teste de recrutamento.
// Com resposta certa (escolha múltipla, V/F, simulações) corrigem-se sozinhas;
// o resto vira resposta curta sem respostas aceites = correção manual.
// O conteúdo vem de um modelo de IA: itens mal formados são ignorados.

import type { AssessmentQuestion } from './types';

const MAX_TEXT = 3000;
const MAX_OPTION = 500;
const LETTERS = 'abcdefghij';

type Item = Record<string, unknown>;

const isItem = (v: unknown): v is Item =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

const items = (v: unknown): Item[] =>
  Array.isArray(v) ? v.filter(isItem) : [];

const options = (texts: string[]) =>
  texts.slice(0, LETTERS.length).map((text, i) => ({
    id: LETTERS[i],
    text: text.slice(0, MAX_OPTION),
  }));

type Draft = Omit<AssessmentQuestion, 'id' | 'points'>;

const manual = (...parts: unknown[]): Draft => ({
  type: 'SHORT',
  text: parts.map(str).filter(Boolean).join('\n\n'),
  correct: [],
});

function draft(type: string, q: Item): Draft | null {
  switch (type) {
    case 'QUIZ': {
      const raw = (Array.isArray(q.options) ? q.options : [])
        .map(str)
        .filter(Boolean);
      if (raw.length < 2) return null;
      // As opções vêm como «A) texto» e a certa como a letra.
      const letter = str(q.correct).charAt(0).toLowerCase();
      const opts = options(
        raw.map((o) => o.replace(/^[A-Ja-j]\s*[).:-]\s*/, '')),
      );
      return {
        type: 'SINGLE',
        text: str(q.question),
        options: opts,
        correct: opts.some((o) => o.id === letter) ? [letter] : [],
      };
    }
    case 'TRUE_FALSE':
      return {
        type: 'TRUE_FALSE',
        text: str(q.statement),
        correct: [String(q.isTrue) === 'true' ? 'true' : 'false'],
      };
    case 'SIMULATION': {
      const raw = items(q.options).filter((o) => str(o.text));
      if (raw.length < 2) return null;
      const opts = options(raw.map((o) => str(o.text)));
      const best = raw.findIndex((o) => o.isBest === true);
      return {
        type: 'SINGLE',
        text: str(q.situation),
        options: opts,
        correct: best >= 0 && best < opts.length ? [opts[best].id] : [],
      };
    }
    case 'OPEN_QUESTION':
      return manual(q.question);
    case 'PRACTICAL_CASE':
      return manual(q.scenario, q.question);
    case 'SCENARIO':
      return manual(q.context, q.challenge, q.reflectionQuestion);
    case 'FLASHCARDS':
      return manual(q.front);
    default:
      return null;
  }
}

export function aiToQuestions(
  type: string,
  content: unknown,
  makeId: () => string,
): AssessmentQuestion[] {
  return items(content).flatMap((item) => {
    const d = draft(type, item);
    if (!d?.text) return [];
    return [{ ...d, text: d.text.slice(0, MAX_TEXT), id: makeId(), points: 1 }];
  });
}

/** Resumo e plano de estudo não são perguntas: viram texto da descrição. */
export function aiToDescription(content: unknown): string {
  const text = Array.isArray(content)
    ? items(content)
        .map((w) => {
          const lines = [
            ...(Array.isArray(w.objectives) ? w.objectives : []),
            ...(Array.isArray(w.activities) ? w.activities : []),
          ]
            .map(str)
            .filter(Boolean)
            .map((l) => `• ${l}`);
          return [`Semana ${String(w.week)} — ${str(w.title)}`, ...lines].join(
            '\n',
          );
        })
        .join('\n\n')
    : str(content);
  return text.slice(0, MAX_TEXT);
}
