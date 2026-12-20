// components/attendance/ta/TaBanner.tsx
// Cabeçalho das vistas de assiduidade no desenho de public/images/presença.jpg:
// foto desfocada com camada azul, círculo com ícone, título pequeno + destaque
// grande, linha vertical, visto verde com a frase de apoio e, por baixo de uma
// linha fina, a barra de controlos (filtros e botões) em tema escuro.

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface TaBannerProps {
  icon: LucideIcon;
  /** Título pequeno por cima do destaque (ex.: «Presenças do dia»). */
  eyebrow: string;
  /** Destaque grande (ex.: a data). */
  headline: string;
  /** Frase de apoio ao lado do visto verde. */
  message: ReactNode;
  /** Filtros e botões — usar as variantes `dark` dos campos. */
  children?: ReactNode;
}

export function TaBanner({
  icon: Icon,
  eyebrow,
  headline,
  message,
  children,
}: TaBannerProps) {
  return (
    <div className="relative overflow-hidden rounded-panel p-4 text-white shadow-lg sm:p-5">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 scale-110 bg-cover bg-center blur-md"
        style={{ backgroundImage: 'url(/images/assiduidade.png)' }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#16346b]/80 via-[#2a5aa8]/70 to-[#3b6fbf]/55"
      />
      <div className="relative">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-blue-500 shadow-md">
            <Icon size={30} aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="font-display text-lg font-medium leading-tight">
              {eyebrow}
            </p>
            <p
              className={cn(
                'font-display font-extrabold leading-tight',
                headline.length > 14 ? 'text-2xl' : 'text-4xl',
              )}
            >
              {headline}
            </p>
          </div>
          <span className="hidden h-16 w-px bg-white/40 sm:block" aria-hidden />
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-green-500 shadow-md">
              <Check size={22} aria-hidden />
            </span>
            <p className="max-w-xl font-body text-base font-medium leading-snug">
              {message}
            </p>
          </div>
        </div>
        {children && (
          <div className="mt-4 border-t border-white/25 pt-4 [&_label]:text-white/90">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}

/** Botão de acção azul (como «Atualizar» no desenho). */
export const BANNER_ACTION =
  '!border-0 !bg-blue-600 !text-white hover:!bg-blue-500';
/** Botão claro (como «Ver mais» no desenho). */
export const BANNER_GHOST =
  '!border-white/70 !bg-transparent !text-white hover:!bg-white/15';
