// lib/roles.ts
// Fonte única de verdade do lado do frontend para papéis e filtro por role.
//
// Antes desta migração, components/Sidebar.tsx e app/(platform)/dashboard/page.tsx
// definiam cada um o seu próprio `type Role` e a sua própria lógica de
// map+filter, sem nada a garantir que ficavam sincronizados entre si nem com o
// backend — a mesma classe de bug já apanhada uma vez no dashboard (GESTOR
// esquecido num array local de roles). Ver memory
// project_innova_component_separation_audit e project_innova_role_array_drift.
//
// Espelha src/auth/enums/role.enum.ts (backend) — comparar sempre com esse
// ficheiro antes de alargar esta lista, e nunca adivinhar um valor novo.

export type Role =
  | 'ADMIN'
  | 'RH'
  | 'GESTOR'
  | 'LIDER'
  | 'COLABORADOR'
  | 'INSTRUCTOR'
  | 'INSTRUCTOR_EXTERNO'
  | 'DIRECTOR'
  | 'AUDITOR';

/**
 * Espelha AUTHENTICATED_ROLES em src/auth/enums/role.enum.ts. O instrutor externo fica DE FORA
 * de propósito: só entra nos endpoints que o listam explicitamente (fase 3 do instrutor externo).
 */
export const AUTHENTICATED_ROLES: readonly Role[] = [
  'COLABORADOR',
  'LIDER',
  'GESTOR',
  'RH',
  'ADMIN',
  'INSTRUCTOR',
  'DIRECTOR',
  'AUDITOR',
];

/** Instrutor externo: convidado por tempo limitado, só vê o que ele próprio criou. */
export function isExternalInstructorRole(role: Role | undefined): boolean {
  return role === 'INSTRUCTOR_EXTERNO';
}

/** Entradas de menu a que o instrutor externo tem acesso (o backend recusa o resto). */
export const EXTERNAL_INSTRUCTOR_NAV: readonly string[] = [
  '/courses',
  '/live-classes',
];

/** Página inicial após o login: o dashboard geral não existe para o instrutor externo. */
export function homeFor(role: Role | undefined): string {
  return isExternalInstructorRole(role) ? '/live-classes' : '/dashboard';
}

/** Espelha MGMT_ROLES em src/dashboard/dashboard.controller.ts. */
export const MGMT_ROLES: readonly Role[] = ['ADMIN', 'RH', 'LIDER', 'GESTOR'];

/** Espelha ADMIN_ROLES em src/dashboard/dashboard.controller.ts. */
export const ADMIN_ROLES: readonly Role[] = ['ADMIN', 'RH'];

/**
 * ADMIN, RH e GESTOR — o conjunto de "gestão" mais usado nas guardas de
 * criar/gerir (eventos, processos, planos de desenvolvimento, aprovação de
 * licenças, biblioteca). Nomeado pelos papéis e não pelo módulo: cada guarda
 * continua a ser decidida pelo @Roles() do endpoint respectivo — confirmar
 * sempre no backend antes de reutilizar para um módulo novo.
 */
export const ADMIN_RH_GESTOR_ROLES: readonly Role[] = ['ADMIN', 'RH', 'GESTOR'];

/**
 * Auditoria (docs/modulo_audit.md §16). Espelha AUDIT_GLOBAL_ROLES em
 * src/audit/audit-scope.ts: consulta global, segurança, incidentes, auditorias
 * e relatórios. RH e GESTOR só consultam registos dentro do seu âmbito
 * (módulos de RH / a sua equipa) — ver AUDIT_SCOPED_ROLES.
 */
export const AUDIT_GLOBAL_ROLES: readonly Role[] = ['ADMIN', 'AUDITOR'];
export const AUDIT_SCOPED_ROLES: readonly Role[] = ['RH', 'GESTOR'];

/**
 * Espelha @Roles(Role.ADMIN, Role.RH, Role.GESTOR) em
 * src/dashboard-institutional/dashboard-institutional.controller.ts —
 * separador "Executivo" de /dashboard (GET /dashboard-institutional/executive).
 * Mais largo que ADMIN_ROLES (inclui GESTOR); não confundir os dois.
 */
export const EXECUTIVE_ROLES: readonly Role[] = ADMIN_RH_GESTOR_ROLES;

/**
 * Todos os papéis autenticados excepto COLABORADOR. Para separadores/links
 * que um pedido do utilizador pede para esconder só de COLABORADOR, mesmo
 * quando o endpoint por trás tem uma @Roles() mais restrita no backend (ex.:
 * dashboard de competências é ADMIN/RH no backend, mas o pedido foi só
 * esconder de COLABORADOR) — não presumir que esta lista espelha um guard
 * exacto do backend antes de a reutilizar.
 */
export const NON_COLABORADOR_ROLES: readonly Role[] =
  AUTHENTICATED_ROLES.filter((r) => r !== 'COLABORADOR');

/**
 * Espelha EVAL_CREATOR_ROLES em src/assessments/assessments.controller.ts:
 * quem pode criar/gerir avaliações formais — ADMIN, GESTOR, RH, DIRECTOR,
 * LIDER. COLABORADOR, AUDITOR e INSTRUCTOR só vêem as avaliações abertas e
 * participam.
 *
 * Mesmo conjunto de 5 papéis usado por PERFORMANCE_MGMT_ROLES em
 * src/performance/performance.controller.ts (criar/activar ciclos de
 * avaliação de desempenho) — reutilizado aqui em vez de duplicado, já que o
 * pedido do utilizador definiu os dois com exactamente os mesmos papéis.
 *
 * Também usado por POST /onboarding/templates (criar plano de integração)
 * em src/onboarding/onboarding.controller.ts — mesmos 5 papéis; edição/
 * eliminação de templates e gestão de tarefas continuam ADMIN_ROLES
 * (ADMIN, RH), ver app/(platform)/onboarding/page.tsx.
 */
export const EVAL_CREATOR_ROLES: readonly Role[] = [
  'ADMIN',
  'GESTOR',
  'RH',
  'DIRECTOR',
  'LIDER',
];

/**
 * Espelha EVAL_CYCLE_DELETE_ROLES em src/evaluation360/evaluation360.controller.ts:
 * quem pode eliminar (soft delete) e restaurar um ciclo de Avaliação 360º —
 * mais restrito que EVAL_CREATOR_ROLES porque eliminar é destrutivo mesmo
 * sendo reversível. Também controla quem vê o separador "Apagados" do módulo
 * de auditoria (frontend/components/audit/constants.ts).
 */
export const EVAL_CYCLE_DELETE_ROLES: readonly Role[] = ['ADMIN', 'DIRECTOR'];

/**
 * Espelha o @Roles de GET /evaluation360/overview em
 * src/evaluation360/evaluation360.controller.ts: quem vê o separador
 * "Painel Geral" (KPIs agregados de todas as avaliações 360º — nunca
 * resultados individuais). Distinto do separador pessoal "Visão Geral",
 * visível a todos.
 */
export const EVAL_OVERVIEW_ROLES: readonly Role[] = [
  'ADMIN',
  'RH',
  'GESTOR',
  'DIRECTOR',
];

/**
 * Espelha o @Roles de GET /evaluation360/cycles/:cycleId/results em
 * src/evaluation360/evaluation360.controller.ts: quem vê a tabela agregada
 * do separador "Resultados" (avaliado × competência, todo o ciclo) — mais
 * restrito que EVAL_CREATOR_ROLES porque expõe resultados individuais de
 * outras pessoas (mesma regra de canSeeScore em getParticipantDetailForAdmin).
 * Qualquer outro papel vê só o seu próprio resultado nesse separador.
 */
export const EVAL_RESULTS_ADMIN_ROLES: readonly Role[] = ['ADMIN', 'RH'];

export interface RoleRestricted {
  /** Omitido/vazio = sem @Roles() no endpoint principal → visível a todos. */
  roles?: readonly Role[];
}

/**
 * Verdadeiro se `role` tem acesso a um item.
 * - `itemRoles` omitido/vazio → sem restrição, visível a todos.
 * - `role` undefined (ainda a carregar após login/reload) → deixa passar,
 *   para não esconder e voltar a mostrar itens no primeiro render.
 */
export function isRoleAllowed(
  itemRoles: readonly Role[] | undefined,
  role: Role | undefined,
): boolean {
  if (!itemRoles || itemRoles.length === 0) return true;
  if (!role) return true;
  return itemRoles.includes(role);
}

/** Filtra uma lista de itens (nav, tabs, ...) pelos visíveis para `role`. */
export function filterByRole<T extends RoleRestricted>(
  items: T[],
  role: Role | undefined,
): T[] {
  return items.filter((item) => isRoleAllowed(item.roles, role));
}

/**
 * Filtra secções de navegação (label + items), removendo secções que ficam
 * sem nenhum item visível. Usado pelo Sidebar.
 */
export function filterNavSections<
  T extends RoleRestricted,
  S extends { items: T[] },
>(sections: S[], role: Role | undefined): S[] {
  return sections
    .map((section) => ({
      ...section,
      items: filterByRole(section.items, role).filter(
        (item) =>
          !isExternalInstructorRole(role) ||
          EXTERNAL_INSTRUCTOR_NAV.includes(
            (item as { href?: string }).href ?? '',
          ),
      ),
    }))
    .filter((section) => section.items.length > 0);
}

/** Nome em português de cada perfil do sistema (o API devolve o código). */
export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Administrador',
  RH: 'RH',
  GESTOR: 'Gestor',
  LIDER: 'Líder',
  COLABORADOR: 'Colaborador',
  INSTRUCTOR: 'Instrutor',
  INSTRUCTOR_EXTERNO: 'Instrutor externo',
  DIRECTOR: 'Direcção',
  AUDITOR: 'Auditor',
};

/**
 * Traduz o nome/código de uma função para português. Funções criadas pelo
 * utilizador (nome já legível) ficam como estão; um código desconhecido em
 * maiúsculas ("SOME_ROLE") passa a «Some role».
 */
export function roleLabel(name: string | null | undefined): string {
  if (!name) return '—';
  const key = name
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
  const known = (ROLE_LABELS as Record<string, string>)[key];
  if (known) return known;
  if (name === name.toUpperCase()) {
    const t = name.replace(/[_-]+/g, ' ').trim().toLowerCase();
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  return name;
}
