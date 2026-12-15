// components/competencies/ModelBanner.tsx
// Faixa do modelo de competências (desenho de public/images/modelos.jpeg):
// caixa "Nível", código, pontuação e competência à esquerda; título do tipo,
// subtítulo, descrição, pílulas Comportamentos/Conhecimentos e Autonomia ao
// centro; ilustração do tipo à direita. A ilustração muda com o tipo do
// modelo (Liderança, Vendas…) mas a cor é sempre a dos cards da aba
// Competências (cardColors.ts), igual para todos os tipos.

import type { LucideIcon } from 'lucide-react';
import {
  Cloud,
  Coins,
  Cog,
  Code2,
  Crown,
  FolderOpen,
  Headset,
  Layers,
  Network,
  TrendingUp,
  Users,
} from 'lucide-react';
import { cardSolidColor } from './cardColors';
import { HIERARCHY_LEVEL_CFG } from './constants';
import type { CompetencyModel } from './types';

const TYPE_ART: Record<string, LucideIcon> = {
  liderança: Crown,
  vendas: TrendingUp,
  'recursos humanos': Users,
  técnico: Code2,
  operacional: Cog,
  administrativo: FolderOpen,
  'atendimento ao cliente': Headset,
  'tecnologias de informação': Cloud,
  finanças: Coins,
};

export function modelArt(type: string | null): LucideIcon {
  const key = (type ?? '').trim().toLowerCase();
  if (TYPE_ART[key]) return TYPE_ART[key];
  if (key.startsWith('transversal')) return Network;
  return Layers;
}

/** Título curto do tipo ("Transversal (todos…)" → "Transversal"). */
function typeTitle(type: string | null, fallback: string): string {
  const t = (type ?? '').trim();
  return t ? t.replace(/\s*\(.*\)\s*$/, '') : fallback;
}

const PILL =
  'inline-block rounded-full bg-white/90 px-3 py-0.5 font-body text-xs font-semibold';

export interface ModelBannerProps {
  model: Pick<
    CompetencyModel,
    | 'id'
    | 'name'
    | 'code'
    | 'description'
    | 'objective'
    | 'type'
    | 'positionFamily'
    | 'hierarchyLevel'
    | 'version'
    | 'department'
    | 'owner'
  >;
  /** Número de competências incluídas no modelo. */
  itemsCount: number;
  /** Nomes das competências (para a pílula Conhecimentos). */
  itemNames?: string[];
  /** Estado/botões extra no canto superior direito. */
  extra?: React.ReactNode;
  className?: string;
}

export function ModelBanner({
  model,
  itemsCount,
  itemNames = [],
  extra,
  className = '',
}: ModelBannerProps) {
  const Art = modelArt(model.type);
  const bg = cardSolidColor(model.id);
  const level = model.hierarchyLevel
    ? (HIERARCHY_LEVEL_CFG[model.hierarchyLevel]?.label ?? model.hierarchyLevel)
    : '—';
  const knowledge = itemNames.length
    ? itemNames.slice(0, 3).join(' · ') +
      (itemNames.length > 3 ? ` +${itemNames.length - 3}` : '')
    : (model.positionFamily ?? '—');

  return (
    <div
      className={`relative grid items-center gap-x-5 gap-y-3 overflow-hidden px-5 py-4 text-white md:grid-cols-[150px_1fr_170px] ${className}`}
      style={{ background: bg, color: '#fff' }}
    >
      {/* Ilustração do tipo, à direita, com esbatido para a esquerda. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 hidden w-[38%] items-center justify-end pr-8 md:flex"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.18) 100%)',
        }}
      >
        <Art size={110} strokeWidth={1.25} className="text-white/80" />
      </div>

      {/* Coluna esquerda */}
      <div className="relative z-10 space-y-2">
        <div className="rounded-lg bg-[#0F1F3D] px-3 py-2">
          <div className="font-body text-[10px] font-semibold uppercase tracking-wide">
            Nível
          </div>
          <div className="font-body text-sm font-bold">{level}</div>
        </div>
        <div>
          <div className="font-body text-[10px] uppercase tracking-wide opacity-80">
            Código
          </div>
          <div className="font-body text-sm font-bold">{model.code || '—'}</div>
        </div>
        <div>
          <div className="font-body text-[10px] uppercase tracking-wide opacity-80">
            Competências
          </div>
          <div className="font-body text-sm font-bold">{itemsCount}</div>
        </div>
        <div>
          <div className="font-body text-[10px] uppercase tracking-wide opacity-80">
            Versão
          </div>
          <div className="font-body text-sm font-bold">v{model.version}</div>
        </div>
      </div>

      {/* Centro */}
      <div className="relative z-10 min-w-0 md:pr-[30%]">
        <h2 className="break-words font-heading text-2xl font-bold leading-tight">
          {typeTitle(model.type, model.name)}
        </h2>
        <div className="font-body text-sm font-semibold">{model.name}</div>
        {model.description && (
          <p className="mt-1 line-clamp-2 font-body text-sm opacity-95">
            {model.description}
          </p>
        )}
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <span className={`${PILL} text-[#0F1F3D]`}>Objetivo</span>
            <p className="mt-1 line-clamp-2 font-body text-xs">
              {model.objective || '—'}
            </p>
          </div>
          <div className="min-w-0">
            <span className={`${PILL} text-[#0F1F3D]`}>Competências</span>
            <p className="mt-1 line-clamp-2 font-body text-xs">{knowledge}</p>
          </div>
        </div>
        <div className="mt-3">
          <div className="font-body text-[10px] uppercase tracking-wide opacity-80">
            Responsável
          </div>
          <div className="font-body text-xs">
            {model.owner?.fullName ?? model.department?.name ?? '—'}
          </div>
        </div>
      </div>

      {extra && <div className="absolute right-3 top-3 z-20">{extra}</div>}
    </div>
  );
}
