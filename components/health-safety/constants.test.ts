import { describe, expect, it } from 'vitest';
import {
  FITNESS,
  INCIDENT_FLOW,
  INCIDENT_STATUS,
  TABS,
  localToIso,
} from './constants';
import type { HsProfile } from './types';

const none: HsProfile = {
  userId: 1,
  roleName: 'COLABORADOR',
  isAdmin: false,
  isReader: false,
  isAuditor: false,
  isManager: false,
  isDoctor: false,
  isTechnician: false,
  isCommittee: false,
};

const visibleFor = (p: HsProfile) =>
  TABS.filter((t) => t.visible(p)).map((t) => t.id);

describe('visibilidade das abas de Saúde e Segurança', () => {
  it('o colaborador comum só vê as abas pessoais (sem riscos, indicadores nem configuração)', () => {
    expect(visibleFor(none)).toEqual([
      'occupational',
      'exams',
      'safety',
      'incidents',
      'ppe',
      'training',
      'wellbeing',
    ]);
  });

  it('a chefia passa a ver os riscos da área', () => {
    expect(visibleFor({ ...none, isManager: true })).toContain('risks');
    expect(visibleFor({ ...none, isManager: true })).not.toContain('settings');
  });

  it('só Admin/RH veem a configuração; o técnico e a comissão veem os indicadores', () => {
    expect(visibleFor({ ...none, isAdmin: true })).toContain('settings');
    expect(visibleFor({ ...none, isTechnician: true })).toContain('indicators');
    expect(visibleFor({ ...none, isTechnician: true })).not.toContain(
      'settings',
    );
    expect(visibleFor({ ...none, isCommittee: true })).toContain('indicators');
  });

  it('todas as 9 abas funcionais existem para Admin/RH', () => {
    const ids = visibleFor({ ...none, isAdmin: true });
    for (const id of [
      'occupational',
      'exams',
      'safety',
      'incidents',
      'risks',
      'ppe',
      'training',
      'wellbeing',
      'indicators',
    ]) {
      expect(ids).toContain(id);
    }
  });
});

describe('etiquetas e estados', () => {
  it('o fluxo de acidentes tem todos os estados mapeados', () => {
    for (const s of INCIDENT_FLOW)
      expect(INCIDENT_STATUS[s].label).toBeTruthy();
    expect(INCIDENT_FLOW[0]).toBe('REPORTED');
    expect(INCIDENT_FLOW[INCIDENT_FLOW.length - 1]).toBe('CLOSED');
  });

  it('a aptidão usa a nomenclatura da especificação', () => {
    expect(FITNESS.FIT.label).toBe('Apto');
    expect(FITNESS.FIT_WITH_RESTRICTIONS.label).toBe('Apto com restrições');
    expect(FITNESS.TEMP_UNFIT.label).toBe('Inapto temporário');
    expect(FITNESS.UNFIT.label).toBe('Inapto');
  });

  it('localToIso converte para UTC e ignora vazio', () => {
    expect(localToIso('')).toBeUndefined();
    expect(localToIso('2026-06-01T10:00')).toMatch(
      /^2026-06-01T\d{2}:00:00\.000Z$/,
    );
  });
});
