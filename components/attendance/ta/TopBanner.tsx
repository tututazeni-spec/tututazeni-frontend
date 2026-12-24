// components/attendance/ta/TopBanner.tsx
// Faixa "Top trabalhador" / "Top departamento": o nº 1 em destaque (desenho dos modelos
// toptrabalhador.jpeg e topdepartamento.jpeg) só com o colocado em 1.º lugar.

import { Clock, Crown, Users } from 'lucide-react';
import { cn } from '@/lib/cn';
import { getInitials } from '@/lib/format';
import { fmtHours } from './format';

export interface TopBannerItem {
  key: string;
  name: string;
  minutes: number;
  /** Fotografia do colaborador (só usada no "Top trabalhador"). */
  photoUrl?: string | null;
}

type Variant = 'worker' | 'department';

const VARIANTS: Record<
  Variant,
  { lead: string; word: string; image?: string; wordCls: string }
> = {
  worker: {
    lead: 'Top',
    word: 'trabalhador',
    wordCls: 'from-[#FFE08A] via-[#F2B84B] to-[#C98A1B]',
  },
  department: {
    lead: 'Top',
    word: 'departamento',
    image: '/images/topdepartamento-foto.jpg',
    wordCls: 'from-[#4FA3FF] via-[#2D8CFF] to-[#1473E6]',
  },
};

export function TopBanner({
  variant,
  items,
}: {
  variant: Variant;
  items: TopBannerItem[];
}) {
  if (items.length === 0) return null;
  const v = VARIANTS[variant];
  const [first] = items;
  const photo = variant === 'worker' ? first.photoUrl : v.image;
  const Icon = variant === 'worker' ? Crown : Users;
  return (
    <section
      aria-label={`${v.lead} ${v.word}`}
      className="@container overflow-hidden rounded-[20px] border border-brand-line bg-white shadow-[0_6px_20px_rgba(15,31,61,0.12)]"
    >
      <div className="relative flex h-[112px] items-center overflow-hidden bg-[#04163f] @2xl:h-[176px]">
        {/* Fotografia: do colaborador em 1.º lugar; no departamento, a imagem do edifício */}
        {photo ? (
          <div
            aria-hidden
            className="absolute inset-y-0 left-0 w-[44%] bg-no-repeat"
            style={{
              backgroundImage: `url("${photo}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center 22%',
            }}
          />
        ) : (
          <div
            aria-hidden
            className="absolute inset-y-0 left-0 flex w-[44%] items-center justify-center bg-gradient-to-br from-[#2f63c7] to-[#0a2260] pr-[8%] font-display text-4xl font-extrabold text-white/90 @2xl:text-6xl"
          >
            {getInitials(first.name)}
          </div>
        )}
        {/* Painel azul com corte diagonal */}
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-br from-[#04163f] via-[#0a2260] to-[#0e3180]"
          style={{ clipPath: 'polygon(40% 0, 100% 0, 100% 100%, 31% 100%)' }}
        />
        {/* Fita dourada curva */}
        <svg
          aria-hidden
          viewBox="0 0 200 100"
          preserveAspectRatio="none"
          className="absolute bottom-0 right-0 h-[70%] w-[22%]"
        >
          <defs>
            <linearGradient
              id={`ribbon-${variant}`}
              x1="0"
              y1="1"
              x2="1"
              y2="0"
            >
              <stop offset="0" stopColor="#0B5E43" />
              <stop offset="0.5" stopColor="#12946B" />
              <stop offset="1" stopColor="#6FE0B0" />
            </linearGradient>
          </defs>
          <path
            d="M20 100 C 90 96, 160 66, 200 18 L 200 52 C 168 82, 110 100, 70 100 Z"
            fill={`url(#ribbon-${variant})`}
          />
        </svg>

        {/* Mesmo degradê dourado da palavra "trabalhador", para a coroa */}
        <svg aria-hidden width="0" height="0" className="absolute">
          <defs>
            <linearGradient id="crown-gold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFE08A" />
              <stop offset="0.5" stopColor="#F2B84B" />
              <stop offset="1" stopColor="#C98A1B" />
            </linearGradient>
          </defs>
        </svg>

        <div className="relative z-10 ml-[40%] flex min-w-0 flex-1 items-center gap-2 pr-2 @2xl:gap-4 @2xl:pr-4">
          <Icon
            size={52}
            strokeWidth={1.2}
            aria-hidden
            fill={variant === 'worker' ? 'url(#crown-gold)' : 'currentColor'}
            stroke={variant === 'worker' ? 'url(#crown-gold)' : 'currentColor'}
            className="h-8 w-8 shrink-0 text-white @2xl:h-[52px] @2xl:w-[52px]"
          />
          <span
            aria-hidden
            className="h-12 w-0.5 shrink-0 bg-white/70 @2xl:h-[72px]"
          />
          <div className="min-w-0 flex-1 text-white">
            <p className="whitespace-nowrap font-display text-lg font-extrabold leading-tight @2xl:text-3xl">
              {v.lead}{' '}
              <span
                className={cn(
                  'bg-gradient-to-b bg-clip-text text-transparent',
                  v.wordCls,
                )}
              >
                {v.word}
              </span>
            </p>
            <p
              className="mt-1 truncate font-body text-sm font-medium @2xl:text-xl"
              title={first.name}
            >
              {first.name}
            </p>
          </div>
          <div className="relative mr-1 flex shrink-0 items-center gap-1 rounded-2xl border border-[#4a74c9]/60 bg-[#0a2260]/70 px-2.5 py-2 text-white shadow-[0_0_18px_rgba(47,99,199,0.45)] @2xl:mr-5 @2xl:gap-2 @2xl:px-5 @2xl:py-4">
            <Clock
              className="h-4 w-4 @2xl:h-6 @2xl:w-6"
              size={26}
              strokeWidth={2.2}
              aria-hidden
            />
            <span className="font-display text-base font-extrabold tabular-nums @2xl:text-3xl">
              {fmtHours(first.minutes)}
            </span>
            <span
              aria-hidden
              className="absolute inset-x-6 bottom-0 h-0.5 bg-gradient-to-r from-transparent via-[#2BD39B] to-transparent"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
