import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CatalogOutput } from './CatalogOutput';
import { ReportOutput } from './ReportOutput';

describe('Central de Relatórios', () => {
  it('mostra KPIs, tabelas e valores em falta', () => {
    render(
      <CatalogOutput
        report={{
          title: 'Teste',
          summary: [{ label: 'Pedidos', value: 3 }],
          sections: [
            {
              title: 'Por categoria',
              columns: [
                { key: 'key', label: 'Grupo' },
                { key: 'count', label: 'Quantidade' },
              ],
              rows: [{ key: 'Acessos', count: null }],
            },
          ],
        }}
      />,
    );
    expect(screen.getByText('Pedidos')).toBeInTheDocument();
    expect(screen.getByText('Acessos')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('lista os conteúdos no relatório de utilização (antes aparecia vazio)', () => {
    render(
      <ReportOutput
        reportKey="usage"
        data={{ topContent: [{ content: { title: 'Guia' }, views: 12 }] }}
      />,
    );
    expect(screen.getByText('Guia')).toBeInTheDocument();
  });
});
