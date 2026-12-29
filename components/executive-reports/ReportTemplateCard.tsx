// components/executive-reports/ReportTemplateCard.tsx
// Cartão de modelo de relatório com o desenho dos cartões da Matriz 9 Box
// (gradiente, borda branca translúcida, curva escura no canto, texto branco).

import { FilePlus2 } from 'lucide-react';
import { boxGradient } from '@/components/development-plans/NineBoxGrid';
import { Button } from '@/components/ui/Button';
import { Lift } from '@/components/ui/Lift';
import { actionPillClass } from '@/components/ui/Pills';
import type { TemplateOption } from './reportTypes';

const GRADIENTS = Object.values(boxGradient);

export interface ReportTemplateCardProps {
  template: TemplateOption;
  index: number;
  loading: boolean;
  disabled: boolean;
  onGenerate: (code: string) => void;
}

export function ReportTemplateCard({
  template,
  index,
  loading,
  disabled,
  onGenerate,
}: ReportTemplateCardProps) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <div
        className="relative flex min-h-44 w-full flex-col overflow-hidden rounded-[18px] px-5 py-4 text-white shadow-[0_6px_16px_rgba(0,0,0,0.25)]"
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
        <div className="relative flex flex-1 flex-col">
          <div className="flex items-start justify-between gap-2">
            <h3 className="m-0 font-body text-base font-bold leading-tight md:text-lg">
              {template.name}
            </h3>
            <span className="shrink-0 rounded-full bg-black/20 px-2 py-0.5 font-body text-xs font-semibold">
              v{template.version}
            </span>
          </div>
          <p className="mb-0 mt-2 font-body text-sm text-white/90">
            {template.description}
          </p>
          <div className="mt-auto pt-3">
            <Button
              size="sm"
              intent="secondary"
              className={actionPillClass}
              data-keep-hover
              loading={loading}
              disabled={disabled}
              onClick={() => onGenerate(template.code)}
            >
              <FilePlus2 size={14} strokeWidth={1.75} />
              Gerar com os filtros actuais
            </Button>
          </div>
        </div>
      </div>
    </Lift>
  );
}
