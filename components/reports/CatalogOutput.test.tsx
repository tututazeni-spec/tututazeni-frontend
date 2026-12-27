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

  it('mostra os montantes salariais em carteira, vermelha nos descontos', () => {
    render(
      <CatalogOutput
        report={{
          title: 'Folha',
          summary: [
            { label: 'Total líquido', value: 1234567.5 },
            { label: 'IRT', value: 1000 },
          ],
          sections: [
            {
              title: 'Detalhe',
              columns: [
                { key: 'totalNet', label: 'Líquido' },
                { key: 'employees', label: 'Colaboradores' },
              ],
              rows: [{ totalNet: 98765.4, employees: 1500 }],
            },
          ],
        }}
      />,
    );
    const src = (name: string) =>
      screen.getByRole('img', { name }).getAttribute('src');
    expect(src('Total líquido')).toContain('carteira.png');
    expect(src('IRT')).toContain('carteira-vermelha.png');
    expect(screen.getByText(/1\s234\s567,50/)).toBeInTheDocument();
    expect(screen.getByText(/98\s765,40/)).toBeInTheDocument();
    expect(screen.getByText('1500')).toBeInTheDocument();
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
