// components/roi-impact/unitValues.ts
// Unidades do indicador com valor definido pelo RH em ROI → Configurações.

export const UNIT_OTHER = 'OUTRO';

export const BENEFIT_UNITS = [
  { value: 'HORA_TRABALHO', label: 'Custo por hora de trabalho' },
  { value: 'ERRO_RETRABALHO', label: 'Custo por erro ou retrabalho' },
  {
    value: 'SUBSTITUICAO_COLABORADOR',
    label: 'Custo por substituição de um colaborador',
  },
  { value: 'INCIDENTE_ACIDENTE', label: 'Custo por incidente ou acidente' },
];

/** Unidade sugerida a partir da forma de conversão escolhida na Etapa 3. */
export function unitForMethod(method: string): string {
  if (method.startsWith('Horas')) return 'HORA_TRABALHO';
  if (method.startsWith('Redução de erros')) return 'ERRO_RETRABALHO';
  if (method.startsWith('Redução de rotatividade'))
    return 'SUBSTITUICAO_COLABORADOR';
  if (method.startsWith('Redução de incidentes')) return 'INCIDENTE_ACIDENTE';
  return UNIT_OTHER;
}
