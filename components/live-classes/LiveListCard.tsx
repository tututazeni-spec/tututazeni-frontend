// components/live-classes/LiveListCard.tsx
// Cartão das abas "Aulas" e "Sessões" do módulo Aulas ao vivo — desenho de
// public/images/card para cursos criados.jpeg: imagem no topo que esbate para
// o azul-marinho, selo de estado e botão ⋮ redondos, filas de informação com
// ícone, título com barra azul e botão redondo com seta. Só o desenho: cada
// vista passa os seus dados, selos, menu de ações e botões.

'use client';

import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import type { ReactNode } from 'react';
import { ChevronRight, User, type LucideIcon } from 'lucide-react';
import { CourseThumbnail } from '@/components/courses/CourseThumbnail';

export interface LiveCardStat {
  icon: LucideIcon;
  label: string;
  value: string;
}

export interface LiveCardLine {
  icon: LucideIcon;
  text: string;
}

interface LiveListCardProps {
  /** Texto do estado (canto superior esquerdo, com ponto colorido). */
  stateLabel: string;
  stateColor?: string;
  /** Selo extra junto ao estado (ex.: "Ao vivo", "Gravação"). */
  stateExtra?: ReactNode;
  title: string;
  /** Linha por baixo do título (ex.: curso, tipo de aula). */
  subtitle?: string | null;
  thumbnailUrl?: string | null;
  imageAlt: string;
  /** Pessoa em destaque (formador). */
  person: string;
  /** Pílulas ao lado da pessoa (ex.: tipo, modalidade). */
  chips?: string[];
  /** Linha com ícone por baixo do filete (ex.: data e hora). */
  headline?: LiveCardLine | null;
  stats: LiveCardStat[];
  lines: LiveCardLine[];
  /** Botões no rodapé do cartão. */
  footer?: ReactNode;
  /** Menu de ações — fica sobre a imagem. */
  menu?: ReactNode;
  onSelect?: () => void;
}

export function LiveListCard(props: ComponentProps<typeof LiveListCardBody>) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <LiveListCardBody {...props} />
    </Lift>
  );
}

function LiveListCardBody({
  stateLabel,
  stateColor = '#34D399',
  stateExtra,
  title,
  subtitle,
  thumbnailUrl,
  imageAlt,
  person,
  chips = [],
  headline,
  stats,
  lines,
  footer,
  menu,
  onSelect,
}: LiveListCardProps) {
  const interactive = Boolean(onSelect) && !menu;
  const items: { icon: LucideIcon; text: string }[] = [
    ...(headline ? [headline] : []),
    ...stats.map((s) => ({ icon: s.icon, text: `${s.label}: ${s.value}` })),
    { icon: User, text: person },
    ...lines,
  ];
  return (
    <div
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={onSelect}
      onKeyDown={(ev) => {
        if (!onSelect || ev.target !== ev.currentTarget) return;
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          onSelect();
        }
      }}
      className={`relative flex h-full min-h-[26rem] flex-col overflow-hidden rounded-[22px] bg-[#071433] text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6EFD]/50 ${onSelect ? 'cursor-pointer' : ''}`}
    >
      {/* Imagem no topo, a esbater para o azul-marinho */}
      <div className="relative h-48 shrink-0 overflow-hidden bg-white/10">
        <CourseThumbnail
          src={thumbnailUrl ?? null}
          alt={imageAlt}
          className="object-cover object-center"
          fallbackClassName="text-white"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0A1B3F]/30 to-[#071433]"
        />
        <div
          role="presentation"
          className="absolute right-3 top-3 z-10 flex items-center gap-2"
          onClick={(ev) => ev.stopPropagation()}
          onKeyDown={(ev) => ev.stopPropagation()}
        >
          {stateExtra}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#1E3A8A] to-[#0F1F3D] px-3 py-1.5 font-body text-xs font-semibold shadow-md">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: stateColor }}
            />
            <span className="line-clamp-1">{stateLabel}</span>
          </span>
          {menu && (
            <span className="inline-flex items-center rounded-full bg-[#0F1F3D] shadow-md">
              {menu}
            </span>
          )}
        </div>
      </div>

      <div className="relative -mt-6 flex flex-1 flex-col bg-gradient-to-b from-[#071433] to-[#0B2352] px-5 pb-5 pt-2">
        {/* Informações com ícone, duas por fila */}
        <ul className="grid grid-cols-1 gap-x-4 gap-y-3 font-body text-sm sm:grid-cols-2">
          {items.map((it, i) => (
            <li key={i} className="flex min-w-0 items-center gap-2.5">
              <it.icon size={20} strokeWidth={1.5} className="shrink-0" />
              <span className="line-clamp-1 min-w-0 break-words">
                {it.text}
              </span>
            </li>
          ))}
        </ul>
        {chips.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {chips.map((c) => (
              <span
                key={c}
                className="rounded-full bg-white/10 px-2.5 py-0.5 font-body text-xs font-semibold"
              >
                {c}
              </span>
            ))}
          </div>
        )}

        {/* Título com barra azul e botão redondo */}
        <div className="mt-5 flex items-center gap-3">
          <span
            aria-hidden="true"
            className="h-14 w-1 shrink-0 rounded-full bg-[#3B82F6]"
          />
          <div className="min-w-0 flex-1">
            <h3 className="break-words font-body text-xl font-bold leading-tight">
              {title}
            </h3>
            {subtitle && (
              <p className="mt-1 line-clamp-2 font-body text-sm text-white/70">
                {subtitle}
              </p>
            )}
          </div>
          {onSelect && (
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1D63F0]"
            >
              <ChevronRight size={22} strokeWidth={2} />
            </span>
          )}
        </div>

        {footer && (
          <div
            role="presentation"
            className="mt-auto flex flex-wrap items-center gap-2 pt-4"
            onClick={(ev) => ev.stopPropagation()}
            onKeyDown={(ev) => ev.stopPropagation()}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/** Botão principal do rodapé (branco) e secundário (translúcido). */
export const LIVE_BTN_PRIMARY =
  'inline-flex items-center justify-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0F1F3D] hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';
export const LIVE_BTN_SECONDARY =
  'inline-flex items-center justify-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';
