// components/users/auditLogLabels.ts
// Rótulos em português das acções escritas em UserAuditLog — lista de
// eventos do docs/modulo_users.md Ponto 6 ("Registar alterações como…").
// Partilhado entre AuditHistoryView.tsx (Histórico & Auditoria) e a secção
// "Histórico de importações" de ImportView.tsx (mesma tabela, action
// BULK_IMPORT).

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  USER_CREATED: 'Utilizador criado',
  USER_UPDATED: 'Dados alterados',
  DEPARTMENT_CHANGED: 'Departamento alterado',
  POSITION_CHANGED: 'Cargo alterado',
  MANAGER_CHANGED: 'Gestor alterado',
  PROFILE_CHANGED: 'Perfil alterado',
  USER_ACTIVATED: 'Conta ativada',
  USER_DEACTIVATED: 'Conta desativada',
  USER_SUSPENDED: 'Conta suspensa',
  USER_SOFT_DELETED: 'Conta eliminada',
  PASSWORD_CHANGED: 'Password alterada',
  MFA_ENABLED: 'MFA ativado',
  MFA_DISABLED: 'MFA desativado',
  LOGIN: 'Login',
  LOGOUT: 'Logout',
  BULK_IMPORT: 'Importação em massa',
};

/** Fundo na cor da acção, letra branca (pílula da coluna Acção). */
export const AUDIT_ACTION_COLORS: Record<string, string> = {
  USER_CREATED: 'bg-success',
  USER_UPDATED: 'bg-info',
  DEPARTMENT_CHANGED: 'bg-info',
  POSITION_CHANGED: 'bg-info',
  MANAGER_CHANGED: 'bg-info',
  PROFILE_CHANGED: 'bg-info',
  USER_ACTIVATED: 'bg-success',
  USER_DEACTIVATED: 'bg-ink-faint',
  USER_SUSPENDED: 'bg-warning',
  USER_SOFT_DELETED: 'bg-danger',
  PASSWORD_CHANGED: 'bg-warning',
  MFA_ENABLED: 'bg-success',
  MFA_DISABLED: 'bg-danger',
  LOGIN: 'bg-brand',
  LOGOUT: 'bg-ink-faint',
  BULK_IMPORT: 'bg-brand',
};

export function auditActionColor(action: string): string {
  return AUDIT_ACTION_COLORS[action] ?? 'bg-ink-faint';
}

export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action;
}

/** Extrai um resumo legível do JSON.stringify guardado em UserAuditLog.meta. */
export function describeAuditMeta(
  action: string,
  meta: string | null,
): string | null {
  if (!meta) return null;
  try {
    const parsed = JSON.parse(meta) as Record<string, unknown>;
    if ('from' in parsed || 'to' in parsed) {
      const from = parsed.from ?? '—';
      const to = parsed.to ?? '—';
      return `de "${from}" para "${to}"`;
    }
    if (action === 'BULK_IMPORT') {
      return `${parsed.created ?? 0} criados, ${parsed.updated ?? 0} atualizados, ${parsed.errors ?? 0} erros (${parsed.total ?? 0} linhas)`;
    }
    if (action === 'USER_UPDATED' && Array.isArray(parsed.fields)) {
      return `campos: ${(parsed.fields as string[]).join(', ')}`;
    }
    if (typeof parsed.reason === 'string' && parsed.reason)
      return `motivo: ${parsed.reason}`;
    return null;
  } catch {
    return null;
  }
}
