// components/roi-impact/BreakdownBannerCard.tsx
// Card de repartição do ROI (relatório por dimensão). Desenho baseado em
// public/images/roi por departamento.jpeg, em azul-marinho: foto esbatida à
// direita e linha verde. A altura acompanha o nº de linhas.

import Image from 'next/image';

export interface BreakdownBannerRow {
  key: string | number | null;
  label: string;
  avgRoi: number;
}

export interface BreakdownBannerCardProps {
  title: string;
  image: string;
  rows: BreakdownBannerRow[];
}

export function BreakdownBannerCard({
  title,
  image,
  rows,
}: BreakdownBannerCardProps) {
  return (
    <div className="relative overflow-hidden rounded-card bg-brand-dark text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)]">
      <div
        aria-hidden
        className="absolute inset-y-0 right-0 w-3/5 opacity-20 [mask-image:linear-gradient(to_right,transparent,black_60%)]"
      >
        <Image
          src={image}
          alt=""
          fill
          sizes="(min-width: 768px) 240px, 60vw"
          className="object-cover"
        />
      </div>

      {/* Mesmas medidas do card simples anterior; a linha verde é absoluta
          para não acrescentar altura. */}
      <div className="relative p-card">
        <h4 className="relative mb-2 font-body text-xs font-semibold uppercase tracking-wide">
          {title}
          <span
            aria-hidden
            className="absolute -bottom-1 left-0 h-0.5 w-12 bg-success"
          />
        </h4>
        {rows.length === 0 ? (
          <p className="font-body text-sm text-white/80">Sem dados</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {rows.map((r) => (
              <li key={String(r.key)} className="flex justify-between gap-3">
                <span className="min-w-0 break-words text-white/85">
                  {r.label}
                </span>
                <span className="shrink-0 font-semibold">{r.avgRoi}%</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
