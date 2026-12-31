// components/trainings/TrainerDetailModal.tsx
// Ficha completa do Formador (design formador4.jpeg) — mostra todos os
// dados preenchidos no "Novo formador" (TrainerFormModal). Abre ao clicar
// no cartão da lista.

'use client';

import { formatAmount, platformCurrency } from '@/lib/format';
import type { ReactNode } from 'react';
import { Building2, Contact, Mail, Phone, type LucideIcon } from 'lucide-react';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { TRAINER_STATUS_CFG, TRAINER_TYPE_LABEL } from './constants';
import type { Trainer } from './types';

export interface TrainerDetailModalProps {
  trainer: Trainer;
  onClose: () => void;
  onEdit: (trainer: Trainer) => void;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

const GREEN = '#16A34A';
const PANEL =
  'rounded-2xl border border-white/15 bg-white/5 p-4 backdrop-blur-sm';

/** Linha de contacto: ícone + rótulo + valor, sobre fundo azul-marinho. */
function InfoRow({
  icon: Icon,
  label,
  children,
}: {
  icon?: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      {Icon ? (
        <Icon
          size={22}
          strokeWidth={1.5}
          className="mt-0.5 flex-shrink-0 text-white"
        />
      ) : (
        <span className="w-[22px] flex-shrink-0" />
      )}
      <div className="min-w-0">
        <div className="text-base font-semibold leading-tight">{label}</div>
        <div className="break-words text-sm text-white/90">{children}</div>
      </div>
    </div>
  );
}

/** Painel translúcido com ícone + título + conteúdo. */
function InfoPanel({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className={PANEL}>
      <div className="mb-2 font-display text-base font-bold">{label}</div>
      <div className="text-sm text-white/90">{children}</div>
    </div>
  );
}

function Lines({ value }: { value: string | null }) {
  const items = (value ?? '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  if (items.length === 0) return <>—</>;
  return (
    <ul className="space-y-0.5">
      {items.map((i) => (
        <li key={i}>• {i}</li>
      ))}
    </ul>
  );
}

function Chips({ items }: { items: string[] }) {
  if (items.length === 0) return <>—</>;
  return (
    <ul className="space-y-0.5">
      {items.map((i) => (
        <li key={i}>• {i}</li>
      ))}
    </ul>
  );
}

export function TrainerDetailModal({
  trainer: t,
  onClose,
  onEdit,
}: TrainerDetailModalProps) {
  const active = t.status === 'ACTIVE';
  const isFile = !!t.documentUrl?.startsWith('data:');
  // Mesma fotografia do card da lista.
  const photoUrl = t.photoUrl ?? t.user?.avatarUrl;

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={t.name}
        hideHeading
        navyClose
        className="max-h-[90vh] max-w-4xl overflow-y-auto !border-0 !bg-[#0F1F3D] !p-0 text-white"
      >
        {/* Topo: fotografia com curva verde + dados principais */}
        <div className="flex min-h-[340px] flex-col md:flex-row">
          <div className="relative min-h-[260px] md:w-[42%] md:shrink-0">
            <div
              aria-hidden
              className="absolute inset-y-0 left-0 w-[106%]"
              style={{
                background: GREEN,
                clipPath: 'ellipse(100% 125% at 0% 0%)',
              }}
            />
            <div
              className="absolute inset-y-0 left-0 w-[103%] bg-slate-200"
              style={{ clipPath: 'ellipse(100% 125% at 0% 0%)' }}
            >
              {photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoUrl}
                  alt={t.name}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#1B3566] text-6xl font-bold text-white/80">
                  {initials(t.name)}
                </div>
              )}
            </div>
          </div>

          <div className="relative flex min-w-0 flex-1 flex-col gap-3 py-6 pl-8 pr-14">
            <span
              className="inline-flex w-fit items-center gap-1.5 rounded-full px-4 py-1.5 text-base font-semibold text-white"
              style={{ background: GREEN }}
            >
              Formador
            </span>
            <h2 className="break-words font-display text-4xl font-extrabold leading-tight">
              {t.name}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-1.5 text-sm font-semibold text-white">
                {TRAINER_TYPE_LABEL[t.type]}
              </span>
              <span className="inline-flex items-center gap-1.5 px-1 py-1.5 text-sm font-semibold text-white">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    active ? 'bg-emerald-300' : 'bg-white/60'
                  }`}
                />
                {TRAINER_STATUS_CFG[t.status].label}
              </span>
            </div>
            <div className="my-1 h-px w-full bg-white/20">
              <div className="h-px w-1/6" style={{ background: GREEN }} />
            </div>
            <div className="space-y-3">
              {t.type === 'INTERNAL' && (
                <InfoRow label="Colaborador associado">
                  {t.user?.fullName ?? '—'}
                </InfoRow>
              )}
              <InfoRow icon={Building2} label="Entidade">
                {t.entity || '—'}
              </InfoRow>
              <InfoRow icon={Mail} label="E-mail">
                {t.email || '—'}
              </InfoRow>
              <InfoRow icon={Contact} label="NIF">
                {t.nif || '—'}
              </InfoRow>
              <InfoRow icon={Phone} label="Telefone">
                {t.phone || '—'}
              </InfoRow>
            </div>
          </div>
        </div>

        {/* Painéis — grelha 3×3, todos com a mesma dimensão */}
        <div className="grid auto-rows-fr gap-3 px-6 pt-2 md:grid-cols-3 [&>div]:min-h-[120px]">
          <InfoPanel label="Especialidades">
            <Chips items={t.specialties} />
          </InfoPanel>
          <InfoPanel label="Áreas de formação">
            <Chips items={t.trainingAreas} />
          </InfoPanel>
          <InfoPanel label="Certificações">
            <Lines value={t.certifications} />
          </InfoPanel>
          <InfoPanel label="Experiência profissional">
            <Lines value={t.professionalExperience} />
          </InfoPanel>
          <InfoPanel label="Experiência como formador">
            <Lines value={t.trainerExperience} />
          </InfoPanel>
          <InfoPanel label="Observações">
            <span className="whitespace-pre-wrap">{t.notes || '—'}</span>
          </InfoPanel>
          <InfoPanel label={`Custo/hora (${platformCurrency()})`}>
            {t.hourlyCost != null ? formatAmount(t.hourlyCost) : '—'}
          </InfoPanel>
          <InfoPanel label="Disponibilidade">{t.availability || '—'}</InfoPanel>
          <InfoPanel label="Documentação">
            {t.documentUrl ? (
              <a
                href={t.documentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all underline"
              >
                {isFile ? 'Abrir ficheiro' : t.documentUrl}
              </a>
            ) : (
              '—'
            )}
          </InfoPanel>
        </div>

        {t.stats && (
          <div
            className={`mx-6 mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 ${PANEL}`}
          >
            {[
              ['Formações', t.stats.trainingsAssigned],
              ['Sessões', t.stats.sessionsAssigned],
              ['Horas', t.stats.hoursMinistered],
              [
                'Avaliação',
                t.stats.avgRating ? t.stats.avgRating.toFixed(1) : '—',
              ],
            ].map(([label, value]) => (
              <div key={label}>
                <div className="text-xs text-white/70">{label}</div>
                <div className="text-lg font-semibold">{value}</div>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-3 p-6">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full border border-white/70 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={() => onEdit(t)}
            className="flex-1 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#0F1F3D] transition-colors hover:bg-white/90"
          >
            Editar
          </button>
        </div>
      </ModalContent>
    </Modal>
  );
}
