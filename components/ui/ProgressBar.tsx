// components/ui/ProgressBar.tsx
import { cn } from '@/lib/cn';
import { BarFill } from './BarFill';

const INTENT_FILL: Record<NonNullable<ProgressBarProps['intent']>, string> = {
  accent: 'bg-accent',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
};

export interface ProgressBarProps {
  /** 0–100 */
  value: number;
  /** cor de preenchimento — por omissão `accent`, mantém o comportamento actual */
  intent?: 'accent' | 'success' | 'warning' | 'danger';
  /** cor CSS arbitrária — tem precedência sobre `intent` */
  color?: string;
  className?: string;
  /** segundos antes de começar a encher */
  delay?: number;
  /** volta a encher sempre que reentra no ecrã */
  replay?: boolean;
}

export function ProgressBar({
  value,
  intent = 'accent',
  color,
  className,
  delay,
  replay,
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('h-1.5 w-full rounded-pill bg-surface-sunken', className)}
    >
      <BarFill
        percent={clamped}
        color={color}
        delay={delay}
        replay={replay}
        className={cn('h-full rounded-pill', !color && INTENT_FILL[intent])}
      />
    </div>
  );
}
