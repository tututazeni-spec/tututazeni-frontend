// components/roi-impact/benefitValue.ts
// Cálculo do benefício monetário: diferença do indicador × valor de cada
// unidade × fator de isolamento. O valor por unidade é sempre indicado pelo RH.

export interface BenefitValueInput {
  baseline: string;
  expected: string;
  /** Só algarismos (ver MoneyInput). */
  unitValue: string;
  /** Vazio = 1 (todo o resultado é atribuído à iniciativa). */
  isolationFactor: string;
  /** Forma de conversão: nas "Redução de…" o ganho é a descida do indicador. */
  conversionMethod: string;
}

export interface BenefitValue {
  difference: number;
  factor: number;
  /** `null` enquanto faltar o valor por unidade ou não houver ganho. */
  value: number | null;
}

/** `null` sem os valores "antes" e "depois" (Etapa 3). */
export function computeBenefit({
  baseline,
  expected,
  unitValue,
  isolationFactor,
  conversionMethod,
}: BenefitValueInput): BenefitValue | null {
  if (baseline === '' || expected === '') return null;
  const difference = conversionMethod.startsWith('Redução')
    ? Number(baseline) - Number(expected)
    : Number(expected) - Number(baseline);
  const factor = isolationFactor === '' ? 1 : Number(isolationFactor);
  const value =
    unitValue === '' || difference <= 0
      ? null
      : Math.round(difference * Number(unitValue) * factor * 100) / 100;
  return { difference, factor, value };
}
