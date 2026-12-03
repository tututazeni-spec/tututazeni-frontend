// components/departments/MemberActionBar.tsx
// Cartão de acção "Adicionar colaborador" / "Transferir colaborador" no desenho
// de public/images/transferir.jpeg: fundo azul-marinho, ícone à esquerda com
// divisória vertical, título a branco, campos em cápsula translúcida e botão
// verde sólido. Sem lógica: o DetailView passa os campos e a acção.

import type { ComponentType, ReactNode } from 'react';
import { Tag } from 'lucide-react';
import { Input } from '@/components/ui/Input';

interface MemberActionBarProps {
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  title: string;
  children: ReactNode;
  actionLabel: string;
  actionIcon: ComponentType<{ size?: number; strokeWidth?: number }>;
  onAction: () => void;
  disabled?: boolean;
  loading?: boolean;
}

export function MemberActionBar({
  icon: Icon,
  title,
  children,
  actionLabel,
  actionIcon: ActionIcon,
  onAction,
  disabled,
  loading,
}: MemberActionBarProps) {
  return (
    <div className="mb-4 flex items-stretch gap-5 rounded-[24px] bg-gradient-to-r from-[#0B1B3B] to-[#14295A] px-6 py-5 text-white shadow-[0_8px_24px_rgba(21,47,89,0.25)]">
      <div className="hidden items-center border-r border-white/20 pr-5 sm:flex">
        <Icon size={36} strokeWidth={1.75} />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="mb-2 font-body text-base font-bold">{title}</h3>
        <div className="flex flex-wrap items-end gap-3">
          {children}
          <button
            type="button"
            onClick={onAction}
            disabled={disabled}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-success px-6 font-body text-sm font-bold text-white shadow-md transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            ) : (
              <ActionIcon size={18} strokeWidth={2} />
            )}
            {actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Campo "Motivo (opcional)" em cápsula escura com ícone de etiqueta. */
export function ReasonField({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="relative min-w-[160px] flex-1">
      <Tag
        size={18}
        strokeWidth={1.5}
        aria-hidden
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white"
      />
      <Input
        variant="dark"
        type="text"
        placeholder="Motivo (opcional)"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full pl-11"
      />
    </div>
  );
}
