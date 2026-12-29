import { describe, expect, it, vi } from 'vitest';
import { exportTable } from './tableExport';

const autoTable = vi.fn();
const text = vi.fn();

vi.mock('@/lib/exportBranding', () => ({
  loadExportBranding: vi.fn().mockResolvedValue(null),
}));
vi.mock('jspdf-autotable', () => ({ default: autoTable }));
vi.mock('jspdf', () => ({
  default: class {
    internal = { pageSize: { getWidth: () => 842, getHeight: () => 595 } };
    lastAutoTable = { finalY: 100 };
    setFontSize = vi.fn();
    setTextColor = vi.fn();
    addImage = vi.fn();
    addPage = vi.fn();
    save = vi.fn();
    text = text;
  },
}));

describe('PDF com secções', () => {
  it('desenha um quadro por secção, só com as colunas dessa secção', async () => {
    await exportTable('pdf', {
      title: 'Relatório',
      headers: ['Secção', 'Nome', 'Total'],
      rows: [
        ['A', 'x', ''],
        ['B', '', 2],
      ],
      sections: [
        { title: 'A', headers: ['Nome'], rows: [['x']] },
        { title: 'B', headers: ['Total'], rows: [[2]] },
      ],
    });

    expect(autoTable.mock.calls.map((c) => c[1].head)).toEqual([
      [['Nome']],
      [['Total']],
    ]);
    expect(text).toHaveBeenCalledWith('B', 40, expect.any(Number));
  });
});
