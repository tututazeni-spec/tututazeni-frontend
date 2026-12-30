// components/roi-impact/CorrelationAnalysisCard.tsx
// Card de cada uma das 7 análises de correlação, com o desenho dos cartões da
// Matriz 9 Box (gradiente, borda clara, curva escura no canto, número grande).
// A descrição fica escondida e abre no botão "!" do canto inferior esquerdo.

'use client';

import { useId, useState } from 'react';
import { boxGradient } from '@/components/development-plans/NineBoxGrid';
import { Button } from '@/components/ui/Button';
import { Collapse } from '@/components/ui/Collapse';
import { correlationStrengthLabel } from './utils';
import type {
  CorrelationDefinition,
  CorrelationRow,
  CorrelationType,
} from './types';

const GRADIENTS: Record<CorrelationType, string> = {
  HORAS_FORMACAO_DESEMPENHO: boxGradient.HIGH_HIGH,
  COMPETENCIAS_PRODUTIVIDADE: boxGradient.HIGH_LOW,
  PDI_RETENCAO: boxGradient.MID_HIGH,
  INVESTIMENTO_ROTATIVIDADE: boxGradient.MID_MID,
  ONBOARDING_TEMPO_PRODUTIVIDADE: boxGradient.LOW_HIGH,
  MENTORIA_PROGRESSAO_CARREIRA: boxGradient.MID_LOW,
  LIDERANCA_ENGAGEMENT_EQUIPA: boxGradient.HIGH_MID,
};

interface CorrelationAnalysisCardProps {
  definition: CorrelationDefinition;
  /** Última execução desta análise, se existir. */
  latest?: CorrelationRow;
  onRun: () => void;
}

export function CorrelationAnalysisCard({
  definition,
  latest,
  onRun,
}: CorrelationAnalysisCardProps) {
  const [open, setOpen] = useState(false);
  const infoId = useId();
  const coef = latest?.coefficient ?? null;

  return (
    <div
      className="relative flex flex-col overflow-hidden rounded-[18px] px-5 py-4 text-white shadow-[0_6px_16px_rgba(0,0,0,0.25)] transition-transform duration-200 hover:scale-[1.02] motion-reduce:hover:scale-100"
      style={{
        background: GRADIENTS[definition.type],
        border: '2px solid rgba(255,255,255,0.45)',
      }}
    >
      {/* Curva escura no canto inferior direito */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/15"
        style={{ clipPath: 'polygon(100% 38%, 100% 100%, 62% 100%)' }}
      />

      <div className="relative">
        <h5
          title={definition.label}
          className="line-clamp-2 min-h-[2.5em] font-body text-base font-bold leading-tight md:text-lg"
        >
          {definition.label}
        </h5>
        <div
          className="mt-1 font-body text-4xl font-extrabold leading-none md:text-5xl"
          aria-label={
            coef != null
              ? `Coeficiente de correlação: ${coef}`
              : 'Análise ainda não executada'
          }
        >
          {coef != null ? coef : '–'}
        </div>
        <div className="mt-1 font-body text-sm text-white/90 md:text-base">
          {coef != null
            ? `Correlação ${correlationStrengthLabel(coef)}`
            : 'Por executar'}
        </div>
        <div className="mt-1 font-body text-xs text-white/90">
          {latest?.pValue != null
            ? `p = ${latest.pValue} · amostra ${latest.sampleSize}`
            : coef != null
              ? 'Última leitura'
              : 'Sem execuções'}
        </div>

        <Collapse open={open} id={infoId}>
          <div className="mt-3 rounded-card bg-black/20 px-4 py-2 font-body text-sm">
            <p>{definition.description}</p>
            <p className="mt-1 text-xs text-white/80">
              {definition.xLabel} ↔ {definition.yLabel}
            </p>
          </div>
        </Collapse>

        <div className="mt-3 flex items-center justify-between">
          <Button
            type="button"
            intent="onDarkGhost"
            size="sm"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls={infoId}
            aria-label={`${open ? 'Clica para ocultar' : 'Clica para ver'} a informação de ${definition.label}`}
            className="gap-2 rounded-pill px-1 font-body text-xs font-medium text-white hover:bg-black/20"
          >
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/60 bg-black/20 text-sm font-bold"
            >
              !
            </span>
            {open ? 'Clica para ocultar' : 'Clica para ver'}
          </Button>
          <Button
            size="sm"
            intent="secondary"
            onClick={onRun}
            aria-label={`Executar ${definition.label}`}
          >
            Executar
          </Button>
        </div>
      </div>
    </div>
  );
}
