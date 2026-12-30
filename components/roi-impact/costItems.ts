// components/roi-impact/costItems.ts
// Itens sugeridos por tipo de custo na etapa Custos da "Nova Análise de ROI".
import type { CostCategory } from './types';

export interface CostItem {
  label: string;
  /** Só algarismos (ver MoneyInput). Vazio = sem valor. */
  amount: string;
}

export const MAX_COST_ITEMS = 15;

export const EMPTY_COST_ITEMS: Record<CostCategory, CostItem[]> = {
  DIRETO: [],
  INDIRETO: [],
  OPORTUNIDADE: [],
};

export const COST_GROUPS: {
  category: CostCategory;
  field: 'costDirect' | 'costIndirect' | 'costOpportunity';
  label: string;
  suggestions: string[];
}[] = [
  {
    category: 'DIRETO',
    field: 'costDirect',
    label: 'Custos diretos',
    suggestions: [
      'Formador/consultor externo',
      'Material didático',
      'Plataforma/licenças',
      'Sala/logística',
      'Deslocação e alojamento',
      'Certificação',
      'Alimentação/coffee break',
      'Equipamentos',
      'Software',
      'Inscrições e propinas',
      'Comunicação e internet',
      'Impressões e documentação',
      'Consultoria externa',
      'Aluguer de equipamento',
      'Transporte local',
    ],
  },
  {
    category: 'INDIRETO',
    field: 'costIndirect',
    label: 'Custos indiretos',
    suggestions: [
      'Horas de trabalho perdidas',
      'Substituição/cobertura durante ausência',
      'Coordenação e gestão do RH',
      'Apoio administrativo',
      'Tempo das chefias',
      'Horas extraordinárias',
      'Formadores internos',
      'Apoio informático',
      'Energia e instalações',
      'Planeamento e preparação',
      'Acompanhamento pós-formação',
      'Avaliação e reporte',
    ],
  },
  {
    category: 'OPORTUNIDADE',
    field: 'costOpportunity',
    label: 'Custos de oportunidade',
    suggestions: [
      'Produção não realizada',
      'Atraso de projetos associados',
      'Vendas não realizadas',
      'Atendimento a clientes reduzido',
      'Prazos adiados',
      'Negócios adiados',
      'Quebra de produtividade',
      'Qualidade de serviço reduzida',
      'Inovação adiada',
      'Sobrecarga da equipa',
    ],
  },
];

/** Total de um tipo; `null` enquanto nenhum item tiver valor. */
export function sumItems(items: CostItem[]): number | null {
  const filled = items.filter((i) => i.amount !== '');
  return filled.length
    ? filled.reduce((sum, i) => sum + Number(i.amount), 0)
    : null;
}
