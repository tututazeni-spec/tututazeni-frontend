// components/reports/utils.ts
// Intervalo de datas por omissão (últimos N meses). Extraído de
// app/(platform)/reports/page.tsx.

export function defaultRange(months = 1) {
  const to = new Date().toISOString().split('T')[0];
  const from = new Date(Date.now() - months * 30 * 86400000)
    .toISOString()
    .split('T')[0];
  return { from, to };
}

/**
 * Montante dos cartões: "1 234 567,00". Espaço não separável (o CountUp
 * reconhece-o e o valor não parte a meio). O Intl não serve: em pt-PT não
 * separa os milhares de números com 4 dígitos.
 */
export function formatAmount(value: number): string {
  const [int, frac] = value.toFixed(2).split('.');
  return `${int.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')},${frac}`;
}

// Colunas e indicadores em dinheiro, pelo nome que vem no CSV salarial.
const MONEY_HEADERS = new Set([
  'Total ilíquido',
  'Total de descontos',
  'Total líquido',
  'Custo para a empresa',
  'Salário base',
  'Subsídios',
  'Horas extra',
  'Bónus',
  'Total de proventos',
  'INSS',
  'IRT',
  'Outros',
  'Valor total',
  'Segurança Social (INSS)',
]);

/**
 * Formata os montantes do CSV salarial para o PDF. Nas linhas de resumo o
 * nome está na coluna «Indicador» e o montante na coluna «Valor».
 */
export function formatPayrollRows(
  headers: string[],
  rows: string[][],
): string[][] {
  const indicator = headers.indexOf('Indicador');
  return rows.map((row) =>
    row.map((cell, i) => {
      const name = headers[i] === 'Valor' ? row[indicator] : headers[i];
      return MONEY_HEADERS.has(name) && /^-?\d+(\.\d+)?$/.test(cell)
        ? formatAmount(Number(cell))
        : cell;
    }),
  );
}
