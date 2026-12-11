// components/avatar-training/CourseStyleCard.tsx
// Casca do cartão no desenho do cartão de curso (CourseListCard): painel
// azul-marinho à esquerda, imagem à direita separada por uma diagonal luminosa,
// estado com ponto, título, descrição, indicadores e rodapé com botões.
// Usada pelas formações com avatar, Sala de Formação Virtual e Simulações.

'use client';

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { BarFill } from '@/components/ui/BarFill';
import { Lift } from '@/components/ui/Lift';

export interface CourseStyleStat {
  icon: LucideIcon;
  label: string;
  value: string;
}

export interface CourseStyleCardProps {
  statusLabel: string;
  statusColor: string;
  title: string;
  description?: string | null;
  imageUrl?: string | null;
  imageAlt?: string;
  /** Classe do alinhamento da imagem (por omissão `object-top`). */
  imagePosition?: string;
  fallback: ReactNode;
  /** Linha logo abaixo da descrição (avatar, dificuldade, etiquetas…). */
  meta?: ReactNode;
  stats?: CourseStyleStat[];
  progress?: { value: number; label: string };
  /** Linhas de texto simples (2 colunas) por baixo dos indicadores. */
  lines?: string[];
  footer?: ReactNode;
  onSelect?: () => void;
}

export function CourseStyleCard(props: CourseStyleCardProps) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <CourseStyleCardBody {...props} />
    </Lift>
  );
}

function CourseStyleCardBody({
  statusLabel,
  statusColor,
  title,
  description,
  imageUrl,
  imageAlt,
  imagePosition = 'object-top',
  fallback,
  meta,
  stats = [],
  progress,
  lines = [],
  footer,
  onSelect,
}: CourseStyleCardProps) {
  const pct = progress
    ? Math.max(0, Math.min(100, Math.round(progress.value)))
    : 0;
  return (
    <div
      role={onSelect ? 'button' : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onClick={onSelect}
      onKeyDown={(ev) => {
        if (!onSelect || ev.target !== ev.currentTarget) return;
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          onSelect();
        }
      }}
      className={`relative h-full min-h-[360px] overflow-hidden rounded-[22px] bg-[#071433] text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6EFD]/50 ${
        onSelect ? 'cursor-pointer' : ''
      }`}
    >
      <div className="absolute inset-y-0 right-0 w-[calc(36%+2cm)] overflow-hidden bg-white/10">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            loading="lazy"
            decoding="async"
            src={imageUrl}
            alt={imageAlt ?? title}
            className={`h-full w-full object-cover ${imagePosition}`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-white/60">
            {fallback}
          </div>
        )}
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#3B82F6]"
        style={{
          clipPath:
            'polygon(0 0, calc(82% - 2cm) 0, calc(70% - 2cm) 100%, 0 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-[#0A1B3F] via-[#0B2352] to-[#071433]"
        style={{
          clipPath:
            'polygon(0 0, calc(81.4% - 2cm) 0, calc(69.4% - 2cm) 100%, 0 100%)',
        }}
      />

      <div className="relative flex h-full w-[calc(70%-2cm)] flex-col py-5 pl-5">
        <span className="flex items-center gap-1.5 font-body text-xs font-bold uppercase tracking-wide text-white">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: statusColor }}
          />
          <span className="line-clamp-1">{statusLabel}</span>
        </span>
        <h3 className="mt-1.5 min-h-[3.1rem] break-normal pr-3 font-body text-xl font-extrabold leading-tight [hyphens:none] [overflow-wrap:normal] [word-break:normal] [text-wrap:pretty]">
          {title}
        </h3>
        <p className="mt-2 line-clamp-2 min-h-[2.5rem] break-normal pr-3 font-body text-sm text-white [hyphens:none] [overflow-wrap:normal] [text-wrap:pretty]">
          {description}
        </p>

        <div className="mt-3 flex min-h-[1.75rem] flex-wrap items-center gap-x-3 gap-y-1.5 font-body text-sm text-white">
          {meta}
        </div>

        <div className="mt-3 h-px bg-[#2F7BF5]/80" />

        {progress && (
          <div className="mt-3 pr-3 font-body">
            <div className="flex items-baseline justify-between text-xs text-white">
              <span>{progress.label}</span>
              <span className="text-base font-extrabold">{pct}%</span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15"
            >
              <BarFill
                className="h-full rounded-full bg-gradient-to-r from-[#3B82F6] to-[#60A5FA]"
                percent={pct}
              />
            </div>
          </div>
        )}

        <dl className="mt-3 flex flex-nowrap gap-2 pr-3 font-body">
          {stats.map((s) => (
            <div
              key={s.label}
              className="shrink-0 whitespace-nowrap rounded-[12px] bg-white/[0.07] px-3 py-2"
            >
              <dt className="flex items-center gap-1.5 whitespace-nowrap text-[11px] text-white">
                <s.icon size={12} strokeWidth={1.75} className="shrink-0" />
                {s.label}
              </dt>
              <dd className="mt-0.5 whitespace-nowrap text-sm font-bold">
                {s.value}
              </dd>
            </div>
          ))}
        </dl>

        {lines.length > 0 && (
          <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 pr-3 font-body text-sm text-white">
            {lines.map((l) => (
              <li key={l} className="line-clamp-1">
                {l}
              </li>
            ))}
          </ul>
        )}

        <div
          className="mt-auto flex min-h-[3rem] flex-wrap items-center gap-2 pr-3 pt-4"
          onClick={(ev) => ev.stopPropagation()}
          onKeyDown={(ev) => ev.stopPropagation()}
        >
          {footer}
        </div>
      </div>
    </div>
  );
}
