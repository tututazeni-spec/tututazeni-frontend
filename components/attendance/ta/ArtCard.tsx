// components/attendance/ta/ArtCard.tsx
//
// Cartão no desenho de public/images/dados.png: fundo branco, título grande em
// azul-marinho, texto de apoio e, à direita, a arte (curvas azul-marinho +
// documento inclinado + anel azul). `children` ficam na coluna do texto (junto
// ao título, p.ex. o botão); `body` ocupa a largura toda por baixo (formulários).

import { useId } from 'react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface ArtCardProps {
  title: string;
  description?: string;
  /** Na coluna do texto, por baixo da descrição. */
  children?: ReactNode;
  /** Largura toda, por baixo do cabeçalho com a arte. */
  body?: ReactNode;
  className?: string;
  /** Sem arte e com margens/letras reduzidas (card baixo, só texto + formulário). */
  compact?: boolean;
  /** Junto ao título (ex.: botão «i» que expande informação). */
  titleExtra?: ReactNode;
}

export function ArtCard({
  title,
  description,
  children,
  body,
  className,
  compact = false,
  titleExtra,
}: ArtCardProps) {
  const gradId = useId();
  return (
    <section
      className={cn(
        'relative overflow-hidden rounded-[20px] border border-brand-line bg-white shadow-[0_6px_20px_rgba(15,31,61,0.12)]',
        className,
      )}
    >
      <div className="relative">
        {!compact && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 hidden w-[42%] sm:block"
          >
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full"
            >
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#0b2a6b" />
                  <stop offset="1" stopColor="#0F1F3D" />
                </linearGradient>
              </defs>
              <path
                d="M 34 0 C 26 26 44 56 100 72 L 100 0 Z"
                fill={`url(#${gradId})`}
              />
              <path
                d="M 8 100 C 46 97 84 86 100 66 L 100 100 Z"
                fill="#3f67b0"
                opacity="0.85"
              />
              <path
                d="M 36 100 C 62 98 88 90 100 78 L 100 100 Z"
                fill="#0F1F3D"
              />
            </svg>
            <div className="absolute right-[12%] top-[14%] h-[56%] w-[30%] min-w-[44px] rotate-[12deg]">
              <div
                className="absolute inset-0 rounded-[14px] shadow-[0_14px_28px_rgba(0,0,0,0.35)]"
                style={{
                  backgroundImage:
                    'linear-gradient(160deg, #ffffff 0%, #dfe6f7 100%)',
                }}
              />
              <div className="absolute left-[18%] top-[18%] w-[58%] space-y-[9%]">
                <div className="h-[7px] w-[80%] rounded-full bg-brand" />
                <div className="h-[7px] w-full rounded-full bg-brand" />
                <div className="h-[7px] w-[85%] rounded-full bg-brand" />
                <div className="h-[7px] w-[60%] rounded-full bg-brand" />
              </div>
            </div>
            <div
              className="absolute bottom-[22%] right-[6%] h-[22%] w-[64%] -rotate-[14deg] rounded-[50%] border-4"
              style={{ borderColor: '#2f63c7' }}
            />
          </div>
        )}

        <div
          className={cn(
            'relative z-10',
            compact
              ? 'px-4 pb-0.5 pt-2 sm:px-5'
              : 'p-4 sm:max-w-[64%] sm:px-6 sm:py-4',
          )}
        >
          <div className="flex items-center gap-2">
            <h2
              className={cn(
                'font-display font-extrabold leading-tight text-brand',
                compact ? 'text-base sm:text-lg' : 'text-xl sm:text-2xl',
              )}
            >
              {title}
            </h2>
            {titleExtra}
          </div>
          {description && (
            <p className="mt-1 font-body text-xs leading-snug text-brand/85 sm:text-sm">
              {description}
            </p>
          )}
          {children}
        </div>
      </div>
      {body && (
        <div
          className={cn(
            'relative z-10 border-t border-brand-line',
            compact
              ? 'mt-1 px-4 pb-2 pt-1.5 sm:px-5'
              : 'px-4 pb-4 pt-3 sm:px-6',
          )}
        >
          {body}
        </div>
      )}
    </section>
  );
}
