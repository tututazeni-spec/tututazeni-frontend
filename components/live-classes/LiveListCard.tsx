// components/live-classes/LiveListCard.tsx
// Cartão das abas "Aulas" e "Sessões" do módulo Aulas ao vivo — desenho de
// public/images/card para cursos criados.jpeg: imagem no topo que esbate para
// o azul-marinho, selo de estado e botão ⋮ redondos, filas de informação com
// ícone, título com barra azul e botão redondo com seta. Só o desenho: cada
// vista passa os seus dados, selos, menu de ações e botões.

'use client';

import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import { useId, useState, type ReactNode } from 'react';
import { ChevronRight, CircleAlert, User, type LucideIcon } from 'lucide-react';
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

/** Informação em linha: rótulo à esquerda, valor à direita. */
export interface LiveCardField {
  label: string;
  value: string;
  /** Detalhe secundário por baixo do valor. */
  hint?: string;
  /** Número principal: mostrado em grande, no topo. */
  highlight?: boolean;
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
  /** Pessoa em destaque (formador); omitida onde não se aplica. */
  person?: string;
  /** Pílulas ao lado da pessoa (ex.: tipo, modalidade). */
  chips?: string[];
  /** Linha com ícone por baixo do filete (ex.: data e hora). */
  headline?: LiveCardLine | null;
  stats?: LiveCardStat[];
  lines?: LiveCardLine[];
  /** Destaques + linhas alinhadas; substitui a lista de `stats`/`lines`. */
  fields?: LiveCardField[];
  /** Botões no rodapé do cartão. */
  footer?: ReactNode;
  /** Menu de ações — fica sobre a imagem. */
  menu?: ReactNode;
  onSelect?: () => void;
  /** Mostra todo o texto em várias linhas, sem cortar com reticências. */
  fullText?: boolean;
  /** Esconde as informações até se clicar em "ver mais", por baixo do título. */
  collapsible?: boolean;
  /** Com `collapsible`, o subtítulo também só aparece em "ver mais". */
  collapseSubtitle?: boolean;
  /** Cor própria do cartão (topo → base); por omissão, azul-marinho. */
  colors?: [string, string];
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
  stats = [],
  lines = [],
  fields,
  footer,
  menu,
  onSelect,
  fullText = false,
  collapsible = false,
  collapseSubtitle = false,
  colors,
}: LiveListCardProps) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const showDetails = !collapsible || expanded;
  const interactive = Boolean(onSelect) && !menu;
  const items: { icon: LucideIcon; text: string }[] = [
    ...(headline ? [headline] : []),
    ...stats.map((s) => ({ icon: s.icon, text: `${s.label}: ${s.value}` })),
    ...(person ? [{ icon: User, text: person }] : []),
    ...lines,
  ];
  return (
    <div
      data-testid="live-card"
      style={colors ? { backgroundColor: colors[1] } : undefined}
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
      className={`relative flex h-full ${collapsible ? '' : 'min-h-[26rem]'} flex-col overflow-hidden rounded-[22px] bg-[#071433] text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6EFD]/50 ${onSelect ? 'cursor-pointer' : ''}`}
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
          style={
            colors
              ? {
                  backgroundImage: `linear-gradient(to bottom, transparent, ${colors[0]}4D, ${colors[0]})`,
                }
              : undefined
          }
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
            <span className={fullText ? '' : 'line-clamp-1'}>{stateLabel}</span>
          </span>
          {menu && (
            <span className="inline-flex items-center rounded-full bg-[#0F1F3D] shadow-md">
              {menu}
            </span>
          )}
        </div>
      </div>

      <div
        className="relative -mt-6 flex flex-1 flex-col bg-gradient-to-b from-[#071433] to-[#0B2352] px-5 pb-5 pt-2"
        style={
          colors
            ? {
                backgroundImage: `linear-gradient(to bottom, ${colors[0]}, ${colors[1]})`,
              }
            : undefined
        }
      >
        {fields && (
          <div id={detailsId} hidden={!showDetails} className="font-body">
            {/* Números principais, centrados e separados por um filete */}
            <dl className="flex divide-x divide-white/15 border-b border-white/15 pb-4">
              {fields
                .filter((f) => f.highlight)
                .map((f) => (
                  <div
                    key={f.label}
                    className="flex min-w-0 flex-1 flex-col items-center px-2 text-center"
                  >
                    <dt className="text-xs uppercase tracking-wide text-white/60">
                      {f.label}
                    </dt>
                    <dd className="mt-1 break-words text-2xl font-bold leading-tight">
                      {f.value}
                    </dd>
                    {f.hint && (
                      <dd className="mt-1.5 rounded-full bg-[#1D63F0] px-2.5 py-0.5 text-xs font-semibold">
                        {f.hint}
                      </dd>
                    )}
                  </div>
                ))}
            </dl>
            <dl className="divide-y divide-white/10 text-sm">
              {fields
                .filter((f) => !f.highlight)
                .map((f) => (
                  <div
                    key={f.label}
                    className="flex items-start justify-between gap-4 py-2.5"
                  >
                    <dt className="shrink-0 text-white/65">{f.label}</dt>
                    <dd className="min-w-0 break-words text-right font-semibold">
                      {f.value}
                      {f.hint && (
                        <span className="block text-xs font-normal text-white/60">
                          {f.hint}
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
            </dl>
          </div>
        )}

        {/* Informações com ícone, duas por fila */}
        <ul
          id={fields ? undefined : detailsId}
          hidden={!showDetails || Boolean(fields)}
          className={`grid-cols-1 gap-x-4 gap-y-3 font-body text-sm sm:grid-cols-2 ${showDetails && !fields ? 'grid' : ''}`}
        >
          {items.map((it, i) => (
            <li key={i} className="flex min-w-0 items-center gap-2.5">
              <it.icon size={20} strokeWidth={1.5} className="shrink-0" />
              <span
                className={`min-w-0 break-words ${fullText ? '' : 'line-clamp-1'}`}
              >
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
            className={`h-14 w-1 shrink-0 rounded-full ${colors ? 'bg-white/70' : 'bg-[#3B82F6]'}`}
          />
          <div className="min-w-0 flex-1">
            <h3 className="break-words font-body text-xl font-bold leading-tight">
              {title}
            </h3>
            {subtitle && (showDetails || !collapseSubtitle) && (
              <p
                className={`mt-1 break-words font-body text-sm text-white/70 ${fullText ? '' : 'line-clamp-2'}`}
              >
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

        {collapsible && (
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={detailsId}
            onClick={(ev) => {
              ev.stopPropagation();
              setExpanded((v) => !v);
            }}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-white/10 px-4 py-2 font-body text-sm font-semibold hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <CircleAlert
              size={20}
              strokeWidth={2}
              aria-hidden="true"
              className="shrink-0 animate-bounce motion-reduce:animate-none"
            />
            {expanded
              ? 'Clique para ocultar as informações'
              : 'Clique para ver mais informações'}
          </button>
        )}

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
