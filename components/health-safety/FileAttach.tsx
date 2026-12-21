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
const TARGET_BYTES = 3.5 * 1024 * 1024; // folga abaixo do limite, após a codificação
const MAX_SIDE = 2560; // lado maior de uma foto enviada (chega para ler detalhes)

function toDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Não foi possível ler o ficheiro.'));
    r.readAsDataURL(file);
  });
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Não foi possível abrir a imagem.'));
    };
    img.src = url;
  });
}

/**
 * Fotos de telemóvel passam facilmente os 4 MB: redimensiona (lado maior ≤ 2560 px) e recodifica em
 * JPEG, baixando a qualidade até caber. Só mexe em imagens acima do limite; PDF e imagens pequenas
 * seguem tal como estão. Devolve o ficheiro final (nome com .jpg quando recodificado).
 */
export async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.size <= TARGET_BYTES) return file;
  const img = await loadImage(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Não foi possível reduzir a imagem.');
  ctx.fillStyle = '#fff'; // PNG com transparência passa a fundo branco
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.85, 0.75, 0.65, 0.5]) {
    const blob = await new Promise<Blob | null>((r) =>
      canvas.toBlob(r, 'image/jpeg', quality),
    );
    if (blob && blob.size <= TARGET_BYTES) {
      return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', {
        type: 'image/jpeg',
      });
    }
  }
  throw new Error(
    'A imagem continua demasiado grande; tire a foto com menor resolução.',
  );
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
      try {
        const ready = await shrinkImage(file);
        if (ready.size > MAX_BYTES) {
          setError(`«${file.name}» excede 4 MB (os PDF não são comprimidos).`);
          continue;
        }
        const dataUrl = await toDataUrl(ready);
        const up = await upload.mutateAsync({
          fileName: ready.name,
          dataUrl,
          purpose,
        });
        next.push({ id: up.id, fileName: up.fileName ?? ready.name });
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
