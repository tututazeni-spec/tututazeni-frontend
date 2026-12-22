// components/attendance/ta/shared.tsx
// Peças partilhadas pelas abas do módulo Time & Attendance (reutilizam o design system de components/ui).

'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Image from 'next/image';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Select } from '@/components/ui/Select';
import { Building2 } from 'lucide-react';
import { useDepartmentOptions } from '@/components/evaluation/filterOptions';
import { cn } from '@/lib/cn';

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
}: {
  title: string;
  description?: string;
  /** Botões/filtros por baixo da descrição, sobre fundo escuro. */
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-panel border border-border bg-surface shadow-md">
      <div className="relative overflow-hidden bg-gradient-to-br from-[#04163f] via-[#0a2260] to-[#0e3180] px-5 pb-10 pt-4 text-white sm:px-8 sm:pb-12 sm:pt-5">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-12 h-52 w-52 rounded-full border-[8px] border-emerald-400/60 bg-gradient-to-br from-emerald-500/30 to-transparent blur-[1px]"
        />
        <Image
          src="/images/calendario.jpeg"
          alt=""
          aria-hidden
          width={768}
          height={512}
          className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-2/5 object-cover sm:block lg:w-1/3"
          style={{
            maskImage: 'linear-gradient(to right, transparent, #000 35%)',
            WebkitMaskImage: 'linear-gradient(to right, transparent, #000 35%)',
          }}
        />
        <div className="relative min-w-0 max-w-lg">
          <h2 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">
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
