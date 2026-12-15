// components/competencies/ModelBanner.tsx
// Ficha do detalhe do modelo de competências: mesmo desenho da ficha do
// nível de proficiência (LevelDetailModal), com as cores e a ilustração de
// public/images/modelos.jpeg: um desenho por tipo (Liderança, Vendas…) com
// as suas cores e a ilustração recortada da imagem de referência
// (public/images/competencies-models/<tipo>.png). Só é usado no detalhe.

import { featuredVisual } from './FeaturedCompetencyCard';
import { HIERARCHY_LEVEL_CFG, STATUS_CFG } from './constants';
import type { CompetencyModel } from './types';

// Cor única para todos os tipos: a do card da competência (featuredVisual).
// A ilustração de cada tipo é a de modelos.jpeg, com rotação de matiz para
// ficar na cor do card.
interface TypeTheme {
  art: string;
  hueShift: number;
}

const HUES: Record<string, number> = {
  lideranca: 4,
  vendas: 68,
  rh: 34,
  tecnico: -32,
  operacional: -176,
  administrativo: 124,
  atendimento: -42,
  ti: 56,
  financas: 136,
  transversal: 1,
};

const SHARED = featuredVisual('strategic').t;

export function modelTheme(type: string | null): TypeTheme {
  const art = themeKey(type);
  return { art, hueShift: HUES[art] ?? 0 };
}

function themeKey(type: string | null): string {
  const t = (type ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (t.startsWith('lideranca')) return 'lideranca';
  if (t.startsWith('vendas')) return 'vendas';
  if (t.startsWith('recursos humanos')) return 'rh';
  if (t.startsWith('tecnico')) return 'tecnico';
  if (t.startsWith('operacional')) return 'operacional';
  if (t.startsWith('administrativo')) return 'administrativo';
  if (t.startsWith('atendimento')) return 'atendimento';
  if (t.startsWith('tecnologias')) return 'ti';
  if (t.startsWith('financas')) return 'financas';
  return 'transversal';
}

const NAVY = '#0F1F3D';
const ART_MASK = 'linear-gradient(90deg, transparent 0%, #000 38%)';
const LABEL =
  'font-body text-[11px] font-semibold uppercase tracking-wide text-[#0F1F3D]/60';
const PILL =
  'rounded-full px-3 py-0.5 font-body text-xs font-medium text-white';

export function modelBackground(): string {
  return SHARED.background;
}

export interface ModelBannerProps {
  model: Pick<
    CompetencyModel,
    | 'name'
    | 'code'
    | 'description'
    | 'objective'
    | 'type'
    | 'positionFamily'
    | 'hierarchyLevel'
    | 'version'
    | 'status'
    | 'effectiveDate'
    | 'endDate'
    | 'department'
    | 'owner'
  >;
  itemNames: string[];
}

export function ModelBanner({ model, itemNames }: ModelBannerProps) {
  const theme = modelTheme(model.type);
  const title = (model.type ?? '').replace(/\s*\(.*\)\s*$/, '') || model.name;
  const level = model.hierarchyLevel
    ? (HIERARCHY_LEVEL_CFG[model.hierarchyLevel]?.label ?? model.hierarchyLevel)
    : '—';
  const validity =
    model.effectiveDate || model.endDate
      ? `${model.effectiveDate?.slice(0, 10) ?? '—'} a ${model.endDate?.slice(0, 10) ?? '—'}`
      : '—';

  const sections: Array<{ label: string; text: string }> = [
    { label: 'Objetivo', text: model.objective || '—' },
    { label: 'Departamento', text: model.department?.name ?? '—' },
    {
      label: 'Cargo / família profissional',
      text: model.positionFamily || '—',
    },
    { label: 'Responsável pelo modelo', text: model.owner?.fullName ?? '—' },
    { label: 'Vigência', text: validity },
    { label: 'Versão', text: `v${model.version}` },
  ];

  return (
    <div className="relative grid md:grid-cols-[210px_1fr]">
      <aside className="space-y-3 px-5 pb-2 pt-14 md:py-10 md:pr-3">
        <div
          className="rounded-2xl px-4 py-3 text-white shadow-[0_6px_16px_rgba(15,42,92,0.28)]"
          style={{ background: SHARED.arrowBg }}
        >
          <div className="font-body text-[11px] font-semibold uppercase tracking-wide text-white">
            Nível hierárquico
          </div>
          <div className="mt-1 font-body text-sm font-semibold">{level}</div>
        </div>
        <div className="px-4 py-2">
          <div className={LABEL}>Código</div>
          <div className="mt-1 break-words font-body text-sm font-semibold text-[#0F1F3D]">
            {model.code ?? '—'}
          </div>
        </div>
        <div className="px-4 py-2">
          <div className={LABEL}>Competências</div>
          <div className="mt-1 font-body text-sm font-semibold text-[#0F1F3D]">
            {itemNames.length}
          </div>
        </div>
        <div className="px-4 py-2">
          <div className={LABEL}>Tipo</div>
          <div className="mt-1 break-words font-body text-sm font-semibold text-[#0F1F3D]">
            {model.type ?? '—'}
          </div>
        </div>
      </aside>

      <div className="relative flex min-w-0 flex-col px-5 pb-6 md:px-8 md:pt-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/images/competencies-models/${theme.art}.png`}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="pointer-events-none absolute right-0 top-0 hidden h-[250px] select-none md:block"
          style={{
            filter: theme.hueShift
              ? `hue-rotate(${theme.hueShift}deg)`
              : undefined,
            WebkitMaskImage: ART_MASK,
            maskImage: ART_MASK,
          }}
        />

        <div className="relative z-10 md:min-h-[210px] md:max-w-[55%]">
          <h2 className="break-words font-display text-[28px] font-extrabold leading-tight text-[#0F1F3D] md:text-[34px]">
            {title}
          </h2>
          <p className="mt-1 font-body text-[15px] text-[#1F2937]">
            {model.name}
          </p>
          {model.description && (
            <p className="mt-2 whitespace-pre-wrap break-words font-body text-sm leading-snug text-[#374151]">
              {model.description}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className={PILL} style={{ background: SHARED.arrowBg }}>
              {STATUS_CFG[model.status]?.label ?? model.status}
            </span>
            {model.type && (
              <span className={PILL} style={{ background: SHARED.arrowBg }}>
                {title}
              </span>
            )}
          </div>
        </div>

        <div className="relative z-10 mt-6 grid gap-5 border-t border-[#0F1F3D]/10 pt-5 md:grid-cols-3 md:gap-y-6">
          {sections.map((sec, i) => (
            <div
              key={sec.label}
              className={`min-w-0 ${i % 3 === 0 ? '' : 'md:border-l md:border-[#0F1F3D]/10 md:pl-4'} ${i % 3 === 2 ? '' : 'md:pr-4'}`}
            >
              <div className={LABEL}>{sec.label}</div>
              <div className="mt-1 whitespace-pre-wrap break-words font-body text-sm text-[#374151]">
                {sec.text}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
