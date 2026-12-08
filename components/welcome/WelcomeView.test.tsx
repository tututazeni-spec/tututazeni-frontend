import { describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { WelcomeView } from './WelcomeView';

const base = {
  fullName: 'Ricardo Silva',
  firstName: 'Ricardo',
  greeting: 'Bom dia!',
  onContinue: vi.fn(),
};

describe('WelcomeView', () => {
  test('mostra o nome real, a saudação e a foto do utilizador', () => {
    render(<WelcomeView {...base} avatarUrl="data:image/png;base64,AAA" />);
    expect(screen.getByText('Bem-vindo(a),')).toBeTruthy();
    expect(screen.getByText('Ricardo!')).toBeTruthy();
    expect(screen.getByText('Bom dia!')).toBeTruthy();
    expect(screen.getByAltText('Ricardo Silva').getAttribute('src')).toContain(
      'data:image',
    );
  });

  test('sem foto mostra as iniciais', () => {
    render(<WelcomeView {...base} />);
    expect(screen.getByRole('img', { name: 'Ricardo Silva' }).textContent).toBe(
      'RS',
    );
  });

  test('"Continuar" chama onContinue', () => {
    const onContinue = vi.fn();
    render(<WelcomeView {...base} onContinue={onContinue} />);
    fireEvent.click(screen.getByRole('button', { name: /continuar/i }));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});
