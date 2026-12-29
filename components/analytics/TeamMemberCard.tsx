// components/analytics/TeamMemberCard.tsx
// Card de colaborador no desenho de public/images/equipa.jpeg, com a altura
// da linha de equipa (62px).

import { useId } from 'react';

interface TeamMemberCardProps {
  name: string;
  subtitle: string;
  photoUrl?: string | null;
}

export function TeamMemberCard({
  name,
  subtitle,
  photoUrl,
}: TeamMemberCardProps) {
  const id = useId();
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .filter((_, i, all) => i === 0 || i === all.length - 1)
    .join('');

  // As duas pontas são SVG nas coordenadas da referência; o texto é HTML para
  // manter o tamanho de letra da linha em qualquer largura.
  return (
    <div
      className="flex h-[62px] items-center overflow-hidden rounded-card border border-border"
      style={{ background: 'linear-gradient(135deg, #f4f6fb, #e6ecf6)' }}
    >
      <svg viewBox="11 11 430 248" aria-hidden className="h-full shrink-0">
        <defs>
          <clipPath id={`${id}-photo`}>
            <path d="M11 11H377Q383 28 379 46L315 215L330 259H11Z" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${id}-photo)`}>
          {photoUrl ? (
            <image
              href={photoUrl}
              x="11"
              y="11"
              width="370"
              height="248"
              preserveAspectRatio="xMidYMin slice"
            />
          ) : (
            <>
              <rect x="11" y="11" width="370" height="248" fill="#0f1f3d" />
              <text
                x="180"
                y="163"
                textAnchor="middle"
                fontSize="84"
                fontWeight="700"
                fill="#fff"
              >
                {initials}
              </text>
            </>
          )}
        </g>
        <path
          d="M377 11H415Q421 29 413 45L319 232L313 216L379 46Q383 28 377 11Z"
          fill="#15a85a"
        />
        <path
          d="M415 11H429Q435 29 427 44L323 238L319 232L413 45Q421 29 415 11Z"
          fill="#0b7a45"
        />
      </svg>

      <div className="min-w-0 flex-1 pl-3">
        <div
          className="truncate text-sm font-bold"
          style={{ color: '#0b2250' }}
        >
          {name}
        </div>
        <div className="truncate text-xs" style={{ color: '#0b2250' }}>
          {subtitle}
        </div>
        <div
          className="mt-1 h-0.5 w-12 rounded-full"
          style={{ background: '#22b866' }}
        />
      </div>

      <svg viewBox="960 11 310 248" aria-hidden className="h-full shrink-0">
        <defs>
          <linearGradient id={`${id}-fade`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#000" />
            <stop offset="0.35" stopColor="#fff" />
          </linearGradient>
          <mask id={`${id}-city`} maskContentUnits="objectBoundingBox">
            <rect width="1" height="1" fill={`url(#${id}-fade)`} />
          </mask>
        </defs>
        <image
          href="/images/equipa-cidade.jpg"
          x="1008"
          y="11"
          width="262"
          height="248"
          preserveAspectRatio="none"
          mask={`url(#${id}-city)`}
        />
        <path d="M985 259L1270 160V196L1076 259Z" fill="#0b2250" />
        <path d="M1076 259L1270 196V259Z" fill="#17a558" />
      </svg>
    </div>
  );
}
