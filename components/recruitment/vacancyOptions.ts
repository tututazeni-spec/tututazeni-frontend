// components/recruitment/vacancyOptions.ts
// Listas fixas do formulário de vaga e de requisição. Todos os campos que as usam aceitam
// também um valor escrito à mão (allowCustom), por isso a lista é só um ponto de partida.

import type { ComboboxOption } from '@/components/ui/Combobox';

const opts = (labels: string[]): ComboboxOption[] =>
  labels.map((label) => ({ value: label, label }));

export const PROFESSIONAL_AREA_OPTIONS = opts([
  'Administração e secretariado',
  'Agricultura e pescas',
  'Atendimento ao cliente',
  'Auditoria e controlo interno',
  'Banca e seguros',
  'Comercial e vendas',
  'Compras e aprovisionamento',
  'Comunicação e relações públicas',
  'Construção e engenharia civil',
  'Contabilidade e finanças',
  'Design e criatividade',
  'Educação e formação',
  'Energia, petróleo e gás',
  'Engenharia e manutenção',
  'Gestão de projetos',
  'Hotelaria e turismo',
  'Jurídica e compliance',
  'Logística e transportes',
  'Marketing e comunicação',
  'Mineração e geologia',
  'Operações',
  'Produção e indústria',
  'Qualidade, ambiente e segurança',
  'Recursos humanos',
  'Restauração e catering',
  'Saúde',
  'Segurança e vigilância',
  'Telecomunicações',
  'Tecnologias de informação',
]);

export const PROFESSIONAL_CATEGORY_OPTIONS = opts([
  'Estagiário',
  'Auxiliar',
  'Operacional',
  'Administrativo',
  'Técnico',
  'Técnico superior',
  'Analista',
  'Especialista',
  'Supervisor',
  'Coordenador',
  'Chefe de departamento',
  'Gerente',
  'Gestor',
  'Diretor',
  'Diretor-geral',
]);

export const EDUCATION_LEVEL_OPTIONS = opts([
  'Sem escolaridade mínima',
  'Ensino primário',
  'Ensino secundário (I ciclo)',
  'Ensino médio',
  'Curso técnico-profissional',
  'Bacharelato',
  'Licenciatura',
  'Pós-graduação',
  'MBA',
  'Mestrado',
  'Doutoramento',
]);

export const EDUCATION_FIELD_OPTIONS = opts([
  'Administração',
  'Arquitetura',
  'Comunicação social',
  'Contabilidade',
  'Direito',
  'Economia',
  'Educação',
  'Engenharia civil',
  'Engenharia eletrotécnica',
  'Engenharia informática',
  'Engenharia mecânica',
  'Engenharia de petróleos',
  'Enfermagem',
  'Finanças',
  'Gestão de empresas',
  'Gestão de recursos humanos',
  'Logística',
  'Marketing',
  'Medicina',
  'Psicologia',
  'Relações internacionais',
  'Sociologia',
  'Telecomunicações',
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
  'Criatividade',
  'Negociação',
  'Autonomia',
  'Resiliência',
  'Inteligência emocional',
  'Ética e integridade',
  'Capacidade de decisão',
  'Capacidade analítica',
  'Gestão de conflitos',
  'Aprendizagem contínua',
  'Atenção ao detalhe',
]);

export const TECHNICAL_SKILL_OPTIONS = opts([
  'Microsoft Excel',
  'Microsoft Word',
  'Microsoft Office',
  'Microsoft Power BI',
  'Análise de dados',
  'Gestão de projetos',
  'Contabilidade geral',
  'Faturação',
  'Tesouraria',
  'Legislação laboral',
  'Processamento salarial',
  'Recrutamento e seleção',
  'Atendimento ao cliente',
  'Negociação',
  'Gestão de stocks',
  'Compras e fornecedores',
  'SQL',
  'Python',
  'JavaScript',
  'TypeScript',
  'Java',
  'C#',
  'React',
  'Node.js',
  'PHP',
  'Redes e infraestrutura',
  'Segurança informática',
  'Cloud (AWS, Azure)',
  'SAP',
  'Primavera ERP',
  'AutoCAD',
  'Design gráfico',
  'Marketing digital',
  'Redes sociais',
]);

export const SPECIFIC_KNOWLEDGE_OPTIONS = opts([
  'Metodologias ágeis (Scrum, Kanban)',
  'Gestão de processos (BPM)',
  'Lean e Six Sigma',
  'ISO 9001',
  'ISO 45001',
  'ISO 27001',
  'Normas internacionais de relato financeiro (IFRS)',
  'Plano Geral de Contabilidade angolano',
  'Código Geral Tributário',
  'Lei Geral do Trabalho',
  'Proteção de dados pessoais',
  'ERP e sistemas de gestão',
  'Power BI e dashboards',
  'Microsoft 365',
  'Google Workspace',
  'Gestão de relacionamento com clientes (CRM)',
  'Sistemas de gestão de aprendizagem (LMS)',
  'Gestão de risco',
  'Gestão de contratos',
  'Higiene e segurança no trabalho',
  'Gestão de frotas',
  'Cadeia de abastecimento',
]);

export const LANGUAGE_OPTIONS = opts([
  'Português',
  'Inglês',
  'Francês',
  'Espanhol',
  'Alemão',
  'Italiano',
  'Mandarim',
  'Árabe',
  'Kimbundu',
  'Umbundu',
  'Kikongo',
  'Chokwe',
  'Lingala',
]);

export const CERTIFICATION_OPTIONS = opts([
  'PMP',
  'PRINCE2',
  'Scrum Master',
  'ITIL',
  'CISCO CCNA',
  'CompTIA Security+',
  'Microsoft Certified',
  'AWS Certified',
  'ACCA',
  'CIA (Certified Internal Auditor)',
  'CFA',
  'SHRM / CIPD',
  'Six Sigma (Green/Black Belt)',
  'ISO 9001 Lead Auditor',
  'Primeiros socorros',
  'Higiene e segurança no trabalho',
  'Carta de condução',
  'Ordem dos Contabilistas e Peritos Contabilistas de Angola',
  'Ordem dos Engenheiros de Angola',
  'Ordem dos Advogados de Angola',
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
  'Subsídio de turno',
  'Subsídio de disponibilidade',
  'Subsídio de função',
  'Subsídio de escolaridade',
  'Subsídio de deslocação',
  'Subsídio de exclusividade',
]);

export const ADDITIONAL_BENEFIT_OPTIONS = opts([
  'Seguro de saúde',
  'Seguro de vida',
  'Seguro de acidentes pessoais',
  'Formação paga pela empresa',
  'Viatura de serviço',
  'Telemóvel e internet',
  'Computador portátil',
  'Bónus por desempenho',
  'Prémio de assiduidade',
  'Horário flexível',
  'Trabalho remoto parcial',
  'Dias de férias adicionais',
  'Refeitório',
  'Alojamento',
  'Plano de pensões',
  'Apoio à educação dos filhos',
  'Cartão de combustível',
  'Participação nos lucros',
  'Programa de bem-estar',
]);

export const CURRENCY_OPTIONS = opts([
  'AOA',
  'USD',
  'EUR',
  'GBP',
  'ZAR',
  'BRL',
  'CNY',
]);

// Condições de trabalho
export const PROVINCE_OPTIONS = opts([
  'Bengo',
  'Benguela',
  'Bié',
  'Cabinda',
  'Cuando',
  'Cubango',
  'Cuanza Norte',
  'Cuanza Sul',
  'Cunene',
  'Huambo',
  'Huíla',
  'Icolo e Bengo',
  'Luanda',
  'Lunda Norte',
  'Lunda Sul',
  'Malanje',
  'Moxico',
  'Moxico Leste',
  'Namibe',
  'Uíge',
  'Zaire',
]);

export const WORK_SCHEDULE_VACANCY_OPTIONS = opts([
  'Segunda a sexta, 08:00–17:00',
  'Segunda a sexta, 08:00–16:00',
  'Segunda a sexta, 09:00–18:00',
  'Segunda a sábado, 08:00–13:00',
  'Meio período — manhã',
  'Meio período — tarde',
  'Por turnos rotativos',
  'Turno noturno',
  'Horário flexível',
  'Escala 14x14 (regime de campo)',
  'Escala 28x28 (regime de campo)',
  'Disponibilidade total',
]);

export const WORK_REGIME_OPTIONS: ComboboxOption[] = [
  { value: 'FULL_TIME', label: 'Tempo inteiro' },
  { value: 'PART_TIME', label: 'Tempo parcial' },
];

export const AVAILABILITY_OPTIONS: ComboboxOption[] = [
  { value: 'YES', label: 'Sim' },
  { value: 'NO', label: 'Não' },
];

export const SALARY_PERIOD_OPTIONS: ComboboxOption[] = [
  { value: 'MONTHLY', label: 'Mensal' },
  { value: 'WEEKLY', label: 'Semanal' },
  { value: 'ANNUAL', label: 'Anual' },
];

export const COMPENSATION_REGIME_OPTIONS: ComboboxOption[] = [
  { value: 'FIXED', label: 'Fixo' },
  { value: 'VARIABLE', label: 'Variável' },
  { value: 'MIXED', label: 'Misto' },
];

/** Perfil pretendido na requisição: junta competências técnicas e comportamentais. */
export const DESIRED_SKILL_OPTIONS: ComboboxOption[] = [
  ...TECHNICAL_SKILL_OPTIONS,
  ...BEHAVIORAL_SKILL_OPTIONS,
];

/** Centros de custo mais completos do que a lista do formulário de utilizadores. */
export const REQUISITION_COST_CENTER_OPTIONS = opts([
  'Administração geral',
  'Auditoria e controlo interno',
  'Comercial',
  'Compras e aprovisionamento',
  'Comunicação e marketing',
  'Financeiro',
  'Formação',
  'Jurídico e compliance',
  'Logística',
  'Manutenção',
  'Operações',
  'Produção',
  'Qualidade, ambiente e segurança',
  'Recursos humanos',
  'Segurança e vigilância',
  'Tecnologias de informação',
  'Direção-geral',
]);

export const TEAM_INFO_OPTIONS = opts([
  'Equipa pequena (até 5 pessoas)',
  'Equipa média (6 a 15 pessoas)',
  'Equipa grande (mais de 15 pessoas)',
  'Reporta diretamente ao diretor da área',
  'Reporta ao responsável do departamento',
  'Equipa multidisciplinar',
  'Equipa distribuída por várias províncias',
  'Trabalho em coordenação com outros departamentos',
  'Acompanhamento direto de um mentor',
  'Ambiente colaborativo e orientado a resultados',
]);

export const BENEFITS_OPTIONS = opts([
  'Seguro de saúde',
  'Subsídio de alimentação',
  'Subsídio de transporte',
  'Subsídio de alojamento',
  'Subsídio de renda',
  'Viatura de serviço',
  'Telemóvel e plano de dados',
  'Bónus de desempenho',
  'Décimo terceiro e décimo quarto mês',
  'Seguro de vida',
  'Formação paga pela empresa',
  'Dias de férias adicionais',
]);

export const COMPANY_OFFER_OPTIONS = opts([
  'Estabilidade e contrato sem termo',
  'Formação e desenvolvimento contínuos',
  'Ambiente de trabalho dinâmico e inclusivo',
  'Horário flexível',
  'Trabalho remoto ou híbrido',
  'Equilíbrio entre vida pessoal e profissional',
  'Projetos desafiantes e de impacto',
  'Acompanhamento e mentoria',
  'Reconhecimento e recompensa pelo mérito',
  'Oportunidade de trabalhar numa empresa de referência',
]);

export const CAREER_PROGRESSION_OPTIONS = opts([
  'Plano de carreira estruturado',
  'Progressão para chefia de equipa',
  'Progressão para gestão de departamento',
  'Mobilidade interna entre áreas',
  'Revisão salarial anual',
  'Promoção por desempenho',
  'Programa de desenvolvimento de liderança',
  'Certificações e formação especializada',
  'Sem progressão prevista de momento',
]);

// Proposta de emprego: as listas da vaga, sem repetidos entre grupos.
export const OFFER_SUBSIDY_OPTIONS = [
  ...SUBSIDY_OPTIONS,
  ...opts(['Subsídio de alojamento']),
];

export const OFFER_BENEFIT_OPTIONS = opts(
  [
    ...new Set(
      [...BENEFITS_OPTIONS, ...ADDITIONAL_BENEFIT_OPTIONS].map((o) => o.value),
    ),
  ].filter((v) => !v.startsWith('Subsídio') && v !== 'Bónus de desempenho'),
);
