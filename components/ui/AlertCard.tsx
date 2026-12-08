// components/ui/AlertCard.tsx
// PADRÃO ÚNICO de aviso/alerta em banner do projecto (desenho alertbanner.jpeg):
// pílula clara com degradê azul, faixa azul-marinho curva com fio dourado e
// sino na cor da variante (atenção = amarelo, erro = vermelho, sucesso = verde,
// informação = azul), título a negrito, mensagem, detalhe discreto, CTA opcional
// em pílula azul-marinho #0F1F3D e botão de fechar opcional (`onDismiss`).
// Não criar <div> soltos com bg-danger-subtle.
// Partilhado por components/dashboard/AlertBanner.tsx,
// components/dashboard-rh/AlertStrip.tsx e components/audit/OverviewView.tsx.
//
// Texto: título = o que aconteceu (sentença curta, sem ponto); mensagem = o
// efeito para o utilizador e o que fazer; detalhe = só diagnóstico. Nunca
// mostrar mensagens cruas de ORM/SQL — resumir e deixar o completo em `title`.

'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Bell, X } from 'lucide-react';
import { cn } from '@/lib/cn';

export type AlertCardVariant = 'warning' | 'danger' | 'info' | 'success';

/** Cor do sino por variante. */
const BELL: Record<AlertCardVariant, string> = {
  warning: '#F5B731',
  danger: '#EF4444',
  success: '#22C55E',
  info: '#3B82F6',
};

export interface AlertCardProps {
  variant?: AlertCardVariant;
  title: string;
  message: string;
  /** linha técnica discreta sob a mensagem (ex.: última falha) */
  detail?: string;
  actionUrl?: string;
  /** alternativa a actionUrl para navegação interna sem recarregar */
  onAction?: () => void;
  actionLabel?: string;
  /** versão baixa (modais e avisos secundários) */
  compact?: boolean;
  /** mostra o botão de fechar */
  onDismiss?: () => void;
  /** @deprecated mantido por compatibilidade: o desenho é único */
  navyText?: boolean;
  /** @deprecated mantido por compatibilidade: o desenho é único */
  solid?: boolean;
  /** @deprecated mantido por compatibilidade: o desenho é único */
  orangeTint?: boolean;
  className?: string;
}

export function AlertCard({
  variant = 'warning',
  title,
  message,
  detail,
  actionUrl,
  onAction,
  actionLabel = 'Ver detalhes →',
  compact = false,
  onDismiss,
  className,
}: AlertCardProps) {
  const reduceMotion = useReducedMotion();
  const cta = cn(
    'inline-flex shrink-0 items-center gap-2 rounded-full bg-[#0F1F3D] font-body font-semibold text-white shadow-sm hover:brightness-110',
    compact ? 'px-3.5 py-1.5 text-xs' : 'px-5 py-2.5 text-sm',
  );
  const band = compact ? 'h-[56px] w-[88px]' : 'h-[76px] w-[120px]';
  const bell = compact
    ? 'left-[12px] h-[36px] w-[36px]'
    : 'left-[18px] h-[50px] w-[50px]';
  return (
    <div
      role={variant === 'danger' || variant === 'warning' ? 'alert' : 'status'}
      className={cn(
        'relative flex items-center overflow-hidden border border-[#D6DEEE] bg-gradient-to-r from-white via-[#EEF3FC] to-[#E3EBFA] shadow-sm',
        compact
          ? 'min-h-[56px] gap-3 rounded-[1.75rem] pr-3'
          : 'min-h-[76px] gap-4 rounded-[2.5rem] pr-4',
        className,
      )}
    >
      {/* Faixa azul-marinho curva com fio dourado e sino */}
      <div aria-hidden className={cn('relative shrink-0 self-stretch', band)}>
        <svg
          viewBox="0 0 120 76"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          <path d="M0 0H112C98 22 78 54 58 76H0Z" fill="#0F1F3D" />
          <path
            d="M112 0C98 22 78 54 58 76"
            fill="none"
            stroke="#D9A93A"
            strokeWidth="2"
          />
        </svg>
        <span
          className={cn(
            'absolute top-1/2 flex -translate-y-1/2 items-center justify-center rounded-full bg-[#1B3566] ring-2 ring-[#2A4A85]',
            bell,
          )}
        >
          <motion.span
            className="flex"
            style={{ transformOrigin: '50% 12%' }}
            animate={
              reduceMotion
                ? undefined
                : { rotate: [0, 18, -16, 12, -8, 4, 0, 0] }
            }
            transition={{
              duration: 1.4,
              ease: 'easeInOut',
              times: [0, 0.12, 0.28, 0.44, 0.6, 0.76, 0.9, 1],
              repeat: Infinity,
              repeatDelay: 2.5,
            }}
          >
            <Bell
              size={compact ? 18 : 26}
              strokeWidth={1.5}
              style={{ color: BELL[variant], fill: BELL[variant] }}
            />
          </motion.span>
        </span>
      </div>
      <div className={cn('min-w-0 flex-1', compact ? 'py-2' : 'py-3')}>
        <p
          className={cn(
            'font-body font-bold leading-tight text-[#0F1F3D]',
            compact ? 'text-sm' : 'text-lg',
          )}
        >
          {title}
        </p>
        <p
          className={cn(
            'font-body text-[#4B5878]',
            compact ? 'text-xs' : 'text-sm',
          )}
        >
          {message}
        </p>
        {detail && (
          <p
            title={detail}
            className="mt-0.5 line-clamp-2 font-body text-xs text-[#4B5878]/80"
          >
            {detail}
          </p>
        )}
      </div>
      {onAction && !actionUrl && (
        <button type="button" onClick={onAction} className={cta}>
          {actionLabel}
        </button>
      )}
      {actionUrl && (
        <a href={actionUrl} className={cta}>
          {actionLabel}
        </a>
      )}
      {onDismiss && (
        <>
          <span aria-hidden className="h-8 w-px shrink-0 bg-[#C9D3E6]" />
          <button
            type="button"
            aria-label="Fechar aviso"
            onClick={onDismiss}
            className={cn(
              'flex shrink-0 items-center justify-center rounded-full bg-[#DCE5F5] text-[#0F1F3D] transition-colors hover:bg-[#CBD7EF]',
              compact ? 'h-8 w-8' : 'h-10 w-10',
            )}
          >
            <X size={compact ? 14 : 18} strokeWidth={2.25} />
          </button>
        </>
      )}
    </div>
  );
}
