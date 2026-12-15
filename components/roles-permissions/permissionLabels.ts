// components/roles-permissions/permissionLabels.ts
// Rótulos PT para os subjects/acções de permissões servidos pela API (todos
// em maiúsculas). Partilhado entre a Matriz de permissões e o formulário
// "Novo utilizador". Fallback para o token original se não houver tradução.

export const RESOURCE_LABELS: Record<string, string> = {
  DASHBOARD: 'Painel',
  REPORTS: 'Relatórios',
  USERS: 'Utilizadores',
  ROLES: 'Funções e perfis',
  LMS: 'Formação (LMS)',
  PERFORMANCE: 'Desempenho',
  ENGAGEMENT: 'Envolvimento',
  TALENT: 'Talento',
  EVALUATION: 'Avaliação',
  CONTENT_LIBRARY: 'Biblioteca de Conteúdos',
  AVATAR_TRAINING: 'Treino com Avatar',
  ROI_IMPACT: 'Impacto / ROI',
  HISTORY: 'Histórico',
  PAYROLL: 'Folha de Pagamento',
  SENSITIVE_DATA: 'Dados Sensíveis',
  ACL: 'Controlo de Acessos (ACL)',
  HR: 'Recursos Humanos',
};

export const ACTION_LABELS: Record<string, string> = {
  CREATE: 'Criar',
  READ: 'Ver',
  VIEW: 'Ver',
  LIST: 'Listar',
  UPDATE: 'Editar',
  EDIT: 'Editar',
  DELETE: 'Eliminar',
  REMOVE: 'Eliminar',
  MANAGE: 'Gerir',
  EXPORT: 'Exportar',
  IMPORT: 'Importar',
  APPROVE: 'Aprovar',
  REJECT: 'Rejeitar',
  ASSIGN: 'Atribuir',
  UNASSIGN: 'Remover atribuição',
  DOWNLOAD: 'Descarregar',
  UPLOAD: 'Carregar',
  SUBMIT: 'Submeter',
  REVIEW: 'Rever',
  EXECUTE: 'Executar',
  ALL: 'Tudo',
  VIEW_ALL: 'Ver tudo',
};

export const translateResource = (s: string): string =>
  RESOURCE_LABELS[(s ?? '').toUpperCase()] ?? s;

export const translateAction = (a: string): string =>
  ACTION_LABELS[(a ?? '').toUpperCase()] ?? a;

// Prefixos usados no `name` das permissões que diferem do nome da área.
const SUBJECT_ALIASES: Record<string, string> = {
  CONTENT: 'CONTENT_LIBRARY',
  AVATAR: 'AVATAR_TRAINING',
  SENSITIVE: 'SENSITIVE_DATA',
  ROI: 'ROI_IMPACT',
};

const humanizeToken = (t: string): string => {
  const x = t.replace(/[_-]+/g, ' ').trim().toLowerCase();
  return x.charAt(0).toUpperCase() + x.slice(1);
};

const labelSubject = (t: string): string => {
  const key = t.trim().toUpperCase().replace(/[s-]+/g, '_');
  return RESOURCE_LABELS[SUBJECT_ALIASES[key] ?? key] ?? humanizeToken(t);
};

const labelAction = (t: string): string =>
  ACTION_LABELS[t.trim().toUpperCase().replace(/[s-]+/g, '_')] ??
  humanizeToken(t);

/**
 * Traduz uma permissão para «Ver · Utilizadores» só na apresentação — o
 * `name`/código da API não muda. Usa `action`+`subject` quando existem; senão
 * lê o nome ("users:view", "performance:view_all", "READ_USERS").
 */
export function translatePermissionName(
  name: string,
  parts?: { subject?: string | null; action?: string | null },
): string {
  const n = (name ?? '').trim();
  const colon = n.indexOf(':');
  if (colon > 0) {
    const rest = n.slice(colon + 1);
    // «view_all» não é a acção VIEW: mantém o qualificador.
    const action =
      ACTION_LABELS[rest.toUpperCase()] ??
      (parts?.action && rest.toUpperCase().startsWith(parts.action + '_')
        ? `${labelAction(parts.action)} ${humanizeToken(rest.slice(parts.action.length + 1)).toLowerCase()}`
        : labelAction(rest));
    return `${action} · ${labelSubject(parts?.subject ?? n.slice(0, colon))}`;
  }
  const us = n.indexOf('_');
  if (us > 0 && ACTION_LABELS[n.slice(0, us).toUpperCase()]) {
    return `${labelAction(n.slice(0, us))} · ${labelSubject(n.slice(us + 1))}`;
  }
  if (parts?.action && parts?.subject) {
    return `${labelAction(parts.action)} · ${labelSubject(parts.subject)}`;
  }
  return humanizeToken(n);
}

/** Traduz mensagens de governança vindas da API («role» → «função»). */
export function translateGovernanceText(text: string): string {
  return (text ?? '')
    .replace(/sem role atribuído/gi, 'sem função atribuída')
    .replace(/\brole\(s\)/gi, 'função(ões)')
    .replace(/\broles\b/gi, 'funções')
    .replace(/\brole\b/gi, 'função');
}

// Uma cor por área (subject), escura o bastante para letras brancas.
const SUBJECT_COLORS = [
  '#2563EB',
  '#059669',
  '#B45309',
  '#DC2626',
  '#7C3AED',
  '#DB2777',
  '#0F766E',
  '#EA580C',
  '#4F46E5',
  '#4D7C0F',
  '#0E7490',
  '#9333EA',
];

/** Cor estável da área de uma permissão (depende só do nome da área). */
export function subjectColor(subject: string | null | undefined): string {
  let hash = 0;
  for (const ch of (subject ?? '').toUpperCase())
    hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return SUBJECT_COLORS[hash % SUBJECT_COLORS.length];
}

/** Área da permissão: `subject` da API ou, na falta dele, deduzida do nome. */
export function permissionSubject(p: {
  name: string;
  subject?: string | null;
}): string {
  if (p.subject) return p.subject;
  const n = p.name ?? '';
  const colon = n.indexOf(':');
  if (colon > 0) return n.slice(0, colon);
  const us = n.indexOf('_');
  return us > 0 ? n.slice(us + 1) : n;
}
