// components/recruitment/ListOrManualField.tsx
// Campo de texto com dois modos: escolher itens de uma lista (guardados um por linha) ou
// escrever manualmente. O valor guardado é sempre uma string, como o backend espera.

'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { Combobox, type ComboboxOption } from '@/components/ui/Combobox';
import { FormField } from '@/components/ui/FormField';
import { Textarea } from '@/components/ui/Textarea';

export interface ListOrManualFieldProps {
  id: string;
  label: string;
  options: ComboboxOption[];
  value: string;
  onChange: (next: string) => void;
  rows?: number;
  /** `underline` = Filtros Underline. */
  variant?: 'box' | 'underline';
}

const split = (v: string): string[] =>
  v
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);

export function ListOrManualField({
  id,
  label,
  options,
  value,
  onChange,
  rows = 3,
  variant,
}: ListOrManualFieldProps) {
  // Texto já existente que não vem da lista abre em modo manual para não se perder.
  const [manual, setManual] = useState(
    () => !split(value).every((x) => options.some((o) => o.value === x)),
  );
  const picked = split(value);
  const available = options.filter((o) => !picked.includes(o.value));

  const mode = (m: boolean) => {
    // Voltar à lista descarta o que não pertence a ela.
    if (!m) {
      onChange(
        picked.filter((x) => options.some((o) => o.value === x)).join('\n'),
      );
    }
    setManual(m);
  };

  return (
    <FormField label={label} htmlFor={id}>
      <div className="space-y-2">
        <div
          role="group"
          aria-label={`Modo de preenchimento: ${label}`}
          className="inline-flex rounded-pill border border-border p-0.5"
        >
          {[
            { m: false, text: 'Escolher da lista' },
            { m: true, text: 'Escrever manualmente' },
          ].map((o) => (
            <button
              key={o.text}
              type="button"
              aria-pressed={manual === o.m}
              onClick={() => mode(o.m)}
              className={`rounded-pill px-3 py-1 font-body text-xs font-semibold transition-colors ${
                manual === o.m ? 'bg-[#0F1F3D] text-white' : 'text-ink-muted'
              }`}
            >
              {o.text}
            </button>
          ))}
        </div>

        {manual ? (
          <Textarea
            variant={variant}
            id={id}
            rows={rows}
            className="w-full"
            maxLength={5000}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        ) : (
          <>
            <Combobox
              variant={variant}
              items={available}
              value={undefined}
              onValueChange={(v) => onChange([...picked, v].join('\n'))}
              placeholder="Escolher da lista…"
              searchPlaceholder="Escreva para filtrar…"
            />
            {picked.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {picked.map((p) => (
                  <li
                    key={p}
                    className="flex items-center gap-1 rounded-pill bg-[#0F1F3D] px-2.5 py-1 font-body text-xs text-white"
                  >
                    {p}
                    <button
                      type="button"
                      aria-label={`Remover ${p}`}
                      onClick={() =>
                        onChange(picked.filter((x) => x !== p).join('\n'))
                      }
                      className="text-white/80 hover:text-white"
                    >
                      <X size={12} strokeWidth={2} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </FormField>
  );
}
