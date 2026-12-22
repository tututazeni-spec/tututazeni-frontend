import { describe, expect, test, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WorkforceAnalyticsTab } from './WorkforceAnalyticsTab';
import type { WorkforceOverview, WorkforcePayload } from '../types';

const { state, query } = vi.hoisted(() => {
  const state: {
    overview: WorkforceOverview;
    payload: WorkforcePayload | null;
  } = {
    overview: {} as WorkforceOverview,
    payload: null,
  };
  const query = <T,>(data: T) => ({
    data,
    isLoading: false,
    isError: false,
    error: null,
    isSuccess: true,
    isFetching: false,
    refetch: () => undefined,
  });
  return { state, query };
});

vi.mock('@/providers/ToastProvider', () => ({ useToast: () => vi.fn() }));
vi.mock('@/hooks/useAiHr', () => ({
  useWorkforceOverview: () => query(state.overview),
  useWorkforceLatest: () =>
    query({
      suggestion: state.payload
        ? {
            id: 's1',
            status: 'PROPOSED',
            createdAt: '2026-12-20T10:00:00Z',
            payload: state.payload,
          }
        : null,
    }),
  useWorkforceHistory: () => query({ items: [] }),
  useWorkforceDepartments: () =>
    query({ items: [{ id: 1, name: 'Operações' }], minGroupSize: 5 }),
  useWorkforceAnalyze: () => ({ mutate: () => undefined, isPending: false }),
}));

const overview = (
  over: Partial<WorkforceOverview> = {},
): WorkforceOverview => ({
  enabled: true,
  killSwitch: false,
  canView: true,
  canGenerate: true,
  minGroupSize: 5,
  disclaimer: 'Previsões agregadas, nunca individuais.',
  kpis: {
    analyses: 2,
    accuracy: 91,
    anomalies: 1,
    planGap: 5,
    lastGeneratedAt: null,
  },
  ...over,
});

const months = (n: number) =>
  Array.from(
    { length: n },
    (_, i) => `2025-${String((i % 12) + 1).padStart(2, '0')}`,
  );

const payload = (over: Partial<WorkforcePayload> = {}): WorkforcePayload => ({
  scopeKey: 'org|h3',
  scopeLabel: 'Toda a organização',
  horizon: 3,
  minGroupSize: 5,
  suppressed: false,
  influences: [{ code: 'SEASONALITY', text: 'Há um padrão sazonal.' }],
  planning: {
    plannedHeadcount: 120,
    currentHeadcount: 111,
    gap: 9,
    months: [{ month: '2026-01', forecast: 113, gap: 7 }],
  },
  checks: [],
  accuracy: null,
  generatedAt: '2026-12-20T10:00:00Z',
  explanation: {
    source: 'AI',
    summary: 'O efectivo deve manter-se estável.',
    drivers: ['Sazonalidade'],
    assumptionsToReview: ['Contratações planeadas'],
  },
  metrics: [
    {
      key: 'HEADCOUNT',
      label: 'Efectivo (headcount)',
      unit: '',
      available: true,
      reliability: 'ALTA',
      explanation: 'Efectivo tende a manter-se estável.',
      anomalies: [
        {
          month: '2025-06',
          value: 140,
          expected: 120,
          score: 4.2,
          direction: 'UP',
        },
      ],
      contributors: [
        {
          month: '2025-06',
          groups: [
            {
              groupKey: '1',
              label: 'Operações',
              headcount: 30,
              current: 9,
              previous: 2,
              delta: 7,
            },
          ],
          suppressed: 1,
        },
      ],
      forecast: {
        history: months(12).map((m, i) => ({ month: m, value: 100 + i })),
        baseline: [1, 2, 3].map((i) => ({
          month: `2026-0${i}`,
          value: 112 + i,
          low: 110 + i,
          high: 114 + i,
        })),
        optimistic: [1, 2, 3].map((i) => ({
          month: `2026-0${i}`,
          value: 114 + i,
          low: 112 + i,
          high: 114 + i,
        })),
        pessimistic: [1, 2, 3].map((i) => ({
          month: `2026-0${i}`,
          value: 110 + i,
          low: 110 + i,
          high: 112 + i,
        })),
        sigma: 1,
        seasonal: true,
        insufficient: false,
        backtest: { months: 3, mape: 2, reliability: 0.9 },
      },
    },
    {
      key: 'PAYROLL_COST',
      label: 'Custo de pessoal',
      unit: '',
      available: false,
      reason: 'Sem dados históricos para esta métrica.',
      forecast: null,
      anomalies: [],
      contributors: [],
      reliability: null,
      explanation: '',
    },
  ],
  ...over,
});

beforeEach(() => {
  state.overview = overview();
  state.payload = null;
});

describe('WorkforceAnalyticsTab', () => {
  test('mostra o aviso e o vazio sem análise, com botão para quem gera', () => {
    render(<WorkforceAnalyticsTab />);
    expect(
      screen.getByText('Previsões agregadas, nunca individuais.'),
    ).toBeTruthy();
    expect(screen.getByText('Ainda não há previsões')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Gerar previsões/ }),
    ).toBeTruthy();
  });

  test('quem só lê não vê o botão de gerar', () => {
    state.overview = overview({ canGenerate: false });
    render(<WorkforceAnalyticsTab />);
    expect(
      screen.queryByRole('button', { name: /Gerar previsões/ }),
    ).toBeNull();
  });

  test('mostra resumo, pressupostos, fiabilidade e anomalias com contributos', () => {
    state.payload = payload();
    render(<WorkforceAnalyticsTab />);
    expect(screen.getByText('O efectivo deve manter-se estável.')).toBeTruthy();
    expect(screen.getByText('Contratações planeadas')).toBeTruthy();
    expect(screen.getByText('Fiabilidade alta')).toBeTruthy();
    expect(screen.getByText('Com sazonalidade')).toBeTruthy();
    expect(
      screen.getByText(/Mais contribuíram: Operações \(\+7\)/),
    ).toBeTruthy();
    expect(
      screen.getByText(/1 grupo\(s\) pequeno\(s\) não mostrado\(s\)/),
    ).toBeTruthy();
    expect(screen.getByText('Previsão × plano de lugares')).toBeTruthy();
    expect(screen.getByText(/faltam 9/)).toBeTruthy();
    // Métrica sem dados não é oferecida como indicador.
    expect(screen.queryByText('Custo de pessoal')).toBeNull();
  });

  test('grupo pequeno mostra aviso de privacidade em vez de números', () => {
    state.payload = payload({
      suppressed: true,
      metrics: [],
      explanation: {
        source: 'RULES',
        summary: 'Este grupo tem menos de 5 pessoas.',
        drivers: [],
        assumptionsToReview: [],
      },
    });
    render(<WorkforceAnalyticsTab />);
    expect(screen.getByText('Grupo demasiado pequeno')).toBeTruthy();
  });

  test('interruptor de emergência e funcionalidade inactiva', () => {
    state.overview = overview({ killSwitch: true });
    const { unmount } = render(<WorkforceAnalyticsTab />);
    expect(screen.getByText('IA desactivada pelo administrador')).toBeTruthy();
    unmount();
    state.overview = overview({ enabled: false });
    render(<WorkforceAnalyticsTab />);
    expect(
      screen.getByText('Análise da força de trabalho ainda não activa'),
    ).toBeTruthy();
  });
});
