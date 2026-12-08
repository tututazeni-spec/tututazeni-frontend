// components/trainings/TrainerCard.tsx
// Card de formador (design formador3.jpeg): fotografia à esquerda recortada
// por uma curva verde, painel azul-marinho à direita com selo "Formador",
// nome, especialidade, duas linhas de informação e botão "Conheça o formador".
// Partilhado pelo separador Formadores e pela aba Formadores da formação.

'use client';

import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import type { KeyboardEvent, ReactNode } from 'react';
import { ChevronRight, GraduationCap, type LucideIcon } from 'lucide-react';

const GREEN = '#16A34A';

export interface TrainerCardInfo {
  icon: LucideIcon;
  text: string;
}

export interface TrainerCardProps {
  name: string;
  photoUrl?: string | null;
  /** Texto do selo verde (por omissão "Formador"). */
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
    if (onOpen && e.target === e.currentTarget && e.key === 'Enter') onOpen();
  };
  return (
    <div
      role={onOpen ? 'button' : undefined}
      tabIndex={onOpen ? 0 : undefined}
      onClick={onOpen}
      onKeyDown={onKey}
      className={`relative flex min-h-[260px] overflow-hidden rounded-2xl bg-[#0F1F3D] text-white shadow-sm ${
        onOpen ? 'cursor-pointer transition-shadow hover:shadow-lg' : ''
      } ${inactive ? 'opacity-80' : ''}`}
    >
      {/* Fotografia + curva verde */}
      <div className="relative w-[42%] shrink-0">
        <div
          aria-hidden
          className="absolute inset-y-0 left-0 w-[108%]"
          style={{
            background: GREEN,
            clipPath: 'ellipse(100% 120% at 0% 0%)',
          }}
        />
        <div
          className="absolute inset-y-0 left-0 w-[104%] bg-slate-200"
          style={{ clipPath: 'ellipse(100% 120% at 0% 0%)' }}
        >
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
            <div className="flex h-full w-full items-center justify-center bg-[#1B3566] text-4xl font-bold text-white/80">
              {initials(name)}
            </div>
          )}
        </div>
      </div>

      {/* Painel de informação */}
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 py-5 pl-10 pr-5">
        <span
          className="inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold text-white"
          style={{ background: GREEN }}
        >
          <GraduationCap size={16} strokeWidth={1.75} aria-hidden />
          {badge}
        </span>
        <h3 className="truncate text-2xl font-extrabold leading-tight">
          {name}
        </h3>
        {subtitle && (
          <p className="line-clamp-2 text-base text-white/90">{subtitle}</p>
        )}
        <div className="my-1 h-px w-full bg-white/20">
          <div className="h-px w-1/4" style={{ background: GREEN }} />
        </div>
        {info.map((i) => (
          <span
            key={i.text}
            className="flex items-center gap-2 text-sm text-white/90"
          >
            <i.icon size={16} strokeWidth={1.75} className="shrink-0" />
            <span className="truncate">{i.text}</span>
          </span>
        ))}
        {onOpen && (
          <span className="mt-2 inline-flex w-fit items-center gap-2 rounded-full border border-white/80 px-4 py-1.5 text-sm font-semibold">
            Conheça o formador
            <ChevronRight size={16} strokeWidth={2} aria-hidden />
          </span>
        )}
      </div>

      {actions && (
        <div
          className="absolute right-3 top-3 flex items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          {actions}
        </div>
      )}
    </div>
  );
}
