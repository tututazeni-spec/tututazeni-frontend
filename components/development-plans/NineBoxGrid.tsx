// components/development-plans/NineBoxGrid.tsx
// Matriz 3x3 performance x potencial (Avaliação 360º). Movida de
// components/evaluation360/ para o separador "Matriz 9 Box" deste módulo —
// a matriz agrega toda a organização, não é específica ao ecrã pessoal de
// 360º, por isso faz mais sentido junto das análises de PDI/equipa.
//
// Desenho fiel a public/images/matriz.png: nove cartões com gradiente (verdes
// no potencial alto, âmbares no médio, vermelhos/magenta no baixo) sobre o
// painel azul-marinho da aba. A cor segue a linha de Potencial; Performance
// continua visível nas colunas, no rótulo de cada eixo e na espessura da
// borda (2ª codificação, nunca uma 2ª cor).
//
// Regra "ninguém vê o resultado de outro" (evaluation360.service.ts#
// getNineBox): cada quadrante mostra só uma contagem de pessoas, nunca
// nomes/scores individuais.

'use client';

import { Tooltip, TooltipProvider } from '@/components/ui/Tooltip';
import type { NineBoxCardData } from './types';

export interface NineBoxGridProps {
  cards: NineBoxCardData[];
  /** Limites inferiores de Médio e Alto (0-100), para o tooltip de critérios. */
  thresholds?: { mid: number; high: number };
  onSelect: (box: NineBoxCardData['box']) => void;
}

const LEVEL_LABEL: Record<Tier, string> = {
  LOW: 'baixo',
  MID: 'médio',
  HIGH: 'alto',
};

function range(level: Tier, t: { mid: number; high: number }): string {
  if (level === 'LOW') return `0 a ${t.mid - 1}`;
  if (level === 'MID') return `${t.mid} a ${t.high - 1}`;
  return `${t.high} a 100`;
}

type Tier = 'LOW' | 'MID' | 'HIGH';

// Performance = espessura da borda (2ª codificação, não uma 2ª cor).
const performanceBorderWidth: Record<Tier, string> = {
  LOW: '1px',
  MID: '2px',
  HIGH: '4px',
};

const boxLabel: Record<string, string> = {
  HIGH_HIGH: 'Alto Potencial',
  HIGH_MID: 'Colaborador de Alto Desempenho',
  HIGH_LOW: 'Especialista',
  MID_HIGH: 'Talento Emergente',
  MID_MID: 'Contribuidor Essencial',
  MID_LOW: 'Necessita Orientação',
  LOW_HIGH: 'Diamante em Bruto',
  LOW_MID: 'Em Desenvolvimento',
  LOW_LOW: 'Acção Imediata',
};

// Gradiente de cada cartão (chave = `${performance}_${potencial}`).
// Reutilizado pelos cartões da Central de Relatórios.
export const boxGradient: Record<string, string> = {
  LOW_HIGH: 'linear-gradient(135deg,#3DD64A 0%,#16A34A 55%,#0E8A45 100%)',
  MID_HIGH: 'linear-gradient(135deg,#10D9B8 0%,#0E9E92 55%,#0B7F80 100%)',
  HIGH_HIGH: 'linear-gradient(135deg,#17B26A 0%,#0F9158 55%,#0B7A55 100%)',
  LOW_MID: 'linear-gradient(135deg,#FFC81A 0%,#F0A00A 55%,#D98A04 100%)',
  MID_MID: 'linear-gradient(135deg,#FF9A1F 0%,#F96C0E 55%,#E5560F 100%)',
  HIGH_MID: 'linear-gradient(135deg,#FF6A1F 0%,#F2441F 55%,#D92D20 100%)',
  LOW_LOW: 'linear-gradient(135deg,#F5313A 0%,#DC1A24 55%,#BF1220 100%)',
  MID_LOW: 'linear-gradient(135deg,#FF3D7F 0%,#E01E6A 55%,#B0125F 100%)',
  HIGH_LOW: 'linear-gradient(135deg,#D41FA0 0%,#A41C9E 55%,#7A1AA8 100%)',
};

export function NineBoxGrid({ cards, thresholds, onSelect }: NineBoxGridProps) {
  const rows: Tier[] = ['HIGH', 'MID', 'LOW'];
  const cols: Tier[] = ['LOW', 'MID', 'HIGH'];

  return (
    <div className="text-white">
      <div className="mb-3 flex gap-2">
        <div className="flex items-center gap-1 text-xs text-white/85">
          ↑ <span>Potencial</span>
        </div>
      </div>
      <TooltipProvider>
        <div className="relative grid grid-cols-3 gap-3">
          {rows.map((potential) =>
            cols.map((performance) => {
              const key =
                `${performance}_${potential}` as NineBoxCardData['box'];
              const card = cards.find((c) => c.box === key);
              const count = card?.count ?? 0;
              const delta = card?.delta ?? null;
              return (
                <Tooltip
                  key={key}
                  content={
                    <span className="block max-w-56">
                      Performance {LEVEL_LABEL[performance]}
                      {thresholds && ` (${range(performance, thresholds)})`} e
                      potencial {LEVEL_LABEL[potential]}
                      {thresholds && ` (${range(potential, thresholds)})`}.{' '}
                      Clica para ver os colaboradores.
                    </span>
                  }
                >
                  <button
                    type="button"
                    onClick={() => onSelect(key)}
                    aria-label={`${boxLabel[key]}: ${count} — ver colaboradores`}
                    className="relative min-h-28 w-full overflow-hidden rounded-[18px] px-5 py-4 text-left shadow-[0_6px_16px_rgba(0,0,0,0.25)] transition-transform duration-200 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white motion-reduce:hover:scale-100"
                    style={{
                      background: boxGradient[key],
                      border: `${performanceBorderWidth[performance]} solid rgba(255,255,255,0.45)`,
                    }}
                  >
                    {/* Curva escura no canto inferior direito */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-black/15"
                      style={{
                        clipPath: 'polygon(100% 38%, 100% 100%, 62% 100%)',
                      }}
                    />
                    <div className="relative">
                      <div className="font-body text-base font-bold leading-tight md:text-lg">
                        {boxLabel[key]}
                      </div>
                      <div className="mt-1 font-body text-4xl font-extrabold leading-none md:text-5xl">
                        {count}
                      </div>
                      <div className="mt-1 font-body text-sm text-white/90 md:text-base">
                        {count === 1 ? 'Colaborador' : 'Colaboradores'}
                      </div>
                      <div className="mt-1 flex items-center gap-2 font-body text-xs text-white/90">
                        <span>{card?.percentage ?? 0}% dos avaliados</span>
                        {delta !== null && (
                          <span className="rounded-full bg-black/20 px-2 py-0.5 font-semibold">
                            {delta > 0 ? '▲ +' : delta < 0 ? '▼ ' : '= '}
                            {delta === 0 ? '0' : delta}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                </Tooltip>
              );
            }),
          )}
        </div>
      </TooltipProvider>

      {/* Eixo de performance — barras azul (baixa) e verde (alta) */}
      <div className="mt-4 flex items-center gap-3 px-1 text-sm text-white">
        <span className="flex flex-1 items-center justify-center gap-2">
          <span className="h-5 w-1 rounded-full bg-[#2F7BF5]" />
          Baixa Performance
        </span>
        <span className="flex-1 text-center text-white/70">
          Performance Média
        </span>
        <span className="flex flex-1 items-center justify-center gap-2">
          <span className="h-5 w-1 rounded-full bg-[#34D14F]" />
          Alta Performance
        </span>
      </div>
      <div className="mt-1 text-center text-xs text-white/60">
        → Performance
      </div>
    </div>
  );
}
