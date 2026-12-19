import { describe, expect, test, vi, beforeEach } from 'vitest';
import {
  render,
  screen,
  within,
  fireEvent,
  waitFor,
} from '@testing-library/react';

const post = vi.fn().mockResolvedValue({ id: 1 });
vi.mock('@/lib/apiClient', () => ({
  apiClient: { post: (...a: unknown[]) => post(...a) },
}));

let lastOnError: ((e: Error) => void) | undefined;
vi.mock('@/hooks/useApiQuery', () => ({
  useApiMutation: (
    fn: (v: unknown) => Promise<unknown>,
    opts: {
      onSuccess?: (d: unknown, v: unknown) => void;
      onError?: (e: Error) => void;
    },
  ) => {
    lastOnError = opts?.onError;
    return {
      mutate: (v: unknown) =>
        fn(v).then(
          (d) => opts?.onSuccess?.(d, v),
          (e) => opts?.onError?.(e as Error),
        ),
      isPending: false,
    };
  },
}));

vi.mock('@/lib/queryKeys', () => ({
  queryKeys: {
    evaluation360: { pendingReviews: () => ['p'], nineBoxMatrix: () => ['m'] },
  },
}));
vi.mock('@/providers/ToastProvider', () => ({ useToast: () => vi.fn() }));

vi.mock('@/components/ui/Modal', () => ({
  Modal: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  ModalContent: ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }) => (
    <div>
      <h2>{title}</h2>
      {children}
    </div>
  ),
}));

import { SubmitReviewModal } from './SubmitReviewModal';

beforeEach(() => {
  post.mockClear();
  post.mockResolvedValue({ id: 1 });
  lastOnError = undefined;
});

describe('SubmitReviewModal', () => {
  test('envia para a rota do gestor só o que foi preenchido', async () => {
    render(
      <SubmitReviewModal
        reviewId={42}
        userName="Ana Silva"
        scoreScale={5}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText('Avaliar — Ana Silva')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Nota (0–5)'), {
      target: { value: '4.5' },
    });
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Potencial geral' })).getByRole(
        'button',
        {
          name: '4 de 5',
        },
      ),
    );
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Adaptabilidade' })).getByRole(
        'button',
        {
          name: '3 de 5',
        },
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Submeter' }));

    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    const [url, payload] = post.mock.calls[0] as [
      string,
      Record<string, unknown>,
    ];
    expect(url).toBe('/evaluation360/reviews/42/submit-manager');
    expect(payload).toEqual({
      score: 4.5,
      potentialScore: 4,
      adaptabilityScore: 3,
    });
  });

  test('sem nota, ou acima da escala, não submete', () => {
    render(
      <SubmitReviewModal
        reviewId={1}
        userName="X"
        scoreScale={5}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Submeter' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Nota (0–5)'), {
      target: { value: '6' },
    });
    expect(screen.getByRole('button', { name: 'Submeter' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Submeter' }));
    expect(post).not.toHaveBeenCalled();
  });

  test('mostra o erro da API quando a submissão falha', async () => {
    post.mockRejectedValueOnce(
      new Error('Esta avaliação não está à espera do gestor.'),
    );
    render(
      <SubmitReviewModal
        reviewId={3}
        userName="X"
        scoreScale={5}
        onClose={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText('Nota (0–5)'), {
      target: { value: '3' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submeter' }));
    await waitFor(() =>
      expect(
        screen.getByText('Esta avaliação não está à espera do gestor.'),
      ).toBeInTheDocument(),
    );
  });
});
