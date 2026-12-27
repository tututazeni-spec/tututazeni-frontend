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

  it('põe líquido e ilíquido junto dos recibos e IRT e custo em baixo', () => {
    render(
      <CatalogOutput
        report={{
          title: 'Folha',
          summary: [
            'Recibos',
            'Total ilíquido',
            'Total líquido',
            'Total de descontos',
            'Segurança Social (INSS)',
            'IRT',
            'Custo para a empresa',
          ].map((label) => ({ label, value: 1 })),
          sections: [],
        }}
      />,
    );
    expect(
      screen.getAllByRole('img').map((i) => i.getAttribute('alt')),
    ).toEqual([
      'Total líquido',
      'Total ilíquido',
      'IRT',
      'Custo para a empresa',
      'Total de descontos',
      'Segurança Social (INSS)',
    ]);
  });

  it('mostra velocímetro também nas percentagens sem dados', () => {
    render(
      <CatalogOutput
        report={{
          title: 'Recrutamento',
          summary: [{ label: 'Aceitação de propostas (%)', value: null }],
          sections: [],
        }}
      />,
    );
    expect(screen.getByText('Aceitação de propostas')).toBeInTheDocument();
    expect(screen.getByText('Sem dados')).toBeInTheDocument();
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
