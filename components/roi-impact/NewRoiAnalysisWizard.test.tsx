import { describe, expect, test, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const notify = vi.fn();
const post = vi.fn();
const patch = vi.fn();

vi.mock('@/providers/ToastProvider', () => ({ useToast: () => notify }));

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    post: (...a: unknown[]) => post(...a),
    patch: (...a: unknown[]) => patch(...a),
  },
}));

vi.mock('@/hooks/useApiQuery', () => ({
  useApiQuery: (_key: unknown, path: string) => ({
    data:
      path === '/roi-impact/analyses/initiative-options'
        ? [{ id: 5, label: 'Curso de Liderança' }]
        : path === '/roi-impact/config'
          ? { benefitUnitValues: { HORA_TRABALHO: 7000 } }
          : undefined,
  }),
}));

vi.mock('@/components/ui/Modal', () => ({
  Modal: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  ModalContent: ({
    description,
    children,
  }: {
    description?: string;
    children: React.ReactNode;
  }) => (
    <div>
      <p data-testid="step-description">{description}</p>
      {children}
    </div>
  ),
}));

// Select nativo: o Radix não é o que está em teste.
vi.mock('@/components/ui/Select', () => ({
  Select: ({
    items,
    value,
    onValueChange,
  }: {
    items: { value: string; label: string }[];
    value?: string;
    onValueChange: (v: string) => void;
  }) => (
    <select
      data-testid={`select-${items[0]?.value ?? 'empty'}`}
      value={value ?? ''}
      onChange={(e) => onValueChange(e.target.value)}
    >
      <option value="" />
      {items.map((i) => (
        <option key={i.value} value={i.value}>
          {i.label}
        </option>
      ))}
    </select>
  ),
}));

vi.mock('@/components/departments/DepartmentUserPicker', () => ({
  DepartmentUserPicker: () => null,
}));

import { NewRoiAnalysisWizard } from './NewRoiAnalysisWizard';

const stepText = () => screen.getByTestId('step-description').textContent;

function fillIdentification() {
  fireEvent.change(screen.getByLabelText('Nome da análise *'), {
    target: { value: '  ROI Liderança ' },
  });
  fireEvent.change(screen.getByTestId('select-5'), { target: { value: '5' } });
}

beforeEach(() => {
  notify.mockReset();
  post.mockReset();
  patch.mockReset();
  post.mockResolvedValue({ id: 77 });
  patch.mockResolvedValue({});
});

describe('NewRoiAnalysisWizard', () => {
  test('não avança sem nome e iniciativa', () => {
    render(<NewRoiAnalysisWizard onClose={vi.fn()} />);
    expect(stepText()).toContain('Etapa 1 de 5');
    const next = screen.getByRole('button', { name: 'Continuar' });
    expect(next).toBeDisabled();
    fillIdentification();
    expect(next).toBeEnabled();
  });

  test('etapa 1 cria a análise e avança; etapa 2 grava os custos na análise criada', async () => {
    render(<NewRoiAnalysisWizard onClose={vi.fn()} />);
    fillIdentification();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    await waitFor(() => expect(stepText()).toContain('Etapa 2 de 5'));
    expect(post).toHaveBeenCalledWith(
      '/roi-impact/analyses',
      expect.objectContaining({
        name: 'ROI Liderança',
        initiativeType: 'CURSO',
        initiativeId: 5,
        measurementPeriodDays: 90,
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Selecionar ou escrever custos diretos',
      }),
    );
    fireEvent.click(screen.getByLabelText('Material didático'));
    const search = screen.getByPlaceholderText(
      'Escreva para filtrar ou adicionar…',
    );
    fireEvent.change(search, { target: { value: 'Lanche' } });
    fireEvent.keyDown(search, { key: 'Enter' });
    fireEvent.keyDown(search, { key: 'Escape' });

    const amount = (label: string) =>
      screen.getByRole('textbox', { name: label, hidden: true });
    fireEvent.change(amount('Material didático'), {
      target: { value: '50000' },
    });
    fireEvent.change(amount('Lanche'), { target: { value: '10000' } });
    expect(screen.getByText(/Total: 60\s000,00/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    await waitFor(() => expect(stepText()).toContain('Etapa 3 de 5'));
    expect(patch).toHaveBeenCalledWith(
      '/roi-impact/analyses/77',
      expect.objectContaining({
        costDirect: 60000,
        costIndirect: null,
        costOpportunity: null,
        costItems: [
          { category: 'DIRETO', label: 'Material didático', amount: 50000 },
          { category: 'DIRETO', label: 'Lanche', amount: 10000 },
        ],
      }),
    );
  });

  test('Voltar recua e mantém o que foi preenchido', async () => {
    render(<NewRoiAnalysisWizard onClose={vi.fn()} />);
    fillIdentification();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await waitFor(() => expect(stepText()).toContain('Etapa 2 de 5'));

    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(stepText()).toContain('Etapa 1 de 5');
    expect(screen.getByLabelText('Nome da análise *')).toHaveValue(
      '  ROI Liderança ',
    );
  });

  test('erro ao gravar mostra a mensagem, fica na etapa e volta a permitir tentar', async () => {
    post.mockRejectedValueOnce(new Error('Falha de rede'));
    render(<NewRoiAnalysisWizard onClose={vi.fn()} />);
    fillIdentification();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(await screen.findByText('Falha de rede')).toBeInTheDocument();
    expect(stepText()).toContain('Etapa 1 de 5');
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await waitFor(() => expect(stepText()).toContain('Etapa 2 de 5'));
    expect(screen.queryByText('Falha de rede')).not.toBeInTheDocument();
  });

  test('fator de isolamento fora de 0–1 avisa em português e não avança', async () => {
    render(<NewRoiAnalysisWizard onClose={vi.fn()} />);
    fillIdentification();
    for (const etapa of ['Etapa 2 de 5', 'Etapa 3 de 5', 'Etapa 4 de 5']) {
      fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
      await waitFor(() => expect(stepText()).toContain(etapa));
    }
    fireEvent.change(screen.getByLabelText('Fator de isolamento (0–1)'), {
      target: { value: '30' },
    });
    expect(
      screen.getByText(
        'O fator de isolamento deve estar entre 0 e 1 (ex.: 0,3 para 30%).',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled();
  });

  async function goToResult(before: string, after: string) {
    render(<NewRoiAnalysisWizard onClose={vi.fn()} />);
    fillIdentification();
    const next = async (etapa: string) => {
      fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
      await waitFor(() => expect(stepText()).toContain(etapa));
    };
    await next('Etapa 2 de 5');
    await next('Etapa 3 de 5');
    fireEvent.change(screen.getByLabelText('Valor de referência (antes)'), {
      target: { value: before },
    });
    fireEvent.change(screen.getByLabelText('Valor esperado (depois)'), {
      target: { value: after },
    });
    await next('Etapa 4 de 5');
    await next('Etapa 5 de 5');
  }

  test('calcula o benefício automaticamente a partir do valor por unidade', async () => {
    await goToResult('10', '30');
    fireEvent.change(
      screen.getByLabelText('Valor de cada unidade do indicador'),
      {
        target: { value: '5000' },
      },
    );
    expect(screen.getByText(/100\s000,00/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Calcular resultado' }));
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith(
        '/roi-impact/analyses/77/compute',
        expect.objectContaining({ monetaryBenefitOverride: 100000 }),
      ),
    );
  });

  test('permite escolher escrever o benefício manualmente', async () => {
    await goToResult('10', '30');
    fireEvent.change(screen.getByTestId('select-auto'), {
      target: { value: 'manual' },
    });
    fireEvent.change(screen.getByLabelText('Benefício monetário validado'), {
      target: { value: '250000' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Calcular resultado' }));
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith(
        '/roi-impact/analyses/77/compute',
        expect.objectContaining({ monetaryBenefitOverride: 250000 }),
      ),
    );
  });

  test('escolher uma unidade preenche o valor definido nas Configurações', async () => {
    await goToResult('10', '30');
    fireEvent.change(screen.getByTestId('select-HORA_TRABALHO'), {
      target: { value: 'HORA_TRABALHO' },
    });
    expect(
      screen.getByLabelText('Valor de cada unidade do indicador'),
    ).toHaveValue('7\u00a0000,00');
    expect(screen.getByText(/140\s000,00/)).toBeInTheDocument();
  });
});
