// components/labour-relations/DisciplinaryParts.tsx
// Peças de apresentação partilhadas pelo detalhe do processo disciplinar (11.2). Sem lógica de negócio.
'use client';

import type { ReactNode } from 'react';

export function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="font-body text-xs font-semibold uppercase text-ink-muted">
          {title}
        </p>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Muted({ children }: { children: ReactNode }) {
  return <p className="font-body text-sm text-ink-muted">{children}</p>;
}

export function Text({ children }: { children: ReactNode }) {
  return (
    <p className="whitespace-pre-wrap font-body text-sm text-ink">{children}</p>
  );
}
