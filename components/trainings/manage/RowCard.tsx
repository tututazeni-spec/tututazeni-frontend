// components/trainings/manage/RowCard.tsx
// Cartão em linha partilhado pelos separadores de gestão (Sessões,
// Participantes, Formadores, Operação): círculo navy com ícone/avatar,
// separador vertical, bloco de texto (título, etiquetas, métricas) e acções.
import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export interface RowCardMeta {
  icon?: LucideIcon;
  value: ReactNode;
  label?: string;
}

interface RowCardProps {
  /** Ícone no círculo navy. Ignorado se `leading` for passado. */
  icon?: LucideIcon;
  /** Conteúdo próprio no lugar do círculo (ex.: Avatar). */
  leading?: ReactNode;
  title: ReactNode;
  /** Etiquetas/pílulas ao lado do título. */
  badges?: ReactNode;
  meta?: RowCardMeta[];
  actions?: ReactNode;
  className?: string;
  /** Metade da altura: uma só linha, sem círculo grande. */
  compact?: boolean;
  /** `bar`: faixa azul-marinho (desenho de public/images/formadores.jpeg). */
  variant?: 'light' | 'bar';
}

/** Etiqueta com ponto, cor própria e letra branca (faixa `bar`). */
export function RowPill({
  color,
  children,
}: {
  color: string;
  children: ReactNode;
}) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-body text-sm font-semibold text-white ring-1 ring-white/40"
      style={{ background: color }}
    >
      <span aria-hidden className="h-2 w-2 rounded-full bg-white" />
      {children}
    </span>
  );
}

function BarRowCard({
  icon: Icon,
  leading,
  title,
  badges,
  meta = [],
  actions,
  className = '',
}: RowCardProps) {
  return (
    <div
      className={`flex flex-wrap items-center gap-4 rounded-[20px] bg-gradient-to-br from-[#0A1B3F] via-[#0B2352] to-[#071433] px-5 py-4 text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)] ${className}`}
    >
      {leading ?? (
        <span
          aria-hidden
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[14px] bg-white text-[#0F1F3D]"
        >
          {Icon && <Icon size={26} strokeWidth={1.75} />}
        </span>
      )}
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="min-w-0 break-words font-display text-xl font-bold leading-tight">
            {title}
          </span>
          {badges}
        </div>
        {meta.length > 0 && (
          <div className="flex flex-wrap items-center gap-y-1.5 text-[15px] text-white">
            {meta.map((m, i) => (
              <span
                key={i}
                className={`inline-flex items-center gap-2 px-3 first:pl-0 ${i > 0 ? 'border-l border-white/30' : ''}`}
              >
                {m.icon && (
                  <m.icon size={18} strokeWidth={1.75} className="shrink-0" />
                )}
                <b className="font-semibold">{m.value}</b>
                {m.label && <span className="text-white/70">{m.label}</span>}
              </span>
            ))}
          </div>
        )}
      </div>
      {actions && (
        <>
          <div className="hidden h-14 w-px bg-white/30 sm:block" />
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {actions}
          </div>
        </>
      )}
    </div>
  );
}

export function RowCard(props: ComponentProps<typeof RowCardBody>) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <RowCardBody {...props} />
    </Lift>
  );
}

function RowCardBody(props: RowCardProps) {
  return props.variant === 'bar' ? (
    <BarRowCard {...props} />
  ) : (
    <LightRowCard {...props} />
  );
}

function LightRowCard({
  icon: Icon,
  leading,
  title,
  badges,
  meta = [],
  actions,
  className = '',
  compact = false,
}: RowCardProps) {
  return (
    <div
      className={`flex flex-wrap items-center rounded-2xl border bg-[#F3F7FE] ${compact ? 'border-[#0F1F3D]/50' : 'border-[#0F1F3D]'} ${compact ? 'gap-3 px-3 py-1' : 'gap-4 px-4 py-3'} ${className}`}
    >
      {leading ?? (
        <div
          className={`flex shrink-0 items-center justify-center rounded-full bg-[#0F1F3D] text-white ${compact ? 'h-8 w-8' : 'h-14 w-14'}`}
        >
          {Icon && <Icon size={compact ? 16 : 26} strokeWidth={1.75} />}
        </div>
      )}
      <div
        className={`hidden w-px bg-[#0F1F3D]/40 sm:block ${compact ? 'h-8' : 'h-14'}`}
      />
      <div
        className={`min-w-0 flex-1 ${compact ? 'flex flex-wrap items-center gap-x-3' : 'space-y-2'}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`min-w-0 truncate font-bold text-[#0F1F3D] ${compact ? 'text-sm' : 'text-lg'}`}
          >
            {title}
          </span>
          {badges}
        </div>
        {meta.length > 0 && (
          <div
            className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-[#0F1F3D] ${compact ? 'text-xs' : 'text-sm'}`}
          >
            {meta.map((m, i) => (
              <span key={i} className="inline-flex items-center gap-3">
                {i > 0 && <span className="h-4 w-px bg-[#0F1F3D]/40" />}
                <span className="inline-flex items-center gap-1.5">
                  {m.icon && <m.icon size={16} strokeWidth={1.75} />}
                  <b>{m.value}</b>
                  {m.label && <span className="text-[#4B5873]">{m.label}</span>}
                </span>
              </span>
            ))}
          </div>
        )}
      </div>
      {actions && (
        <>
          <div
            className={`hidden w-px bg-[#0F1F3D]/40 sm:block ${compact ? 'h-8' : 'h-14'}`}
          />
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {actions}
          </div>
        </>
      )}
    </div>
  );
}

/** Botão redondo navy das acções do cartão. */
export function RowCardIconButton({
  icon: Icon,
  label,
  onClick,
  disabled,
  danger,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      className={`flex h-11 w-11 items-center justify-center rounded-full border border-white/70 text-white transition disabled:opacity-50 ${
        danger ? 'hover:border-red-500 hover:bg-red-500' : 'hover:bg-white/15'
      }`}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon size={18} strokeWidth={1.75} />
    </button>
  );
}
