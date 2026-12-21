// components/health-safety/FileAttach.tsx
// Escolha e envio de ficheiros (fotos, PDF) para o armazenamento comum (/uploads), devolvendo os ids
// para o formulário os associar ao registo. No telemóvel abre a câmara (`capture`). A validação
// final (tipo real, tamanho, antivírus) é do servidor; aqui só se evita enviar o que já se sabe
// que falha. Os ficheiros ficam reservados à finalidade indicada.
'use client';

import { useRef, useState } from 'react';
import { Paperclip, X } from 'lucide-react';
import { Button, IconButton } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useHsUpload } from '@/hooks/useHealthSafety';
import { errMsg } from './HsParts';

export type HsUploadPurpose =
  'HS_CLINICAL_ATTACHMENT' | 'HS_EVIDENCE' | 'HS_POLICY_ATTACHMENT';

export interface AttachedFile {
  id: string;
  fileName: string;
}

const MAX_BYTES = 4 * 1024 * 1024; // política ATTACHMENT do servidor

function toDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Não foi possível ler o ficheiro.'));
    r.readAsDataURL(file);
  });
}

export function FileAttach({
  label,
  purpose,
  value,
  onChange,
  max = 1,
  camera = false,
}: {
  label: string;
  purpose: HsUploadPurpose;
  value: AttachedFile[];
  onChange: (files: AttachedFile[]) => void;
  max?: number;
  /** Abre a câmara traseira em telemóveis (fotos de ocorrências). */
  camera?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useHsUpload();
  const [error, setError] = useState('');

  const pick = async (list: FileList | null) => {
    setError('');
    if (!list) return;
    const next = [...value];
    for (const file of Array.from(list)) {
      if (next.length >= max) {
        setError(`No máximo ${max} ficheiro(s).`);
        break;
      }
      if (file.size > MAX_BYTES) {
        setError(`«${file.name}» excede 4 MB.`);
        continue;
      }
      try {
        const dataUrl = await toDataUrl(file);
        const up = await upload.mutateAsync({
          fileName: file.name,
          dataUrl,
          purpose,
        });
        next.push({ id: up.id, fileName: up.fileName ?? file.name });
      } catch (e) {
        setError(errMsg(e, 'Não foi possível enviar o ficheiro.'));
      }
    }
    onChange(next);
    if (input.current) input.current.value = '';
  };

  return (
    <div className="space-y-2">
      <p className="font-body text-xs font-medium text-ink">{label}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          intent="secondary"
          size="sm"
          type="button"
          loading={upload.isPending}
          disabled={value.length >= max}
          onClick={() => input.current?.click()}
        >
          <Paperclip size={14} className="mr-1" aria-hidden />
          {camera ? 'Tirar foto ou escolher' : 'Anexar ficheiro'}
        </Button>
        <Input
          ref={input}
          type="file"
          className="hidden"
          multiple={max > 1}
          accept="application/pdf,image/png,image/jpeg,image/webp"
          {...(camera ? { capture: 'environment' as const } : {})}
          onChange={(e) => void pick(e.target.files)}
        />
        {value.map((f) => (
          <span
            key={f.id}
            className="inline-flex items-center gap-1 rounded-pill bg-surface-sunken px-2.5 py-1 font-body text-xs text-ink"
          >
            {f.fileName}
            <IconButton
              icon={X}
              size="xs"
              intent="ghost"
              type="button"
              label={`Remover ${f.fileName}`}
              onClick={() => onChange(value.filter((x) => x.id !== f.id))}
            />
          </span>
        ))}
      </div>
      {error && (
        <p role="alert" className="font-body text-xs text-danger-ink">
          {error}
        </p>
      )}
    </div>
  );
}
