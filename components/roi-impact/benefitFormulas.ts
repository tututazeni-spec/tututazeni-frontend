// components/roi-impact/benefitFormulas.ts
// Fórmulas sugeridas nas Configurações para converter benefícios não
// financeiros em valor. O RH pode sempre escrever a sua.

export const BENEFIT_FORMULA_OPTIONS: Record<string, string[]> = {
  PRODUTIVIDADE: [
    'Horas poupadas × custo por hora',
    'Unidades adicionais produzidas × margem por unidade',
    '(Produção depois − produção antes) × valor por unidade',
  ],
  QUALIDADE: [
    'Defeitos evitados × custo por defeito',
    'Horas de retrabalho evitadas × custo por hora',
    'Devoluções evitadas × custo por devolução',
  ],
  REDUCAO_ERROS: [
    'Erros evitados × custo médio por erro',
    'Horas de correcção evitadas × custo por hora',
  ],
  REDUCAO_ROTATIVIDADE: [
    'Saídas evitadas × custo de substituição',
    'Redução da taxa de rotatividade × nº de colaboradores × custo de substituição',
  ],
  REDUCAO_ACIDENTES: [
    'Acidentes evitados × custo médio por acidente',
    'Dias de ausência evitados × custo diário',
  ],
  AUMENTO_VENDAS: [
    'Vendas adicionais × margem de contribuição',
    'Novos clientes × valor médio por cliente × margem',
  ],
  REDUCAO_TEMPO_CICLO: [
    'Tempo poupado por ciclo × nº de ciclos × custo por hora',
    'Ciclos adicionais × margem por ciclo',
  ],
  SATISFACAO_CLIENTE: [
    'Clientes retidos × valor anual por cliente',
    'Reclamações evitadas × custo por reclamação',
  ],
  OUTRO: [
    'Quantidade do resultado × valor por unidade',
    'Custo antes − custo depois',
  ],
};
