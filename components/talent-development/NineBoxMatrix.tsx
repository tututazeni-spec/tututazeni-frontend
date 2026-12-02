// components/talent-development/NineBoxMatrix.tsx
// Matriz 9-Box (performance × competência). Extraído de
// app/(platform)/talent-development/page.tsx.
//
// BOX_COLORS: EXCEÇÃO DOCUMENTADA à migração de paleta crua (ver nota
// "módulos com visualização de dados" no plano de rollout, Task 0). Cada
// uma das 9 células da matriz é uma categoria distinta (performance ×
// potencial) — a cor aqui é codificação de categoria de dados, não estado
// decorativo, e forçar 9 categorias para os 6 tokens semânticos
// (primary/accent/success/warning/danger/info) colidiria pares diferentes
// na mesma cor, perdendo informação. Cores mantidas como valores hex inline,
// não como classes Tailwind de paleta crua.

import { Card, CardBody } from '@/components/ui/Card';
import type { NineBoxCell } from './types';

const BOX_COLORS: Record<string, { bg: string; border: string }> = {
  '3_3': { bg: '#047857', border: '#047857' },
  '3_2': { bg: '#0D9488', border: '#0D9488' },
  '3_1': { bg: '#0284C7', border: '#0284C7' },
  '2_3': { bg: '#7C3AED', border: '#7C3AED' },
  '2_2': { bg: '#475569', border: '#475569' },
  '2_1': { bg: '#D97706', border: '#D97706' },
  '1_3': { bg: '#2563EB', border: '#2563EB' },
  '1_2': { bg: '#EA580C', border: '#EA580C' },
  '1_1': { bg: '#DC2626', border: '#DC2626' },
};

export interface NineBoxMatrixProps {
  matrix: NineBoxCell[];
}

export function NineBoxMatrix({ matrix }: NineBoxMatrixProps) {
  return (
    <Card>
      <CardBody>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display font-semibold text-ink">Matriz 9-Box</h3>
          <span className="font-body text-xs text-black">
            Performance × Competência
          </span>
        </div>

        {/* Y label */}
        <div className="flex gap-3">
          <div className="flex w-6 flex-col items-center justify-center">
            <span className="writing-mode-vertical -rotate-90 whitespace-nowrap font-body text-micro text-black">
              ← Performance →
            </span>
          </div>

          <div className="flex-1">
            <div className="grid auto-rows-fr grid-cols-3 gap-2">
              {['3', '2', '1'].flatMap((y) =>
                ['1', '2', '3'].map((x) => {
                  const key = `${y}_${x}`;
                  const cell = matrix.find((m) => m.box === key);
                  const labelShort = cell?.label.split(' — ')[0] ?? '';
                  const colors = BOX_COLORS[key] ?? {
                    bg: '#475569',
                    border: '#475569',
                  };
                  return (
                    <div
                      key={key}
                      className="flex min-h-[80px] min-w-0 flex-col overflow-hidden rounded-control border p-3"
                      style={{
                        backgroundColor: colors.bg,
                        borderColor: colors.border,
                      }}
                    >
                      <p
                        lang="pt"
                        className="hyphens-auto break-words font-body text-micro font-semibold leading-tight text-white"
                      >
                        {labelShort}
                      </p>
                      <p className="mt-auto pt-1 font-display text-2xl font-bold leading-none text-white">
                        {cell?.count ?? 0}
                      </p>
                    </div>
                  );
                }),
              )}
            </div>

            {/* X label */}
            <p className="mt-2 text-center font-body text-micro text-black">
              ← Competência →
            </p>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
