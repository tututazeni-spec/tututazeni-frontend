// components/administracao/shared.tsx
// Peças partilhadas das abas do módulo 20: re-exporta o que já existe (StatCard, FormModal…),
// e acrescenta ajudantes de formulário e de ficheiros. Sem lógica de negócio.
'use client';

import { useRef, type ChangeEvent, type ReactNode } from 'react';
import { Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

import { t } from './i18n';
export {
  FormModal,
  SectionTitle,
  ErrorNote,
  StatusPill,
} from '@/components/compliance/shared';
export {
  StatCard,
  StatGrid,
  errMsg,
} from '@/components/workforce-planning/shared';
export { dayLabel } from '@/components/workforce-planning/format';

/** Rótulo + campo em linha de formulário (grelha de 2 colunas em ecrãs largos). */
export function FormGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
  );
}

/** Cartão glass simples para listas/secções. */
export function Panel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-panel border border-brand-line bg-white/80 p-4 shadow-sm backdrop-blur',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Lê um ficheiro local como texto (CSV) ou base64 (XLSX). */
export function readFile(
  file: File,
): Promise<{ format: 'CSV' | 'XLSX'; content: string }> {
  return new Promise((resolve, reject) => {
    const isXlsx = /\.xlsx$/i.test(file.name);
    const reader = new FileReader();
    reader.onerror = () =>
      reject(new Error(t('Não foi possível ler o ficheiro.')));
    reader.onload = () => {
      const result = String(reader.result ?? '');
      resolve(
        isXlsx
          ? { format: 'XLSX', content: result.slice(result.indexOf(',') + 1) }
          : { format: 'CSV', content: result },
      );
    };
    if (isXlsx) reader.readAsDataURL(file);
    else reader.readAsText(file, 'utf-8');
  });
}

export function FilePicker({
  accept = '.csv,.xlsx',
  label = t('Escolher ficheiro'),
  onFile,
}: {
  accept?: string;
  label?: string;
  onFile: (f: File) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const change = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) onFile(f);
    e.target.value = '';
  };
  return (
    <>
      {/* eslint-disable-next-line react/forbid-elements -- seletor de ficheiros nativo, escondido */}
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={change}
        aria-label={label}
      />
      <Button
        intent="secondary"
        type="button"
        onClick={() => ref.current?.click()}
      >
        <Upload size={16} aria-hidden /> {label}
      </Button>
    </>
  );
}

export function useBoolLabel() {
  return (v: boolean) => (v ? t('Sim') : t('Não'));
}
