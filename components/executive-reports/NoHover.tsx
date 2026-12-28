// components/executive-reports/NoHover.tsx
'use client';

import type { ReactNode } from 'react';
import { HoverFx } from '@/components/ui/HoverFx';

export function NoHover({ children }: { children: ReactNode }) {
  return (
    <HoverFx.Provider value={false}>
      <div data-no-hover className="contents">
        {children}
      </div>
    </HoverFx.Provider>
  );
}
