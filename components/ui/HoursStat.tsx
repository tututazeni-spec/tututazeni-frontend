// components/ui/HoursStat.tsx
// Card de horas: relógio ilustrado (horas.png) com o mesmo tamanho e esqueleto
// do WalletStat (rótulo por cima, imagem ao centro, valor por baixo).
// Usar em todo o KPI cujo valor é uma duração (horas / minutos).

import { WalletStat } from '@/components/roi-impact/WalletStat';

export interface HoursStatProps {
  label: string;
  value: string | number;
  /** Linha secundária opcional (contexto do valor). */
  sub?: string;
}

export function HoursStat({ label, value, sub }: HoursStatProps) {
  return (
    <div className="flex items-center justify-center">
      <WalletStat
        zoom
        tight
        plainValue
        image="/images/horas.png"
        money="coins"
        tone="blue"
        label={label}
        value={value}
        sub={sub}
      />
    </div>
  );
}
