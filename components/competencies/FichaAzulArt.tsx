// components/competencies/FichaAzulArt.tsx
// Ilustração do card de origem da competência (mesma imagem, cor e rotação
// de matiz do catálogo) para o canto superior direito da "Ficha Azul".

import { FEATURED_FADE_MASK, featuredVisual } from './FeaturedCompetencyCard';

export function FichaAzulArt({
  visual,
}: {
  visual: ReturnType<typeof featuredVisual>;
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute right-0 top-0 hidden h-[250px] md:block"
      style={{ aspectRatio: `${visual.t.art.w} / ${visual.t.art.h}` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={visual.image}
        alt=""
        draggable={false}
        className="h-full w-full select-none"
        style={{
          filter: visual.hueShift
            ? `hue-rotate(${visual.hueShift}deg)`
            : undefined,
          WebkitMaskImage: FEATURED_FADE_MASK,
          maskImage: FEATURED_FADE_MASK,
        }}
      />
    </div>
  );
}
