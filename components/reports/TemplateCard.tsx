// components/reports/TemplateCard.tsx
// Cartão de template usado no Report Hub. Mesmo desenho dos cartões da
// Matriz 9 Box (gradiente, borda branca translúcida, curva escura no canto,
// texto branco). Extraído de app/(platform)/reports/page.tsx.
import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import { ArrowRight } from 'lucide-react';
import { boxGradient } from '@/components/development-plans/NineBoxGrid';
import { CAT_CONFIG } from './constants';
import type { Template } from './types';

const GRADIENTS = Object.values(boxGradient);

interface TemplateCardProps {
  tpl: Template;
  index: number;
  onRun: (t: Template) => void;
}

export function TemplateCard(props: ComponentProps<typeof TemplateCardBody>) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <TemplateCardBody {...props} />
    </Lift>
  );
}

function TemplateCardBody({ tpl, index, onRun }: TemplateCardProps) {
  const cat = CAT_CONFIG[tpl.category] ?? CAT_CONFIG.HR;
  const Icon = cat.icon;

  return (
    <button
      type="button"
      onClick={() => onRun(tpl)}
      className="relative flex min-h-44 w-full flex-col overflow-hidden rounded-[18px] px-5 py-4 text-left text-white shadow-[0_6px_16px_rgba(0,0,0,0.25)] transition-transform duration-200 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 motion-reduce:hover:scale-100"
      style={{
        background: GRADIENTS[index % GRADIENTS.length],
        border: '2px solid rgba(255,255,255,0.45)',
      }}
    >
      {/* Curva escura no canto inferior direito */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/15"
        style={{ clipPath: 'polygon(100% 38%, 100% 100%, 62% 100%)' }}
      />
      <div className="relative flex w-full flex-1 flex-col">
        <h4 className="m-0 line-clamp-2 font-body text-base font-bold leading-tight md:text-lg">
          {tpl.name}
        </h4>
        <Icon
          size={40}
          strokeWidth={2}
          className="mt-2 shrink-0"
          aria-hidden
        />
        <p className="mb-0 mt-2 line-clamp-2 font-body text-sm text-white/90">
          {tpl.description}
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2 font-body text-xs text-white/90">
          <span className="truncate">{cat.label}</span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/20 px-2 py-0.5 font-semibold">
            Executar
            <ArrowRight size={12} strokeWidth={2} aria-hidden />
          </span>
        </div>
      </div>
    </button>
  );
}
