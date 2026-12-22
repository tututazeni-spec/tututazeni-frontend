// components/ai-hr/core/AiBadge.tsx
// Selo «Sugestão de IA»: marca visualmente tudo o que foi gerado por IA (módulo 16, 0.2.1).

import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/cn';

export function AiBadge({
  label = 'Sugestão de IA',
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-pill border border-brand-line bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand',
        className,
      )}
    >
      <Sparkles className="h-3 w-3" aria-hidden />
      {label}
    </span>
  );
}
