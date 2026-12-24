// components/recruitment/vacancyOptions.ts
// Listas fixas do formulário de vaga. Todos os campos que as usam aceitam também
// um valor escrito à mão (allowCustom), por isso a lista é só um ponto de partida.

import type { ComboboxOption } from '@/components/ui/Combobox';

const opts = (labels: string[]): ComboboxOption[] =>
  labels.map((label) => ({ value: label, label }));

export const PROFESSIONAL_AREA_OPTIONS = opts([
  'Administração e secretariado',
  'Comercial e vendas',
  'Construção e engenharia civil',
  'Contabilidade e finanças',
  'Educação e formação',
  'Energia, petróleo e gás',
  'Hotelaria e turismo',
  'Jurídica',
  'Logística e transportes',
  'Marketing e comunicação',
  'Produção e indústria',
  'Recursos humanos',
  'Saúde',
  'Segurança',
  'Tecnologias de informação',
]);

export const PROFESSIONAL_CATEGORY_OPTIONS = opts([
  'Estagiário',
  'Auxiliar',
  'Operacional',
  'Administrativo',
  'Técnico',
  'Técnico superior',
  'Especialista',
  'Coordenador',
  'Chefe de departamento',
  'Gerente',
  'Diretor',
]);

export const EDUCATION_LEVEL_OPTIONS = opts([
  'Ensino primário',
  'Ensino secundário (I ciclo)',
  'Ensino médio',
  'Curso técnico-profissional',
  'Bacharelato',
  'Licenciatura',
  'Pós-graduação',
  'Mestrado',
  'Doutoramento',
]);

export const EDUCATION_FIELD_OPTIONS = opts([
  'Administração',
  'Contabilidade',
  'Direito',
  'Economia',
  'Engenharia civil',
  'Engenharia eletrotécnica',
  'Engenharia informática',
  'Gestão de empresas',
  'Gestão de recursos humanos',
  'Marketing',
  'Psicologia',
]);

export const BEHAVIORAL_SKILL_OPTIONS = opts([
  'Comunicação',
  'Trabalho em equipa',
  'Liderança',
  'Resolução de problemas',
  'Adaptabilidade',
  'Organização',
  'Proatividade',
  'Pensamento crítico',
  'Gestão do tempo',
  'Orientação para resultados',
  'Orientação para o cliente',
]);

export const TECHNICAL_SKILL_OPTIONS = opts([
  'Microsoft Excel',
  'Microsoft Office',
  'Análise de dados',
  'Gestão de projetos',
  'Contabilidade geral',
  'Faturação',
  'Atendimento ao cliente',
  'Negociação',
  'SQL',
  'Python',
  'JavaScript',
  'Redes e infraestrutura',
]);

export const LANGUAGE_OPTIONS = opts([
  'Português',
  'Inglês',
  'Francês',
  'Espanhol',
  'Mandarim',
  'Kimbundu',
  'Umbundu',
  'Kikongo',
]);

export const CERTIFICATION_OPTIONS = opts([
  'PMP',
  'Scrum Master',
  'ITIL',
  'CISCO CCNA',
  'Microsoft Certified',
  'ACCA',
  'Primeiros socorros',
  'Higiene e segurança no trabalho',
  'Carta de condução',
]);

export const SUBSIDY_OPTIONS = opts([
  'Subsídio de alimentação',
  'Subsídio de transporte',
  'Subsídio de renda',
  'Subsídio de férias',
  'Subsídio de Natal (13.º mês)',
  'Subsídio de comunicação',
  'Subsídio de risco',
  'Subsídio de isolamento',
]);

export const ADDITIONAL_BENEFIT_OPTIONS = opts([
  'Seguro de saúde',
  'Seguro de vida',
  'Formação paga pela empresa',
  'Viatura de serviço',
  'Telemóvel e internet',
  'Bónus por desempenho',
  'Horário flexível',
  'Trabalho remoto parcial',
  'Dias de férias adicionais',
  'Refeitório',
]);

export const CURRENCY_OPTIONS = opts(['AOA', 'USD', 'EUR']);
