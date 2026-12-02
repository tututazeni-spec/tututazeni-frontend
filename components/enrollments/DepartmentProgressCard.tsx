// components/enrollments/DepartmentProgressCard.tsx
// Cartão de departamento da aba "Progresso", fiel a public/images/departamento2.jpeg:
// faixa azul-marinho horizontal com foto do edifício à esquerda (corte diagonal
// e friso verde), hexágono com ícone, nome + etiqueta verde "Departamento",
// três métricas separadas por linhas finas e taxa de conclusão com barra à direita.

import { Briefcase, Building2 } from 'lucide-react';

interface DepartmentProgressCardProps {
  name: string;
  total: number;
  completed: number;
  overdue: number;
  /** Taxa de conclusão, 0–100. */
  completionRate: number;
}

const HEX = 'polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)';

interface StatProps {
  label: string;
  value: number;
}

function Stat({ label, value }: StatProps) {
  return (
    <div className="flex w-[130px] shrink-0 items-center gap-2 px-4">
      <div className="leading-tight">
        <p className="text-[11px] text-white/90">{label}</p>
        <p className="text-lg font-bold tabular-nums text-white">{value}</p>
      </div>
    </div>
  );
}

export function DepartmentProgressCard({
  name,
  total,
  completed,
  overdue,
  completionRate,
}: DepartmentProgressCardProps) {
  const pct = Math.max(0, Math.min(100, Math.round(completionRate)));

  return (
    <div
      className="relative flex min-h-[80px] items-stretch overflow-hidden rounded-[20px] text-white shadow-[0_8px_24px_rgba(11,42,91,0.28)]"
      style={{
        background:
          'linear-gradient(100deg, #0A2A63 0%, #072152 45%, #06183F 100%)',
      }}
    >
      {/* Brilho azul diagonal à direita e canto verde superior */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(115deg, rgba(0,0,0,0) 62%, rgba(60,110,200,0.28) 62%, rgba(60,110,200,0.12) 88%, rgba(0,0,0,0) 88%), radial-gradient(circle at 100% 0%, rgba(34,170,80,0.85) 0%, rgba(34,170,80,0) 14%)',
        }}
      />

      {/* Foto do edifício com corte diagonal e friso verde */}
      <div className="relative hidden w-[124px] shrink-0 sm:block">
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-[110px] bg-[#1FA24A]"
          style={{
            clipPath: 'polygon(0 0, 100% 0, 78% 100%, 0 100%)',
            left: 9,
          }}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/departamento-edificio.jpg"
          alt=""
          aria-hidden
          loading="lazy"
          decoding="async"
          className="absolute inset-y-0 left-0 h-full w-[112px] object-cover"
          style={{ clipPath: 'polygon(0 0, 78% 0, 100% 100%, 0 100%)' }}
        />
      </div>

      <div className="relative flex flex-1 flex-wrap items-center gap-y-2 py-2 pl-4 pr-5 sm:pl-2">
        {/* Hexágono + nome + etiqueta */}
        <div className="flex min-w-[200px] items-center gap-3 pr-4 sm:w-[300px] sm:shrink-0">
          <span
            className="flex h-[46px] w-[46px] shrink-0 items-center justify-center bg-gradient-to-b from-white/80 to-white/30"
            style={{ clipPath: HEX }}
          >
            <span
              className="flex h-[42px] w-[42px] items-center justify-center bg-[#0A2A63]"
              style={{ clipPath: HEX }}
            >
              <Building2 size={20} strokeWidth={1.6} className="text-white" />
            </span>
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold leading-tight text-white">
              {name}
            </h3>
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#1FA24A] px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-[0_0_0_1px_rgba(255,255,255,0.25)_inset]">
              <Briefcase size={11} strokeWidth={2} />
              Departamento
            </span>
          </div>
        </div>

        {/* Métricas */}
        <div className="flex items-center divide-x divide-white/20 border-l border-white/20">
          <Stat label="Total" value={total} />
          <Stat label="Concluídas" value={completed} />
          <Stat label="Atrasadas" value={overdue} />
        </div>

        {/* Taxa de conclusão */}
        <div className="ml-auto w-full min-w-[200px] border-white/20 pl-4 sm:w-[260px] sm:border-l">
          <p className="pb-0.5 text-[11px] text-white/90">Taxa de conclusão</p>
          <div className="flex items-center gap-3">
            <div
              className="h-2 flex-1 overflow-hidden rounded-full bg-white/25"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1FA24A] to-[#35D067]"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-lg font-bold tabular-nums text-white">
              {pct}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
