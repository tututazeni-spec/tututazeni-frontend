import { describe, expect, test, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { EvaluationModelsTab } from './EvaluationModelsTab';

const model = (id: number, name: string) => ({
  id,
  name,
  description: `Descrição de ${name}`,
  status: 'ACTIVO',
  applicability: null,
  levels: [
    { level: 1, name: 'Reação', mandatory: true, weight: 60 },
    { level: 2, name: 'Aprendizagem', mandatory: false, weight: 40 },
  ],
});

vi.mock('@/providers/ToastProvider', () => ({ useToast: () => vi.fn() }));
vi.mock('@/hooks/useApiQuery', () => ({
  useApiQuery: () => ({
    data: [model(1, 'Modelo A'), model(9, 'Modelo B')],
    isLoading: false,
  }),
  useApiMutation: () => ({ mutate: vi.fn(), isPending: false }),
}));

describe('EvaluationModelsTab — Cartão Placar', () => {
  test('números no topo e uma fila por nível', () => {
    render(<EvaluationModelsTab />);
    expect(screen.getAllByText('Níveis')).toHaveLength(2);
    expect(screen.getAllByText('Obrigatórios')).toHaveLength(2);
    expect(screen.getAllByText('L2 Aprendizagem')).toHaveLength(2);
    expect(screen.getAllByText('Opcional')).toHaveLength(2);
  });

  test('a descrição fica oculta até «ver mais»', () => {
    render(<EvaluationModelsTab />);
    expect(screen.queryByText('Descrição de Modelo A')).toBeNull();
    fireEvent.click(
      screen.getAllByRole('button', {
        name: 'Clique para ver mais informações',
      })[0],
    );
    expect(screen.getByText('Descrição de Modelo A')).toBeInTheDocument();
  });

  test('cada modelo tem a sua cor, mesmo com ids que colidem', () => {
    render(<EvaluationModelsTab />);
    const [a, b] = screen
      .getAllByTestId('live-card')
      .map((c) => c.style.backgroundColor);
    expect(a).not.toBe('');
    expect(a).not.toBe(b);
  });
});
