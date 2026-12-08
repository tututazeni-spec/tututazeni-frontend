// components/ui/ProfileRoiCard.tsx
// Card de perfil no desenho do "ROI Total" (public/images/roi total.jpeg,
// roi-impact/RoiTotalCard): degradé azul-marinho, título em maiúsculas com
// ícone, avatar no lugar do anel, colunas separadas por divisórias finas e
// faixa de nota em baixo. Usado no cabeçalho de evaluation360 (Visão Geral) e
// de career (Minha Carreira).

import { CountUp } from '@/components/ui/CountUp';
import type { ReactNode } from 'react';
import { Info, type LucideIcon } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';

export interface ProfileRoiStat {
  label: string;
  value: ReactNode;
  /** Cor do valor e do ponto (estado), como o "Crítico" do ROI Total. */
  color?: string;
}

interface ProfileRoiCardProps {
  kicker: string;
  /** Opcional: sem ícone, só o título em maiúsculas. */
  kickerIcon?: LucideIcon;
  /** Estatísticas em grelha de colunas iguais com divisórias, em vez de fluir em linha. */
  statsGrid?: boolean;
  /** Sem nome, o card mostra só o título e as colunas (sem avatar). */
  name?: string;
  avatarUrl?: string | null;
  subtitle?: string;
  stats: ProfileRoiStat[];
  note?: ReactNode;
}

export function ProfileRoiCard({
  kicker,
  kickerIcon: KickerIcon,
  statsGrid = false,
  name,
  avatarUrl,
  subtitle,
  stats,
  note,
}: ProfileRoiCardProps) {
  const t = {
    kicker: 'text-[17.6px]',
    name: 'text-[17px]',
    sub: 'text-[11.2px]',
    label: 'text-[12px]',
    value: 'text-[17px]',
    note: 'text-[12px]',
  };
  return (
    <div className="overflow-hidden rounded-panel bg-gradient-to-br from-brand via-brand-mid to-brand-dark p-4 text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)]">
      <div className="mb-2 flex items-center gap-3">
        {KickerIcon && (
          <KickerIcon className="h-6 w-6" strokeWidth={1.8} aria-hidden />
        )}
        <h3
          className={`font-display ${t.kicker} font-bold uppercase tracking-wide`}
        >
          {kicker}
        </h3>
      </div>

      <div className="flex flex-col items-center gap-4 md:flex-row md:gap-8">
        {name !== undefined && (
          <div className="shrink-0 rounded-full p-1.5 ring-[6px] ring-[#2F80ED]/70">
            <Avatar
              name={name}
              url={avatarUrl ?? undefined}
              size="lg"
              className="!h-[58px] !w-[58px]"
            />
          </div>
        )}

        <div className="min-w-0 flex-1">
          {name !== undefined && (
            <p className={`font-display ${t.name} font-bold leading-snug`}>
              {name}
            </p>
          )}
          {subtitle && (
            <p
              className={`mb-2 font-body ${t.sub} ${statsGrid ? 'text-white' : 'text-white/70'}`}
            >
              {subtitle}
            </p>
          )}
          {statsGrid ? (
            <div
              className={`grid grid-cols-2 gap-y-3 sm:grid-cols-4 lg:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.6fr)] ${name !== undefined ? 'mt-3' : ''}`}
            >
              {stats.map((s) => (
                <div
                  key={s.label}
                  className="border-white/20 px-4 first:pl-0 sm:border-l sm:first:border-l-0"
                >
                  <p className={`font-body ${t.label} text-white`}>{s.label}</p>
                  <p
                    className={`mt-1 flex items-center gap-2 font-display ${t.value} font-bold`}
                    style={s.color ? { color: s.color } : undefined}
                  >
                    {s.color && (
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: s.color }}
                      />
                    )}
                    <CountUp value={s.value} />
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div
              className={`flex flex-wrap items-stretch gap-x-8 gap-y-2 ${name !== undefined ? 'mt-2' : ''}`}
            >
              {stats.map((s, i) => (
                <div key={s.label} className="flex items-stretch gap-8">
                  {i > 0 && (
                    <div className="hidden w-px bg-white/20 sm:block" />
                  )}
                  <div>
                    <p className={`font-body ${t.label} text-white/70`}>
                      {s.label}
                    </p>
                    <p
                      className={`mt-1 flex items-center gap-2 font-display ${t.value} font-bold`}
                      style={s.color ? { color: s.color } : undefined}
                    >
                      {s.color && (
                        <span
                          className="h-4 w-4 rounded-full"
                          style={{ backgroundColor: s.color }}
                        />
                      )}
                      <CountUp value={s.value} />
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {note && (
        <div
          className={`mt-3 flex items-center gap-3 rounded-card bg-white/10 px-4 py-2 font-body ${t.note}`}
        >
          <Info className="h-5 w-5 shrink-0 text-on-brand-accent" aria-hidden />
          <span>{note}</span>
        </div>
      )}
    </div>
  );
}
