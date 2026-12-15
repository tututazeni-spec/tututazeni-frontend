// components/competencies/FeaturedCompetencyCard.tsx
// Cartão ilustrado do catálogo para as 5 competências-tipo (design de
// public/images/competencias2.jpeg): fundo claro com a cor do tema,
// título, descrição, rodapé "Cursos | Cargas" e, à direita, a faixa
// de cor com a ilustração (recortada da imagem de referência) e o botão seta.

import { ArrowRight, BookOpen, Play } from 'lucide-react';
import type { Competency } from './types';

type FeaturedKey =
  | 'results'
  | 'innovation'
  | 'strategic'
  | 'adaptability'
  | 'digital'
  | 'wellbeing'
  | 'communication'
  | 'customer'
  | 'resultsOrientation'
  | 'problemSolving'
  | 'professionalism'
  | 'resilience'
  | 'teamwork'
  | 'leadership';

interface FeaturedTheme {
  description: string;
  /** Fundo claro do cartão (da esquerda para a direita). */
  background: string;
  footerFg: string;
  /** Desenho "vivo" (competencias3.jpeg): título maior, rodapé na cor do tema, ilustração com esbatido à esquerda. */
  vivid?: boolean;
  /** Linha vertical que separa o texto da ilustração. */
  divider?: boolean;
  arrowBg: string;
  /** Anel branco à volta da seta (cartão Adaptabilidade). */
  arrowRing?: boolean;
  /** Dimensões do recorte e centro/diâmetro da seta, em % do recorte. */
  art: { w: number; h: number; cx: number; cy: number; d: number };
}

const THEMES: Record<FeaturedKey, FeaturedTheme> = {
  results: {
    description:
      'Concentre-se no que realmente importa e alcance os seus objetivos.',
    background: 'linear-gradient(90deg,#FFFFFF 0%,#FFF6F6 55%,#FDE9E9 100%)',
    footerFg: '#A31621',
    arrowBg: '#C8222B',
    art: { w: 215, h: 258, cx: 75.8, cy: 83.3, d: 29.8 },
  },
  innovation: {
    description: 'Explore novas ideias e impulsione a transformação.',
    background: 'linear-gradient(90deg,#F6F9FF 0%,#E9F1FE 60%,#DCE9FC 100%)',
    footerFg: '#1D5BC7',
    arrowBg: '#1558B5',
    art: { w: 281, h: 258, cx: 81.1, cy: 83.3, d: 22.8 },
  },
  strategic: {
    description:
      'Desenvolva uma visão estratégica para tomar melhores decisões.',
    background: 'linear-gradient(90deg,#F4FCF7 0%,#E3F5EA 60%,#D3EFDD 100%)',
    footerFg: '#15803D',
    arrowBg: '#16A34A',
    art: { w: 215, h: 253, cx: 75.8, cy: 83, d: 29.8 },
  },
  adaptability: {
    description: 'Adapte-se às mudanças e enfrente novos desafios.',
    background: 'linear-gradient(90deg,#F5F8FD 0%,#E8EEF8 60%,#DCE5F4 100%)',
    footerFg: '#1A3F8F',
    arrowBg: '#0F2A5C',
    arrowRing: true,
    art: { w: 309, h: 253, cx: 82.8, cy: 83, d: 20.7 },
  },
  digital: {
    description: 'Desenvolva habilidades digitais para inovar e trabalhar melhor.',
    background: 'linear-gradient(90deg,#F7FAFF 0%,#E3EFFE 55%,#BBD6F8 100%)',
    footerFg: '#1556C4',
    vivid: true,
    arrowBg: '#01368F',
    art: { w: 777, h: 660, cx: 86, cy: 85.6, d: 16.5 },
  },
  wellbeing: {
    description: 'Cuide do seu equilíbrio e mantenha o foco nos objetivos.',
    background: 'linear-gradient(160deg,#EFF4F8 0%,#D7EFFB 100%)',
    footerFg: '#1E40AF',
    vivid: true,
    arrowBg: '#0B3FA8',
    art: { w: 183, h: 260, cx: 79.2, cy: 88.5, d: 29.5 },
  },
  communication: {
    description: 'Comunique com clareza, ouça com atenção.',
    background: 'linear-gradient(160deg,#EFF9EE 0%,#E4F9D2 100%)',
    footerFg: '#166534',
    vivid: true,
    arrowBg: '#0B820C',
    art: { w: 214, h: 260, cx: 82.7, cy: 88.5, d: 25.2 },
  },
  customer: {
    description: 'Coloque o cliente no centro de tudo o que faz.',
    background: 'linear-gradient(160deg,#F8F2FE 0%,#EED8FE 100%)',
    footerFg: '#6D28D9',
    vivid: true,
    arrowBg: '#622BC7',
    art: { w: 208, h: 260, cx: 82.2, cy: 88.5, d: 26 },
  },
  resultsOrientation: {
    description: 'Defina metas e entregue resultados excepcionais.',
    background: 'linear-gradient(160deg,#FFF3E2 0%,#FDEBB9 100%)',
    footerFg: '#9A3412',
    vivid: true,
    arrowBg: '#D4380D',
    art: { w: 181, h: 251, cx: 79, cy: 88, d: 29.8 },
  },
  problemSolving: {
    description: 'Analise, pense e encontre as melhores soluções.',
    background: 'linear-gradient(160deg,#DFF8FC 0%,#BEF2FF 100%)',
    footerFg: '#0E7490',
    vivid: true,
    arrowBg: '#058D9D',
    art: { w: 229, h: 251, cx: 83.8, cy: 88, d: 23.6 },
  },
  professionalism: {
    description: 'Atue com ética, responsabilidade e excelência.',
    background: 'linear-gradient(160deg,#DEFDF8 0%,#B1FAEF 100%)',
    footerFg: '#0F766E',
    vivid: true,
    arrowBg: '#037E3D',
    art: { w: 208, h: 251, cx: 82.2, cy: 88, d: 26 },
  },
  resilience: {
    description: 'Enfrente desafios, aprenda e continue avançando.',
    background: 'linear-gradient(160deg,#FBF1F9 0%,#FEDCF5 100%)',
    footerFg: '#BE185D',
    vivid: true,
    arrowBg: '#B70946',
    art: { w: 239, h: 257, cx: 84.1, cy: 87.9, d: 22.6 },
  },
  teamwork: {
    description: 'Conquiste mais juntos, com colaboração e apoio.',
    background: 'linear-gradient(160deg,#FDF8D8 0%,#FBF1AC 100%)',
    footerFg: '#B45309',
    vivid: true,
    arrowBg: '#EA580C',
    art: { w: 219, h: 257, cx: 83.1, cy: 87.9, d: 24.7 },
  },
  leadership: {
    description: 'Inspire, oriente e conduza pelo exemplo.',
    background: 'linear-gradient(160deg,#F3F2FF 0%,#E9E7FD 100%)',
    footerFg: '#3730A3',
    vivid: true,
    arrowBg: '#2829A7',
    art: { w: 208, h: 257, cx: 82.2, cy: 87.9, d: 26 },
  },
};

// TESTE: rotação de matiz (graus) para levar cada ilustração ao azul de Adaptabilidade (~215°)
const TEST_HUE_SHIFT: Record<FeaturedKey, number> = {results:-140,innovation:0,strategic:60,adaptability:0,digital:0,wellbeing:0,communication:10,customer:-50,resultsOrientation:200,problemSolving:30,professionalism:50,resilience:-110,teamwork:170,leadership:-20};

const FADE_MASK = 'linear-gradient(to right, transparent 0%, #000 18%)';

const NAME_KEYS: Array<[RegExp, FeaturedKey]> = [
  [/^foco em resultados$/i, 'results'],
  [/^inova[çc][ãa]o$/i, 'innovation'],
  [/^pensamento estrat[ée]gico$/i, 'strategic'],
  [/^adaptabilidade$/i, 'adaptability'],
  [/^compet[êe]ncias digitais$/i, 'digital'],
  [/^bem-estar/i, 'wellbeing'],
  [/^comunica[çc][ãa]o$/i, 'communication'],
  [/^orienta[çc][ãa]o para o cliente$/i, 'customer'],
  [/^orienta[çc][ãa]o para resultados$/i, 'resultsOrientation'],
  [/resolu[çc][ãa]o de problemas$/i, 'problemSolving'],
  [/^profissionalismo/i, 'professionalism'],
  [/^resili[êe]ncia$/i, 'resilience'],
  [/^trabalho em equipa$/i, 'teamwork'],
  [/^lideran[çc]a$/i, 'leadership'],
];

/** Visual efectivo do cartão (partilhado com o modal de detalhe). */
export function featuredVisual(featured: FeaturedKey) {
  // TESTE: todos os cartões usam a cor do cartão Adaptabilidade
  const base = THEMES.adaptability;
  const t = {
    ...THEMES[featured],
    background: base.background,
    footerFg: base.footerFg,
    arrowBg: base.arrowBg,
    arrowRing: base.arrowRing,
  };
  return { t, hueShift: TEST_HUE_SHIFT[featured], image: `/images/competencias/${featured}.webp` };
}

export const FEATURED_FADE_MASK = FADE_MASK;

export function featuredKeyForName(name: string): FeaturedKey | undefined {
  const n = name.trim();
  return NAME_KEYS.find(([re]) => re.test(n))?.[1];
}

interface FeaturedCompetencyCardProps {
  comp: Pick<Competency, 'id' | 'name' | 'status' | '_count'>;
  featured: FeaturedKey;
  /** ADMIN/RH: mostra a etiqueta de estado quando não está activa. */
  canManage?: boolean;
  onSelect: (id: number) => void;
}

export function FeaturedCompetencyCard({
  comp,
  featured,
  canManage = false,
  onSelect,
}: FeaturedCompetencyCardProps) {
  const { t, hueShift } = featuredVisual(featured);
  const courses = comp._count.courses;
  const loads = comp._count.positions;
  const stateLabel = !canManage
    ? null
    : comp.status === 'IN_REVIEW'
      ? 'Em revisão'
      : comp.status === 'INACTIVE'
        ? 'Arquivada'
        : null;

  return (
    <div
      onClick={() => onSelect(comp.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(comp.id);
        }
      }}
      style={{ background: t.background }}
      className={`relative flex min-h-[172px] cursor-pointer overflow-hidden rounded-[14px] border border-white/70 shadow-[0_4px_14px_rgba(21,47,89,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1877F2] focus-visible:ring-offset-2`}
    >
      {/* Conteúdo */}
      <div
        className="relative z-10 flex flex-1 flex-col py-4 pl-3 pr-4"
        style={{
          // limita o ratio: ilustrações muito largas (Adaptabilidade, Digitais)
          // empurravam o rodapé e quebravam "Cursos | Cargas" em várias linhas
          paddingRight: `calc(172px * ${Math.min(t.art.w / t.art.h, 1.05)} * 0.92)`,
        }}
      >
        <div className="flex items-start">
          <div className="min-w-0">
            <div
              className={`break-words font-display font-bold leading-tight text-[#0F1F3D] text-[17px]`}
            >
              {comp.name}
            </div>
            {stateLabel && (
              <span className="mt-1 inline-block rounded-control bg-[#0F1F3D]/10 px-2 py-0.5 font-body text-[11px] font-medium text-[#0F1F3D]">
                {stateLabel}
              </span>
            )}
            <p className="mt-1 font-body text-[12.5px] leading-snug text-[#374151]">
              {t.description}
            </p>
          </div>
        </div>
        <div
          className={`mt-auto flex flex-nowrap items-center gap-2 whitespace-nowrap pt-2.5 font-body text-[13px] border-t border-black/[0.06]`}
          style={{ marginTop: 'auto', color: '#1F2937' }}
        >
          <span className="flex items-center gap-1.5">
            <BookOpen
              size={16}
              strokeWidth={2}
              aria-hidden="true"
              style={{ color: t.footerFg }}
            />
            {courses} {courses === 1 ? 'Curso' : 'Cursos'}
          </span>
          <span aria-hidden="true" className="text-[#9CA3AF]">
            |
          </span>
          <span className="flex items-center gap-1.5">
            <Play
              size={15}
              strokeWidth={2}
              aria-hidden="true"
              style={{ color: t.footerFg }}
            />
            {loads} {loads === 1 ? 'Carga' : 'Cargas'}
          </span>
        </div>
      </div>

      {/* Ilustração + seta (a seta sobrepõe exactamente a da imagem) */}
      <div
        aria-hidden="true"
        className="absolute right-0 top-0 h-full"
        style={{
          aspectRatio: `${t.art.w} / ${t.art.h}`,
          borderLeft: t.divider ? '1px solid rgba(29,79,168,0.3)' : undefined,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/images/competencias/${featured}.webp`}
          alt=""
          draggable={false}
          className="h-full w-full select-none"
          style={{
            filter: hueShift ? `hue-rotate(${hueShift}deg)` : undefined,
            ...(t.vivid ? { WebkitMaskImage: FADE_MASK, maskImage: FADE_MASK } : {}),
          }}
        />
        <span
          className="absolute flex aspect-square -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-white"
          style={{
            left: `${t.art.cx}%`,
            top: `${t.art.cy}%`,
            width: `${t.art.d}%`,
            background: t.arrowBg,
            boxShadow: t.arrowRing ? 'inset 0 0 0 1.5px #fff' : undefined,
          }}
        >
          <ArrowRight size={20} strokeWidth={2.5} />
        </span>
      </div>
    </div>
  );
}
