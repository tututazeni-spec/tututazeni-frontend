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

export const DIAL_CODES: Array<{ code: string; label: string }> = [
  { code: '+244', label: 'Angola +244' },
  { code: '+351', label: 'Portugal +351' },
  { code: '+55', label: 'Brasil +55' },
  { code: '+258', label: 'Moçambique +258' },
  { code: '+238', label: 'Cabo Verde +238' },
  { code: '+239', label: 'São Tomé e Príncipe +239' },
  { code: '+245', label: 'Guiné-Bissau +245' },
  { code: '+243', label: 'RD Congo +243' },
  { code: '+242', label: 'Congo +242' },
  { code: '+264', label: 'Namíbia +264' },
  { code: '+260', label: 'Zâmbia +260' },
  { code: '+27', label: 'África do Sul +27' },
  { code: '+33', label: 'França +33' },
  { code: '+34', label: 'Espanha +34' },
  { code: '+44', label: 'Reino Unido +44' },
  { code: '+1', label: 'EUA/Canadá +1' },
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
