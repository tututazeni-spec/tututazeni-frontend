// components/competencies/ModelBanner.tsx
// Cabeçalho do detalhe do modelo de competências, fiel ao desenho de
// public/images/modelos.jpeg: um desenho por tipo (Liderança, Vendas…) com
// as suas cores e a ilustração recortada da imagem de referência
// (public/images/competencies-models/<tipo>.png). Só é usado no detalhe.

import type { ReactNode } from 'react';
import { HIERARCHY_LEVEL_CFG } from './constants';
import type { CompetencyModel } from './types';

interface TypeTheme {
  art: string;
  /** Fundo do cartão (esquerda → centro). */
  from: string;
  to: string;
  /** Caixa "Nível". */
  box: string;
}

const THEMES: Record<string, TypeTheme> = {
  lideranca: {
    art: 'lideranca',
    from: '#E6F2FE',
    to: '#CFE3FD',
    box: '#002262',
  },
  vendas: { art: 'vendas', from: '#E1FAE4', to: '#CDF3D3', box: '#06441F' },
  rh: { art: 'rh', from: '#D7FAF4', to: '#BFF1EA', box: '#02424B' },
  tecnico: { art: 'tecnico', from: '#DFE0FE', to: '#D3CBFB', box: '#202380' },
  operacional: {
    art: 'operacional',
    from: '#FEE6B6',
    to: '#FDD9A0',
    box: '#1A2A39',
  },
  administrativo: {
    art: 'administrativo',
    from: '#C2F4F5',
    to: '#A9ECEB',
    box: '#00385B',
  },
  atendimento: {
    art: 'atendimento',
    from: '#E5E2FF',
    to: '#D5CEFC',
    box: '#141C6F',
  },
  ti: { art: 'ti', from: '#DEFAD4', to: '#C7F0C5', box: '#083E31' },
  financas: { art: 'financas', from: '#E8FCD7', to: '#D2F5BE', box: '#1E6428' },
  transversal: {
    art: 'transversal',
    from: '#D9EBFF',
    to: '#C4DDFB',
    box: '#012B7F',
  },
};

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
const PILL_BG = '#0B3394';
const ART_MASK = 'linear-gradient(90deg, transparent 0%, #000 42%)';

function Label({ children }: { children: ReactNode }) {
  return (
    <div
      className="font-body text-[11px] uppercase tracking-wide"
      style={{ color: NAVY, opacity: 0.75 }}
    >
      {children}
    </div>
  );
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
    | 'department'
    | 'owner'
  >;
  itemsCount: number;
  itemNames: string[];
  className?: string;
}

export function ModelBanner({
  model,
  itemsCount,
  itemNames,
  className = '',
}: ModelBannerProps) {
  const theme = THEMES[themeKey(model.type)];
  const title = (model.type ?? '').replace(/\s*\(.*\)\s*$/, '') || model.name;
  const level = model.hierarchyLevel
    ? (HIERARCHY_LEVEL_CFG[model.hierarchyLevel]?.label ?? model.hierarchyLevel)
    : '—';
  const knowledge = itemNames.length
    ? itemNames.slice(0, 3).join(' · ') +
      (itemNames.length > 3 ? ` +${itemNames.length - 3}` : '')
    : (model.positionFamily ?? '—');
  const pill =
    'inline-block rounded-full px-3 py-0.5 font-body text-xs font-semibold text-white';

  return (
    <div
      className={`relative grid gap-x-5 gap-y-3 overflow-hidden px-6 py-5 md:grid-cols-[150px_1fr] ${className}`}
      style={{
        background: `linear-gradient(90deg, ${theme.from} 0%, ${theme.to} 100%)`,
        color: NAVY,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/images/competencies-models/${theme.art}.png`}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute bottom-0 right-0 top-0 hidden h-full select-none object-cover object-left md:block"
        style={{
          width: '34%',
          WebkitMaskImage: ART_MASK,
          maskImage: ART_MASK,
        }}
      />

      <div className="relative space-y-2">
        <div
          className="rounded-lg px-3 py-2 text-white"
          style={{ background: theme.box }}
        >
          <div className="font-body text-[11px] font-semibold uppercase tracking-wide">
            Nível
          </div>
          <div className="font-body text-sm font-bold">{level}</div>
        </div>
        <div>
          <Label>Código</Label>
          <div className="font-body text-base font-bold">
            {model.code || '—'}
          </div>
        </div>
        <div>
          <Label>Competências</Label>
          <div className="font-body text-base font-bold">{itemsCount}</div>
        </div>
        <div>
          <Label>Departamento</Label>
          <div className="font-body text-sm font-bold">
            {model.department?.name ?? '—'}
          </div>
        </div>
      </div>

      <div className="relative min-w-0 md:pr-[32%]">
        <h2 className="break-words font-heading text-3xl font-bold leading-tight">
          {title}
        </h2>
        <div className="font-body text-sm font-semibold">{model.name}</div>
        {model.description && (
          <p className="mt-1 font-body text-sm">{model.description}</p>
        )}
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <span className={pill} style={{ background: PILL_BG }}>
              Objetivo
            </span>
            <p className="mt-1 font-body text-xs">{model.objective || '—'}</p>
          </div>
          <div className="min-w-0">
            <span className={pill} style={{ background: PILL_BG }}>
              Competências
            </span>
            <p className="mt-1 font-body text-xs">{knowledge}</p>
          </div>
        </div>
        <div className="mt-3">
          <Label>Responsável</Label>
          <div className="font-body text-xs">
            {model.owner?.fullName ?? '—'}
          </div>
        </div>
      </div>
    </div>
  );
}
