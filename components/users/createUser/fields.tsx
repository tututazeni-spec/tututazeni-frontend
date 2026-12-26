// components/users/createUser/fields.tsx
// Campos reutilizáveis do formulário «Novo Utilizador» (apresentação).

import { useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { Combobox } from '@/components/ui/Combobox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type { ComboboxOption } from '@/components/ui/Combobox';
import type { Option } from '../createUserData';
import { IconButton } from '@/components/ui/Button';

interface FieldProps {
  label: string;
  id: string;
  type?: string;
  required?: boolean;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

// Hoisted fora de CreateUserView: definir um componente dentro doutro
// componente cria uma nova identidade de tipo a cada render — React
// desmonta e remonta toda a subárvore a cada keystroke em qualquer campo.
export function Field({
  label,
  id,
  type = 'text',
  required = false,
  value,
  onChange,
}: FieldProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  return (
    <FormField label={required ? `${label} *` : label} htmlFor={id}>
      <div className="relative">
        <Input
          id={id}
          type={isPassword && showPassword ? 'text' : type}
          value={value}
          onChange={onChange}
          className={isPassword ? 'w-full pr-11' : 'w-full'}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink"
            aria-label={showPassword ? 'Ocultar password' : 'Mostrar password'}
            title={showPassword ? 'Ocultar password' : 'Mostrar password'}
          >
            {showPassword ? (
              <EyeOff strokeWidth={1.75} size={18} />
            ) : (
              <Eye strokeWidth={1.75} size={18} />
            )}
          </button>
        )}
      </div>
    </FormField>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="col-span-2 mt-2">
      <div className="text-xs font-medium text-ink-label uppercase tracking-wide mb-3 pb-2 border-b border-border">
        {children}
      </div>
    </div>
  );
}

interface EnumSelectProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: ComboboxOption[];
  placeholder?: string;
}

export function EnumSelect({
  id,
  label,
  value,
  onChange,
  options,
  placeholder,
}: EnumSelectProps) {
  return (
    <FormField label={label} htmlFor={id}>
      <Select
        items={options}
        value={value || undefined}
        onValueChange={onChange}
        placeholder={placeholder ?? 'Selecionar…'}
        className="w-full"
      />
    </FormField>
  );
}

interface ListFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: ComboboxOption[];
  custom?: boolean;
  /** `underline` = Filtros Underline. */
  variant?: 'box' | 'underline';
}

/** Lista de escolha pesquisável que também aceita um valor escrito à mão
 *  (Combobox allowCustom): serve os campos "lista ou manual". */
export function ListField({
  id,
  label,
  value,
  onChange,
  options,
  custom = false,
  variant,
}: ListFieldProps) {
  return (
    <FormField label={label} htmlFor={id}>
      <Combobox
        variant={variant}
        items={options}
        value={value || undefined}
        onValueChange={onChange}
        placeholder="Selecionar…"
        searchPlaceholder={
          custom ? 'Escreva para filtrar ou indicar outro…' : undefined
        }
        allowCustom={custom}
      />
    </FormField>
  );
}

interface MultiPickerProps {
  id: string;
  label: string;
  options: Option[];
  loading?: boolean;
  selected: number[];
  onChange: (ids: number[]) => void;
  placeholder?: string;
}

/** Picker de múltiplas entidades (cursos/percursos/competências/permissões):
 *  Combobox para adicionar + chips removíveis. Usado 4× nesta vista. */
export function MultiPicker({
  id,
  label,
  options,
  loading,
  selected,
  onChange,
  placeholder = 'Adicionar…',
}: MultiPickerProps) {
  const selectedSet = new Set(selected);
  const available = options.filter((o) => !selectedSet.has(Number(o.value)));
  const labelFor = (pid: number) =>
    options.find((o) => Number(o.value) === pid)?.label ?? `#${pid}`;

  return (
    <FormField label={label} htmlFor={id}>
      <Combobox
        items={available}
        value={undefined}
        onValueChange={(v) => {
          const pid = Number(v);
          if (!Number.isNaN(pid)) onChange([...selected, pid]);
        }}
        placeholder={loading ? 'A carregar…' : placeholder}
        disabled={loading}
      />
      {selected.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {selected.map((pid) => (
            <span
              key={pid}
              className="inline-flex items-center gap-1 rounded-control bg-surface-sunken px-2 py-1 text-xs text-ink"
            >
              {labelFor(pid)}
              <IconButton
                icon={X}
                label="Remover"
                intent="ghost"
                size="xs"
                type="button"
                onClick={() => onChange(selected.filter((s) => s !== pid))}
              />
            </span>
          ))}
        </div>
      )}
    </FormField>
  );
}
