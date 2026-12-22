import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { LanguageSwitcher } from './LanguageSwitcher';

afterEach(() => {
  document.documentElement.lang = '';
  document.cookie = 'innova-locale=; max-age=0; path=/';
});

describe('LanguageSwitcher', () => {
  it('mostra PT - BR por omissão', () => {
    document.documentElement.lang = 'pt';
    render(<LanguageSwitcher />);
    expect(screen.getByText('PT - BR')).toBeInTheDocument();
  });

  it('muda o idioma do <html> e grava o cookie', async () => {
    document.documentElement.lang = 'pt';
    render(<LanguageSwitcher />);
    await userEvent.click(screen.getByRole('button'));
    fireEvent.click(await screen.findByRole('menuitem', { name: /FR/ }));
    expect(document.documentElement.lang).toBe('fr');
    expect(document.cookie).toContain('innova-locale=fr');
  });
});
