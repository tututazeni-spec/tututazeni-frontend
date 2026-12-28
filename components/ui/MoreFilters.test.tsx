import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MoreFilters, countActiveFilters } from './MoreFilters';

describe('MoreFilters', () => {
  it('esconde os filtros secundários até se clicar e volta a escondê-los', () => {
    render(
      <MoreFilters values={[]}>
        <input aria-label="Cargo" />
      </MoreFilters>,
    );
    expect(screen.queryByLabelText('Cargo')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Mais filtros' }));
    expect(screen.getByLabelText('Cargo')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Menos filtros' }));
    expect(screen.queryByLabelText('Cargo')).toBeNull();
  });

  it('mostra quantos filtros escondidos estão activos', () => {
    render(<MoreFilters values={['x', '', 'ALL', true]}>{null}</MoreFilters>);
    expect(
      screen.getByRole('button', { name: 'Mais filtros (2)' }),
    ).toBeTruthy();
  });

  it('ignora valores vazios', () => {
    expect(countActiveFilters([undefined, null, '', false, 'ALL', 'all'])).toBe(
      0,
    );
    expect(countActiveFilters([0, 'a'])).toBe(2);
  });
});
