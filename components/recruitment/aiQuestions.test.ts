import { describe, expect, it } from 'vitest';
import { aiToDescription, aiToQuestions } from './aiQuestions';

let n = 0;
const makeId = () => `q${++n}`;

describe('aiToQuestions', () => {
  it('escolha múltipla → escolha única, sem as letras e com a certa marcada', () => {
    const [q] = aiToQuestions(
      'QUIZ',
      [{ question: 'Q?', options: ['A) um', 'B) dois'], correct: 'B' }],
      makeId,
    );
    expect(q).toMatchObject({
      type: 'SINGLE',
      text: 'Q?',
      options: [
        { id: 'a', text: 'um' },
        { id: 'b', text: 'dois' },
      ],
      correct: ['b'],
      points: 1,
    });
  });

  it('verdadeiro/falso e simulação corrigem-se sozinhos', () => {
    const [tf] = aiToQuestions(
      'TRUE_FALSE',
      [{ statement: 'S', isTrue: false }],
      makeId,
    );
    expect(tf).toMatchObject({ type: 'TRUE_FALSE', correct: ['false'] });
    const [sim] = aiToQuestions(
      'SIMULATION',
      [
        {
          situation: 'X',
          options: [{ text: 'não' }, { text: 'sim', isBest: true }],
        },
      ],
      makeId,
    );
    expect(sim).toMatchObject({ type: 'SINGLE', correct: ['b'] });
  });

  it('abertas, casos, cenários e flashcards → resposta curta manual', () => {
    const cases: [string, unknown, string][] = [
      ['OPEN_QUESTION', { question: 'P' }, 'P'],
      ['PRACTICAL_CASE', { scenario: 'C', question: 'P' }, 'C\n\nP'],
      ['SCENARIO', { context: 'C', challenge: 'D' }, 'C\n\nD'],
      ['FLASHCARDS', { front: 'F', back: 'V' }, 'F'],
    ];
    for (const [type, item, text] of cases) {
      const [q] = aiToQuestions(type, [item], makeId);
      expect(q).toMatchObject({ type: 'SHORT', text, correct: [] });
    }
  });

  it('ignora itens mal formados e conteúdo que não é lista', () => {
    expect(aiToQuestions('QUIZ', 'texto solto', makeId)).toEqual([]);
    expect(aiToQuestions('QUIZ', [null, { question: '' }, {}], makeId)).toEqual(
      [],
    );
  });
});

describe('aiToDescription', () => {
  it('formata o plano de estudo e corta a 3000 caracteres', () => {
    expect(
      aiToDescription([{ week: 1, title: 'Base', objectives: ['ler'] }]),
    ).toBe('Semana 1 — Base\n• ler');
    expect(aiToDescription('a'.repeat(4000))).toHaveLength(3000);
  });
});
