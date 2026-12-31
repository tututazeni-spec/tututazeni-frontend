import { describe, expect, it } from 'vitest';
import { buildCsvText } from '@/lib/tableExport';
import { buildReportTable } from './reportExport';

describe('buildReportTable', () => {
  it('usa rótulos em português e junta as três dimensões', () => {
    const table = buildReportTable('roi-by-dimension', {
      byDepartment: [{ key: 'Academia', avgRoi: 39.5, count: 1 }],
      byUnit: [],
      byInitiativeType: [{ key: 'CURSO', avgRoi: -5, count: 2 }],
    });

    expect(table.rows[0]).toEqual(['Departamento', 'Academia', '39.5%', 1]);
    expect(table.rows[1][1]).not.toBe('CURSO');
    // ROI negativo não pode sair com o apóstrofo anti-fórmula
    expect(buildCsvText(table.headers, table.rows)).not.toContain("'");
  });
});
