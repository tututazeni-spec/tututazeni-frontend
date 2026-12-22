// components/workforce-planning/shared.test.ts
// Botões do fluxo de aprovação por estado e perfil (espelha src/workforce-planning/wfp-workflow.ts).
import { describe, expect, it } from 'vitest';
import { nextActions } from './shared';

const rh = { manage: true, approve: false };
const direction = { manage: false, approve: true };
const none = { manage: false, approve: false };

describe('nextActions — planos', () => {
  it('RH submete um rascunho; a direção não', () => {
    expect(nextActions('DRAFT', 'PLAN', rh)).toEqual(['SUBMIT']);
    expect(nextActions('DRAFT', 'PLAN', direction)).toEqual([]);
  });

  it('em revisão: a direção aprova/rejeita e o RH devolve ou arquiva', () => {
    expect(nextActions('IN_REVIEW', 'PLAN', direction)).toEqual([
      'APPROVE',
      'REJECT',
    ]);
    expect(nextActions('IN_REVIEW', 'PLAN', rh)).toEqual(['RETURN', 'ARCHIVE']);
  });

  it('aprovado: o RH torna vigente', () => {
    expect(nextActions('APPROVED', 'PLAN', rh)).toEqual([
      'ACTIVATE',
      'ARCHIVE',
    ]);
  });

  it('sem permissões não há ações', () => {
    for (const s of ['DRAFT', 'IN_REVIEW', 'APPROVED', 'ACTIVE']) {
      expect(nextActions(s, 'PLAN', none)).toEqual([]);
    }
  });
});

describe('nextActions — orçamentos', () => {
  it('exige validação antes da aprovação', () => {
    expect(nextActions('IN_REVIEW', 'BUDGET', rh)).toContain('VALIDATE');
    expect(nextActions('IN_REVIEW', 'BUDGET', direction)).not.toContain(
      'APPROVE',
    );
    expect(nextActions('VALIDATED', 'BUDGET', direction)).toContain('APPROVE');
  });
});
