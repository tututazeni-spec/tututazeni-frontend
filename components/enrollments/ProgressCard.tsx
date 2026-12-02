// components/enrollments/ProgressCard.tsx
// Cartão da aba "Progresso" (equipa e departamentos/unidades) no desenho de
// public/images/candidatura3.jpg: cartão azul-marinho com círculo verde
// (foto do membro, iniciais ou ícone), título em maiúsculas, etiqueta verde,
// informações separadas por linhas e barra de progresso à direita.

import type { LucideIcon } from 'lucide-react';
import { Building2 } from 'lucide-react';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { getInitials } from '@/lib/format';

export interface ProgressInfo {
  icon: LucideIcon;
  text: string;
  danger?: boolean;
}

interface ProgressCardProps {
  seed: number;
  title: string;
  subtitle?: string;
  /** Etiqueta da pílula do topo (ex.: "Departamento", "Equipa"). */
  tag: string;
  /** Ícone do círculo ao lado do título. */
  icon?: LucideIcon;
  /** Com avatar, o círculo mostra a foto (ou as iniciais); sem, o ícone. */
  avatar?: { name: string; url?: string | null };
  infos: ProgressInfo[];
  /** Barra de progresso no rodapé, 0–100. */
  progress: { value: number; label: string };
}

export function ProgressCard({
  title,
  subtitle,
  tag,
  icon: Icon = Building2,
  avatar,
  infos,
  progress,
}: ProgressCardProps) {

  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-panel bg-[#0B1A3B] py-4 pl-6 pr-4 text-white shadow-[0_6px_18px_rgba(15,31,61,0.25)]">
      {/* Fundo do desenho: azul-marinho com faixas diagonais e borda verde à esquerda */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(115deg, rgba(255,255,255,0) 58%, rgba(255,255,255,0.06) 58%, rgba(255,255,255,0.06) 72%, rgba(255,255,255,0) 72%, rgba(255,255,255,0) 80%, rgba(255,255,255,0.05) 80%)',
        }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-1.5 bg-[#4CAF6A]"
      />
      <div className="relative flex flex-wrap items-center gap-x-4 gap-y-3 sm:flex-nowrap">
        <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#4CAF6A] text-xl font-extrabold text-white">
          {avatar?.url ? (
            // Pode ser data URL (base64) — <img> nativo, como em ui/Avatar.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              loading="lazy"
              decoding="async"
              src={avatar.url}
              alt={`Foto de ${avatar.name}`}
              className="absolute inset-0 h-full w-full object-cover object-top"
            />
          ) : avatar ? (
            getInitials(avatar.name, '?')
          ) : (
            <Icon size={28} strokeWidth={1.75} />
          )}
        </span>
        <span aria-hidden className="hidden h-14 w-px shrink-0 bg-white/25 sm:block" />

        <div className="min-w-0 flex-1">
          <h3 className="truncate font-body text-lg font-extrabold uppercase leading-tight tracking-wide text-white">{title}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-[#4CAF6A] px-3.5 py-1 text-xs font-bold text-white">
              {tag}
            </span>
            {subtitle && (
              <span className="truncate text-sm text-white/85">{subtitle}</span>
            )}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-y-1">
            {infos.map(({ icon: InfoIcon, text, danger }, i) => (
              <div
                key={text}
                className={`flex items-center gap-2 ${i > 0 ? 'ml-4 border-l border-white/20 pl-4' : ''}`}
              >
                <InfoIcon
                  size={16}
                  strokeWidth={1.75}
                  className={`shrink-0 ${danger ? 'text-red-300' : 'text-white/80'}`}
                />
                <span
                  className={`text-[13px] ${danger ? 'font-semibold text-red-300' : 'text-white/90'}`}
                >
                  {text}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="w-full min-w-[180px] shrink-0 sm:w-56">
          <p className="pb-1 text-xs text-white/70">{progress.label}</p>
          <div className="flex items-center gap-3">
            <ProgressBar
              value={progress.value}
              color="#4CAF6A"
              className="flex-1"
            />
            <span className="text-sm font-bold tabular-nums text-white">
              {Math.round(progress.value)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
