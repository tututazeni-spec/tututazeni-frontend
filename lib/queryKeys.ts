// lib/queryKeys.ts
// Factory central de query-keys. Manter as chaves num só sítio evita strings
// soltas, garante invalidação consistente e dedup correcto entre componentes.
//
// Convenção: cada recurso expõe `all`, `lists()`/`list(params)` e `detail(id)`.
// Invalidar `keys.dashboard.all` invalida listas e detalhes de uma vez.

export const queryKeys = {
  auth: {
    all: ['auth'] as const,
    me: () => [...queryKeys.auth.all, 'me'] as const,
  },

  dashboard: {
    all: ['dashboard'] as const,
    my: () => [...queryKeys.dashboard.all, 'my'] as const,
    manager: (period?: string) =>
      [...queryKeys.dashboard.all, 'manager', period ?? 'MONTH'] as const,
    alerts: () => [...queryKeys.dashboard.all, 'alerts'] as const,
    search: (q: string) => [...queryKeys.dashboard.all, 'search', q] as const,
    // Separador "Executivo" — único endpoint consolidado
    // (GET /dashboard-institutional/executive), ver components/dashboard/OrgDashboard.tsx.
    executive: (period: string) =>
      [...queryKeys.dashboard.all, 'executive', period] as const,
    executiveSnapshots: () =>
      [...queryKeys.dashboard.all, 'executive', 'snapshots'] as const,
  },

  users: {
    all: ['users'] as const,
    lists: () => [...queryKeys.users.all, 'list'] as const,
    list: (params: Record<string, unknown>) =>
      [...queryKeys.users.lists(), params] as const,
    detail: (id: number | string) =>
      [...queryKeys.users.all, 'detail', id] as const,
    qualifications: (id: number) =>
      [...queryKeys.users.all, 'qualifications', id] as const,
    stats: (id: number | string) =>
      [...queryKeys.users.all, 'stats', id] as const,
    auditLogs: (id: number | string) =>
      [...queryKeys.users.all, 'audit-logs', id] as const,
    team: (id: number | string) =>
      [...queryKeys.users.all, 'team', id] as const,
    adminDashboard: () => [...queryKeys.users.all, 'admin-dashboard'] as const,
    orgOptions: (departmentId: string) =>
      [...queryKeys.users.all, 'org-options', departmentId] as const,
    emailCheck: (fullName: string, email: string) =>
      [...queryKeys.users.all, 'email-check', fullName, email] as const,
    directory: (search: string, departmentId?: number | string) =>
      [
        ...queryKeys.users.all,
        'directory',
        search,
        departmentId ?? '',
      ] as const,
    learningPathLookups: () =>
      [...queryKeys.users.all, 'lookups', 'learning-paths'] as const,
    // Separador "Acesso & Permissões" do perfil (docs/modulo_users.md Ponto 4).
    access: (id: number | string) =>
      [...queryKeys.users.all, 'access', id] as const,
    // Separador "Histórico & Auditoria" do módulo (docs/modulo_users.md Ponto 6).
    moduleAuditLogs: (params: Record<string, unknown>) =>
      [...queryKeys.users.all, 'module-audit-logs', params] as const,
  },

  employees: {
    all: ['employees'] as const,
    lists: () => [...queryKeys.employees.all, 'list'] as const,
    list: (params: Record<string, unknown>) =>
      [...queryKeys.employees.lists(), params] as const,
    headcount: () => [...queryKeys.employees.all, 'headcount'] as const,
    detail: (id: string | number) =>
      [...queryKeys.employees.all, 'detail', id] as const,
  },

  library: {
    all: ['library'] as const,
    items: (params: Record<string, unknown>) =>
      [...queryKeys.library.all, 'items', params] as const,
    item: (id: string) => [...queryKeys.library.all, 'item', id] as const,
  },

  payslips: {
    all: ['payslips'] as const,
    list: (params: Record<string, unknown>) =>
      [...queryKeys.payslips.all, 'list', params] as const,
    detail: (id: number) => [...queryKeys.payslips.all, 'detail', id] as const,
    annual: (year: string) =>
      [...queryKeys.payslips.all, 'annual', year] as const,
    compensation: () => [...queryKeys.payslips.all, 'compensation'] as const,
    salaryComponents: (filter: Record<string, unknown>) =>
      [...queryKeys.payslips.all, 'salary-components', filter] as const,
    compensationList: (filter: Record<string, unknown>) =>
      [...queryKeys.payslips.all, 'compensation-list', filter] as const,
    compensationHistory: (userId: number) =>
      [...queryKeys.payslips.all, 'compensation-history', userId] as const,
    adminList: (params: Record<string, unknown>) =>
      [...queryKeys.payslips.all, 'admin-list', params] as const,
    adminDetail: (id: number) =>
      [...queryKeys.payslips.all, 'admin-detail', id] as const,
    accessLogs: (id: number) =>
      [...queryKeys.payslips.all, 'access-logs', id] as const,
    dashboard: (period: string) =>
      [...queryKeys.payslips.all, 'dashboard', period] as const,
    disputes: (params: Record<string, unknown>) =>
      [...queryKeys.payslips.all, 'disputes', params] as const,
  },

  payroll: {
    all: ['payroll'] as const,
    runList: (params: Record<string, unknown>) =>
      [...queryKeys.payroll.all, 'run-list', params] as const,
    runDetail: (id: number) =>
      [...queryKeys.payroll.all, 'run-detail', id] as const,
    // Prefixo sem `params` — usado para invalidar TODAS as páginas/filtros
    // de recibos de um run de uma vez (React Query invalida por prefixo de
    // queryKey, exact:false por omissão).
    runPayslipsAll: (id: number) =>
      [...queryKeys.payroll.all, 'run-payslips', id] as const,
    runPayslips: (id: number, params: Record<string, unknown>) =>
      [...queryKeys.payroll.runPayslipsAll(id), params] as const,
    runExceptions: (id: number) =>
      [...queryKeys.payroll.all, 'run-exceptions', id] as const,
    // Secções agregadas do Payroll (overview, employees, deductions, payments,
    // closure, reports) — todas sob o prefixo `all` para invalidação conjunta.
    section: (name: string, params?: unknown) =>
      [...queryKeys.payroll.all, name, params ?? null] as const,
  },

  assessments: {
    all: ['assessments'] as const,
    list: () => [...queryKeys.assessments.all, 'list'] as const,
    myAttempts: () => [...queryKeys.assessments.all, 'my-attempts'] as const,
    detail: (id: number) =>
      [...queryKeys.assessments.all, 'detail', id] as const,
  },

  // Bucket separado de `assessments` (mesmo backend /assessments/*) para as
  // "Avaliações Formais" do módulo evaluation — evita invalidar por engano a
  // cache do catálogo LMS genérico ao gerir/participar numa avaliação formal.
  formalEvaluations: {
    all: ['formal-evaluations'] as const,
    list: () => [...queryKeys.formalEvaluations.all, 'list'] as const,
    edit: (id: number) =>
      [...queryKeys.formalEvaluations.all, 'edit', id] as const,
    available: () => [...queryKeys.formalEvaluations.all, 'available'] as const,
    results: (id: number) =>
      [...queryKeys.formalEvaluations.all, 'results', id] as const,
    attemptReview: (id: number) =>
      [...queryKeys.formalEvaluations.all, 'attempt-review', id] as const,
    myReview: (attemptId: number) =>
      [...queryKeys.formalEvaluations.all, 'my-review', attemptId] as const,
  },

  departments: {
    all: ['departments'] as const,
    list: (params: Record<string, unknown>) =>
      [...queryKeys.departments.all, 'list', params] as const,
    tree: () => [...queryKeys.departments.all, 'tree'] as const,
    units: () => [...queryKeys.departments.all, 'units'] as const,
    detail: (id: number) =>
      [...queryKeys.departments.all, 'detail', id] as const,
    metrics: (id: number) =>
      [...queryKeys.departments.all, 'metrics', id] as const,
    comparative: () => [...queryKeys.departments.all, 'comparative'] as const,
    heads: () => [...queryKeys.departments.all, 'heads'] as const,
    headsHistory: () =>
      [...queryKeys.departments.all, 'heads', 'history'] as const,
    employees: (params: Record<string, unknown>) =>
      [...queryKeys.departments.all, 'employees', params] as const,
    positions: (params: Record<string, unknown>) =>
      [...queryKeys.departments.all, 'positions', params] as const,
    positionDetail: (id: number) =>
      [...queryKeys.departments.all, 'positions', 'detail', id] as const,
    hierarchy: (params: Record<string, unknown>) =>
      [...queryKeys.departments.all, 'hierarchy', params] as const,
    history: (params: Record<string, unknown>) =>
      [...queryKeys.departments.all, 'history', params] as const,
    reports: (params: Record<string, unknown>) =>
      [...queryKeys.departments.all, 'reports', params] as const,
  },

  competencies: {
    all: ['competencies'] as const,
    catalog: (params: Record<string, unknown>) =>
      [...queryKeys.competencies.all, 'catalog', params] as const,
    detail: (id: number) =>
      [...queryKeys.competencies.all, 'detail', id] as const,
    myProfile: () => [...queryKeys.competencies.all, 'my-profile'] as const,
    myEvolution: () => [...queryKeys.competencies.all, 'my-evolution'] as const,
    skillMatrix: (params: Record<string, unknown>) =>
      [...queryKeys.competencies.all, 'skill-matrix', params] as const,
    evaluations: (params: Record<string, unknown>) =>
      [...queryKeys.competencies.all, 'evaluations', params] as const,
    // docs/módulo_competencies.md §7/§8
    gaps: (params: Record<string, unknown>) =>
      [...queryKeys.competencies.all, 'gaps', params] as const,
    development: (params: Record<string, unknown>) =>
      [...queryKeys.competencies.all, 'development', params] as const,
    dashboardGaps: () =>
      [...queryKeys.competencies.all, 'dashboard-gaps'] as const,
    overview: () => [...queryKeys.competencies.all, 'overview'] as const,
    top: () => [...queryKeys.competencies.all, 'top'] as const,
    overviewUsers: (competencyId: number) =>
      [...queryKeys.competencies.all, 'overview-users', competencyId] as const,
    gap: (userId: string | number) =>
      [...queryKeys.competencies.all, 'gap', userId] as const,
    // docs/módulo_competencies.md §3/§4 (Fase 2)
    levels: (params: Record<string, unknown>) =>
      [...queryKeys.competencies.all, 'levels', params] as const,
    models: (params: Record<string, unknown>) =>
      [...queryKeys.competencies.all, 'models', params] as const,
    modelDetail: (id: number) =>
      [...queryKeys.competencies.all, 'models', 'detail', id] as const,
    // docs/módulo_competencies.md §9
    reports: (params: Record<string, unknown>) =>
      [...queryKeys.competencies.all, 'reports', params] as const,
    // Separador "Competências" do perfil de utilizador (docs/modulo_users.md
    // Ponto 3) — distinto de gap(userId), que é só a análise de gap.
    byUser: (userId: number | string) =>
      [...queryKeys.competencies.all, 'by-user', userId] as const,
  },

  automation: {
    all: ['automation'] as const,
    rules: (params?: Record<string, unknown>) =>
      [...queryKeys.automation.all, 'rules', params ?? {}] as const,
    modules: () => [...queryKeys.automation.all, 'modules'] as const,
    overview: (params: Record<string, unknown>) =>
      [...queryKeys.automation.all, 'overview', params] as const,
    executions: (status: string, ruleId?: number) =>
      [
        ...queryKeys.automation.all,
        'executions',
        status,
        ruleId ?? null,
      ] as const,
    templates: () => [...queryKeys.automation.all, 'templates'] as const,
    stats: () => [...queryKeys.automation.all, 'stats'] as const,
    rule: (id: number) => [...queryKeys.automation.all, 'rule', id] as const,
    versions: (id: number) =>
      [...queryKeys.automation.all, 'versions', id] as const,
    eventCatalog: () => [...queryKeys.automation.all, 'event-catalog'] as const,
    events: (params: Record<string, unknown>) =>
      [...queryKeys.automation.all, 'events', params] as const,
    schedules: (params?: Record<string, unknown>) =>
      [...queryKeys.automation.all, 'schedules', params ?? {}] as const,
    tasks: (params?: Record<string, unknown>) =>
      [...queryKeys.automation.all, 'tasks', params ?? {}] as const,
    taskSummary: () => [...queryKeys.automation.all, 'task-summary'] as const,
    taskDetail: (id: string) =>
      [...queryKeys.automation.all, 'task', id] as const,
    govSettings: () => [...queryKeys.automation.all, 'gov-settings'] as const,
    permissions: () => [...queryKeys.automation.all, 'permissions'] as const,
    publications: () => [...queryKeys.automation.all, 'publications'] as const,
    audit: (params?: Record<string, unknown>) =>
      [...queryKeys.automation.all, 'audit', params ?? {}] as const,
    connections: () => [...queryKeys.automation.all, 'connections'] as const,
    deadLetters: (params?: Record<string, unknown>) =>
      [...queryKeys.automation.all, 'dead-letters', params ?? {}] as const,
    deadLetterSummary: () =>
      [...queryKeys.automation.all, 'dead-letter-summary'] as const,
  },

  settings: {
    all: ['settings'] as const,
    organization: () => [...queryKeys.settings.all, 'organization'] as const,
    branding: () => [...queryKeys.settings.all, 'branding'] as const,
    exchangeRates: () => [...queryKeys.settings.all, 'exchange-rates'] as const,
    userPolicy: () => [...queryKeys.settings.all, 'user-policy'] as const,
    usersOverview: () => [...queryKeys.settings.all, 'users-overview'] as const,
    inactiveUsers: (days?: number) =>
      [...queryKeys.settings.all, 'inactive-users', days ?? 'default'] as const,
    roles: () => [...queryKeys.settings.all, 'roles'] as const,
    departmentScopes: () =>
      [...queryKeys.settings.all, 'department-scopes'] as const,
    securityPolicy: () =>
      [...queryKeys.settings.all, 'security-policy'] as const,
    lockedUsers: () => [...queryKeys.settings.all, 'locked-users'] as const,
    sessions: (scope: 'all' | 'me') =>
      [...queryKeys.settings.all, 'sessions', scope] as const,
    loginHistory: (scope: 'all' | 'me', page: number) =>
      [...queryKeys.settings.all, 'login-history', scope, page] as const,
    twoFactor: () => [...queryKeys.settings.all, 'two-factor'] as const,
    notifications: () => [...queryKeys.settings.all, 'notifications'] as const,
    integrations: () => [...queryKeys.settings.all, 'integrations'] as const,
    integrationsOverview: () =>
      [...queryKeys.settings.all, 'integrations-overview'] as const,
    whatsappStatus: () =>
      [...queryKeys.settings.all, 'whatsapp-status'] as const,
    certificates: () => [...queryKeys.settings.all, 'certificates'] as const,
    career: () => [...queryKeys.settings.all, 'career'] as const,
    certificateTemplates: () =>
      [...queryKeys.settings.all, 'certificate-templates'] as const,
    privacy: () => [...queryKeys.settings.all, 'privacy'] as const,
    consentVersions: () =>
      [...queryKeys.settings.all, 'consent-versions'] as const,
    dsrRequests: (status: string, page: number) =>
      [...queryKeys.settings.all, 'dsr-requests', status, page] as const,
    license: () => [...queryKeys.settings.all, 'license'] as const,
    auditOverview: () => [...queryKeys.settings.all, 'audit-overview'] as const,
    authSettings: () => [...queryKeys.settings.all, 'auth-settings'] as const,
    ssoOptions: () => [...queryKeys.settings.all, 'sso-options'] as const,
    emailSettings: () => [...queryKeys.settings.all, 'email-settings'] as const,
    whatsappSettings: () =>
      [...queryKeys.settings.all, 'whatsapp-settings'] as const,
    whatsappMetaTemplates: () =>
      [...queryKeys.settings.all, 'whatsapp-meta-templates'] as const,
    backups: () => [...queryKeys.settings.all, 'backups'] as const,
    systemSettings: () =>
      [...queryKeys.settings.all, 'system-settings'] as const,
    systemStatus: () => [...queryKeys.settings.all, 'system-status'] as const,
  },

  scalability: {
    all: ['scalability'] as const,
    dashboard: () => [...queryKeys.scalability.all, 'dashboard'] as const,
    tenant: (id: string) =>
      [...queryKeys.scalability.all, 'tenant', id] as const,
    integrations: () => [...queryKeys.scalability.all, 'integrations'] as const,
    automations: () => [...queryKeys.scalability.all, 'automations'] as const,
    alerts: () => [...queryKeys.scalability.all, 'alerts'] as const,
    overviewCharts: () =>
      [...queryKeys.scalability.all, 'overview-charts'] as const,
    usersLoad: () => [...queryKeys.scalability.all, 'users-load'] as const,
    apiMetrics: () => [...queryKeys.scalability.all, 'api-metrics'] as const,
    databaseMetrics: () =>
      [...queryKeys.scalability.all, 'database-metrics'] as const,
    frontendMetrics: () =>
      [...queryKeys.scalability.all, 'frontend-metrics'] as const,
    queueMetrics: () =>
      [...queryKeys.scalability.all, 'queue-metrics'] as const,
    storageMetrics: () =>
      [...queryKeys.scalability.all, 'storage-metrics'] as const,
    capacityMetrics: () =>
      [...queryKeys.scalability.all, 'capacity-metrics'] as const,
    autoScaling: () => [...queryKeys.scalability.all, 'auto-scaling'] as const,
    resilienceMetrics: () =>
      [...queryKeys.scalability.all, 'resilience-metrics'] as const,
    incidents: () => [...queryKeys.scalability.all, 'incidents'] as const,
    forecasts: () => [...queryKeys.scalability.all, 'forecasts'] as const,
    loadTests: () => [...queryKeys.scalability.all, 'load-tests'] as const,
    costs: () => [...queryKeys.scalability.all, 'costs'] as const,
    alertRules: () => [...queryKeys.scalability.all, 'alert-rules'] as const,
    reportCatalog: () => [...queryKeys.scalability.all, 'reports'] as const,
    report: (type: string) =>
      [...queryKeys.scalability.all, 'reports', type] as const,
    settings: () => [...queryKeys.scalability.all, 'settings'] as const,
    integrationMetrics: () =>
      [...queryKeys.scalability.all, 'integration-metrics'] as const,
    performanceMetrics: () =>
      [...queryKeys.scalability.all, 'performance-metrics'] as const,
    sla: () => [...queryKeys.scalability.all, 'sla'] as const,
    contentDelivery: () =>
      [...queryKeys.scalability.all, 'content-delivery'] as const,
  },

  dashboardRh: {
    all: ['dashboard-rh'] as const,
    overview: () => [...queryKeys.dashboardRh.all, 'overview'] as const,
    alerts: () => [...queryKeys.dashboardRh.all, 'alerts'] as const,
    headcount: () => [...queryKeys.dashboardRh.all, 'headcount'] as const,
    headcountTrend: () =>
      [...queryKeys.dashboardRh.all, 'headcount-trend'] as const,
    pdiCoverageTrend: () =>
      [...queryKeys.dashboardRh.all, 'pdi-coverage-trend'] as const,
    anniversaries: () =>
      [...queryKeys.dashboardRh.all, 'anniversaries'] as const,
    performance: () => [...queryKeys.dashboardRh.all, 'performance'] as const,
    training: () => [...queryKeys.dashboardRh.all, 'training'] as const,
    correlations: () => [...queryKeys.dashboardRh.all, 'correlations'] as const,
    talent: () => [...queryKeys.dashboardRh.all, 'talent'] as const,
    turnover: () => [...queryKeys.dashboardRh.all, 'turnover'] as const,
    engagement: () => [...queryKeys.dashboardRh.all, 'engagement'] as const,
    skills: () => [...queryKeys.dashboardRh.all, 'skills'] as const,
    compliance: () => [...queryKeys.dashboardRh.all, 'compliance'] as const,
    attendance: () => [...queryKeys.dashboardRh.all, 'attendance'] as const,
    payroll: (period: string) =>
      [...queryKeys.dashboardRh.all, 'payroll', period] as const,
    predictions: () => [...queryKeys.dashboardRh.all, 'predictions'] as const,
    // Tier 2 — dados reais de outros módulos, mostrados dentro do dashboard-rh
    employeesHeadcount: () =>
      [...queryKeys.dashboardRh.all, 'employees-headcount'] as const,
    documentsDashboard: () =>
      [...queryKeys.dashboardRh.all, 'documents-dashboard'] as const,
  },

  evaluation: {
    all: ['evaluation'] as const,
    myProgress: () => [...queryKeys.evaluation.all, 'my-progress'] as const,
    pending: () => [...queryKeys.evaluation.all, 'pending'] as const,
    results: (userId: string | number) =>
      [...queryKeys.evaluation.all, 'results', userId] as const,
    cycles: () => [...queryKeys.evaluation.all, 'cycles'] as const,
    analytics: () => [...queryKeys.evaluation.all, 'analytics'] as const,
    overview: () => [...queryKeys.evaluation.all, 'overview'] as const,
    requests: (filters?: Record<string, unknown>) =>
      [...queryKeys.evaluation.all, 'requests', filters ?? {}] as const,
    requestDetail: (id: string | number) =>
      [...queryKeys.evaluation.all, 'requests', id] as const,
    criteria: (params?: Record<string, unknown>) =>
      [...queryKeys.evaluation.all, 'criteria', params ?? {}] as const,
    scales: () => [...queryKeys.evaluation.all, 'scales'] as const,
    templates: () => [...queryKeys.evaluation.all, 'templates'] as const,
    templateDetail: (id: string | number) =>
      [...queryKeys.evaluation.all, 'templates', id] as const,
    myEvaluations: (period?: string) =>
      [...queryKeys.evaluation.all, 'my-evaluations', period ?? null] as const,
    oneOnOne: (requestId: string | number) =>
      [
        ...queryKeys.evaluation.all,
        'requests',
        requestId,
        'one-on-one',
      ] as const,
    reports: (filters?: Record<string, unknown>) =>
      [...queryKeys.evaluation.all, 'reports', filters ?? {}] as const,
    settings: () => [...queryKeys.evaluation.all, 'settings'] as const,
    ratingScale: () => [...queryKeys.evaluation.all, 'rating-scale'] as const,
    trainingOptions: () =>
      [...queryKeys.evaluation.all, 'training-options'] as const,
    performanceItems: (id: number) =>
      [...queryKeys.evaluation.all, 'performance-items', id] as const,
    performanceHistory: (userId: number | string, type: string) =>
      [
        ...queryKeys.evaluation.all,
        'performance-history',
        userId,
        type,
      ] as const,
  },

  // Módulo real de Avaliação 360º (src/evaluation360/, backend `/evaluation360`)
  // — distinto de `evaluation` acima, que é `/evaluations` (review de
  // performance geral). Ver frontend/hooks/useEvaluation360.ts.
  evaluation360: {
    all: ['evaluation360'] as const,
    competencies: (tag?: string) =>
      [...queryKeys.evaluation360.all, 'competencies', tag] as const,
    cycles: () => [...queryKeys.evaluation360.all, 'cycles'] as const,
    // Avaliação de desempenho do gestor (alimenta a matriz 9 box)
    pendingReviews: () =>
      [...queryKeys.evaluation360.all, 'pending-manager-reviews'] as const,
    performanceCycles: () =>
      [...queryKeys.evaluation360.all, 'performance-cycles'] as const,
    goals: (userId: number, cycleId: string) =>
      [...queryKeys.evaluation360.all, 'goals', userId, cycleId] as const,
    // Aba "Avaliações 360°" (docs/evaluation360.md §2) — lista filtrada,
    // chave própria para não colidir com o cache de cycles() (usado por
    // hooks/useEvaluation360.ts só para resolver o "ciclo activo").
    cyclesList: (filters: Record<string, string>) =>
      [...queryKeys.evaluation360.all, 'cycles-list', filters] as const,
    cycleDetail: (cycleId: string) =>
      [...queryKeys.evaluation360.all, 'cycle', cycleId] as const,
    result: (cycleId: string, participantId: string) =>
      [
        ...queryKeys.evaluation360.all,
        'result',
        cycleId,
        participantId,
      ] as const,
    nineBox: (cycleId: string) =>
      [...queryKeys.evaluation360.all, 'nine-box', cycleId] as const,
    nineBoxConfig: () =>
      [...queryKeys.evaluation360.all, 'nine-box', 'config'] as const,
    nineBoxHistory: (userId: number) =>
      [...queryKeys.evaluation360.all, 'nine-box', 'history', userId] as const,
    nineBoxPeriods: () =>
      [...queryKeys.evaluation360.all, 'nine-box', 'periods'] as const,
    nineBoxMatrix: (params: object) =>
      [...queryKeys.evaluation360.all, 'nine-box', 'matrix', params] as const,
    nineBoxEmployees: (params: object) =>
      [
        ...queryKeys.evaluation360.all,
        'nine-box',
        'employees',
        params,
      ] as const,
    feedbacks: (userId: string) =>
      [...queryKeys.evaluation360.all, 'feedbacks', userId] as const,
    form: (cycleId: string, evaluateeId: string) =>
      [...queryKeys.evaluation360.all, 'form', cycleId, evaluateeId] as const,
    progress: (cycleId: string, userId: string) =>
      [...queryKeys.evaluation360.all, 'progress', cycleId, userId] as const,
    myAssignments: (cycleId: string) =>
      [...queryKeys.evaluation360.all, 'my-assignments', cycleId] as const,
    deletedCycles: () =>
      [...queryKeys.evaluation360.all, 'cycles', 'deleted'] as const,
    overview: () => [...queryKeys.evaluation360.all, 'overview'] as const,
    // Aba "Avaliados" (docs/evaluation360.md §4).
    cycleParticipants: (cycleId: string, filters: Record<string, string>) =>
      [
        ...queryKeys.evaluation360.all,
        'cycle-participants',
        cycleId,
        filters,
      ] as const,
    participantDetail: (cycleId: string, userId: string) =>
      [
        ...queryKeys.evaluation360.all,
        'participant-detail',
        cycleId,
        userId,
      ] as const,
    // Aba "Avaliadores" (docs/evaluation360.md §5).
    cycleEvaluators: (cycleId: string, filters: Record<string, string>) =>
      [
        ...queryKeys.evaluation360.all,
        'cycle-evaluators',
        cycleId,
        filters,
      ] as const,
    // Aba "Questionários" (docs/evaluation360.md §6).
    questionnaires: (filters: Record<string, string>) =>
      [...queryKeys.evaluation360.all, 'questionnaires', filters] as const,
    questionnaireDetail: (id: string) =>
      [...queryKeys.evaluation360.all, 'questionnaire', id] as const,
    // Aba "Resultados" (docs/evaluation360.md §7) — só ADMIN/RH, ver
    // lib/roles.ts#EVAL_RESULTS_ADMIN_ROLES.
    cycleResults: (cycleId: string) =>
      [...queryKeys.evaluation360.all, 'cycle-results', cycleId] as const,
    // Aba "Feedback" (docs/evaluation360.md §8) — feedback qualitativo do
    // ciclo, distinto de feedbacks() acima (esse é feedback contínuo).
    cycleFeedback: (cycleId: string, filters: Record<string, string>) =>
      [
        ...queryKeys.evaluation360.all,
        'cycle-feedback',
        cycleId,
        filters,
      ] as const,
    // Aba "Relatórios" (docs/evaluation360.md §9).
    cycleReport: (cycleId: string, filters: Record<string, string>) =>
      [
        ...queryKeys.evaluation360.all,
        'cycle-report',
        cycleId,
        filters,
      ] as const,
    cycleEvolution: (filters: Record<string, string>) =>
      [...queryKeys.evaluation360.all, 'cycle-evolution', filters] as const,
    // Separador "Avaliações" do perfil de utilizador (docs/modulo_users.md Ponto 3).
    userCycles: (userId: string) =>
      [...queryKeys.evaluation360.all, 'user-cycles', userId] as const,
  },

  analyticsPage: {
    all: ['analytics-page'] as const,
    overview: () => [...queryKeys.analyticsPage.all, 'overview'] as const,
    me: () => [...queryKeys.analyticsPage.all, 'me'] as const,
    manager: () => [...queryKeys.analyticsPage.all, 'manager'] as const,
    hr: () => [...queryKeys.analyticsPage.all, 'hr'] as const,
    risks: () => [...queryKeys.analyticsPage.all, 'risks'] as const,
    learning: () => [...queryKeys.analyticsPage.all, 'learning'] as const,
    people: () => [...queryKeys.analyticsPage.all, 'people'] as const,
    department: (departmentId: number) =>
      [...queryKeys.analyticsPage.all, 'department', departmentId] as const,
    pdi: () => [...queryKeys.analyticsPage.all, 'pdi'] as const,
    competencyGaps: () =>
      [...queryKeys.analyticsPage.all, 'competency-gaps'] as const,
    engagement: () => [...queryKeys.analyticsPage.all, 'engagement'] as const,
    roi: () => [...queryKeys.analyticsPage.all, 'roi'] as const,
    courses: () => [...queryKeys.analyticsPage.all, 'courses'] as const,
    courseDetail: (courseId: number) =>
      [...queryKeys.analyticsPage.all, 'courses', courseId] as const,
    snapshots: () => [...queryKeys.analyticsPage.all, 'snapshots'] as const,
  },

  performance: {
    all: ['performance'] as const,
    my: () => [...queryKeys.performance.all, 'my'] as const,
    currentCycle: () =>
      [...queryKeys.performance.all, 'current-cycle'] as const,
    cycles: () => [...queryKeys.performance.all, 'cycles'] as const,
    team: () => [...queryKeys.performance.all, 'team'] as const,
    nineBox: () => [...queryKeys.performance.all, '9box'] as const,
    analytics: () => [...queryKeys.performance.all, 'analytics'] as const,
  },

  leader: {
    all: ['leader'] as const,
    dashboard: () => [...queryKeys.leader.all, 'dashboard'] as const,
    recommendations: () =>
      [...queryKeys.leader.all, 'recommendations'] as const,
    team: (params?: Record<string, unknown>) =>
      [...queryKeys.leader.all, 'team', params ?? {}] as const,
    pipeline: () => [...queryKeys.leader.all, 'pipeline'] as const,
    plans: () => [...queryKeys.leader.all, 'plans'] as const,
  },

  roiImpact: {
    all: ['roi-impact'] as const,
    executive: () => [...queryKeys.roiImpact.all, 'executive'] as const,
    analyses: (filter?: Record<string, unknown>) =>
      [...queryKeys.roiImpact.all, 'analyses', filter ?? {}] as const,
    initiativeOptions: (type: string) =>
      [...queryKeys.roiImpact.all, 'initiative-options', type] as const,
    impactRecords: (filter?: Record<string, unknown>) =>
      [...queryKeys.roiImpact.all, 'impact-records', filter ?? {}] as const,
    impactByCategory: (filter?: Record<string, unknown>) =>
      [...queryKeys.roiImpact.all, 'impact-by-category', filter ?? {}] as const,
    evaluationModels: () =>
      [...queryKeys.roiImpact.all, 'evaluation-models'] as const,
    costs: (filter?: Record<string, unknown>) =>
      [...queryKeys.roiImpact.all, 'costs', filter ?? {}] as const,
    costsConsolidation: (filter?: Record<string, unknown>) =>
      [
        ...queryKeys.roiImpact.all,
        'costs-consolidation',
        filter ?? {},
      ] as const,
    kpis: (filter?: Record<string, unknown>) =>
      [...queryKeys.roiImpact.all, 'kpis', filter ?? {}] as const,
    kpisByCategory: () =>
      [...queryKeys.roiImpact.all, 'kpis-by-category'] as const,
    correlationDefinitions: () =>
      [...queryKeys.roiImpact.all, 'correlation-definitions'] as const,
    correlations: (filter?: Record<string, unknown>) =>
      [...queryKeys.roiImpact.all, 'correlations', filter ?? {}] as const,
    correlation: (id: number) =>
      [...queryKeys.roiImpact.all, 'correlations', id] as const,
    scenarios: (filter?: Record<string, unknown>) =>
      [...queryKeys.roiImpact.all, 'scenarios', filter ?? {}] as const,
    scenario: (id: number) =>
      [...queryKeys.roiImpact.all, 'scenarios', id] as const,
    benchmarks: (filter?: Record<string, unknown>) =>
      [...queryKeys.roiImpact.all, 'benchmarks', filter ?? {}] as const,
    benchmarkInternalComparisons: (filter?: Record<string, unknown>) =>
      [
        ...queryKeys.roiImpact.all,
        'benchmarks-internal-comparisons',
        filter ?? {},
      ] as const,
    benchmarkFilterOptions: () =>
      [...queryKeys.roiImpact.all, 'benchmarks-filter-options'] as const,
    benchmarkSectorComparison: (filter?: Record<string, unknown>) =>
      [
        ...queryKeys.roiImpact.all,
        'benchmarks-sector-comparison',
        filter ?? {},
      ] as const,
    report: (key: string, filter?: Record<string, unknown>) =>
      [...queryKeys.roiImpact.all, 'reports', key, filter ?? {}] as const,
    config: () => [...queryKeys.roiImpact.all, 'config'] as const,
  },

  rolesPermissions: {
    all: ['roles-permissions'] as const,
    roles: () => [...queryKeys.rolesPermissions.all, 'roles'] as const,
    role: (id: number) =>
      [...queryKeys.rolesPermissions.all, 'role', id] as const,
    matrix: () => [...queryKeys.rolesPermissions.all, 'matrix'] as const,
    governance: () =>
      [...queryKeys.rolesPermissions.all, 'governance'] as const,
  },

  apiIntegrations: {
    all: ['api-integrations'] as const,
    list: () => [...queryKeys.apiIntegrations.all, 'list'] as const,
    webhooks: () => [...queryKeys.apiIntegrations.all, 'webhooks'] as const,
    apiKeys: () => [...queryKeys.apiIntegrations.all, 'api-keys'] as const,
    stats: () => [...queryKeys.apiIntegrations.all, 'stats'] as const,
  },

  search: {
    all: ['search'] as const,
    suggestions: () => [...queryKeys.search.all, 'suggestions'] as const,
    autocomplete: (q: string) =>
      [...queryKeys.search.all, 'autocomplete', q] as const,
    history: () => [...queryKeys.search.all, 'history'] as const,
  },

  reports: {
    all: ['reports'] as const,
    templates: () => [...queryKeys.reports.all, 'templates'] as const,
    saved: () => [...queryKeys.reports.all, 'saved'] as const,
    insights: (params: Record<string, unknown>) =>
      [...queryKeys.reports.all, 'insights', params] as const,
    view: (reportKey: string, params: Record<string, unknown>) =>
      [...queryKeys.reports.all, 'view', reportKey, params] as const,
  },

  audit: {
    all: ['audit'] as const,
    list: (params: Record<string, unknown>) =>
      [...queryKeys.audit.all, 'list', params] as const,
    stats: () => [...queryKeys.audit.all, 'stats'] as const,
    overview: (days: number) =>
      [...queryKeys.audit.all, 'overview', days] as const,
    anomalies: () => [...queryKeys.audit.all, 'anomalies'] as const,
    health: () => [...queryKeys.audit.all, 'health'] as const,
    detail: (id: number) => [...queryKeys.audit.all, 'detail', id] as const,
    filterOptions: () => [...queryKeys.audit.all, 'filter-options'] as const,
    accessSummary: (days: number) =>
      [...queryKeys.audit.all, 'access-summary', days] as const,
    accessEvents: (params: Record<string, unknown>) =>
      [...queryKeys.audit.all, 'access-events', params] as const,
    accessSessions: (page: number) =>
      [...queryKeys.audit.all, 'access-sessions', page] as const,
    integrity: () => [...queryKeys.audit.all, 'integrity'] as const,
    changes: (params: Record<string, unknown>) =>
      [...queryKeys.audit.all, 'changes', params] as const,
    changesSummary: (days: number) =>
      [...queryKeys.audit.all, 'changes-summary', days] as const,
    incidents: (params: Record<string, unknown>) =>
      [...queryKeys.audit.all, 'incidents', params] as const,
    incident: (id: number) => [...queryKeys.audit.all, 'incident', id] as const,
    audits: (params: Record<string, unknown>) =>
      [...queryKeys.audit.all, 'audits', params] as const,
    auditDetail: (id: number) =>
      [...queryKeys.audit.all, 'audit-detail', id] as const,
    reportCatalog: () => [...queryKeys.audit.all, 'report-catalog'] as const,
    reportPreview: (params: Record<string, unknown>) =>
      [...queryKeys.audit.all, 'report-preview', params] as const,
    exports: (params: Record<string, unknown>) =>
      [...queryKeys.audit.all, 'exports', params] as const,
    exportsSummary: () => [...queryKeys.audit.all, 'exports-summary'] as const,
    exportDetail: (id: number) =>
      [...queryKeys.audit.all, 'export-detail', id] as const,
    policy: () => [...queryKeys.audit.all, 'policy'] as const,
    policyStatus: () => [...queryKeys.audit.all, 'policy-status'] as const,
    retentionPreview: () =>
      [...queryKeys.audit.all, 'retention-preview'] as const,
  },

  career: {
    all: ['career'] as const,
    me: () => [...queryKeys.career.all, 'me'] as const,
    paths: () => [...queryKeys.career.all, 'paths'] as const,
    positions: () => [...queryKeys.career.all, 'positions'] as const,
    positionRequirements: (id: number) =>
      [...queryKeys.career.all, 'position-requirements', id] as const,
    vacancies: (type: string, status?: string) =>
      [...queryKeys.career.all, 'vacancies', type, status ?? ''] as const,
    vacancyApplications: (vacancyId: number) =>
      [
        ...queryKeys.career.all,
        'vacancies',
        vacancyId,
        'applications',
      ] as const,
    plan: () => [...queryKeys.career.all, 'plan'] as const,
    overview: () => [...queryKeys.career.all, 'overview'] as const,
    history: (userId?: number) =>
      [...queryKeys.career.all, 'history', userId ?? 'me'] as const,
    jobFamilies: () => [...queryKeys.career.all, 'job-families'] as const,
    // Separador "Carreira" do perfil de utilizador (docs/modulo_users.md Ponto 3).
    profileByUser: (userId: number) =>
      [...queryKeys.career.all, 'profile-by-user', userId] as const,
  },

  history: {
    all: ['history'] as const,
    timeline: (params: Record<string, unknown>) =>
      [...queryKeys.history.all, 'timeline', params] as const,
    milestones: () => [...queryKeys.history.all, 'milestones'] as const,
    stats: () => [...queryKeys.history.all, 'stats'] as const,
    // Hub organizacional (docs/history.md) — uma chave por aba, com os filtros globais
    overview: (params: Record<string, unknown>) =>
      [...queryKeys.history.all, 'overview', params] as const,
    feed: (params: Record<string, unknown>) =>
      [...queryKeys.history.all, 'feed', params] as const,
    movements: (params: Record<string, unknown>) =>
      [...queryKeys.history.all, 'movements', params] as const,
    orgChanges: (params: Record<string, unknown>) =>
      [...queryKeys.history.all, 'org-changes', params] as const,
    documents: (params: Record<string, unknown>) =>
      [...queryKeys.history.all, 'documents', params] as const,
    activities: (params: Record<string, unknown>) =>
      [...queryKeys.history.all, 'activities', params] as const,
    report: (params: Record<string, unknown>) =>
      [...queryKeys.history.all, 'report', params] as const,
    // Separadores "Histórico" e "Atividade" do perfil de utilizador
    // (docs/modulo_users.md Ponto 3) — versões por utilizador (ADMIN/RH/GESTOR)
    // das rotas acima, que são todas do próprio chamador.
    logByUser: (userId: number) =>
      [...queryKeys.history.all, 'log-by-user', userId] as const,
    timelineByUser: (userId: number) =>
      [...queryKeys.history.all, 'timeline-by-user', userId] as const,
    statsByUser: (userId: number) =>
      [...queryKeys.history.all, 'stats-by-user', userId] as const,
    milestonesByUser: (userId: number) =>
      [...queryKeys.history.all, 'milestones-by-user', userId] as const,
  },

  onboarding: {
    all: ['onboarding'] as const,
    my: () => [...queryKeys.onboarding.all, 'my'] as const,
    dashboard: () => [...queryKeys.onboarding.all, 'dashboard'] as const,
    templates: () => [...queryKeys.onboarding.all, 'templates'] as const,
    template: (id: number) =>
      [...queryKeys.onboarding.all, 'templates', id] as const,
    plans: (params: Record<string, unknown>) =>
      [...queryKeys.onboarding.all, 'plans', params] as const,
    plan: (id: number) => [...queryKeys.onboarding.all, 'plans', id] as const,
    stages: (templateId: number) =>
      [...queryKeys.onboarding.all, 'stages', templateId] as const,
    tasks: (params: Record<string, unknown>) =>
      [...queryKeys.onboarding.all, 'tasks', params] as const,
    documents: (params: Record<string, unknown>) =>
      [...queryKeys.onboarding.all, 'documents', params] as const,
    training: (params: Record<string, unknown>) =>
      [...queryKeys.onboarding.all, 'training', params] as const,
    checkins: (params: Record<string, unknown>) =>
      [...queryKeys.onboarding.all, 'checkins', params] as const,
    integrationEvaluations: () =>
      [...queryKeys.onboarding.all, 'integration-evaluations'] as const,
    reportsOverview: (params: Record<string, unknown>) =>
      [...queryKeys.onboarding.all, 'reports-overview', params] as const,
  },

  trainings: {
    all: ['trainings'] as const,
    list: (params: Record<string, unknown>) =>
      [...queryKeys.trainings.all, 'list', params] as const,
    detail: (id: number) => [...queryKeys.trainings.all, 'detail', id] as const,
    my: () => [...queryKeys.trainings.all, 'my'] as const,
    adminDashboard: () =>
      [...queryKeys.trainings.all, 'admin-dashboard'] as const,
    manage: (params: Record<string, unknown>) =>
      [...queryKeys.trainings.all, 'manage', params] as const,
    results: (id: number) =>
      [...queryKeys.trainings.all, 'results', id] as const,
    calendar: (params: Record<string, unknown>) =>
      [...queryKeys.trainings.all, 'calendar', params] as const,
    history: (id: number) =>
      [...queryKeys.trainings.all, 'history', id] as const,
    reports: (params: Record<string, unknown>) =>
      [...queryKeys.trainings.all, 'reports', params] as const,
    // Separador "Formação" do perfil de utilizador (docs/modulo_users.md Ponto 3).
    byUser: (userId: number) =>
      [...queryKeys.trainings.all, 'by-user', userId] as const,
  },

  trainingPlans: {
    all: ['training-plans'] as const,
    list: (params: Record<string, unknown>) =>
      [...queryKeys.trainingPlans.all, 'list', params] as const,
    detail: (id: number) =>
      [...queryKeys.trainingPlans.all, 'detail', id] as const,
    execution: (id: number) =>
      [...queryKeys.trainingPlans.all, 'execution', id] as const,
  },

  trainingTrainers: {
    all: ['training-trainers'] as const,
    list: (params: Record<string, unknown>) =>
      [...queryKeys.trainingTrainers.all, 'list', params] as const,
    detail: (id: number) =>
      [...queryKeys.trainingTrainers.all, 'detail', id] as const,
  },

  trainingResources: {
    all: ['training-resources'] as const,
    list: (params: Record<string, unknown>) =>
      [...queryKeys.trainingResources.all, 'list', params] as const,
    detail: (id: number) =>
      [...queryKeys.trainingResources.all, 'detail', id] as const,
  },

  acl: {
    all: ['acl'] as const,
    stats: () => [...queryKeys.acl.all, 'stats'] as const,
    myPermissions: () => [...queryKeys.acl.all, 'my-permissions'] as const,
    permissions: () => [...queryKeys.acl.all, 'permissions'] as const,
    roles: () => [...queryKeys.acl.all, 'roles'] as const,
    matrix: () => [...queryKeys.acl.all, 'matrix'] as const,
    audit: (view: string, page: number) =>
      [...queryKeys.acl.all, 'audit', view, page] as const,
    policies: () => [...queryKeys.acl.all, 'policies'] as const,
  },

  succession: {
    all: ['succession'] as const,
    dashboard: () => [...queryKeys.succession.all, 'dashboard'] as const,
    orgChart: () => [...queryKeys.succession.all, 'org-chart'] as const,
    criticalPositions: () =>
      [...queryKeys.succession.all, 'critical-positions'] as const,
    criticalPosition: (id: number) =>
      [...queryKeys.succession.all, 'critical-position', id] as const,
    criticalPositionHistory: (id: number) =>
      [
        ...queryKeys.succession.all,
        'critical-position',
        id,
        'history',
      ] as const,
    positionSummary: (id: number) =>
      [...queryKeys.succession.all, 'position-summary', id] as const,
    talentPool: () => [...queryKeys.succession.all, 'talent-pool'] as const,
    matrix: () => [...queryKeys.succession.all, 'matrix'] as const,
  },

  microLearning: {
    all: ['micro-learning'] as const,
    feed: (params: Record<string, unknown>) =>
      [...queryKeys.microLearning.all, 'feed', params] as const,
    dashboard: () => [...queryKeys.microLearning.all, 'dashboard'] as const,
    saved: () => [...queryKeys.microLearning.all, 'saved'] as const,
  },

  knowledge: {
    all: ['knowledge'] as const,
    categories: () => [...queryKeys.knowledge.all, 'categories'] as const,
    trending: () => [...queryKeys.knowledge.all, 'trending'] as const,
    list: (params: Record<string, unknown>) =>
      [...queryKeys.knowledge.all, 'list', params] as const,
    article: (id: number) =>
      [...queryKeys.knowledge.all, 'article', id] as const,
    adminDashboard: () =>
      [...queryKeys.knowledge.all, 'admin-dashboard'] as const,
  },

  aiTutor: {
    all: ['ai-tutor'] as const,
    sessions: () => [...queryKeys.aiTutor.all, 'sessions'] as const,
    session: (id: number) => [...queryKeys.aiTutor.all, 'session', id] as const,
    recommendations: () =>
      [...queryKeys.aiTutor.all, 'recommendations'] as const,
    overview: () => [...queryKeys.aiTutor.all, 'overview'] as const,
    knowledgeSources: () =>
      [...queryKeys.aiTutor.all, 'knowledge-sources'] as const,
    knowledgeSearch: (q: string) =>
      [...queryKeys.aiTutor.all, 'knowledge-search', q] as const,
    allSessions: (params?: Record<string, unknown>) =>
      [...queryKeys.aiTutor.all, 'all-sessions', params ?? {}] as const,
    history: () => [...queryKeys.aiTutor.all, 'history'] as const,
    analytics: () => [...queryKeys.aiTutor.all, 'analytics'] as const,
    settings: () => [...queryKeys.aiTutor.all, 'settings'] as const,
  },

  monitoring: {
    all: ['monitoring'] as const,
    indicators: (params: Record<string, unknown>) =>
      [...queryKeys.monitoring.all, 'indicators', params] as const,
    overview: () => [...queryKeys.monitoring.all, 'overview'] as const,
    modules: () => [...queryKeys.monitoring.all, 'modules'] as const,
    processes: () => [...queryKeys.monitoring.all, 'processes'] as const,
    automations: () => [...queryKeys.monitoring.all, 'automations'] as const,
    integrations: () => [...queryKeys.monitoring.all, 'integrations'] as const,
    performance: () => [...queryKeys.monitoring.all, 'performance'] as const,
    alerts: (area: string | null, state: string | null) =>
      [...queryKeys.monitoring.all, 'alerts', area, state] as const,
    incidents: (group: string | null) =>
      [...queryKeys.monitoring.all, 'incidents', group] as const,
    incident: (kind: string, id: string) =>
      [...queryKeys.monitoring.all, 'incident', kind, id] as const,
    health: () => [...queryKeys.monitoring.all, 'health'] as const,
    jobs: () => [...queryKeys.monitoring.all, 'jobs'] as const,
    sla: (days: number) => [...queryKeys.monitoring.all, 'sla', days] as const,
    history: (days: number, kind: string | null) =>
      [...queryKeys.monitoring.all, 'history', days, kind] as const,
  },

  leave: {
    all: ['leave'] as const,
    types: () => [...queryKeys.leave.all, 'types'] as const,
    myBalance: () => [...queryKeys.leave.all, 'my-balance'] as const,
    myRequests: () => [...queryKeys.leave.all, 'my-requests'] as const,
    dashboard: () => [...queryKeys.leave.all, 'dashboard'] as const,
    // Visão Geral e aba Férias (docs/Modulo_Leave.md §2-3).
    overview: (params: Record<string, unknown>) =>
      [...queryKeys.leave.all, 'overview', params] as const,
    vacations: (params: Record<string, unknown>) =>
      [...queryKeys.leave.all, 'vacations', params] as const,
    pendingApprovals: () =>
      [...queryKeys.leave.all, 'pending-approvals'] as const,
    // Licenças, Gestão de Ausências e Calendário (docs/Modulo_Leave.md §4-6).
    licenses: (params: Record<string, unknown>) =>
      [...queryKeys.leave.all, 'licenses', params] as const,
    approvalRoute: (params: Record<string, unknown>) =>
      [...queryKeys.leave.all, 'approval-route', params] as const,
    absences: (params: Record<string, unknown>) =>
      [...queryKeys.leave.all, 'absences', params] as const,
    absence: (id: number) => [...queryKeys.leave.all, 'absence', id] as const,
    absenceHistory: (userId: number) =>
      [...queryKeys.leave.all, 'absence-history', userId] as const,
    absenceCalendar: (params: Record<string, unknown>) =>
      [...queryKeys.leave.all, 'absence-calendar', params] as const,
    // Aprovações, Planeamento e Relatórios (docs/Modulo_Leave.md §7-9).
    approvals: (params: Record<string, unknown>) =>
      [...queryKeys.leave.all, 'approvals', params] as const,
    approverCandidates: (search: string) =>
      [...queryKeys.leave.all, 'approver-candidates', search] as const,
    planning: (params: Record<string, unknown>) =>
      [...queryKeys.leave.all, 'planning', params] as const,
    reportCatalog: () => [...queryKeys.leave.all, 'report-catalog'] as const,
    report: (kind: string, params: Record<string, unknown>) =>
      [...queryKeys.leave.all, 'report', kind, params] as const,
    // Configurações (docs/Modulo_Leave.md §10).
    settings: () => [...queryKeys.leave.all, 'settings'] as const,
    settingsHistory: () =>
      [...queryKeys.leave.all, 'settings-history'] as const,
    holidays: (params: Record<string, unknown>) =>
      [...queryKeys.leave.all, 'holidays', params] as const,
    holidayLocations: () =>
      [...queryKeys.leave.all, 'holiday-locations'] as const,
    delegations: (all: boolean) =>
      [...queryKeys.leave.all, 'delegations', all] as const,
    // Separador "Férias & Licenças" do perfil de utilizador (docs/modulo_users.md Ponto 3).
    byUser: (userId: number) =>
      [...queryKeys.leave.all, 'by-user', userId] as const,
    balanceByUser: (userId: number) =>
      [...queryKeys.leave.all, 'balance-by-user', userId] as const,
  },

  enrollments: {
    all: ['enrollments'] as const,
    my: () => [...queryKeys.enrollments.all, 'my'] as const,
    lists: () => [...queryKeys.enrollments.all, 'list'] as const,
    list: (params: Record<string, unknown>) =>
      [...queryKeys.enrollments.lists(), params] as const,
    compliance: () => [...queryKeys.enrollments.all, 'compliance'] as const,
    adminDashboard: () =>
      [...queryKeys.enrollments.all, 'admin-dashboard'] as const,
    team: () => [...queryKeys.enrollments.all, 'team'] as const,
    byDepartment: () =>
      [...queryKeys.enrollments.all, 'by-department'] as const,
    // Separador "Cursos" do perfil de utilizador (docs/modulo_users.md Ponto 3).
    byUser: (userId: number | string) =>
      [...queryKeys.enrollments.all, 'by-user', userId] as const,
  },

  attendance: {
    all: ['attendance'] as const,
    dashboard: () => [...queryKeys.attendance.all, 'dashboard'] as const,
    my: (params: Record<string, unknown>) =>
      [...queryKeys.attendance.all, 'my', params] as const,
    leaveBalance: () => [...queryKeys.attendance.all, 'leave-balance'] as const,
    // Separador "Presenças" do perfil de utilizador (docs/modulo_users.md Ponto 3).
    byUser: (userId: number) =>
      [...queryKeys.attendance.all, 'by-user', userId] as const,
  },

  // Módulo Time & Attendance (docs/assiduidade-horarios.md): uma só raiz para invalidar tudo.
  timeAttendance: {
    all: ['time-attendance'] as const,
    q: (path: string, params?: Record<string, unknown>) =>
      [...queryKeys.timeAttendance.all, path, params ?? null] as const,
  },

  notifications: {
    all: ['notifications'] as const,
    my: (params: Record<string, unknown>) =>
      [...queryKeys.notifications.all, 'my', params] as const,
    unreadCount: () =>
      [...queryKeys.notifications.all, 'unread-count'] as const,
    preferences: () => [...queryKeys.notifications.all, 'preferences'] as const,
    stats: () => [...queryKeys.notifications.all, 'stats'] as const,
  },

  processes: {
    all: ['processes'] as const,
    library: (params: Record<string, unknown>) =>
      [...queryKeys.processes.all, 'library', params] as const,
    detail: (id: number) => [...queryKeys.processes.all, 'detail', id] as const,
    instance: (id: number) =>
      [...queryKeys.processes.all, 'instance', id] as const,
    myTasks: () => [...queryKeys.processes.all, 'my-tasks'] as const,
    dashboard: (params: Record<string, unknown> = {}) =>
      [...queryKeys.processes.all, 'dashboard', params] as const,
    instances: (params: Record<string, unknown>) =>
      [...queryKeys.processes.all, 'instances', params] as const,
    instanceFilters: () =>
      [...queryKeys.processes.all, 'instance-filters'] as const,
    tasks: (params: Record<string, unknown>) =>
      [...queryKeys.processes.all, 'tasks', params] as const,
    task: (instanceId: number, stepId: number) =>
      [...queryKeys.processes.all, 'task', instanceId, stepId] as const,
    instanceHistory: (id: number) =>
      [...queryKeys.processes.all, 'instance-history', id] as const,
    versions: (id: number) =>
      [...queryKeys.processes.all, 'versions', id] as const,
    approvals: (params: Record<string, unknown>) =>
      [...queryKeys.processes.all, 'approvals', params] as const,
    approval: (id: number) =>
      [...queryKeys.processes.all, 'approval', id] as const,
    automations: (params: Record<string, unknown>) =>
      [...queryKeys.processes.all, 'automations', params] as const,
    automation: (id: number) =>
      [...queryKeys.processes.all, 'automation', id] as const,
    automationCatalog: () =>
      [...queryKeys.processes.all, 'automation-catalog'] as const,
    templateOptions: () =>
      [...queryKeys.processes.all, 'template-options'] as const,
    calendar: (params: Record<string, unknown>) =>
      [...queryKeys.processes.all, 'calendar', params] as const,
    deadlineHistory: (instanceId: number, stepId: number | null) =>
      [
        ...queryKeys.processes.all,
        'deadline-history',
        instanceId,
        stepId,
      ] as const,
    documents: (params: Record<string, unknown>) =>
      [...queryKeys.processes.all, 'documents', params] as const,
    instanceDocuments: (instanceId: number) =>
      [...queryKeys.processes.all, 'instance-documents', instanceId] as const,
    documentVersions: (id: number) =>
      [...queryKeys.processes.all, 'document-versions', id] as const,
    documentSources: (search: string) =>
      [...queryKeys.processes.all, 'document-sources', search] as const,
    documentTemplates: () =>
      [...queryKeys.processes.all, 'document-templates'] as const,
    report: (params: Record<string, unknown>) =>
      [...queryKeys.processes.all, 'report', params] as const,
    reportRecords: (params: Record<string, unknown>) =>
      [...queryKeys.processes.all, 'report-records', params] as const,
    auditEvents: (params: Record<string, unknown>) =>
      [...queryKeys.processes.all, 'audit-events', params] as const,
    auditEvent: (id: number) =>
      [...queryKeys.processes.all, 'audit-event', id] as const,
    auditOptions: () => [...queryKeys.processes.all, 'audit-options'] as const,
    auditAttempts: (params: Record<string, unknown>) =>
      [...queryKeys.processes.all, 'audit-attempts', params] as const,
    settings: () => [...queryKeys.processes.all, 'settings'] as const,
    settingHistory: (key: string) =>
      [...queryKeys.processes.all, 'setting-history', key] as const,
    integrations: () => [...queryKeys.processes.all, 'integrations'] as const,
    integrationLogs: (params: Record<string, unknown>) =>
      [...queryKeys.processes.all, 'integration-logs', params] as const,
  },

  leadership: {
    all: ['leadership'] as const,
    myDashboard: () => [...queryKeys.leadership.all, 'my-dashboard'] as const,
    teamDashboard: () =>
      [...queryKeys.leadership.all, 'team-dashboard'] as const,
    programs: (filter: string) =>
      [...queryKeys.leadership.all, 'programs', filter] as const,
    feedback360Summary: () =>
      [...queryKeys.leadership.all, 'feedback-360-summary'] as const,
    ranking: () => [...queryKeys.leadership.all, 'ranking'] as const,
    kudos: () => [...queryKeys.leadership.all, 'kudos'] as const,
    // Workspace de gestão do programa (Task 7). Uma key por recurso — invalidar
    // só a afectada por cada mutação.
    programDetail: (id: number) =>
      [...queryKeys.leadership.all, 'program', id] as const,
    candidates: (id: number) =>
      [...queryKeys.leadership.all, 'program', id, 'candidates'] as const,
    participant: (programId: number, userId: number) =>
      [
        ...queryKeys.leadership.all,
        'program',
        programId,
        'participant',
        userId,
      ] as const,
    outcomes: (id: number) =>
      [...queryKeys.leadership.all, 'program', id, 'outcomes'] as const,
    costs: (id: number) =>
      [...queryKeys.leadership.all, 'program', id, 'costs'] as const,
  },

  positions: {
    all: ['positions'] as const,
    list: () => [...queryKeys.positions.all, 'list'] as const,
  },

  developmentPlans: {
    all: ['development-plans'] as const,
    my: () => [...queryKeys.developmentPlans.all, 'my'] as const,
    myStats: () => [...queryKeys.developmentPlans.all, 'my-stats'] as const,
    detail: (id: number) =>
      [...queryKeys.developmentPlans.all, 'detail', id] as const,
    teamDashboard: () =>
      [...queryKeys.developmentPlans.all, 'team-dashboard'] as const,
    // Separador "PDI" do perfil de utilizador (docs/modulo_users.md Ponto 3).
    byUser: (userId: number | string) =>
      [...queryKeys.developmentPlans.all, 'by-user', userId] as const,
  },

  executiveReports: {
    all: ['executive-reports'] as const,
    list: (params: Record<string, unknown>) =>
      [...queryKeys.executiveReports.all, 'list', params] as const,
    stats: () => [...queryKeys.executiveReports.all, 'stats'] as const,
    detail: (id: number) =>
      [...queryKeys.executiveReports.all, 'detail', id] as const,
    templates: () => [...queryKeys.executiveReports.all, 'templates'] as const,
    tabs: () => [...queryKeys.executiveReports.all, 'tabs'] as const,
    overview: (params: Record<string, unknown>) =>
      [...queryKeys.executiveReports.all, 'overview', params] as const,
    kpis: (params: Record<string, unknown>) =>
      [...queryKeys.executiveReports.all, 'kpis', params] as const,
    domain: (domain: string, params: Record<string, unknown>) =>
      [...queryKeys.executiveReports.all, 'domain', domain, params] as const,
    chartsDepartments: (params: Record<string, unknown>) =>
      [
        ...queryKeys.executiveReports.all,
        'charts-departments',
        params,
      ] as const,
    chartsGoals: (params: Record<string, unknown>) =>
      [...queryKeys.executiveReports.all, 'charts-goals', params] as const,
    chartsRisks: (params: Record<string, unknown>) =>
      [...queryKeys.executiveReports.all, 'charts-risks', params] as const,
    sources: (params: Record<string, unknown>) =>
      [...queryKeys.executiveReports.all, 'sources', params] as const,
    filterOptions: () =>
      [...queryKeys.executiveReports.all, 'filter-options'] as const,
    reportTemplates: () =>
      [...queryKeys.executiveReports.all, 'report-templates'] as const,
    builderCatalog: () =>
      [...queryKeys.executiveReports.all, 'builder-catalog'] as const,
    archive: (params: Record<string, unknown>) =>
      [...queryKeys.executiveReports.all, 'archive', params] as const,
    schedules: () => [...queryKeys.executiveReports.all, 'schedules'] as const,
    alerts: (params: Record<string, unknown>) =>
      [...queryKeys.executiveReports.all, 'alerts', params] as const,
    alertRules: () =>
      [...queryKeys.executiveReports.all, 'alert-rules'] as const,
  },

  instructor: {
    all: ['instructor'] as const,
    profile: () => [...queryKeys.instructor.all, 'profile'] as const,
    dashboard: () => [...queryKeys.instructor.all, 'dashboard'] as const,
    cohorts: (status: string) =>
      [...queryKeys.instructor.all, 'cohorts', status] as const,
    cohortDetail: (id: number) =>
      [...queryKeys.instructor.all, 'cohort-detail', id] as const,
    atRisk: () => [...queryKeys.instructor.all, 'at-risk'] as const,
  },

  events: {
    all: ['events'] as const,
    catalog: (params: Record<string, unknown>) =>
      [...queryKeys.events.all, 'catalog', params] as const,
    list: (params: Record<string, unknown>) =>
      [...queryKeys.events.all, 'list', params] as const,
    dashboard: () => [...queryKeys.events.all, 'dashboard'] as const,
    my: () => [...queryKeys.events.all, 'my'] as const,
    detail: (id: number) => [...queryKeys.events.all, 'detail', id] as const,
    organizerDashboard: () =>
      [...queryKeys.events.all, 'organizer-dashboard'] as const,
    calendar: (params: Record<string, unknown>) =>
      [...queryKeys.events.all, 'calendar', params] as const,
    participants: (eventId: number, params: Record<string, unknown>) =>
      [
        ...queryKeys.events.all,
        'detail',
        eventId,
        'participants',
        params,
      ] as const,
    allSessions: (params: Record<string, unknown>) =>
      [...queryKeys.events.all, 'sessions', params] as const,
    logistics: (eventId: number) =>
      [...queryKeys.events.all, 'detail', eventId, 'logistics'] as const,
    speakers: (eventId: number, params: Record<string, unknown>) =>
      [...queryKeys.events.all, 'detail', eventId, 'speakers', params] as const,
    allCommunications: (params: Record<string, unknown>) =>
      [...queryKeys.events.all, 'communications', params] as const,
    checkins: (params: Record<string, unknown>) =>
      [...queryKeys.events.all, 'checkins', params] as const,
    sessionAttendance: (eventId: number, sessionId: number) =>
      [
        ...queryKeys.events.all,
        'detail',
        eventId,
        'sessions',
        sessionId,
        'attendance',
      ] as const,
    evaluations: (params: Record<string, unknown>) =>
      [...queryKeys.events.all, 'evaluations', params] as const,
    reports: (params: Record<string, unknown>) =>
      [...queryKeys.events.all, 'reports', params] as const,
  },

  liveClasses: {
    all: ['live-classes'] as const,
    list: (params: Record<string, unknown>) =>
      [...queryKeys.liveClasses.all, 'list', params] as const,
    detail: (id: number) =>
      [...queryKeys.liveClasses.all, 'detail', id] as const,
    upcoming: () => [...queryKeys.liveClasses.all, 'upcoming'] as const,
    dashboard: () => [...queryKeys.liveClasses.all, 'dashboard'] as const,
    calendar: (params: Record<string, unknown>) =>
      [...queryKeys.liveClasses.all, 'calendar', params] as const,
    sessions: (id: number) =>
      [...queryKeys.liveClasses.all, 'detail', id, 'sessions'] as const,
    allSessions: (params: Record<string, unknown>) =>
      [...queryKeys.liveClasses.all, 'sessions', params] as const,
    participants: (params: Record<string, unknown>) =>
      [...queryKeys.liveClasses.all, 'participants', params] as const,
    instructors: () => [...queryKeys.liveClasses.all, 'instructors'] as const,
    virtualRooms: (params: Record<string, unknown>) =>
      [...queryKeys.liveClasses.all, 'virtual-rooms', params] as const,
    recordings: (params: Record<string, unknown>) =>
      [...queryKeys.liveClasses.all, 'recordings', params] as const,
    materials: (params: Record<string, unknown>) =>
      [...queryKeys.liveClasses.all, 'materials', params] as const,
    evaluations: (params: Record<string, unknown>) =>
      [...queryKeys.liveClasses.all, 'evaluations', params] as const,
    evaluationsSummary: (params: Record<string, unknown>) =>
      [...queryKeys.liveClasses.all, 'evaluations-summary', params] as const,
    reports: (params: Record<string, unknown>) =>
      [...queryKeys.liveClasses.all, 'reports', params] as const,
    settings: () => [...queryKeys.liveClasses.all, 'settings'] as const,
  },

  declarations: {
    all: ['declarations'] as const,
    templates: () => [...queryKeys.declarations.all, 'templates'] as const,
    purposes: () => [...queryKeys.declarations.all, 'purposes'] as const,
    myDocs: () => [...queryKeys.declarations.all, 'my-docs'] as const,
    allDocs: () => [...queryKeys.declarations.all, 'all-docs'] as const,
    workPending: () => [...queryKeys.declarations.all, 'work-pending'] as const,
    workSubmissions: () =>
      [...queryKeys.declarations.all, 'work-submissions'] as const,
    docDashboard: () =>
      [...queryKeys.declarations.all, 'doc-dashboard'] as const,
    workDashboard: () =>
      [...queryKeys.declarations.all, 'work-dashboard'] as const,
  },

  documents: {
    all: ['documents'] as const,
    list: (params: Record<string, unknown>) =>
      [...queryKeys.documents.all, 'list', params] as const,
    dashboard: () => [...queryKeys.documents.all, 'dashboard'] as const,
    tags: () => [...queryKeys.documents.all, 'tags'] as const,
    detail: (id: number) => [...queryKeys.documents.all, 'detail', id] as const,
    pendingReads: () => [...queryKeys.documents.all, 'pending-reads'] as const,
    favorites: () => [...queryKeys.documents.all, 'favorites'] as const,
    recent: () => [...queryKeys.documents.all, 'recent'] as const,
    complianceOverview: () =>
      [...queryKeys.documents.all, 'compliance-overview'] as const,
    readStatus: (id: number) =>
      [...queryKeys.documents.all, 'read-status', id] as const,
    // Separador "Documentos" do perfil de utilizador (docs/modulo_users.md Ponto 3).
    byOwner: (ownerId: number) =>
      [...queryKeys.documents.all, 'by-owner', ownerId] as const,
  },

  careerPlans: {
    all: ['career-plans'] as const,
    my: () => [...queryKeys.careerPlans.all, 'my'] as const,
    roles: () => [...queryKeys.careerPlans.all, 'roles'] as const,
    analytics: () => [...queryKeys.careerPlans.all, 'analytics'] as const,
    list: (filters: Record<string, unknown>) =>
      [...queryKeys.careerPlans.all, 'list', filters] as const,
    detail: (id: number) =>
      [...queryKeys.careerPlans.all, 'detail', id] as const,
  },

  talentDevelopment: {
    all: ['talent-development'] as const,
    pool: (tier: string) =>
      [...queryKeys.talentDevelopment.all, 'pool', tier] as const,
    matrix: () => [...queryKeys.talentDevelopment.all, 'matrix'] as const,
    plans: (status: string) =>
      [...queryKeys.talentDevelopment.all, 'plans', status] as const,
    trainingNeeds: () =>
      [...queryKeys.talentDevelopment.all, 'training-needs'] as const,
    skillHeatmap: () =>
      [...queryKeys.talentDevelopment.all, 'skill-heatmap'] as const,
    mentoring: (status: string) =>
      [...queryKeys.talentDevelopment.all, 'mentoring', status] as const,
    mentoringDetail: (id: number) =>
      [...queryKeys.talentDevelopment.all, 'mentoring-detail', id] as const,
    analytics: () => [...queryKeys.talentDevelopment.all, 'analytics'] as const,
    health: () => [...queryKeys.talentDevelopment.all, 'health'] as const,
  },

  contentLibrary: {
    all: ['content-library'] as const,
    recommended: () =>
      [...queryKeys.contentLibrary.all, 'recommended'] as const,
    trending: () => [...queryKeys.contentLibrary.all, 'trending'] as const,
    new: () => [...queryKeys.contentLibrary.all, 'new'] as const,
    continueWatching: () =>
      [...queryKeys.contentLibrary.all, 'continue-watching'] as const,
    mandatory: () => [...queryKeys.contentLibrary.all, 'mandatory'] as const,
    catalogue: (params: Record<string, unknown>) =>
      [...queryKeys.contentLibrary.all, 'catalogue', params] as const,
    myProgress: () => [...queryKeys.contentLibrary.all, 'my-progress'] as const,
    myStats: () => [...queryKeys.contentLibrary.all, 'my-stats'] as const,
    bookmarks: () => [...queryKeys.contentLibrary.all, 'bookmarks'] as const,
    analytics: () => [...queryKeys.contentLibrary.all, 'analytics'] as const,
  },

  avatarTraining: {
    all: ['avatar-training'] as const,
    overview: (params: Record<string, unknown>) =>
      [...queryKeys.avatarTraining.all, 'overview', params] as const,
    avatars: () => [...queryKeys.avatarTraining.all, 'avatars'] as const,
    programs: (params: Record<string, unknown>) =>
      [...queryKeys.avatarTraining.all, 'programs', params] as const,
    programsRecycle: () =>
      [...queryKeys.avatarTraining.all, 'programs-recycle'] as const,
    program: (id: number) =>
      [...queryKeys.avatarTraining.all, 'program', id] as const,
    sessions: () => [...queryKeys.avatarTraining.all, 'sessions'] as const,
    session: (id: number) =>
      [...queryKeys.avatarTraining.all, 'session', id] as const,
    competencies: () =>
      [...queryKeys.avatarTraining.all, 'competencies'] as const,
    recommendations: () =>
      [...queryKeys.avatarTraining.all, 'recommendations'] as const,
    myAssignments: () =>
      [...queryKeys.avatarTraining.all, 'my-assignments'] as const,
    room: (attemptId: number) =>
      [...queryKeys.avatarTraining.all, 'room', attemptId] as const,
    results: (attemptId: number) =>
      [...queryKeys.avatarTraining.all, 'results', attemptId] as const,
    progress: (params: Record<string, unknown>) =>
      [...queryKeys.avatarTraining.all, 'progress', params] as const,
    history: () => [...queryKeys.avatarTraining.all, 'history'] as const,
    reports: (type: string, filters?: Record<string, unknown>) =>
      [
        ...queryKeys.avatarTraining.all,
        'reports',
        type,
        filters ?? {},
      ] as const,
    reportCatalog: () =>
      [...queryKeys.avatarTraining.all, 'report-catalog'] as const,
    providers: () => [...queryKeys.avatarTraining.all, 'providers'] as const,
    usage: () => [...queryKeys.avatarTraining.all, 'usage'] as const,
  },

  engagement: {
    all: ['engagement'] as const,
    dashboard: () => [...queryKeys.engagement.all, 'dashboard'] as const,
    mySummary: () => [...queryKeys.engagement.all, 'my-summary'] as const,
    surveys: (params: Record<string, unknown>) =>
      [...queryKeys.engagement.all, 'surveys', params] as const,
    recognitionFeed: () =>
      [...queryKeys.engagement.all, 'recognition', 'feed'] as const,
    recognitionLeaderboard: () =>
      [...queryKeys.engagement.all, 'recognition', 'leaderboard'] as const,
    feedback: (type: string) =>
      [...queryKeys.engagement.all, 'feedback', type] as const,
    index: () => [...queryKeys.engagement.all, 'index'] as const,
    heatmap: (metric: string) =>
      [...queryKeys.engagement.all, 'heatmap', metric] as const,
  },

  competencyMap: {
    all: ['competency-map'] as const,
    my: () => [...queryKeys.competencyMap.all, 'my'] as const,
    myRadar: () => [...queryKeys.competencyMap.all, 'my', 'radar'] as const,
    team: () => [...queryKeys.competencyMap.all, 'team'] as const,
    skills: (params: Record<string, unknown>) =>
      [...queryKeys.competencyMap.all, 'skills', params] as const,
  },

  courses: {
    all: ['courses'] as const,
    lists: () => [...queryKeys.courses.all, 'list'] as const,
    list: (params: Record<string, unknown>) =>
      [...queryKeys.courses.lists(), params] as const,
    detail: (id: number | string) =>
      [...queryKeys.courses.all, 'detail', id] as const,
    progress: (id: number | string) =>
      [...queryKeys.courses.all, 'progress', id] as const,
    // Aulas por módulo (/courses/:id/module-progress): formato diferente do
    // resumo em `progress`, por isso nunca partilham chave.
    moduleProgress: (id: number | string) =>
      [...queryKeys.courses.all, 'module-progress', id] as const,
    categories: () => [...queryKeys.courses.all, 'categories'] as const,
    myEnrollments: () => [...queryKeys.courses.all, 'my-enrollments'] as const,
    myCertificates: () =>
      [...queryKeys.courses.all, 'my-certificates'] as const,
    adminDashboard: () =>
      [...queryKeys.courses.all, 'admin-dashboard'] as const,
    lessonQuiz: (lessonId: number) =>
      [...queryKeys.courses.all, 'lesson-quiz', lessonId] as const,
    quizAttempt: (quizId: number) =>
      [...queryKeys.courses.all, 'quiz-attempt', quizId] as const,
    cohorts: (courseId: number) =>
      [...queryKeys.courses.all, 'cohorts', courseId] as const,
    myCohorts: () => [...queryKeys.courses.all, 'cohorts', 'mine'] as const,
    openCohorts: (status: string) =>
      [...queryKeys.courses.all, 'cohorts', 'open', status] as const,
    cohortDetail: (cohortId: number) =>
      [...queryKeys.courses.all, 'cohort-detail', cohortId] as const,
    cohortSessions: (cohortId: number) =>
      [...queryKeys.courses.all, 'cohort-sessions', cohortId] as const,
    cohortSessionAttendance: (cohortId: number, sessionId: number) =>
      [
        ...queryKeys.courses.all,
        'cohort-session-attendance',
        cohortId,
        sessionId,
      ] as const,
    cohortAttendanceReport: (cohortId: number) =>
      [...queryKeys.courses.all, 'cohort-attendance-report', cohortId] as const,
    categoriesManaged: () =>
      [...queryKeys.courses.all, 'categories-managed'] as const,
    reports: () => [...queryKeys.courses.all, 'reports'] as const,
  },
  // Centro de certificados (admin) — partilhado por Cursos e Gestão de Formações.
  certificates: {
    all: ['certificates'] as const,
    overview: () => [...queryKeys.certificates.all, 'overview'] as const,
    myLearningPaths: () =>
      [...queryKeys.certificates.all, 'my-learning-paths'] as const,
    list: (params: unknown) =>
      [...queryKeys.certificates.all, 'list', params] as const,
    rules: () => [...queryKeys.certificates.all, 'rules'] as const,
    mySummary: () => [...queryKeys.certificates.all, 'my-summary'] as const,
    teamSummary: (departmentId?: number) =>
      [
        ...queryKeys.certificates.all,
        'team-summary',
        departmentId ?? null,
      ] as const,
    templates: () => [...queryKeys.certificates.all, 'templates'] as const,
    template: (id: string) =>
      [...queryKeys.certificates.all, 'template', id] as const,
    history: (params: unknown) =>
      [...queryKeys.certificates.all, 'history', params] as const,
  },

  // Módulo 16 — IA aplicada ao RH. `area` = aba/submódulo (assistant-overview, suggestions…).
  aiHr: {
    all: ['ai-hr'] as const,
    area: (area: string, params?: unknown) =>
      [...queryKeys.aiHr.all, area, params ?? null] as const,
  },

  // Módulo 17 — Conformidade, Auditoria e Governação. `area` = submódulo (obligations, policies…).
  compliance: {
    all: ['compliance'] as const,
    area: (area: string, params?: unknown) =>
      [...queryKeys.compliance.all, area, params ?? null] as const,
  },

  // Módulo 20 — Administração da Plataforma. `area` = aba/submódulo (companies, units, forms…).
  administration: {
    all: ['administration'] as const,
    area: (area: string, params?: unknown) =>
      [...queryKeys.administration.all, area, params ?? null] as const,
  },

  // Módulo 19 — Integrações e Gestão de API. `area` = aba/submódulo (connectors, sync, bank…).
  integrations: {
    all: ['integrations'] as const,
    area: (area: string, params?: unknown) =>
      [...queryKeys.integrations.all, area, params ?? null] as const,
  },

  // Módulo 12 — Planeamento da Força de Trabalho. `area` = aba/submódulo (headcount, plans…).
  workforcePlanning: {
    all: ['workforce-planning'] as const,
    area: (area: string, params?: unknown) =>
      [...queryKeys.workforcePlanning.all, area, params ?? null] as const,
  },

  // Módulo 11 — Relações Laborais. `area` = aba/submódulo (settings, infractions…).
  labourRelations: {
    all: ['labour-relations'] as const,
    area: (area: string, params?: unknown) =>
      [...queryKeys.labourRelations.all, area, params ?? null] as const,
  },

  // Módulo 10 — Saúde, Segurança e Bem-estar. `area` = aba/submódulo (exams, incidents…).
  healthSafety: {
    all: ['health-safety'] as const,
    area: (area: string, params?: unknown) =>
      [...queryKeys.healthSafety.all, area, params ?? null] as const,
  },

  recruitment: {
    all: ['recruitment'] as const,
    requisitions: (params: Record<string, unknown>) =>
      [...queryKeys.recruitment.all, 'requisitions', params] as const,
    requisition: (id: string) =>
      [...queryKeys.recruitment.all, 'requisition', id] as const,
    requisitionStats: () =>
      [...queryKeys.recruitment.all, 'requisition-stats'] as const,
    vacancies: (params: Record<string, unknown>) =>
      [...queryKeys.recruitment.all, 'vacancies', params] as const,
    vacancy: (id: string) =>
      [...queryKeys.recruitment.all, 'vacancy', id] as const,
    vacancyStats: () =>
      [...queryKeys.recruitment.all, 'vacancy-stats'] as const,
    candidates: (params: Record<string, unknown>) =>
      [...queryKeys.recruitment.all, 'candidates', params] as const,
    candidate: (id: string) =>
      [...queryKeys.recruitment.all, 'candidate', id] as const,
    candidateDuplicates: (id: string) =>
      [...queryKeys.recruitment.all, 'candidate-duplicates', id] as const,
    applications: (params: Record<string, unknown>) =>
      [...queryKeys.recruitment.all, 'applications', params] as const,
    application: (id: string) =>
      [...queryKeys.recruitment.all, 'application', id] as const,
    applicationStats: () =>
      [...queryKeys.recruitment.all, 'application-stats'] as const,
    interviews: (params: Record<string, unknown>) =>
      [...queryKeys.recruitment.all, 'interviews', params] as const,
    interview: (id: string) =>
      [...queryKeys.recruitment.all, 'interview', id] as const,
    interviewSummary: (id: string) =>
      [...queryKeys.recruitment.all, 'interview-summary', id] as const,
    assessments: (params: Record<string, unknown>) =>
      [...queryKeys.recruitment.all, 'assessments', params] as const,
    assessment: (id: string) =>
      [...queryKeys.recruitment.all, 'assessment', id] as const,
    invites: (applicationId: string) =>
      [...queryKeys.recruitment.all, 'invites', applicationId] as const,
    ranking: (vacancyId: string) =>
      [...queryKeys.recruitment.all, 'ranking', vacancyId] as const,
    suggestions: (vacancyId: string) =>
      [...queryKeys.recruitment.all, 'suggestions', vacancyId] as const,
    offers: (params: Record<string, unknown>) =>
      [...queryKeys.recruitment.all, 'offers', params] as const,
    offer: (id: string) => [...queryKeys.recruitment.all, 'offer', id] as const,
    checks: (applicationId: string) =>
      [...queryKeys.recruitment.all, 'checks', applicationId] as const,
    pools: () => [...queryKeys.recruitment.all, 'pools'] as const,
    poolMembers: (poolId: string, params: Record<string, unknown>) =>
      [...queryKeys.recruitment.all, 'pool-members', poolId, params] as const,
    poolSkills: (poolId: string) =>
      [...queryKeys.recruitment.all, 'pool-skills', poolId] as const,
    retention: () => [...queryKeys.recruitment.all, 'retention'] as const,
    internalMobility: () =>
      [...queryKeys.recruitment.all, 'internal-mobility'] as const,
    myReferrals: () => [...queryKeys.recruitment.all, 'my-referrals'] as const,
    analytics: (params: Record<string, unknown>) =>
      [...queryKeys.recruitment.all, 'analytics', params] as const,
    board: (vacancyId: string) =>
      [...queryKeys.recruitment.all, 'board', vacancyId] as const,
    settings: () => [...queryKeys.recruitment.all, 'settings'] as const,
  },
} as const;
