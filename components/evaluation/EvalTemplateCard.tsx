// components/evaluation/EvalTemplateCard.tsx
// Estrutura partilhada pelos cartões do módulo Avaliação (Avaliações, Ciclos,
// Avaliações formais, Avaliações pendentes) no desenho do cartão de "Os meus
// PDIs" (development-plans/PlanCard): painel azul-marinho com diagonal
// luminosa, imagem à direita, estado com ponto, título, métricas, linhas de
// informação e painel de progresso/acções. Cada cartão passa a sua
// informação e a sua imagem; aqui só vive o desenho.
import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import type { KeyboardEvent, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { CourseThumbnail } from '@/components/courses/CourseThumbnail';

export type ChipTone =
  'success' | 'neutral' | 'warning' | 'danger' | 'info' | undefined;

const DOT: Record<NonNullable<ChipTone>, string> = {
  success: '#34D399',
  neutral: '#9CA3AF',
  warning: '#FBBF24',
  danger: '#F04438',
  info: '#60A5FA',
};

export interface EvalCardMetric {
  icon: LucideIcon;
  text: ReactNode;
  danger?: boolean;
}

export interface EvalCardLine {
  icon?: LucideIcon;
  /** Substitui o ícone (ex.: avatar). */
  leading?: ReactNode;
  text: ReactNode;
}

export interface EvalTemplateCardProps {
  /** Escolhe a cor do cartão (id). */
  seed: number;
  /** Imagem do topo (URL ou data URL). */
  imageUrl?: string | null;
  imageAlt?: string;
  /** Mostrado no topo quando não há imagem. */
  fallback?: ReactNode;
  chip?: { label: string; tone?: ChipTone };
  /** Botões redondos sobre o canto superior direito (menu, duplicar…). */
  actions?: ReactNode;
  /** Selos extra por baixo do topo (finalidade, atraso…). */
  badges?: ReactNode;
  metrics: EvalCardMetric[];
  lines?: EvalCardLine[];
  /** Painel por baixo das linhas (progresso, botões de acção). */
  panel?: ReactNode;
  title: string;
  subtitle?: string;
  /** Clique no cartão. Sem valor, o cartão não é clicável. */
  onSelect?: () => void;
  /** Enquadramento da imagem (classe object-*; por omissão, ao centro). */
  imageClassName?: string;
  /** Classes do subtítulo (por omissão, 2 linhas). */
  subtitleClassName?: string;
}

export function EvalTemplateCard(
  props: ComponentProps<typeof EvalTemplateCardBody>,
) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <EvalTemplateCardBody {...props} />
    </Lift>
  );
}

function EvalTemplateCardBody({
  imageUrl,
  imageAlt = '',
  fallback,
  chip,
  actions,
  badges,
  metrics,
  lines = [],
  panel,
  title,
  subtitle,
  onSelect,
  imageClassName = 'object-center',
  subtitleClassName = 'line-clamp-2 text-sm',
}: EvalTemplateCardProps) {
  const asButton = !!onSelect && !actions;

  return (
    <div
      role={asButton ? 'button' : undefined}
      tabIndex={asButton ? 0 : undefined}
      onClick={onSelect}
      onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
        if (!onSelect || e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        'relative h-full overflow-hidden rounded-[22px] bg-[#071433] text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6EFD]/50',
        onSelect && 'cursor-pointer',
      )}
    >
      {/* Fundo: imagem à direita, separada do painel por uma diagonal luminosa */}
      <div
        aria-hidden={!imageUrl}
        className="absolute inset-y-0 right-0 w-[36%] overflow-hidden bg-[#0B2352]"
      >
        {imageUrl ? (
          <CourseThumbnail
            src={imageUrl}
            alt={imageAlt}
            className={cn('object-cover', imageClassName)}
            fallbackClassName="text-white/60"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center pl-8 text-white/30">
            {fallback}
          </div>
        )}
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#3B82F6]"
        style={{ clipPath: 'polygon(0 0, 82% 0, 70% 100%, 0 100%)' }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-[#0A1B3F] via-[#0B2352] to-[#071433]"
        style={{ clipPath: 'polygon(0 0, 81.4% 0, 69.4% 100%, 0 100%)' }}
      />

      {actions && (
        <div
          className="absolute right-3 top-3 z-20 flex items-center gap-1"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {actions}
        </div>
      )}

      <div className="relative flex h-full w-[70%] flex-col py-5 pl-5">
        {chip && (
          <span className="flex items-center gap-1.5 font-body text-xs font-bold uppercase tracking-wide text-white/85">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: DOT[chip.tone ?? 'neutral'] }}
            />
            {chip.label}
          </span>
        )}

        <h3 className="mt-1.5 break-normal pr-3 font-body text-xl font-extrabold leading-tight [hyphens:none] [overflow-wrap:normal] [text-wrap:pretty]">
          {title}
        </h3>
        {subtitle && (
          <p
            className={cn(
              'mt-2 break-normal pr-3 font-body text-white/75 [hyphens:none] [overflow-wrap:normal] [text-wrap:pretty]',
              subtitleClassName,
            )}
          >
            {subtitle}
          </p>
        )}

        {badges && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 pr-3">
            {badges}
          </div>
        )}

        {lines.length > 0 && (
          <ul className="mt-3 space-y-1.5 pr-3 font-body text-sm text-white/90">
            {lines.map(({ icon: Icon, leading, text }, i) => (
              <li key={i} className="flex items-center gap-2">
                {leading ??
                  (Icon ? (
                    <Icon
                      size={15}
                      strokeWidth={1.75}
                      className="shrink-0 text-[#9DB8E0]"
                    />
                  ) : (
                    <span
                      aria-hidden
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#FFD28A]"
                    />
                  ))}
                <span className="min-w-0 break-words">{text}</span>
              </li>
            ))}
          </ul>
        )}

        {metrics.length > 0 && (
          <>
            <div className="mt-3 h-px bg-[#2F7BF5]/80" />
            <dl className="mt-3 flex flex-wrap gap-2 pr-3 font-body">
              {metrics.map(({ icon: Icon, text, danger }, i) => (
                <div
                  key={i}
                  className="flex min-w-0 items-center gap-1.5 rounded-[12px] bg-white/[0.07] px-3 py-2 text-sm font-bold"
                >
                  <Icon
                    size={14}
                    strokeWidth={1.75}
                    className="shrink-0 text-[#9DB8E0]"
                  />
                  <span
                    className={cn(
                      'min-w-0 break-words',
                      danger && 'text-[#FF9AA8]',
                    )}
                  >
                    {text}
                  </span>
                </div>
              ))}
            </dl>
          </>
        )}

        {panel && (
          <div className="mt-auto pr-3 pt-4">
            <div className="space-y-3 rounded-[14px] bg-white/[0.07] px-3.5 py-3">
              {panel}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
