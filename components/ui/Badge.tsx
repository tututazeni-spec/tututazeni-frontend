// components/ui/Badge.tsx
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

const INTENT_CLASSES = {
  success: 'bg-success-subtle text-success-ink',
  warning: 'bg-warning-subtle text-warning-ink',
  danger: 'bg-danger-subtle text-danger-ink',
  info: 'bg-info-subtle text-info-ink',
  neutral: 'bg-surface-sunken text-ink-muted',
} as const;

/** Variante cheia: fundo na cor do estado e letras brancas. */
const SOLID_CLASSES = {
  success: 'bg-success text-white',
  warning: 'bg-warning text-white',
  danger: 'bg-danger text-white',
  info: 'bg-info text-white',
  neutral: 'bg-ink-muted text-white',
} as const;

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  intent?: keyof typeof INTENT_CLASSES;
  /** Fundo cheio na cor do estado com letras brancas. */
  solid?: boolean;
  /** Ponto colorido antes do texto. `false` para um badge só com texto. */
  dot?: boolean;
}

export function Badge({
  intent = 'neutral',
  dot = true,
  solid = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill px-2.5 py-0.5 font-body text-xs font-semibold',
        (solid ? SOLID_CLASSES : INTENT_CLASSES)[intent],
        className,
      )}
      {...props}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
