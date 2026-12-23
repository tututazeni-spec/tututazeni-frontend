// components/attendance/ta/shared.tsx
// Peças partilhadas pelas abas do módulo Time & Attendance (reutilizam o design system de components/ui).

'use client';

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import Image from 'next/image';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Select } from '@/components/ui/Select';
import { Building2 } from 'lucide-react';
import { useDepartmentOptions } from '@/components/evaluation/filterOptions';
import { cn } from '@/lib/cn';

/** Cartão «vidro»: fundo desfocado e painel translúcido (desenho da Escala da Equipa). */
export function GlassShell({ children }: { children: ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden rounded-[28px] border border-white/60 bg-gradient-to-br from-[#8FA9CF] via-[#C3D3EA] to-[#7F9CC8] p-3 shadow-[0_12px_32px_rgba(15,31,61,0.25)] sm:p-5">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <Image
          src="/images/login-bg.jpg"
          alt=""
          fill
          sizes="(min-width: 1024px) 900px, 100vw"
          className="scale-110 object-cover blur-[14px]"
        />
        <span className="absolute inset-0 bg-gradient-to-br from-[#5F82B8]/55 via-[#9DB5DA]/45 to-[#4F74AE]/55" />
      </div>
      <div className="space-y-4 rounded-[24px] border border-white/60 bg-white/25 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),inset_0_0_30px_rgba(255,255,255,0.25),0_8px_30px_rgba(15,31,61,0.18)] backdrop-blur-xl backdrop-saturate-150 sm:p-5">
        {children}
      </div>
    </section>
  );
}

/** Secção com título, subtítulo e acções à direita. */
export function Section({
  title,
  hint,
  actions,
  children,
  className,
  titleClassName,
}: {
  title: string;
  hint?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Substitui o tamanho/cor do título (ex.: o mesmo de «Os meus dados»). */
  titleClassName?: string;
}) {
  return (
    <section
      className={cn(
        'rounded-panel border border-border bg-surface p-4 shadow-sm sm:p-5',
        className,
      )}
    >
      <header className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2
            className={cn(
              'font-display text-base font-bold text-ink',
              titleClassName,
            )}
          >
            {title}
          </h2>
          {hint && (
            <p className="mt-0.5 font-body text-xs text-ink-muted">{hint}</p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        )}
      </header>
      {children}
    </section>
  );
}

/** Card com cabeçalho azul-marinho (igual ao dos Modelos de horário). */
export function HeroSection({
  title,
  description,
  actions,
  children,
  compact,
  hideDecor,
}: {
  title: string;
  description?: string;
  /** Botões/filtros por baixo da descrição, sobre fundo escuro. */
  actions?: ReactNode;
  children: ReactNode;
  /** Cabeçalho mais baixo (menos espaço e título mais pequeno). */
  compact?: boolean;
  /** Sem o anel verde decorativo à direita. */
  hideDecor?: boolean;
}) {
  return (
    <section className="overflow-hidden rounded-panel border border-border bg-surface shadow-md">
      <div
        className={cn(
          'relative overflow-hidden bg-gradient-to-br from-[#04163f] via-[#0a2260] to-[#0e3180] px-5 text-white sm:px-8',
          compact
            ? 'pb-7 pt-3 sm:pb-8 sm:pt-3.5'
            : 'pb-10 pt-4 sm:pb-12 sm:pt-5',
        )}
      >
        {!hideDecor && (
          <div
            aria-hidden
            className="pointer-events-none absolute -right-10 -top-12 h-52 w-52 rounded-full border-[8px] border-emerald-400/60 bg-gradient-to-br from-emerald-500/30 to-transparent blur-[1px]"
          />
        )}
        <div className={cn('relative min-w-0', !compact && 'max-w-lg')}>
          <h2
            className={cn(
              'font-display font-extrabold leading-tight',
              compact ? 'text-lg sm:text-xl' : 'text-2xl sm:text-3xl',
            )}
          >
            {title}
          </h2>
          {description && (
            <p className="mt-2 font-body text-sm leading-snug text-white/90">
              {description}
            </p>
          )}
          {actions && (
            <div className="mt-3 flex flex-wrap items-center gap-4">
              {actions}
            </div>
          )}
        </div>
      </div>
      <div
        className="relative -mt-6 bg-surface p-4 sm:p-5"
        style={{ borderTopLeftRadius: 20, borderTopRightRadius: 20 }}
      >
        {children}
      </div>
    </section>
  );
}

/** Redefine os tokens de cor para que gráficos e textos filhos fiquem legíveis sobre azul-marinho. */
const DARK_PANEL_VARS = {
  '--color-border': 'rgba(147,165,235,0.55)',
  '--color-ink': '#ffffff',
  '--color-ink-muted': 'rgba(255,255,255,0.8)',
  '--color-ink-faint': 'rgba(255,255,255,0.85)',
  '--color-surface': '#0b2a66',
  '--color-surface-sunken': 'rgba(255,255,255,0.1)',
  '--color-accent': '#22d3ee',
} as CSSProperties;

/**
 * Card de gráfico no desenho de controlo.jpeg: fundo azul-marinho em degradê,
 * ondas azuis nos cantos, título branco centrado e grelha em azul claro.
 */
export function ChartPanel({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      style={DARK_PANEL_VARS}
      className={cn(
        'relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#031a4d] via-[#021545] to-[#020f33] p-4 text-white shadow-md sm:p-6',
        className,
      )}
    >
      <svg
        aria-hidden
        viewBox="0 0 400 300"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <defs>
          <linearGradient id="cp-wave" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0a4fd6" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#1e7bff" stopOpacity="0.95" />
          </linearGradient>
        </defs>
        <path d="M290 0H400V110C370 60 330 20 290 0Z" fill="url(#cp-wave)" />
        <path
          d="M170 300C230 270 290 270 340 245C370 230 390 215 400 205V300Z"
          fill="url(#cp-wave)"
        />
      </svg>
      <div className="relative">
        <h2 className="mb-4 text-center font-display text-xl font-bold leading-tight sm:text-2xl">
          {title}
        </h2>
        {children}
      </div>
    </section>
  );
}

/** Grelha de KPIs responsiva. */
export function KpiGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>
  );
}

/** Janela modal com rodapé de acções (Cancelar + acção principal). */
export function TaModal({
  open,
  onClose,
  title,
  description,
  children,
  submitLabel = 'Guardar',
  onSubmit,
  loading,
  disabled,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  submitLabel?: string;
  onSubmit?: () => void;
  loading?: boolean;
  disabled?: boolean;
  wide?: boolean;
}) {
  return (
    <Modal open={open} onOpenChange={(o) => !o && onClose()}>
      <ModalContent
        title={title}
        description={description}
        className={wide ? 'max-w-3xl' : undefined}
      >
        <div className="space-y-3">{children}</div>
        {onSubmit && (
          <div className="mt-5 flex justify-end gap-2">
            <Button intent="secondary" type="button" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={onSubmit}
              loading={loading}
              disabled={disabled}
            >
              {submitLabel}
            </Button>
          </div>
        )}
      </ModalContent>
    </Modal>
  );
}

/** Re-renderiza a cada `ms` (relógio em tempo real). */
export function useNow(ms = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

/** Tabela simples e acessível com cabeçalho fixo e scroll horizontal. */
export function SimpleTable({
  columns,
  children,
  caption,
}: {
  columns: string[];
  children: ReactNode;
  caption?: string;
}) {
  return (
    <div className="overflow-x-auto rounded-card border border-border">
      <table className="w-full min-w-[640px] border-collapse font-body text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-surface-sunken text-left text-xs uppercase tracking-wide text-ink-muted">
          <tr>
            {columns.map((c) => (
              <th
                key={c}
                scope="col"
                className="whitespace-nowrap px-3 py-2 font-semibold"
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border text-ink">{children}</tbody>
      </table>
    </div>
  );
}

export const TD = 'px-3 py-2 align-middle';

/** Cor de texto para saldos: negativo a vermelho, positivo a verde. */
export function balanceClass(min: number): string {
  if (min < 0) return 'text-danger-ink';
  if (min > 0) return 'text-success-ink';
  return 'text-ink-muted';
}

const ALL_DEPARTMENTS = 'ALL';

/** Filtro por departamento (árvore de GET /departments/tree). Valor vazio = todos. */
export function DepartmentSelect({
  value,
  onChange,
  id = 'ta-department',
  variant,
  className,
}: {
  value: number | undefined;
  onChange: (id: number | undefined) => void;
  id?: string;
  variant?: 'box' | 'underline' | 'dark';
  className?: string;
}) {
  const options = useDepartmentOptions();
  if (variant === 'underline' || variant === 'dark') {
    return (
      <Select
        variant={variant}
        className={className}
        icon={Building2}
        items={[
          { value: ALL_DEPARTMENTS, label: 'Todos os departamentos' },
          ...options.map((o) => ({ value: String(o.value), label: o.label })),
        ]}
        value={value === undefined ? ALL_DEPARTMENTS : String(value)}
        onValueChange={(v) =>
          onChange(v === ALL_DEPARTMENTS ? undefined : Number(v))
        }
      />
    );
  }
  return (
    <NativeSelect
      id={id}
      variant={variant}
      aria-label="Departamento"
      value={value === undefined ? '' : String(value)}
      onChange={(e) =>
        onChange(e.target.value ? Number(e.target.value) : undefined)
      }
    >
      <option value="">Todos os departamentos</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </NativeSelect>
  );
}
