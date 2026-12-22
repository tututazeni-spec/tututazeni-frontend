'use client';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { logout } from '@/lib/apiClient';
import { useCurrentRole } from '@/hooks/useCurrentRole';
import {
  ADMIN_ROLES,
  AUTHENTICATED_ROLES,
  filterNavSections,
  type Role,
} from '@/lib/roles';
import {
  LayoutDashboard,
  BookOpen,
  Users,
  Star,
  Award,
  BarChart2,
  FileText,
  Bell,
  Shield,
  Bot,
  Presentation,
  GraduationCap,
  Calendar,
  Zap,
  Settings,
  ChevronDown,
  ChevronUp,
  UserPlus,
  Play,
  Database,
  Globe,
  Target,
  PieChart,
  Clock,
  MessageSquare,
  Library,
  DollarSign,
  Activity,
  Download,
  Building2,
  LogOut,
  Wallet,
  ShieldCheck,
  MessageSquareHeart,
  LifeBuoy,
  UserSearch,
  CalendarClock,
  Scale,
  Gavel,
  Sparkles,
  HeartPulse,
  Network,
  Plug,
  Settings2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useMobileNavStore } from '@/lib/mobileNav';
import { Collapse } from '@/components/ui/Collapse';

interface NavItem {
  href: string;
  icon: typeof LayoutDashboard;
  label: string;
  /** Omitido = sem @Roles() no endpoint principal da página → visível a todos.
   *  Confirmado por leitura directa dos controllers, não adivinhado — ver
   *  memory project_innova_sidebar_rbac para a fonte de cada restrição. */
  roles?: readonly Role[];
}

const NAV: Array<{ label: string; items: NavItem[] }> = [
  {
    label: 'Gestão Académica',
    items: [
      { href: '/courses', icon: BookOpen, label: 'Cursos' },
      { href: '/evaluation', icon: Star, label: 'Avaliações' },
      { href: '/live-classes', icon: Play, label: 'Aulas ao Vivo' },
      { href: '/content-library', icon: Library, label: 'Biblioteca' },
      { href: '/ai-tutor', icon: Bot, label: 'Tutor de IA' },
      {
        href: '/avatar-training',
        icon: Presentation,
        label: 'Treino com Avatar',
      },
      { href: '/trainings', icon: GraduationCap, label: 'Gestão de Formações' },
      { href: '/events', icon: Calendar, label: 'Eventos Corporativos' },
    ],
  },
  {
    label: 'Recursos Humanos',
    items: [
      {
        // Módulo "Utilizadores" único: integra Utilizadores + Colaboradores
        // (ex-/employees) + Permissões por Cargos (ex-/roles-permissions)
        // como separadores da mesma página. Roles = união dos 3 antigos
        // itens de sidebar. Ver app/(platform)/users/page.tsx.
        href: '/users',
        icon: Users,
        label: 'Utilizadores',
        roles: ['ADMIN', 'RH', 'GESTOR', 'LIDER'],
      },
      { href: '/leave', icon: Calendar, label: 'Férias e Licenças' },
      {
        // Módulo "Presenças e Horários" (Time & Attendance — docs/assiduidade-horarios.md).
        // Sem `roles`: a aba inicial (Registo de ponto) é de todos os perfis; as restantes
        // abas filtram-se dentro da própria página (app/(platform)/attendance/page.tsx).
        href: '/attendance',
        icon: CalendarClock,
        label: 'Presenças e Horários',
      },
      {
        href: '/departments',
        icon: Building2,
        label: 'Departamentos',
        roles: [
          'ADMIN',
          'RH',
          'GESTOR',
          'LIDER',
          'INSTRUCTOR',
          'DIRECTOR',
          'AUDITOR',
        ],
      },
      {
        // Módulo "Competências" único: integra Competências + Mapa de
        // Competências (ex-/competency-map) como separadores da mesma
        // página. Ver app/(platform)/competencies/page.tsx.
        href: '/competencies',
        icon: Award,
        label: 'Competências',
      },
      { href: '/evaluation360', icon: MessageSquare, label: 'Avaliação 360°' },
      {
        href: '/onboarding',
        icon: UserPlus,
        label: 'Integração de Novos Colaboradores',
      },
      {
        // Módulo "Recrutamento": requisição de vagas e gestão de vagas (docs/recrutamento.md).
        // Roles = RECRUITMENT_READ_ROLES (src/recruitment/recruitment.constants.ts).
        href: '/recruitment',
        icon: UserSearch,
        label: 'Recrutamento',
        roles: ['ADMIN', 'RH', 'GESTOR', 'LIDER', 'DIRECTOR', 'AUDITOR'],
      },
      {
        // Módulo "Folha de Pagamento" único: integra Recibos Salariais
        // (ex-/payslips) como separadores da mesma página. Ver
        // app/(platform)/payroll/page.tsx.
        href: '/payroll',
        icon: Wallet,
        label: 'Folha de Pagamento',
      },
      {
        // Módulo "Carreira" único: integra Sucessão (ex-/sucession) como
        // separador da mesma página. Ver app/(platform)/career/page.tsx.
        href: '/career',
        icon: Target,
        label: 'Carreira',
      },
      {
        // Módulo "Planos de Desenvolvimento" único: integra Desenvolvimento
        // de Talentos (ex-/talent-development — pool, skill-gaps, mentoria,
        // análises) como separadores da mesma página.
        href: '/development-plans',
        icon: Activity,
        label: 'Planos de Desenvolvimento',
      },
    ],
  },
  {
    label: 'Relatórios',
    items: [
      {
        href: '/dashboard-rh',
        icon: Users,
        label: 'Dashboard RH',
        roles: ['ADMIN', 'RH', 'DIRECTOR'],
      },
      {
        href: '/analytics',
        icon: BarChart2,
        label: 'Indicadores de Desempenho',
        roles: ['ADMIN', 'RH', 'GESTOR'],
      },
      {
        href: '/reports',
        icon: FileText,
        label: 'Relatórios',
        roles: ['ADMIN', 'RH', 'LIDER', 'DIRECTOR', 'GESTOR'],
      },
      {
        href: '/executive-reports',
        icon: Download,
        label: 'Relatório Executivos',
        roles: ADMIN_ROLES,
      },
      {
        href: '/roi-impact',
        icon: DollarSign,
        label: 'ROI e Impacto',
        roles: ['ADMIN', 'RH', 'DIRECTOR'],
      },
    ],
  },
  {
    label: 'Processos',
    items: [
      { href: '/processes', icon: Database, label: 'Processos' },
      {
        href: '/automation',
        icon: Zap,
        label: 'Automações',
        roles: ADMIN_ROLES,
      },
      { href: '/history', icon: Clock, label: 'Histórico' },
      // Todos os perfis: os colaboradores usam «O meu espaço» (políticas, consentimentos,
      // reportar); a página esconde as abas de gestão a quem não as pode usar
      // (components/compliance/constants.ts).
      {
        href: '/ai-hr',
        icon: Sparkles,
        label: 'IA aplicada ao RH',
        roles: AUTHENTICATED_ROLES.filter((r) => r !== 'AUDITOR'),
      },
      {
        href: '/compliance',
        icon: Scale,
        label: 'Conformidade e Governação',
      },
      {
        href: '/labour-relations',
        icon: Gavel,
        label: 'Relações Laborais',
        // Todos os perfis autenticados: cada pessoa só vê na aba os seus processos (ver
        // components/labour-relations/constants.ts). As restantes abas continuam restritas.
        roles: AUTHENTICATED_ROLES,
      },
      {
        href: '/workforce-planning',
        icon: Network,
        label: 'Planeamento da Força de Trabalho',
        // Chefias veem só a sua área (o backend filtra); o colaborador não tem acesso.
        // Abas e perfis em components/workforce-planning/constants.ts.
        roles: ['ADMIN', 'RH', 'DIRECTOR', 'AUDITOR', 'GESTOR', 'LIDER'],
      },
      {
        href: '/integracoes',
        icon: Plug,
        label: 'Integrações e API',
        // Conectores, API, sincronização, banco, biometria… Abas e perfis em components/integracoes/constants.ts.
        roles: ['ADMIN', 'RH', 'DIRECTOR', 'AUDITOR'],
      },
      {
        href: '/administracao',
        icon: Settings2,
        label: 'Administração da Plataforma',
        // Estrutura, parâmetros, formulários, modelos e dados. As abas só do Super Admin
        // (globais, versões, monitorização) filtram-se na página (components/administracao/constants.ts).
        roles: ['ADMIN', 'RH', 'DIRECTOR', 'AUDITOR'],
      },
      {
        href: '/health-safety',
        icon: HeartPulse,
        label: 'Saúde e Segurança',
        // Todos os perfis autenticados: cada pessoa vê o que lhe diz respeito (aptidão, EPI,
        // formação, reportar). As abas de gestão aparecem conforme as funções no módulo
        // (components/health-safety/constants.ts).
        roles: AUTHENTICATED_ROLES,
      },
      // DIRECTOR entra só para o separador "Apagados" (restaurar ciclos 360º
      // que eliminou) — a página filtra os restantes separadores por papel,
      // ver components/audit/constants.ts NAV[].roles.
      {
        href: '/audit',
        icon: Shield,
        label: 'Auditoria',
        roles: [...ADMIN_ROLES, 'GESTOR', 'AUDITOR', 'DIRECTOR'],
      },
    ],
  },
  {
    label: 'Sistema',
    items: [
      { href: '/settings', icon: Settings, label: 'Definições' },
      { href: '/support', icon: LifeBuoy, label: 'Ajuda e Suporte' },
      {
        href: '/monitoring',
        icon: Activity,
        label: 'Monitorização',
        roles: ['ADMIN', 'AUDITOR', 'RH', 'DIRECTOR', 'GESTOR'],
      },
      {
        href: '/scalability',
        icon: PieChart,
        label: 'Escalabilidade',
        roles: ['ADMIN', 'AUDITOR'],
      },
      {
        href: '/feedback',
        icon: MessageSquareHeart,
        label: 'Feedback e Utilização',
        roles: ADMIN_ROLES,
      },
      {
        href: '/api-integrations',
        icon: Globe,
        label: 'Integrações com Sistemas Externos',
        roles: ADMIN_ROLES,
      },
    ],
  },
];

const NAVY = 'var(--color-brand-ink)';

const SECTION_ICONS: Record<string, typeof LayoutDashboard> = {
  'Gestão Académica': GraduationCap,
  'Recursos Humanos': Users,
  Relatórios: FileText,
  Processos: Database,
  Sistema: Settings,
};

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + '/');
}

export default function Sidebar() {
  const pathname = usePathname();
  const role = useCurrentRole();

  // Filtro por role centralizado em lib/roles.ts (fonte única, testada em
  // lib/roles.test.ts) — inclui a regra de "mostra tudo enquanto a role ainda
  // não chegou" para evitar "flash" no arranque após login/reload.
  const visibleNav = filterNavSections(NAV, role);

  // Como na sidebar original: todas as secções abertas por defeito e cada uma
  // recolhível de forma independente. A secção da rota activa fica destacada.
  const activeSection =
    NAV.find((s) => s.items.some((i) => isActive(pathname, i.href)))?.label ??
    null;
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(NAV.map((s) => [s.label, s.label !== activeSection])),
  );

  // Se a rota activa estiver numa secção recolhida, volta a abri-la.
  useEffect(() => {
    if (activeSection) {
      setCollapsed((c) =>
        c[activeSection] ? { ...c, [activeSection]: false } : c,
      );
    }
  }, [activeSection]);

  function toggle(label: string) {
    setCollapsed((c) => ({ ...c, [label]: !c[label] }));
  }

  const mobileOpen = useMobileNavStore((s) => s.open);
  const setMobileOpen = useMobileNavStore((s) => s.setOpen);

  // Gaveta (ecrãs estreitos): fecha ao navegar e com Esc.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, setMobileOpen]);
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, setMobileOpen]);

  return (
    <>
      <div
        className="app-sidebar-backdrop"
        data-open={mobileOpen}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />
      <aside
        id="navegacao-principal"
        className="app-sidebar"
        data-open={mobileOpen}
        style={{
          width: 240,
          position: 'fixed',
          top: 0,
          left: 0,
          height: '100vh',
          background: 'var(--color-surface)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 100,
          borderRight: '1px solid var(--color-border)',
          boxShadow: '4px 0 24px rgba(15, 31, 61, 0.04)',
        }}
      >
        <style>{`.nav-hover:hover{background:var(--color-brand)!important;color:#fff!important}`}</style>

        {/* Logo */}
        <div style={{ padding: '24px 20px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 146,
                height: 47,
                borderRadius: 10,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Image
                src="/images/innova-logo.png"
                alt="INNOVA"
                width={146}
                height={47}
                style={{ objectFit: 'contain', width: '100%', height: '100%' }}
              />
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav
          aria-label="Navegação principal"
          style={{ flex: 1, overflowY: 'auto', padding: '16px 12px 8px' }}
        >
          {visibleNav.map((section) => {
            const isOpen = !collapsed[section.label];
            const isCurrent = activeSection === section.label;
            const SectionIcon = SECTION_ICONS[section.label] ?? LayoutDashboard;
            const Chevron = isOpen ? ChevronUp : ChevronDown;

            return (
              <div key={section.label} style={{ marginBottom: 4 }}>
                {/* Cabeçalho do grupo */}
                <button
                  className="nav-hover"
                  onClick={() => toggle(section.label)}
                  aria-expanded={isOpen}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '11px 14px',
                    borderRadius: 10,
                    border: 'none',
                    cursor: 'pointer',
                    background: isCurrent
                      ? 'var(--color-brand)'
                      : 'transparent',
                    color: isCurrent ? '#ffffff' : NAVY,
                    fontSize: 15,
                    fontWeight: 500,
                    textAlign: 'left',
                    transition: 'background 0.15s, color 0.15s',
                  }}
                >
                  <SectionIcon size={18} strokeWidth={1.75} />
                  <span style={{ flex: 1 }}>{section.label}</span>
                  <Chevron size={16} strokeWidth={2} />
                </button>

                {/* Itens do grupo */}
                <Collapse open={isOpen}>
                  <div style={{ padding: '6px 0 4px' }}>
                    {section.items.map((item) => {
                      const active = isActive(pathname, item.href);
                      return (
                        <Link
                          key={item.href}
                          className="nav-hover"
                          href={item.href}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            padding: '9px 14px',
                            margin: '1px 0',
                            borderRadius: 10,
                            textDecoration: 'none',
                            fontSize: 14,
                            fontWeight: active ? 600 : 400,
                            color: NAVY,
                            background: active
                              ? 'var(--color-brand-soft)'
                              : 'transparent',
                            transition: 'background 0.15s',
                          }}
                        >
                          <item.icon
                            size={18}
                            color="currentColor"
                            strokeWidth={1.75}
                            style={{ flexShrink: 0 }}
                          />
                          <span style={{ lineHeight: 1.3 }}>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </Collapse>
              </div>
            );
          })}
        </nav>

        {/* Logout */}
        <div
          style={{
            padding: '12px',
            borderTop: '1px solid var(--color-border)',
          }}
        >
          <button
            onClick={() => logout()}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 14px',
              borderRadius: 10,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: NAVY,
              fontSize: 14,
            }}
          >
            <LogOut size={18} strokeWidth={1.75} />
            Sair
          </button>
        </div>
      </aside>
    </>
  );
}
