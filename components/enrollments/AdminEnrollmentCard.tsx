// components/enrollments/EnrollmentCard.tsx
// Cartão de inscrição (separador "Inscrições") no desenho de
// public/images/candidatura.jpeg: foto redonda do utilizador à esquerda
// (ou iniciais sobre o gradiente da paleta), nome a negrito, curso por baixo,
// estado em pílula suave com ponto à direita, e botões na linha de baixo.

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { PALETTE } from '@/components/onboarding/TemplateCard';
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

const NAVY_PALETTE: [string, string, string, string] = [
  '#1B2F57',
  '#15264A',
  '#0F1F3D',
  '#0F1F3D',
];

export const ADMIN_ENROLLMENT_BTN_PRIMARY =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-brand px-3.5 text-sm font-semibold text-white hover:bg-[#1B2F57] disabled:opacity-50';
export const ADMIN_ENROLLMENT_BTN_GHOST =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-control border border-brand-line bg-surface px-3 text-sm font-semibold text-brand hover:bg-brand-soft disabled:opacity-50';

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

export function AdminEnrollmentCard({
  seed,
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
  const paletteIdx = Math.abs(seed) % PALETTE.length;
  // Os tons azuis da paleta (azul e índigo) passam a azul marinho da marca.
  const palette =
    paletteIdx === 0 || paletteIdx === 6 ? NAVY_PALETTE : PALETTE[paletteIdx];

  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-panel border border-brand-line bg-surface p-4 shadow-[0_6px_18px_rgba(15,31,61,0.08)]">
      {/* Linha 1: foto redonda + nome/curso à esquerda, estado à direita */}
      <div className="flex items-start gap-3">
        {lead && <div className="mt-4 shrink-0">{lead}</div>}
        <span
          className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full text-lg font-extrabold text-white"
          style={{
            background: `linear-gradient(150deg, ${palette[0]} 0%, ${palette[1]} 55%, ${palette[2]} 100%)`,
          }}
        >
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
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-body text-lg font-extrabold leading-tight text-brand">
            {title}
          </h3>
          {subtitle && (
            <p className="truncate text-sm leading-tight text-brand-muted">
              {subtitle}
            </p>
          )}
          {footerLabel && (
            <p className="mt-0.5 truncate text-xs text-brand-muted">
              {footerLabel}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
          {tags.map((t) => (
            <span
              key={t}
              className="inline-flex items-center rounded-full bg-[#6366F1] px-3 py-0.5 text-xs font-semibold text-white"
            >
              {t}
            </span>
          ))}
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${TONE_PILL[status.tone]}`}
          >
            {status.label}
          </span>
        </div>
      </div>

      {/* Linha 2: informações + botões */}
      <div className="mt-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-t border-brand-line pt-2.5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1">
          {infos.map(({ icon: Icon, text, danger }) => (
            <div key={text} className="flex items-center gap-1.5">
              <Icon
                size={15}
                strokeWidth={1.75}
                className={`shrink-0 ${danger ? 'text-[#E5384F]' : 'text-brand-muted'}`}
              />
              <span
                className={`text-[13px] font-medium ${danger ? 'text-danger-ink' : 'text-brand'}`}
              >
                {text}
              </span>
            </div>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      </div>
    </div>
  );
}
