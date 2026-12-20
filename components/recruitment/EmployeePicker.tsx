// components/recruitment/EmployeePicker.tsx
// Escolha de um colaborador por pesquisa no diretório interno (GET /users/directory).
// Usado para o colaborador substituído, o recrutador e o gestor da vaga.

'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { useDirectoryUsers } from '@/components/onboarding/planData';
import { Input } from '@/components/ui/Input';
import { IconButton } from '@/components/ui/Button';
import { NativeSelect } from '@/components/ui/NativeSelect';

export interface EmployeePickerProps {
  id: string;
  value: number | undefined;
  /** Nome a mostrar quando já há um valor (ex.: ao editar). */
  initialLabel?: string;
  onChange: (userId: number | undefined) => void;
  /** Chamado com id e nome ao escolher (para quem gere uma lista de pessoas). */
  onPick?: (user: { id: number; fullName: string }) => void;
  placeholder?: string;
  /** `underline` = Filtros Underline (só linha por baixo), para barras de filtros. */
  variant?: 'box' | 'underline' | 'dark';
}

export function EmployeePicker({
  id,
  value,
  initialLabel,
  onChange,
  onPick,
  placeholder = 'Escreva o nome para procurar…',
  variant = 'box',
}: EmployeePickerProps) {
  const [search, setSearch] = useState('');
  const [label, setLabel] = useState(initialLabel ?? '');
  const searching = search.trim().length >= 2;
  const { users, loading } = useDirectoryUsers(search, searching);

  if (value !== undefined) {
    return (
      <div
        className={
          variant === 'dark'
            ? 'flex min-h-[44px] items-center gap-2 rounded-full bg-white/10 px-4 text-white'
            : variant === 'underline'
              ? 'flex min-h-[44px] items-center gap-2 border-b border-brand-line px-1 pb-2.5 pt-3'
              : 'flex items-center gap-2 rounded-control border-[1.5px] border-border-strong bg-surface px-3 py-2'
        }
      >
        <span
          className={
            variant === 'dark'
              ? 'min-w-0 flex-1 truncate font-body text-sm text-white'
              : 'min-w-0 flex-1 truncate font-body text-sm text-ink'
          }
        >
          {label || `Colaborador #${value}`}
        </span>
        <IconButton
          icon={X}
          label="Remover seleção"
          intent="ghost"
          size="compact"
          type="button"
          onClick={() => {
            onChange(undefined);
            setLabel('');
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Input
        id={id}
        variant={
          variant === 'underline' || variant === 'dark' ? variant : undefined
        }
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
      />
      {searching && (
        <NativeSelect
          className="w-full"
          variant={variant === 'dark' ? undefined : variant}
          aria-label="Resultados da pesquisa"
          value=""
          onChange={(e) => {
            const picked = users.find((u) => String(u.id) === e.target.value);
            if (!picked) return;
            setLabel(picked.fullName);
            onPick?.({ id: picked.id, fullName: picked.fullName });
            onChange(picked.id);
            setSearch('');
          }}
        >
          <option value="">
            {loading
              ? 'A procurar…'
              : users.length === 0
                ? 'Nenhum colaborador encontrado'
                : 'Escolha um colaborador'}
          </option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.fullName}
              {u.position?.name ? ` — ${u.position.name}` : ''}
            </option>
          ))}
        </NativeSelect>
      )}
    </div>
  );
}
