// components/recruitment/candidateOptions.ts
// Listas do modal "Novo candidato". A origem do formulário é mais fina do que o enum do
// backend (RecruitmentSource): cada opção guarda o valor do enum e, quando útil, o detalhe.

import type { ComboboxOption } from '@/components/ui/Combobox';
import type { CandidateSource } from './types';

export interface SourceChoice {
  key: string;
  label: string;
  source: CandidateSource;
  /** Guardado em `sourceDetail` quando o enum é mais genérico (ex.: LinkedIn → SOCIAL). */
  detail?: string;
}

export const SOURCE_CHOICES: SourceChoice[] = [
  { key: 'WEBSITE', label: 'Website da empresa', source: 'PORTAL', detail: 'Website da empresa' },
  { key: 'LINKEDIN', label: 'LinkedIn', source: 'SOCIAL', detail: 'LinkedIn' },
  { key: 'INDEED', label: 'Indeed', source: 'JOB_BOARD', detail: 'Indeed' },
  { key: 'JOB_BOARD', label: 'Portal de emprego', source: 'JOB_BOARD' },
  { key: 'REFERRAL', label: 'Indicação interna', source: 'REFERRAL' },
  { key: 'AGENCY', label: 'Agência de recrutamento', source: 'AGENCY' },
  { key: 'SOCIAL', label: 'Redes sociais', source: 'SOCIAL' },
  { key: 'SPONTANEOUS', label: 'Candidatura espontânea', source: 'SPONTANEOUS' },
  { key: 'MANUAL', label: 'Adicionado manualmente', source: 'MANUAL' },
  { key: 'OTHER', label: 'Outro', source: 'OTHER' },
];

export const EXPERIENCE_LEVEL_LABEL: Record<string, string> = {
  NONE: 'Sem experiência',
  INTERNSHIP: 'Estágio',
  JUNIOR: 'Júnior',
  MID: 'Pleno',
  SENIOR: 'Sénior',
  SPECIALIST: 'Especialista',
  EXECUTIVE: 'Executivo',
};

export const PRIORITY_CHOICES: Array<{ value: string; label: string }> = [
  { value: 'LOW', label: 'Baixa' },
  { value: 'MEDIUM', label: 'Média' },
  { value: 'HIGH', label: 'Alta' },
  { value: 'URGENT', label: 'Urgente' },
];

// Angola e países lusófonos primeiro; os restantes por ordem alfabética (pt).
const DIAL_CODE_LIST: Array<{ code: string; label: string }> = [
  { code: '+244', label: 'Angola +244' },
  { code: '+351', label: 'Portugal +351' },
  { code: '+55', label: 'Brasil +55' },
  { code: '+258', label: 'Moçambique +258' },
  { code: '+238', label: 'Cabo Verde +238' },
  { code: '+239', label: 'São Tomé e Príncipe +239' },
  { code: '+245', label: 'Guiné-Bissau +245' },
  { code: '+670', label: 'Timor-Leste +670' },
  { code: '+853', label: 'Macau +853' },
  { code: '+27', label: 'África do Sul +27' },
  { code: '+49', label: 'Alemanha +49' },
  { code: '+966', label: 'Arábia Saudita +966' },
  { code: '+213', label: 'Argélia +213' },
  { code: '+54', label: 'Argentina +54' },
  { code: '+61', label: 'Austrália +61' },
  { code: '+43', label: 'Áustria +43' },
  { code: '+32', label: 'Bélgica +32' },
  { code: '+267', label: 'Botsuana +267' },
  { code: '+86', label: 'China +86' },
  { code: '+57', label: 'Colômbia +57' },
  { code: '+82', label: 'Coreia do Sul +82' },
  { code: '+225', label: 'Costa do Marfim +225' },
  { code: '+53', label: 'Cuba +53' },
  { code: '+45', label: 'Dinamarca +45' },
  { code: '+20', label: 'Egito +20' },
  { code: '+971', label: 'Emirados Árabes Unidos +971' },
  { code: '+34', label: 'Espanha +34' },
  { code: '+1', label: 'EUA / Canadá +1' },
  { code: '+251', label: 'Etiópia +251' },
  { code: '+358', label: 'Finlândia +358' },
  { code: '+33', label: 'França +33' },
  { code: '+241', label: 'Gabão +241' },
  { code: '+233', label: 'Gana +233' },
  { code: '+30', label: 'Grécia +30' },
  { code: '+240', label: 'Guiné Equatorial +240' },
  { code: '+31', label: 'Países Baixos +31' },
  { code: '+91', label: 'Índia +91' },
  { code: '+62', label: 'Indonésia +62' },
  { code: '+353', label: 'Irlanda +353' },
  { code: '+972', label: 'Israel +972' },
  { code: '+39', label: 'Itália +39' },
  { code: '+81', label: 'Japão +81' },
  { code: '+254', label: 'Quénia +254' },
  { code: '+961', label: 'Líbano +961' },
  { code: '+212', label: 'Marrocos +212' },
  { code: '+230', label: 'Maurícias +230' },
  { code: '+52', label: 'México +52' },
  { code: '+265', label: 'Malávi +265' },
  { code: '+264', label: 'Namíbia +264' },
  { code: '+234', label: 'Nigéria +234' },
  { code: '+47', label: 'Noruega +47' },
  { code: '+64', label: 'Nova Zelândia +64' },
  { code: '+974', label: 'Qatar +974' },
  { code: '+44', label: 'Reino Unido +44' },
  { code: '+243', label: 'RD Congo +243' },
  { code: '+242', label: 'Congo +242' },
  { code: '+7', label: 'Rússia +7' },
  { code: '+221', label: 'Senegal +221' },
  { code: '+65', label: 'Singapura +65' },
  { code: '+46', label: 'Suécia +46' },
  { code: '+41', label: 'Suíça +41' },
  { code: '+255', label: 'Tanzânia +255' },
  { code: '+216', label: 'Tunísia +216' },
  { code: '+90', label: 'Turquia +90' },
  { code: '+380', label: 'Ucrânia +380' },
  { code: '+256', label: 'Uganda +256' },
  { code: '+598', label: 'Uruguai +598' },
  { code: '+58', label: 'Venezuela +58' },
  { code: '+260', label: 'Zâmbia +260' },
  { code: '+263', label: 'Zimbabué +263' },
];

const PRIORITY_COUNTRY_COUNT = 9;
export const DIAL_CODES = [
  ...DIAL_CODE_LIST.slice(0, PRIORITY_COUNTRY_COUNT),
  ...DIAL_CODE_LIST.slice(PRIORITY_COUNTRY_COUNT).sort((a, b) =>
    a.label.localeCompare(b.label, 'pt'),
  ),
];

export const LANGUAGE_OPTIONS: ComboboxOption[] = [
  'Português',
  'Inglês',
  'Francês',
  'Espanhol',
  'Alemão',
  'Italiano',
  'Mandarim',
  'Árabe',
  'Umbundu',
  'Kimbundu',
  'Kikongo',
].map((label) => ({ value: label, label }));

export const CANDIDATE_DOC_TYPES: Array<{ value: string; label: string }> = [
  { value: 'COVER_LETTER', label: 'Carta de apresentação' },
  { value: 'OTHER', label: 'Certificado académico / profissional' },
  { value: 'PORTFOLIO', label: 'Portefólio' },
  { value: 'ID_DOCUMENT', label: 'Documento de identificação (restrito)' },
  { value: 'CRIMINAL_RECORD', label: 'Registo criminal (restrito)' },
];

export const MAX_CV_BYTES = 3 * 1024 * 1024;
export const MAX_DOC_BYTES = 5 * 1024 * 1024;
export const CV_MIMES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
export const DOC_ACCEPT = '.pdf,.doc,.docx,.png,.jpg,.jpeg';

const plain = (labels: string[]): ComboboxOption[] =>
  labels.map((label) => ({ value: label, label }));

export const AVAILABILITY_OPTIONS = plain([
  'Imediata',
  'Em 15 dias',
  'Em 30 dias',
  'Em 60 dias',
  'Em 90 dias',
  'A combinar',
]);

export const MOBILITY_OPTIONS = plain([
  'Sem mobilidade (só na localidade atual)',
  'Disponível para deslocações pontuais',
  'Disponível para viajar com frequência',
  'Disponível para mudar de província',
  'Disponível para mudar de país',
  'Trabalho remoto / híbrido',
]);
