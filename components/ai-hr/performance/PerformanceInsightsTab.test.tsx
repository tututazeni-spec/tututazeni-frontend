import { describe, expect, test, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PerformanceInsightsTab } from './PerformanceInsightsTab';
import type { PerformanceOverview, PerformancePayload } from '../types';

const { state, query, mutation } = vi.hoisted(() => {
  const state: {
    overview: PerformanceOverview;
    payload: PerformancePayload | null;
  } = { overview: {} as PerformanceOverview, payload: null };
  const query = <T,>(data: T) => ({
    data,
    isLoading: false,
    isError: false,
    error: null,
    isSuccess: true,
    isFetching: false,
    refetch: () => undefined,
  });
  const mutation = () => ({ mutate: () => undefined, isPending: false });
  return { state, query, mutation };
});

const downloadFromApi = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock('@/lib/download', () => ({ downloadFromApi }));
vi.mock('@/providers/ToastProvider', () => ({ useToast: () => vi.fn() }));
vi.mock('@/hooks/useAiHr', () => ({
  usePerformanceOverview: () => query(state.overview),
  usePerformanceLatest: () =>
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
  usePerformanceHistory: () => query({ items: [] }),
  usePerformanceCycles: () => query({ items: [] }),
  usePerformancePeople: () => query({ items: [] }),
  usePerformanceBiasReports: () => query({ items: [] }),
  usePerformanceAnalyze: mutation,
  usePerformanceFeedbackSummary: mutation,
  usePerformanceConversationGuide: mutation,
  usePerformanceFeedback: mutation,
}));

const overview = (
  over: Partial<PerformanceOverview> = {},
): PerformanceOverview => ({
  enabled: true,
  killSwitch: false,
  canView: true,
  canGenerate: true,
  canSeeBias: false,
  canGenerateBias: false,
  orgWide: false,
  minGroupSize: 5,
  disclaimer: 'A IA não atribui notas nem classificações.',
  kpis: {
    analyses: 1,
    cyclesAnalysed: 2,
    biasFlagged: null,
    teamsFlagged: 1,
    drafts: 0,
  },
  ...over,
});

const payload = (
  over: Partial<PerformancePayload> = {},
): PerformancePayload => ({
  generatedAt: '2026-12-20T10:00:00Z',
  scopeKey: 'org|c2',
  scopeLabel: 'Toda a organização',
  cycle: { id: 2, name: 'Anual 2026' },
  cycles: [],
  people: 12,
  suppressed: false,
  summary: '12 pessoa(s) com avaliação.',
  overall: null,
  groups: [],
  suppressedGroups: 0,
  dimensions: null,
  factors: [
    {
      factor: 'TRAINING',
      label: 'Formações concluídas',
      people: 30,
      r: 0.45,
      strength: 'MODERATE',
      direction: 'POSITIVE',
      note: 'Correlação não implica causalidade',
    },
  ],
  alerts: [
    {
      key: 'd1',
      label: 'Vendas',
      code: 'GOALS_DROP',
      severity: 'WARNING',
      message: 'Os objectivos cumpridos desceram 20 pontos percentuais.',
    },
  ],
  bias: null,
  biasComputed: false,
  ...over,
});

beforeEach(() => {
  state.overview = overview();
  state.payload = payload();
});

describe('PerformanceInsightsTab', () => {
  test('mostra o aviso de que a IA não atribui notas e os alertas de equipa', () => {
    render(<PerformanceInsightsTab />);
    expect(screen.getByText(/não atribui notas/)).toBeInTheDocument();
    expect(
      screen.getByText(/Equipa «Vendas» merece atenção/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Correlação não implica causalidade/),
    ).toBeInTheDocument();
  });

  test('perfil sem acesso ao enviesamento não vê a secção de calibração', () => {
    render(<PerformanceInsightsTab />);
    expect(
      screen.queryByRole('tab', { name: /Calibração/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('tab', { name: 'Resumo de feedback' }),
    ).toBeInTheDocument();
  });

  test('RH vê a calibração e os sinais dos avaliadores', async () => {
    state.overview = overview({
      canSeeBias: true,
      canGenerateBias: true,
      orgWide: true,
    });
    state.payload = payload({
      bias: {
        orgMean: 70,
        orgSd: 10,
        analysedReviewers: 1,
        suppressedReviewers: 0,
        flagged: 1,
        note: null,
        findings: [
          {
            reviewerId: 4,
            reviewerName: 'Ana Gestora',
            reviews: 8,
            mean: 90,
            sd: 4,
            deviation: 20,
            calibrationShift: null,
            flagged: true,
            signals: [
              {
                code: 'LENIENT',
                label: 'Tendência para notas altas (indulgência)',
                detail: 'Média 90 contra 70.',
              },
            ],
          },
        ],
      },
    });
    render(<PerformanceInsightsTab />);
    fireEvent.click(screen.getByRole('tab', { name: /Calibração/ }));
    expect(screen.getByText('Ana Gestora')).toBeInTheDocument();
    expect(screen.getByText(/indulgência/)).toBeInTheDocument();
    expect(screen.getByText('Acesso restrito ao RH')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Exportar Excel/ }));
    expect(downloadFromApi).toHaveBeenCalledWith(
      '/ai-hr/performance-insights/bias-reports/export/xlsx',
      expect.objectContaining({ fallbackName: 'calibracao-avaliadores.xlsx' }),
    );
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: /Exportar PDF/ }),
      ).not.toBeDisabled(),
    );
    fireEvent.click(screen.getByRole('button', { name: /Exportar PDF/ }));
    expect(downloadFromApi).toHaveBeenCalledWith(
      '/ai-hr/performance-insights/bias-reports/export/pdf',
      expect.anything(),
    );
  });

  test('equipa pequena mostra resultados ocultos em vez de números', () => {
    state.payload = payload({ suppressed: true, alerts: [], factors: [] });
    render(<PerformanceInsightsTab />);
    expect(
      screen.getByText('Resultados ocultos para proteger a privacidade'),
    ).toBeInTheDocument();
  });

  test('interruptor de emergência bloqueia a aba', () => {
    state.overview = overview({ killSwitch: true, enabled: false });
    render(<PerformanceInsightsTab />);
    expect(
      screen.getByText('IA desactivada pelo administrador'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('tab', { name: 'Padrões' }),
    ).not.toBeInTheDocument();
  });
});
