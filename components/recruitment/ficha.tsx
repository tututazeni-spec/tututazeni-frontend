// components/recruitment/ficha.tsx
// Desenho partilhado das fichas de detalhe do recrutamento (vaga e candidatura).

import type { CSSProperties, ReactNode } from 'react';
import { modelBackground } from '@/components/competencies/ModelBanner';

// Mesmo desenho da ficha do detalhe do modelo de competências (ModelBanner).
export const NAVY = '#0F1F3D';
export const LABEL =
  'font-body text-[11px] font-semibold uppercase tracking-wide text-[#0F1F3D]/60';

export function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className={LABEL}>{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap break-words font-body text-sm text-[#374151]">
        {value || '—'}
      </dd>
    </div>
  );
}

export function Stat({
  label,
  value,
  small = false,
}: {
  label: string;
  value: ReactNode;
  small?: boolean;
}) {
  return (
    <div className="rounded-card border border-[#0F1F3D]/10 bg-white/70 px-4 py-3">
      <dt className={LABEL}>{label}</dt>
      <dd
        className={`mt-1 break-words font-display font-extrabold leading-tight ${
          small ? 'text-base' : 'text-2xl'
        }`}
        style={{ color: NAVY }}
      >
        {value}
      </dd>
    </div>
  );
}

export function Panel({ children }: { children: ReactNode }) {
  return (
    <dl className="grid gap-x-6 gap-y-4 rounded-card border border-[#0F1F3D]/10 bg-white/60 p-4 sm:grid-cols-2 lg:grid-cols-3">
      {children}
    </dl>
  );
}

export const CARD =
  'space-y-3 rounded-card border border-[#0F1F3D]/10 bg-white/60 p-4';

export function Group({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h3 className="flex items-center gap-2 font-display text-base font-extrabold text-[#0F1F3D]">
        <span aria-hidden className="h-4 w-1 rounded-full bg-[#0F1F3D]" />
        {title}
      </h3>
      {children}
    </section>
  );
}

export function TextBlock({
  title,
  text,
}: {
  title: string;
  text: string | null;
}) {
  if (!text) return null;
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  return (
    <div className={CARD}>
      <h4 className={LABEL}>{title}</h4>
      {lines.length > 1 ? (
        <ul className="mt-1 list-disc space-y-0.5 pl-5 font-body text-sm text-[#374151]">
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 whitespace-pre-wrap font-body text-sm text-[#374151]">
          {text}
        </p>
      )}
    </div>
  );
}

export const FICHA_CLASS =
  'max-h-[90vh] max-w-4xl overflow-y-auto p-0 [&>button[aria-label=Fechar]]:z-20 [&>button[aria-label=Fechar]]:rounded-full [&>button[aria-label=Fechar]]:bg-[#0F1F3D] [&>button[aria-label=Fechar]]:p-1.5 [&>button[aria-label=Fechar]]:shadow-md';

export const fichaStyle = (): CSSProperties =>
  ({
    background: modelBackground(),
    '--color-brand-ink': NAVY,
    '--color-brand': NAVY,
    '--color-brand-hover': NAVY,
    '--color-brand-active': NAVY,
  }) as CSSProperties;

export function Chips({
  title,
  items,
  solid = false,
  plain = false,
}: {
  title: string;
  items: string[] | null;
  solid?: boolean;
  plain?: boolean;
}) {
  if (!items || items.length === 0) return null;
  if (plain)
    return (
      <div>
        <h4 className={LABEL}>{title}</h4>
        <ul className="mt-1 space-y-0.5 font-body text-sm text-[#374151]">
          {items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </div>
    );
  return (
    <div>
      <h4 className={LABEL}>{title}</h4>
      <ul className="mt-1.5 flex flex-wrap gap-1.5">
        {items.map((i) => (
          <li
            key={i}
            className={`rounded-pill px-3 py-0.5 font-body text-xs font-medium ${
              solid
                ? 'bg-[#0F1F3D] text-white'
                : 'border border-[#0F1F3D]/40 text-[#0F1F3D]'
            }`}
          >
            {i}
          </li>
        ))}
      </ul>
    </div>
  );
}
