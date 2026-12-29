import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/apiClient';
import { loadTabBlocks, mergeBlocks } from './tabExport';

vi.mock('@/lib/apiClient', () => ({ apiClient: { get: vi.fn() } }));

const get = vi.mocked(apiClient.get);

describe('exportação por separador', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('junta os quadros numa tabela, alinhando as colunas pelo nome', () => {
    const table = mergeBlocks([
      { title: 'A', columns: ['Nome', 'Total'], rows: [['x', 1]] },
      { title: 'B', columns: ['Total', 'Origem'], rows: [[2, 'rh']] },
      { title: 'Vazio', columns: ['Nada'], rows: [] },
    ]);

    expect(table.headers).toEqual(['Secção', 'Nome', 'Total', 'Origem']);
    expect(table.rows).toEqual([
      ['A', 'x', 1, undefined],
      ['B', undefined, 2, 'rh'],
    ]);
  });

  it('pede o domínio do separador com os filtros do ecrã', async () => {
    get.mockResolvedValue({
      kpis: [],
      sections: [
        {
          title: 'Ciclos',
          columns: [{ key: 'n', label: 'Nome' }],
          rows: [{ n: '2026' }],
        },
      ],
    });

    const blocks = await loadTabBlocks('hr', {
      period: 'year',
      compareWith: 'previous',
      departmentId: 3,
    });

    expect(get).toHaveBeenCalledWith('/executive-reports/workforce', {
      params: { period: 'year', compareWith: 'previous', departmentId: 3 },
    });
    expect(mergeBlocks(blocks).rows).toEqual([['Ciclos', '2026']]);
  });

  it('no histórico, sem acesso ao arquivo exporta só os relatórios', async () => {
    get.mockImplementation(async (path: string) => {
      if (path.endsWith('/archive')) throw new Error('403');
      return { data: [] };
    });

    const blocks = await loadTabBlocks('history', {
      period: 'year',
      compareWith: 'previous',
    });

    expect(blocks.map((b) => b.rows.length)).toEqual([0, 0]);
  });

  it('com um departamento seleccionado, exporta o detalhe em lista vertical', async () => {
    get.mockResolvedValue({
      departments: [
        { id: 3, name: 'Finanças', headcount: 12, turnover: 8, hires: 2 },
      ],
      targets: { turnover: 10 },
      composition: {
        categories: ['Finanças'],
        series: [{ key: 'PERMANENT', values: [12] }],
      },
    });

    const blocks = await loadTabBlocks('departments', {
      period: 'year',
      compareWith: 'previous',
      departmentId: 3,
    });

    expect(blocks[0].title).toBe('Finanças');
    expect(blocks[0].columns).toEqual(['Indicador', 'Resultado', 'Meta']);
    expect(blocks[0].rows).toContainEqual(['Rotatividade', '8%', '10%']);
    expect(blocks[0].rows).toContainEqual(['Colaboradores', '12', '—']);
    expect(blocks[1].columns).toEqual(['Tipo de vínculo', 'Colaboradores']);
  });
});
