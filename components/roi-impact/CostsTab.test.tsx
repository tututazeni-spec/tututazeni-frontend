import { describe, expect, test, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CostsTab } from './CostsTab';

const mutate = vi.fn();
const entry = {
  id: 3,
  initiativeType: 'CURSO',
  category: 'DIRETO',
  subCategory: 'MATERIAL_DIDATICO',
  description: null,
  amount: 100,
  source: null,
};

vi.mock('@/providers/ToastProvider', () => ({ useToast: () => vi.fn() }));
vi.mock('@/hooks/useApiQuery', () => ({
  useApiQuery: (_k: unknown, path: string) => ({
    data:
      path === '/roi-impact/costs'
        ? { entries: [entry] }
        : {
            rows: [
              {
                initiativeType: 'CURSO',
                initiativeId: 1,
                initiative: 'Curso X',
                entryCount: 1,
                costDirect: 100,
                costIndirect: 0,
                costOpportunity: 0,
                costTotal: 100,
                costPerParticipant: null,
              },
            ],
          },
    isLoading: false,
  }),
  useApiMutation: () => ({ mutate, isPending: false }),
}));

describe('CostsTab — remover linha de custo', () => {
  test('pergunta antes de remover e só remove se confirmar', () => {
    render(<CostsTab />);
    const trash = () =>
      screen.getAllByRole('button', { name: 'Apagar linha de custo' })[0];

    fireEvent.click(trash());
    expect(mutate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(mutate).not.toHaveBeenCalled();

    fireEvent.click(trash());
    fireEvent.click(screen.getByRole('button', { name: 'Apagar' }));
    expect(mutate).toHaveBeenCalledWith(3);
  });

  test('pergunta antes de remover a consolidação de uma iniciativa', () => {
    mutate.mockClear();
    render(<CostsTab />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Apagar custos da iniciativa' }),
    );
    expect(
      screen.getByText(/linhas de custo de «Curso X»/),
    ).toBeInTheDocument();
    expect(mutate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Apagar' }));
    expect(mutate).toHaveBeenCalledTimes(1);
  });
});
