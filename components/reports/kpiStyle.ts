// components/reports/kpiStyle.ts
// Ícone e cor de cada NavyStatCard dos relatórios, decididos pelo rótulo.
// Cores: verde = bom; vermelho = mau; laranja = pendente/tempo/atenção;
// cinzento = informação sem leitura; azul = contagem ou montante neutro.
// A ordem conta: a primeira regra que encaixa ganha.

import {
  Activity,
  Award,
  Banknote,
  BarChart2,
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarX,
  CircleCheck,
  CircleX,
  ClipboardCheck,
  Clock,
  Coins,
  Eye,
  FileClock,
  FilePen,
  FileText,
  Gauge,
  Globe,
  GraduationCap,
  HeartPulse,
  Hourglass,
  Info,
  Landmark,
  Layers,
  LifeBuoy,
  ListChecks,
  LogIn,
  LogOut,
  MessageSquare,
  Network,
  PiggyBank,
  Play,
  Receipt,
  Scale,
  Send,
  ShieldAlert,
  ShieldCheck,
  Star,
  Target,
  ThumbsUp,
  Timer,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  Trophy,
  UserCheck,
  UserMinus,
  UserPlus,
  UserX,
  Users,
  Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { NavyStatTone } from '@/components/ui/NavyStatCard';

export interface KpiStyle {
  icon: LucideIcon;
  tone: NavyStatTone;
}

type Rule = [RegExp, LucideIcon, NavyStatTone];

const RULES: Rule[] = [
  // Negações e casos maus primeiro (contêm palavras das regras boas).
  [/não concluíd/, CircleX, 'red'],
  [/roi negativo/, TrendingDown, 'red'],
  [/roi positivo/, TrendingUp, 'green'],
  [/inativ|inactiv/, UserX, 'red'],
  [/cancelad/, CircleX, 'red'],
  [/falhad/, CircleX, 'red'],
  [/contestad/, TriangleAlert, 'red'],
  [/acidentes com baixa|dias perdidos/, HeartPulse, 'red'],
  [/quase-acidentes/, TriangleAlert, 'orange'],
  [/acidentes/, ShieldAlert, 'red'],
  [/índice de/, Activity, 'orange'],
  [/críticas|críticos/, TriangleAlert, 'red'],
  [/em atraso|atrasos/, Clock, 'red'],
  [/faltas|ausentes/, CalendarX, 'red'],
  [/saídas/, LogOut, 'red'],
  [/abaixo do esperado/, TrendingDown, 'red'],
  [/processos disciplinares/, Scale, 'red'],
  [/ocorrências/, TriangleAlert, 'orange'],
  [/com lacuna|lacuna/, Target, 'orange'],

  // Nomes que as regras genéricas apanhariam mal.
  [/tendência/, TrendingUp, 'orange'],
  [/certificad|certificações/, Award, 'green'],
  [/inquéritos activos/, MessageSquare, 'blue'],
  [/pdis activos|avaliações totais|— planos$/, ListChecks, 'blue'],

  // Estados.
  [/a vencer|pendente/, Hourglass, 'orange'],
  [/em curso|a decorrer/, Play, 'orange'],
  [/rascunho/, FilePen, 'gray'],
  [/planead/, CalendarClock, 'blue'],
  [/inspeções realizadas/, ClipboardCheck, 'green'],
  [/cumpridas no prazo/, CalendarCheck, 'green'],
  [/cumpridas|resolvidos|concluíd|executados|terminados/, CircleCheck, 'green'],
  [/publicad|emitidos$/, Send, 'green'],

  // Dinheiro.
  [/recibos/, Receipt, 'blue'],
  [/total ilíquido/, Banknote, 'blue'],
  [/total líquido/, Wallet, 'green'],
  [/descontos/, Coins, 'red'],
  [/segurança social|irt/, Landmark, 'orange'],
  [/benefício/, PiggyBank, 'green'],
  [/orçamento total realizado|custo real/, Banknote, 'orange'],
  [/orçamento/, PiggyBank, 'blue'],
  [/custo|valor total/, Coins, 'orange'],
  [/pagamentos/, Wallet, 'blue'],
  [/pagos/, CircleCheck, 'green'],

  // Antes de «Tempo»: «FTE (Equivalente a Tempo Inteiro)» conta pessoas.
  [/^fte\b/, Users, 'blue'],

  // Tempo.
  [/antiguidade/, CalendarDays, 'blue'],
  [/tempo|duração/, Timer, 'orange'],
  [/horas/, Clock, 'blue'],

  // Pessoas e movimentos.
  [/admissões|admitidos|contratações|novas contratações/, UserPlus, 'green'],
  [/rotatividade/, UserMinus, 'orange'],
  [/promoção|alto potencial/, Trophy, 'green'],
  [/candidaturas/, FileText, 'blue'],
  [/vagas|ocupadas/, Briefcase, 'blue'],
  [/diversidade/, Globe, 'blue'],
  [/sessões de avatar/, Bot, 'blue'],
  [/presentes|com check-in|ainda na organização/, UserCheck, 'green'],
  [/confirmad|elegíveis/, UserCheck, 'green'],
  [/inscritos|inscrições|inscrição/, ClipboardCheck, 'blue'],
  [/utilizadores activos|ativos|activos/, UserCheck, 'green'],
  [/capacidade|taxa de ocupação/, Gauge, 'blue'],

  // Aprendizagem e avaliação.
  [/nps|satisfação — avaliação|avaliação média|apreciação|feedback/, ThumbsUp, 'green'],
  [/avaliações — tentativas|tentativas/, ListChecks, 'blue'],
  [
    /pontuação|média global|média ponderada|performance|desempenho/,
    Star,
    'orange',
  ],
  [/proficiência|subida média|melhoraram/, TrendingUp, 'green'],
  [/competências? desenvolvidas/, Award, 'green'],
  [/competência/, Layers, 'blue'],
  [/estratégicas/, Target, 'blue'],
  [/reconhecimentos/, Trophy, 'orange'],
  [/respostas|inquéritos/, MessageSquare, 'blue'],
  [/aprendizagem|aulas/, BookOpen, 'blue'],
  [/formandos|formações|obrigatóri/, GraduationCap, 'blue'],

  // Restantes.
  [/conteúdo|visualizações/, Eye, 'blue'],
  [/auditoria/, ShieldCheck, 'blue'],
  [/eventos|registos de entrada|presença nas sessões/, CalendarDays, 'blue'],
  [/pdi/, ListChecks, 'blue'],
  [/sucessão/, Network, 'blue'],
  [/pedidos/, LifeBuoy, 'blue'],
  [/obrigações/, FileClock, 'blue'],
  [/medições/, Activity, 'blue'],
  [/sem unidade|unidade|departamento/, Building2, 'blue'],
  [/responsável/, Users, 'blue'],
  [/estado|síntese|fonte|valor|confiança/, Info, 'gray'],
  [
    /colaboradores|participantes|participação|efetivo|headcount|utilizadores|^total$|total$/,
    Users,
    'blue',
  ],
];

export function kpiStyle(label: string): KpiStyle {
  const text = label.toLowerCase();
  const rule = RULES.find(([pattern]) => pattern.test(text));
  return rule
    ? { icon: rule[1], tone: rule[2] }
    : { icon: BarChart2, tone: 'blue' };
}
