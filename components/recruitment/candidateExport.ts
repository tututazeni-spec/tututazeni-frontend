// components/recruitment/candidateExport.ts
// PDF da exportação (portabilidade) de um candidato: os mesmos dados do JSON do backend,
// em linhas «Secção | Campo | Valor». Fotografia e conteúdo dos ficheiros (data URLs) ficam
// de fora — do documento sai só o nome.

import { apiClient } from '@/lib/apiClient';
import { formatDate, formatMoney } from '@/lib/format';
import { exportTable } from '@/lib/tableExport';
import {
  CANDIDATE_DOC_TYPES,
  EXPERIENCE_LEVEL_LABEL,
} from './candidateOptions';
import {
  APPLICATION_STATUS,
  consentPurposeLabel,
  SOURCE_LABEL,
} from './constants';
import type { CandidateApplicationBrief, CandidateDetail } from './types';

export interface CandidateExportData {
  candidate: CandidateDetail;
  applications: CandidateApplicationBrief[];
  communications: {
    channel: string;
    direction: string;
    subject: string | null;
    body: string;
    createdAt: string;
  }[];
}

type Row = [string, string, string];

const list = (value: unknown): string =>
  Array.isArray(value)
    ? value.filter((v): v is string => typeof v === 'string').join('\n')
    : '';

const date = (value: string | null): string => (value ? formatDate(value) : '');

export function candidateExportRows({
  candidate: c,
  applications,
  communications,
}: CandidateExportData): Row[] {
  const fields: [string, string][] = [
    ['Nome', c.fullName],
    ['E-mail', c.email],
    ['Telefone', c.phone ?? ''],
    ['BI / Passaporte', c.documentNumber ?? ''],
    ['Nascimento', date(c.birthDate)],
    ['Nacionalidade', c.nationality ?? ''],
    ['País', c.country ?? ''],
    ['Residência', c.residence ?? ''],
    ['Título profissional', c.headline ?? ''],
    ['Resumo', c.summary ?? ''],
    ['Empresa atual', c.currentCompany ?? ''],
    ['Área profissional', c.professionalArea ?? ''],
    [
      'Nível de experiência',
      (c.experienceLevel && EXPERIENCE_LEVEL_LABEL[c.experienceLevel]) || '',
    ],
    ['Anos de experiência', String(c.yearsOfExperience ?? '')],
    ['Habilitações', c.academicLevel ?? ''],
    ['Formação académica', c.academicBackground ?? ''],
    ['Competências', c.skills.join('\n')],
    ['Idiomas', list(c.languages)],
    ['Experiência (do CV)', list(c.experience)],
    ['Formação (do CV)', list(c.education)],
    [
      'Pretensão salarial',
      c.expectedSalary ? formatMoney(Number(c.expectedSalary), c.currency) : '',
    ],
    ['Disponibilidade', c.availability ?? ''],
    ['Mobilidade', c.mobility ?? ''],
    [
      'Origem',
      [SOURCE_LABEL[c.source], c.sourceDetail].filter(Boolean).join(' · '),
    ],
    ['Classificação inicial', c.initialRating ? `${c.initialRating} de 5` : ''],
    ['Etiquetas', c.tags.join('\n')],
    ['LinkedIn', c.linkedinUrl ?? ''],
    ['Portefólio', c.portfolioUrl ?? ''],
  ];
  const rows: Row[] = fields
    .filter(([, value]) => value)
    .map(([field, value]) => ['Candidato', field, value]);

  c.consents.forEach((k) =>
    rows.push([
      'Consentimento',
      consentPurposeLabel(k.purpose),
      [
        `desde ${date(k.grantedAt)}`,
        k.retentionUntil && `retenção até ${date(k.retentionUntil)}`,
        k.revokedAt && `revogado em ${date(k.revokedAt)}`,
      ]
        .filter(Boolean)
        .join(' · '),
    ]),
  );
  c.documents.forEach((d) =>
    rows.push([
      'Documento',
      d.type === 'CV'
        ? 'CV'
        : (CANDIDATE_DOC_TYPES.find((t) => t.value === d.type)?.label ??
          'Outro'),
      d.fileName,
    ]),
  );
  applications.forEach((a) =>
    rows.push([
      'Candidatura',
      a.vacancy
        ? `${a.vacancy.code} · ${a.vacancy.title}`
        : 'Candidatura espontânea',
      [APPLICATION_STATUS[a.status]?.label, a.stage?.name, date(a.appliedAt)]
        .filter(Boolean)
        .join(' · '),
    ]),
  );
  communications.forEach((m) =>
    rows.push([
      'Comunicação',
      `${date(m.createdAt)} · ${m.channel} · ${m.direction === 'INBOUND' ? 'Recebida' : 'Enviada'}`,
      [m.subject, m.body].filter(Boolean).join('\n'),
    ]),
  );
  return rows;
}

export async function downloadCandidatePdf(id: string): Promise<void> {
  const data = await apiClient.get<CandidateExportData>(
    `/recruitment/candidates/${id}/export`,
  );
  await exportTable('pdf', {
    title: `Dados do candidato - ${data.candidate.fullName}`,
    headers: ['Secção', 'Campo', 'Valor'],
    rows: candidateExportRows(data),
    filename: `candidato-${id}`,
  });
}
