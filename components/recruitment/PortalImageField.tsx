// components/recruitment/PortalImageField.tsx
// Upload do logótipo/banner do portal de carreiras, guardado como data URL. Valida tipo e
// tamanho antes de ler; o backend volta a validar pelos bytes. SVG não é aceite.

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { readFileAsDataUrl } from '@/lib/careersApi';

const TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export function PortalImageField({
  id,
  label,
  hint,
  maxBytes,
  maxLabel,
  value,
  onChange,
  previewClassName,
}: {
  id: string;
  label: string;
  /** Dimensões recomendadas, mostradas por baixo do nome. */
  hint: string;
  maxBytes: number;
  maxLabel: string;
  value: string;
  onChange: (value: string) => void;
  previewClassName: string;
}) {
  const [error, setError] = useState('');

  async function onFile(file: File | undefined) {
    setError('');
    if (!file) return;
    if (!TYPES.includes(file.type))
      return setError('Só são aceites imagens PNG, JPEG ou WebP.');
    if (file.size > maxBytes) return setError(`A imagem excede ${maxLabel}.`);
    try {
      onChange(await readFileAsDataUrl(file));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="space-y-2">
      <div>
        <label
          htmlFor={id}
          className="block font-body text-sm font-semibold text-ink"
        >
          {label}
        </label>
        <p id={`${id}-hint`} className="font-body text-xs text-ink-muted">
          {hint} · PNG, JPEG ou WebP, até {maxLabel}
        </p>
      </div>
      {value && (
        // eslint-disable-next-line @next/next/no-img-element -- data URL ou origem variável
        <img
          src={value}
          alt={`Pré-visualização: ${label}`}
          className={`rounded-control border border-border bg-surface-sunken ${previewClassName}`}
        />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <input
          id={id}
          type="file"
          accept={TYPES.join(',')}
          aria-describedby={`${id}-hint`}
          onChange={(e) => {
            void onFile(e.target.files?.[0]);
            e.target.value = '';
          }}
          className="block max-w-full font-body text-sm text-ink"
        />
        {value && (
          <Button intent="ghost" size="sm" onClick={() => onChange('')}>
            Remover
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="font-body text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
