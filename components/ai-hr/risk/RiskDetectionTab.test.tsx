import { describe, expect, test, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { RiskDetectionTab } from './RiskDetectionTab';
import type { RiskOverview, RiskSignal } from '../types';

const { state, query, review } = vi.hoisted(() => {
  const state: { overview: RiskOverview; signal: RiskSignal | null } = {
    overview: {} as RiskOverview,
    signal: null,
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
  return { state, query, review: vi.fn() };
});

vi.mock('@/providers/ToastProvider', () => ({ useToast: () => vi.fn() }));
vi.mock('@/hooks/useAiHr', () => ({
  useRiskOverview: () => query(state.overview),
  useRiskSignals: () =>
    query({
      total: state.signal ? 1 : 0,
      page: 1,
      pageSize: 25,
      items: state.signal ? [state.signal] : [],
    }),
  useRiskSignal: (id: string | null) =>
    query(id && state.signal ? { signal: state.signal } : undefined),
  useRiskPrecision: () => query({ items: [] }),
  useRiskConfig: () =>
    query({
      config: { sensitivity: {}, thresholds: {}, disabled: [] },
      types: [],
      canManage: true,
    }),
  useRiskConfigUpdate: () => ({ mutate: () => undefined, isPending: false }),
  useRiskScan: () => ({ mutate: () => undefined, isPending: false }),
  useRiskReview: () => ({ mutate: review, isPending: false }),
}));

const overview = (over: Partial<RiskOverview> = {}): RiskOverview => ({
  enabled: true,
  killSwitch: false,
  canView: true,
  canManage: true,
  minGroupSize: 5,
  disclaimer: 'Os sinais descrevem situações e processos.',
  kpis: {
    open: 2,
    generated: 5,
    confirmed: 1,
    falsePositive: 1,
    resolved: 1,
    precision: 67,
    avgHoursToReview: 3.5,
    mitigated: 1,
  },
  byCategory: [
    { category: 'CONFORMIDADE', open: 1, critical: 1 },
    { category: 'PESSOAS', open: 1, critical: 0 },
    { category: 'PROCESSOS', open: 0, critical: 0 },
    { category: 'DADOS', open: 0, critical: 0 },
  ],
  critical: [
    {
      id: 'sig1',
      title: 'Documentos «Contrato»: 3 vencidos',
      severity: 'HIGH',
      category: 'CONFORMIDADE',
      status: 'NEW',
    },
  ],
  trend: [{ weekStart: '2026-12-01', generated: 2 }],
  ...over,
});

const signal = (over: Partial<RiskSignal> = {}): RiskSignal => ({
  id: 'sig1',
  category: 'CONFORMIDADE',
  type: 'DOC_EXPIRY',
  severity: 'HIGH',
  title: 'Documentos «Contrato»: 3 vencidos',
  explanation: 'Há documentos vencidos.',
  data: { overdue: 3 },
  suggestedAction: 'Pedir a renovação.',
  status: 'NEW',
  assigneeId: null,
  createdAt: '2026-12-20T10:00:00Z',
  updatedAt: '2026-12-20T10:00:00Z',
  reviews: [],
  ...over,
});

beforeEach(() => {
  state.overview = overview();
  state.signal = signal();
  review.mockReset();
});

describe('RiskDetectionTab', () => {
  test('painel com KPIs, áreas e itens críticos; só RH/Admin executam a detecção', () => {
    render(<RiskDetectionTab />);
    expect(
      screen.getByText('Os sinais descrevem situações e processos.'),
    ).toBeTruthy();
    expect(screen.getByText('Itens críticos')).toBeTruthy();
    expect(screen.getByText('Documentos «Contrato»: 3 vencidos')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Executar detecção/ }),
    ).toBeTruthy();
  });

  test('auditor lê mas não vê o botão de detecção nem as acções de decisão', () => {
    state.overview = overview({ canManage: false });
    render(<RiskDetectionTab />);
    expect(
      screen.queryByRole('button', { name: /Executar detecção/ }),
    ).toBeNull();
    fireEvent.click(screen.getByText('Documentos «Contrato»: 3 vencidos'));
    expect(screen.getByText('Há documentos vencidos.')).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: 'Iniciar análise' }),
    ).toBeNull();
  });

  test('revisão: novo sinal só pode passar a «Em análise»', () => {
    render(<RiskDetectionTab />);
    fireEvent.click(screen.getByText('Documentos «Contrato»: 3 vencidos'));
    expect(screen.getByText('Acção sugerida')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Confirmado' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar análise' }));
    expect(review.mock.calls[0][0]).toMatchObject({
      id: 'sig1',
      toStatus: 'IN_REVIEW',
    });
  });

  test('em análise oferece as três decisões', () => {
    state.signal = signal({ status: 'IN_REVIEW' });
    render(<RiskDetectionTab />);
    fireEvent.click(screen.getByText('Documentos «Contrato»: 3 vencidos'));
    for (const name of ['Confirmado', 'Falso positivo', 'Resolvido']) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }
  });

  test('interruptor de emergência bloqueia a aba', () => {
    state.overview = overview({ killSwitch: true });
    render(<RiskDetectionTab />);
    expect(screen.getByText('IA desactivada pelo administrador')).toBeTruthy();
  });
});
