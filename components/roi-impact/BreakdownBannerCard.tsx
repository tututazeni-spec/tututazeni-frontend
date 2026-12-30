// components/roi-impact/BreakdownBannerCard.tsx
// Card de repartição do ROI (relatório por dimensão). Desenho baseado em
// public/images/roi por departamento.jpeg, em azul-marinho: foto esbatida à
// direita, linha verde e faixas diagonais. A altura acompanha o nº de linhas.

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
    <div className="relative flex min-h-[190px] flex-col overflow-hidden rounded-panel bg-brand-dark text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)]">
      <div
        aria-hidden
        className="absolute inset-y-0 right-0 w-3/5 opacity-30 [mask-image:linear-gradient(to_right,transparent,black_60%)]"
      >
        <Image
          src={image}
          alt=""
          fill
          sizes="(min-width: 768px) 240px, 60vw"
          className="object-cover"
        />
      </div>

      {/* pb-12 reserva o espaço das faixas diagonais */}
      <div className="relative flex-1 px-5 pb-12 pt-5">
        <h4 className="font-display text-xl font-bold leading-tight">
          {title}
        </h4>
        <span aria-hidden className="mt-3 block h-0.5 w-24 bg-success" />
        {rows.length === 0 ? (
          <p className="mt-4 font-body text-sm text-white/80">Sem dados</p>
        ) : (
          <ul className="mt-4 space-y-2 font-body text-sm">
            {rows.map((r) => (
              <li
                key={String(r.key)}
                className="flex items-baseline justify-between gap-3"
              >
                <span className="min-w-0 break-words text-white/85">
                  {r.label}
                </span>
                <span className="shrink-0 font-display text-lg font-bold">
                  {r.avgRoi}%
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <svg
        aria-hidden
        viewBox="0 0 240 40"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 right-0 h-10 w-3/5"
      >
        <polygon points="0,40 240,0 240,12 80,40" fill="#fff" />
        <polygon
          points="80,40 240,12 240,40"
          className="fill-[var(--color-success)]"
        />
      </svg>
    </div>
  );
}
