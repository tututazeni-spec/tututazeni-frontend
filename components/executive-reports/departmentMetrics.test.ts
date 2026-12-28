import { describe, expect, it } from 'vitest';
import { availableMetrics, formatMetric } from './departmentMetrics';
import type { DepartmentRow } from './dashboardTypes';

const row = (extra: Partial<DepartmentRow>) => extra as DepartmentRow;

describe('comparações entre departamentos', () => {
  it('só oferece o custo quando o servidor o envia', () => {
    const keys = (r: DepartmentRow) => availableMetrics([r]).map((m) => m.key);
    expect(keys(row({ headcount: 1 }))).not.toContain('avgCost');
    expect(keys(row({ headcount: 1, avgCost: null }))).toContain('avgCost');
  });

  it('formata montantes e unidades', () => {
    expect(formatMetric(1234.5, 'money')).toBe('1\u00a0234,50');
    expect(formatMetric(40, '%')).toBe('40%');
  });
});
