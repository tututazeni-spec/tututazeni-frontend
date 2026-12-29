import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { downloadCsvAsPdf, downloadFromApi } from '@/lib/download';
import { ReportViewer } from './ReportViewer';

vi.mock('@/lib/download', () => ({
  downloadCsvAsPdf: vi.fn(),
  downloadFromApi: vi.fn(),
}));
vi.mock('@/hooks/useApiQuery', () => ({
  useApiQuery: () => ({ data: undefined, error: null, refetch: vi.fn() }),
}));
vi.mock('@/providers/ToastProvider', () => ({ useToast: () => vi.fn() }));
vi.mock('@/components/ui/ExportMenu', () => ({
  ExportMenu: ({ onExport }: { onExport: (f: string) => void }) =>
    ['csv', 'xlsx', 'pdf'].map((f) => (
      <button key={f} type="button" onClick={() => onExport(f)}>
        {f}
      </button>
    )),
}));

const open = (reportKey: string) =>
  render(
    <ReportViewer
      template={{
        id: reportKey,
        name: 'Folha salarial',
        category: 'PAYROLL',
        reportKey,
        description: '',
      }}
      onBack={vi.fn()}
    />,
  );

describe('ReportViewer: exportar', () => {
  it.each([
    ['payroll-earnings', '/reports/catalog/payroll-earnings/export/'],
    ['headcount', '/reports/export/headcount-'],
  ])('exporta %s em CSV, XLSX e PDF', async (key, base) => {
    open(key);
    for (const format of ['csv', 'xlsx', 'pdf'])
      fireEvent.click(screen.getByRole('button', { name: format }));

    await waitFor(() => expect(downloadCsvAsPdf).toHaveBeenCalled());
    const paths = vi.mocked(downloadFromApi).mock.calls.map((c) => c[0]);
    expect(paths).toEqual(
      expect.arrayContaining([`${base}csv`, `${base}xlsx`]),
    );
    expect(vi.mocked(downloadCsvAsPdf).mock.lastCall?.[0]).toBe(`${base}csv`);
  });
});

describe('ReportViewer: período por omissão', () => {
  const days = (key: string) => {
    const { container, unmount } = open(key);
    const [from, to] = [
      ...container.querySelectorAll<HTMLInputElement>('input[type="date"]'),
    ].map((i) => Date.parse(i.value));
    unmount();
    return (to - from) / 86_400_000;
  };

  // Só há retenção a mostrar em coortes com 6, 12 ou 24 meses.
  it('recua 3 anos na retenção por coorte e 1 mês nos restantes', () => {
    expect(days('retention')).toBeGreaterThan(730);
    expect(days('payroll-earnings')).toBe(30);
  });
});
