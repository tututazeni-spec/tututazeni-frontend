// components/trainings/TrainerPhotoField.tsx
// Fotografia do formador: PNG/JPG/WebP até 1 MB, guardada inline como data
// URL em `photoUrl` (mesmo limite do backend: FILE_POLICIES.CARD_IMAGE).

'use client';

import { useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const MAX_BYTES = 1024 * 1024;
const ACCEPT = ['image/png', 'image/jpeg', 'image/webp'];

interface TrainerPhotoFieldProps {
  value: string;
  onChange: (value: string) => void;
}

export function TrainerPhotoField({ value, onChange }: TrainerPhotoFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');

  const pick = (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPT.includes(file.type)) {
      setError('A fotografia tem de ser PNG, JPG ou WebP.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Fotografia demasiado grande (máx. 1 MB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setError('');
      onChange(String(reader.result));
    };
    reader.onerror = () => setError('Falha ao ler a fotografia.');
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex items-center gap-4">
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={value}
          alt="Fotografia do formador"
          className="h-20 w-20 rounded-card border border-border object-cover"
        />
      ) : (
        <div className="flex h-20 w-20 items-center justify-center rounded-card border border-dashed border-border-strong text-ink-faint">
          <ImagePlus size={24} strokeWidth={1.5} aria-hidden />
        </div>
      )}
      <div className="space-y-1">
        <div className="flex gap-2">
          <Button
            type="button"
            intent="secondary"
            size="sm"
            onClick={() => inputRef.current?.click()}
          >
            {value ? 'Mudar fotografia' : 'Carregar fotografia'}
          </Button>
          {value && (
            <Button
              type="button"
              intent="secondary"
              size="sm"
              onClick={() => {
                setError('');
                onChange('');
              }}
            >
              <X size={14} strokeWidth={1.75} aria-hidden />
              Remover
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          PNG, JPG ou WebP, até 1 MB.
        </p>
        {error && (
          <p role="alert" className="text-xs text-danger">
            {error}
          </p>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT.join(',')}
        className="hidden"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}
