// components/roi-impact/InfoToggle.tsx
// Botão "!" que expande e oculta uma nota, com o texto a dizer que é para
// clicar. `tone` segue o fundo onde está; em `light` o conteúdo traz o seu
// próprio desenho (ex.: AlertCard).

'use client';

import { useId, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Collapse } from '@/components/ui/Collapse';
import { cn } from '@/lib/cn';

const TONES = {
  navy: {
    panel: 'space-y-2 rounded-card bg-white/10 px-3 py-2 text-xs text-white/85',
    button: 'text-white hover:bg-white/10',
    mark: 'border-white/60',
  },
  light: {
    panel: '',
    button: 'text-brand hover:bg-surface-sunken',
    mark: 'border-brand',
  },
} as const;

interface InfoToggleProps {
  children: ReactNode;
  tone?: keyof typeof TONES;
}

export function InfoToggle({ children, tone = 'navy' }: InfoToggleProps) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <>
      <Collapse open={open} id={id}>
        <div className={cn('mb-3', TONES[tone].panel)}>{children}</div>
      </Collapse>
      <Button
        type="button"
        intent={tone === 'navy' ? 'onDarkGhost' : 'ghost'}
        size="sm"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={id}
        className={cn(
          'gap-2 rounded-pill px-1 text-xs font-medium',
          TONES[tone].button,
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'flex h-7 w-7 items-center justify-center rounded-full border text-sm font-bold',
            TONES[tone].mark,
          )}
        >
          !
        </span>
        {open ? 'Clica para ocultar' : 'Clica para ver'}
      </Button>
    </>
  );
}
