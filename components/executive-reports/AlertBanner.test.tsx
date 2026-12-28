import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AlertBanner } from './AlertBanner';

describe('faixa de alerta', () => {
  it('o sino mostra/oculta o texto sem abrir o alerta', () => {
    const onToggle = vi.fn();
    render(
      <AlertBanner
        counts={[{ label: 'Médio', value: 1, color: '#fbbf24' }]}
        title="Integração incompleta"
        description="1 tarefa em atraso"
        origin="Onboarding"
        tags={['Médio']}
        detectedAt="25/11/2026"
        owner="Por atribuir"
        dueDate="05/12/2026"
        expanded={false}
        onToggle={onToggle}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Ocultar informação' }));
    expect(
      screen.getByRole('button', { name: 'Mostrar informação' }),
    ).toHaveAttribute('aria-expanded', 'false');
    expect(onToggle).not.toHaveBeenCalled();
    // Só o detalhe é ocultado; o título fica sempre visível.
    const hidden = document.getElementById(
      screen
        .getByRole('button', { name: 'Mostrar informação' })
        .getAttribute('aria-controls') as string,
    );
    expect(hidden).toHaveTextContent('1 tarefa em atraso');
    expect(hidden).not.toHaveTextContent('Alertas executivos');

    expect(screen.queryByText('Detectado em')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Expandir datas' }));
    expect(screen.getByText('Detectado em')).toBeInTheDocument();
    expect(screen.getByText('Por atribuir')).toBeInTheDocument();
    expect(screen.getByText('05/12/2026')).toBeInTheDocument();
    expect(onToggle).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /abrir detalhe/ }));
    expect(onToggle).toHaveBeenCalledOnce();
  });
});
