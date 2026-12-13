// components/trainings/TrainerCard.tsx
// Card de formador no desenho do cartão de curso (CourseListCard): painel
// azul-marinho à esquerda, fotografia recortada à direita por uma diagonal
// luminosa, selo com ponto, nome, especialidade, linhas de informação e botão.
// Mesmo tamanho e orientação do cartão de curso (usar na grelha lg:grid-cols-2).
// Partilhado pelo separador Formadores e pela aba Formadores da formação.

'use client';

import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import type { KeyboardEvent, ReactNode } from 'react';
import { ChevronRight, GraduationCap, type LucideIcon } from 'lucide-react';

export interface TrainerCardInfo {
  icon: LucideIcon;
  text: string;
}

export interface TrainerCardProps {
  name: string;
  photoUrl?: string | null;
  /** Texto do selo (por omissão "Formador"). */
  badge?: string;
  /** Linha de destaque sob o nome (especialidades, entidade…). */
  subtitle?: string;
  info?: TrainerCardInfo[];
  /** Se definido, o card é clicável e mostra o botão "Conheça o formador". */
  onOpen?: () => void;
  /** Botões de acção (editar/eliminar), canto superior direito. */
  actions?: ReactNode;
  inactive?: boolean;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}

export function TrainerCard(props: ComponentProps<typeof TrainerCardBody>) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <TrainerCardBody {...props} />
    </Lift>
  );
}

function TrainerCardBody({
  name,
  photoUrl,
  badge = 'Formador',
  subtitle,
  info = [],
  onOpen,
  actions,
  inactive,
}: TrainerCardProps) {
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!onOpen || e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpen();
    }
  };
  return (
    <div
      role={onOpen ? 'button' : undefined}
      tabIndex={onOpen ? 0 : undefined}
      onClick={onOpen}
      onKeyDown={onKey}
      className={`relative h-full min-h-[300px] overflow-hidden rounded-[22px] bg-[#071433] text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6EFD]/50 ${
        onOpen ? 'cursor-pointer' : ''
      } ${inactive ? 'opacity-80' : ''}`}
    >
      {/* Fundo: fotografia à direita, separada do painel por uma diagonal luminosa */}
      <div className="absolute inset-y-0 right-0 w-[calc(36%+2cm)] overflow-hidden bg-white/10">
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt={name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-top"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#1B3566] text-5xl font-bold text-white/80">
            {initials(name)}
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

      {actions && (
        <div
          className="absolute right-3 top-3 z-20 flex items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {actions}
        </div>
      )}

      <div className="relative flex h-full w-[calc(70%-2cm)] flex-col py-5 pl-5">
        <span className="flex items-center gap-1.5 font-body text-xs font-bold uppercase tracking-wide text-white">
          <GraduationCap
            size={14}
            strokeWidth={1.75}
            aria-hidden
            className="shrink-0"
          />
          <span className="line-clamp-1">{badge}</span>
        </span>

        <h3 className="mt-1.5 min-h-[3.1rem] break-normal pr-3 font-body text-xl font-extrabold leading-tight [hyphens:none] [overflow-wrap:normal] [word-break:normal] [text-wrap:pretty]">
          {name}
        </h3>

        <p className="mt-2 line-clamp-2 min-h-[2.5rem] break-normal pr-3 font-body text-sm text-white [hyphens:none] [overflow-wrap:normal] [text-wrap:pretty]">
          {subtitle}
        </p>

        <div className="mt-3 h-px bg-[#2F7BF5]/80" />

        <ul className="mt-3 space-y-1.5 pr-3 font-body text-sm text-white">
          {info.map((i) => (
            <li key={i.text} className="flex items-center gap-2">
              <i.icon
                size={15}
                strokeWidth={1.75}
                className="shrink-0 text-white"
              />
              <span className="line-clamp-1 min-w-0 break-words">{i.text}</span>
            </li>
          ))}
        </ul>

        <div className="mt-auto flex min-h-[3rem] items-center gap-2 pr-3 pt-4">
          {onOpen && (
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/80 px-4 py-1.5 font-body text-sm font-semibold">
              Conheça o formador
              <ChevronRight size={16} strokeWidth={2} aria-hidden />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
