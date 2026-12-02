// components/enrollments/DepartmentProgressCard.tsx
// Cartão de departamento da aba "Progresso", fiel a public/images/departamento2.jpeg:
// faixa azul-marinho horizontal com foto do edifício à esquerda (corte diagonal
// e friso verde), hexágono com ícone, nome + etiqueta verde "Departamento",
// três métricas separadas por linhas finas e taxa de conclusão com barra à direita.

import {
  AlertTriangle,
  Briefcase,
  Building2,
  CircleCheck,
  Layers,
} from 'lucide-react';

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
  icon: React.ReactNode;
  label: string;
  value: number;
}

function Stat({ icon, label, value }: StatProps) {
  return (
    <div className="flex items-center gap-3 px-5">
      <span className="shrink-0">{icon}</span>
      <div className="leading-tight">
        <p className="text-[13px] text-white/90">{label}</p>
        <p className="text-2xl font-bold tabular-nums text-white">{value}</p>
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
      className="relative flex min-h-[124px] items-stretch overflow-hidden rounded-[28px] text-white shadow-[0_8px_24px_rgba(11,42,91,0.28)]"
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
      <div className="relative hidden w-[190px] shrink-0 sm:block">
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-[168px] bg-[#1FA24A]"
          style={{
            clipPath: 'polygon(0 0, 100% 0, 78% 100%, 0 100%)',
            left: 14,
          }}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/departamento-edificio.jpg"
          alt=""
          aria-hidden
          loading="lazy"
          decoding="async"
          className="absolute inset-y-0 left-0 h-full w-[170px] object-cover"
          style={{ clipPath: 'polygon(0 0, 78% 0, 100% 100%, 0 100%)' }}
        />
      </div>

      <div className="relative flex flex-1 flex-wrap items-center gap-y-4 py-4 pl-5 pr-7 sm:pl-2">
        {/* Hexágono + nome + etiqueta */}
        <div className="flex min-w-[240px] items-center gap-5 pr-6">
          <span
            className="flex h-[68px] w-[68px] shrink-0 items-center justify-center bg-gradient-to-b from-white/80 to-white/30"
            style={{ clipPath: HEX }}
          >
            <span
              className="flex h-[62px] w-[62px] items-center justify-center bg-[#0A2A63]"
              style={{ clipPath: HEX }}
            >
              <Building2 size={28} strokeWidth={1.6} className="text-white" />
            </span>
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-[22px] font-bold leading-tight text-white">
              {name}
            </h3>
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#1FA24A] px-3.5 py-1 text-[13px] font-semibold text-white shadow-[0_0_0_1px_rgba(255,255,255,0.25)_inset]">
              <Briefcase size={14} strokeWidth={2} />
              Departamento
            </span>
          </div>
        </div>

        {/* Métricas */}
        <div className="flex items-center divide-x divide-white/20 border-l border-white/20">
          <Stat
            icon={<Layers size={26} strokeWidth={1.8} className="text-white" />}
            label="Total"
            value={total}
          />
          <Stat
            icon={
              <CircleCheck
                size={26}
                strokeWidth={1.8}
                className="text-[#2BD05F]"
              />
            }
            label="Concluídas"
            value={completed}
          />
          <Stat
            icon={
              <AlertTriangle
                size={26}
                strokeWidth={1.8}
                className="text-[#FF8A1F]"
              />
            }
            label="Atrasadas"
            value={overdue}
          />
        </div>

        {/* Taxa de conclusão */}
        <div className="ml-auto w-full min-w-[240px] border-white/20 pl-6 sm:w-[300px] sm:border-l">
          <p className="pb-1.5 text-[13px] text-white/90">Taxa de conclusão</p>
          <div className="flex items-center gap-4">
            <div
              className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/25"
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
            <span className="text-2xl font-bold tabular-nums text-white">
              {pct}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
