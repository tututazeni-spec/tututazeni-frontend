import { describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AiSuggestionCard } from './AiSuggestionCard';
import type { AiSuggestion } from '../types';

const base: AiSuggestion = {
  id: 's1',
  feature: 'HR_ASSISTANT',
  kind: 'assistant.CREATE_TASK',
  title: 'Rever contratos',
  payload: { kind: 'CREATE_TASK', description: 'Rever os contratos a termo.' },
  rationale: 'Pedido pelo utilizador.',
  confidence: 0.8,
  dataCategories: ['question'],
  limitations: null,
  status: 'PROPOSED',
  createdAt: '2026-12-20T00:00:00Z',
};

function setup(over: Partial<AiSuggestion> = {}) {
  const fns = { onAccept: vi.fn(), onEdit: vi.fn(), onReject: vi.fn() };
  render(<AiSuggestionCard suggestion={{ ...base, ...over }} {...fns} />);
  return fns;
}

describe('AiSuggestionCard', () => {
  test('mostra o selo de IA, a justificação e a confiança', () => {
    setup();
    expect(screen.getByText('Sugestão de IA')).toBeInTheDocument();
    expect(screen.getByText(/Pedido pelo utilizador/)).toBeInTheDocument();
    expect(screen.getByText('Confiança alta')).toBeInTheDocument();
  });

  test('aceitar e rejeitar passam o motivo opcional', () => {
    const f = setup();
    fireEvent.change(screen.getByLabelText('Motivo (opcional)'), {
      target: { value: 'ok' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Aceitar/ }));
    expect(f.onAccept).toHaveBeenCalledWith('ok');
    fireEvent.click(screen.getByRole('button', { name: /Rejeitar/ }));
    expect(f.onReject).toHaveBeenCalledWith('ok');
  });

  test('editar envia o payload com a descrição alterada', () => {
    const f = setup();
    fireEvent.click(screen.getByRole('button', { name: /Editar/ }));
    fireEvent.change(screen.getByLabelText('Descrição da sugestão'), {
      target: { value: 'Nova descrição' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Guardar e aceitar/ }));
    expect(f.onEdit).toHaveBeenCalledWith(
      { kind: 'CREATE_TASK', description: 'Nova descrição' },
      undefined,
    );
  });

  test('sugestão já decidida não mostra botões', () => {
    setup({ status: 'ACCEPTED' });
    expect(screen.getByText('Aceite')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Aceitar/ })).toBeNull();
  });
});
