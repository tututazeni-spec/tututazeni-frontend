// components/recruitment/TagListField.tsx
// Escolha múltipla com lista de sugestões e valor livre: o Combobox adiciona à lista e os
// valores escolhidos aparecem como etiquetas removíveis por baixo.

'use client';

import { X } from 'lucide-react';
import { Combobox, type ComboboxOption } from '@/components/ui/Combobox';
import { FormField } from '@/components/ui/FormField';

export interface TagListFieldProps {
  id: string;
  label: string;
  hint?: string;
  options: ComboboxOption[];
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  /** `underline` = Filtros Underline. */
  variant?: 'box' | 'underline';
}

export function TagListField({
  id,
  label,
  hint,
  options,
  value,
  onChange,
  placeholder = 'Escolher ou escrever…',
  variant,
}: TagListFieldProps) {
  const add = (raw: string) => {
    const v = raw.trim();
    if (!v || value.some((x) => x.toLowerCase() === v.toLowerCase())) return;
    onChange([...value, v]);
  };
  // Esconde da lista o que já foi escolhido.
  const available = options.filter((o) => !value.includes(o.value));

  return (
    <FormField label={label} htmlFor={id} hint={hint}>
      <div className="space-y-2">
        <Combobox
          variant={variant}
          items={available}
          value={undefined}
          onValueChange={add}
          placeholder={placeholder}
          searchPlaceholder="Escreva para filtrar ou indicar outro…"
          allowCustom
        />
        {value.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {value.map((v) => (
              <li
                key={v}
                className="flex items-center gap-1 rounded-pill bg-brand px-2.5 py-1 font-body text-xs text-white"
              >
                {v}
                <button
                  type="button"
                  aria-label={`Remover ${v}`}
                  onClick={() => onChange(value.filter((x) => x !== v))}
                  className="text-white/80 hover:text-white"
                >
                  <X size={12} strokeWidth={2} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </FormField>
  );
}
