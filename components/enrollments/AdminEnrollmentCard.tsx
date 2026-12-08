// components/enrollments/EnrollmentCard.tsx
// Cartão de inscrição (separador "Inscrições") no desenho de
// public/images/candidatura3.jpg: cartão azul-marinho com círculo verde
// (foto do utilizador ou iniciais), divisor vertical, título em maiúsculas,
// pílulas, informações separadas por linhas e botões à direita.
import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { getInitials } from '@/lib/format';

export type AdminEnrollmentTone =
  'success' | 'danger' | 'orange' | 'warning' | 'info' | 'neutral';

const TONE_PILL: Record<AdminEnrollmentTone, string> = {
  success: 'bg-[#12A150] text-white',
  danger: 'bg-[#E5384F] text-white',
  orange: 'bg-[#EA6A12] text-white',
  warning: 'bg-[#B7791F] text-white',
  info: 'bg-[#2563EB] text-white',
  neutral: 'bg-[#64748B] text-white',
};

export const ADMIN_ENROLLMENT_BTN_PRIMARY =
  'inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#4CAF6A] px-5 text-sm font-bold text-white hover:bg-[#3F9A5B] disabled:opacity-50';
export const ADMIN_ENROLLMENT_BTN_DANGER =
  'inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#D32F3F] px-5 text-sm font-bold text-white hover:bg-[#B4232F] disabled:opacity-50';
export const ADMIN_ENROLLMENT_BTN_GHOST =
  'inline-flex h-10 items-center justify-center gap-2 rounded-full border border-white/50 bg-transparent px-5 text-sm font-bold text-white hover:bg-white/10 disabled:opacity-50';

export interface AdminEnrollmentInfo {
  icon: LucideIcon;
  text: string;
  danger?: boolean;
}

interface AdminEnrollmentCardProps {
  seed: number;
  /** Título do curso. */
  title: string;
  /** Linha por baixo do título (nome do utilizador). */
  subtitle?: string;
  avatar: { name: string; url?: string | null };
  /** Elemento antes das pílulas (ex.: checkbox de selecção). */
  lead?: ReactNode;
  status: { label: string; tone: AdminEnrollmentTone };
  /** Pílulas extra (ex.: Obrigatório, origem). */
  tags?: string[];
  infos: AdminEnrollmentInfo[];
  /** Linha de rodapé à esquerda (ex.: departamento). */
  footerLabel?: string;
  /** Botões do rodapé (usar as classes ADMIN_ENROLLMENT_BTN_*). */
  actions?: ReactNode;
}

export function AdminEnrollmentCard(
  props: ComponentProps<typeof AdminEnrollmentCardBody>,
) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <AdminEnrollmentCardBody {...props} />
    </Lift>
  );
}

function AdminEnrollmentCardBody({
  title,
  subtitle,
  avatar,
  lead,
  status,
  tags = [],
  infos,
  footerLabel,
  actions,
}: AdminEnrollmentCardProps) {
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
        {lead && <div className="shrink-0">{lead}</div>}
        <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#4CAF6A] text-xl font-extrabold text-white">
          {avatar.url ? (
            // Pode ser data URL (base64) — <img> nativo, como em ui/Avatar.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              loading="lazy"
              decoding="async"
              src={avatar.url}
              alt={`Foto de ${avatar.name}`}
              className="absolute inset-0 h-full w-full object-cover object-top"
            />
          ) : (
            getInitials(avatar.name, '?')
          )}
        </span>
        <span
          aria-hidden
          className="hidden h-14 w-px shrink-0 bg-white/25 sm:block"
        />

        <div className="min-w-0 flex-1">
          <h3 className="truncate font-body text-lg font-extrabold uppercase leading-tight tracking-wide text-white">
            {title}
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full px-3.5 py-1 text-xs font-bold ${TONE_PILL[status.tone]}`}
            >
              {status.label}
            </span>
            {tags.map((t) => (
              <span
                key={t}
                className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold text-white"
              >
                {t}
              </span>
            ))}
            {subtitle && (
              <span className="truncate text-sm text-white/85">{subtitle}</span>
            )}
            {footerLabel && (
              <span className="truncate text-xs text-white/60">
                {footerLabel}
              </span>
            )}
          </div>
          {/* O recuo -ml-4 + overflow-hidden esconde o separador do primeiro item de
              cada linha, para os ícones ficarem alinhados na vertical ao quebrar. */}
          <div className="mt-2.5 overflow-hidden">
          <div className="-ml-4 flex flex-wrap items-center gap-y-1">
            {infos.map(({ icon: Icon, text, danger }) => (
              <div
                key={text}
                className="flex items-center gap-2 border-l border-white/20 pl-4 pr-4"
              >
                <Icon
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
        </div>

        <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
          {actions}
        </div>
      </div>
    </div>
  );
}
