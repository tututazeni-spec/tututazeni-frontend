// components/health-safety/PpeInspectForm.tsx
// Inspeção periódica de um EPI entregue (10.6): resultado OK / substituir / reprovado + nota.
// Reprovado ou «substituir» é tratado pelo servidor (ex.: marca para substituição).
'use client';

import { useState } from 'react';
import { FormModal, optStr } from '@/components/compliance/shared';
import { FormField } from '@/components/ui/FormField';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import { useInspectPpe } from '@/hooks/useHealthSafety';
import { useToast } from '@/providers/ToastProvider';
import { errMsg } from './HsParts';

type Result = 'OK' | 'REPLACE' | 'FAIL';

const RESULTS: Record<Result, string> = {
  OK: 'Em bom estado',
  REPLACE: 'Substituir em breve',
  FAIL: 'Reprovado (retirar de uso)',
};

export function PpeInspectForm({
  assignmentId,
  label,
  onClose,
}: {
  assignmentId: string;
  label: string;
  onClose: () => void;
}) {
  const notify = useToast();
  const inspect = useInspectPpe();
  const [result, setResult] = useState<Result>('OK');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  return (
    <FormModal
      title="Inspecionar EPI"
      description={label}
      onClose={onClose}
      pending={inspect.isPending}
      error={error}
      onSubmit={() => {
        if (result !== 'OK' && !note.trim())
          return setError('Descreva o problema encontrado.');
        inspect.mutate(
          { id: assignmentId, result, note: optStr(note) },
          {
            onSuccess: () => {
              notify({ title: 'Inspeção registada', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível registar.')),
          },
        );
      }}
    >
      <FormField label="Resultado" htmlFor="pi-result">
        <NativeSelect
          id="pi-result"
          className="w-full"
          value={result}
          onChange={(e) => setResult(e.target.value as Result)}
        >
          {Object.entries(RESULTS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Nota" htmlFor="pi-note">
        <Textarea
          id="pi-note"
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}
