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
