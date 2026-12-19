// components/labour-relations/DisciplinaryDocuments.tsx
// Documentos em PDF do processo (11.2): nota de culpa, ata e decisão, gerados a partir dos modelos.
// Os PDFs ficam guardados e imutáveis (com hash); o colaborador só vê os que lhe são devidos.
'use client';

import { useState } from 'react';
import { FormModal } from '@/components/compliance/shared';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { NativeSelect } from '@/components/ui/NativeSelect';
import {
  useGenerateLrDocument,
  useLrDisciplinaryDocuments,
} from '@/hooks/useLabourRelations';
import { downloadFromApi } from '@/lib/download';
import { formatDateTime } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import { DOCUMENT_KIND } from './constants';
import { Muted, Section } from './DisciplinaryParts';
import type { LrDisciplinaryDetail, LrDocumentKind } from './types';

export function DisciplinaryDocuments({
  c,
  canGenerate,
}: {
  c: LrDisciplinaryDetail;
  canGenerate: boolean;
}) {
  const notify = useToast();
  const q = useLrDisciplinaryDocuments(c.id);
  const [open, setOpen] = useState(false);
  if (q.isError) return null;
  const list = q.data ?? [];

  const download = (documentId: string, kind: LrDocumentKind) =>
    downloadFromApi(
      `/labour-relations/disciplinary-documents/cases/${c.id}/${documentId}/file`,
      { fallbackName: `${DOCUMENT_KIND[kind]}.pdf` },
    ).catch((e: Error) => notify({ title: e.message, intent: 'danger' }));

  return (
    <Section
      title="Documentos"
      action={
        canGenerate && (
          <Button intent="ghost" onClick={() => setOpen(true)}>
            Gerar documento
          </Button>
        )
      }
    >
      {list.length === 0 ? (
        <Muted>Ainda sem documentos gerados.</Muted>
      ) : (
        <ul className="divide-y divide-line">
          {list.map((d) => (
            <li
              key={d.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2"
            >
              <div>
                <p className="font-body text-sm font-semibold text-ink">
                  {DOCUMENT_KIND[d.kind]}
                </p>
                <p className="font-body text-xs text-ink-muted">
                  Gerado em {formatDateTime(d.createdAt)}
                </p>
                <p className="break-all font-mono text-[11px] text-ink-muted">
                  SHA-256 {d.sha256}
                </p>
              </div>
              <Button intent="ghost" onClick={() => download(d.id, d.kind)}>
                Descarregar PDF
              </Button>
            </li>
          ))}
        </ul>
      )}
      {open && <GenerateModal c={c} onClose={() => setOpen(false)} />}
    </Section>
  );
}

function GenerateModal({
  c,
  onClose,
}: {
  c: LrDisciplinaryDetail;
  onClose: () => void;
}) {
  const notify = useToast();
  const generate = useGenerateLrDocument(c.id);
  const held = (c.hearings ?? []).filter((h) => h.status === 'HELD');
  const kinds: LrDocumentKind[] = [
    ...(c.charge ? (['CHARGE'] as const) : []),
    ...(held.length > 0 ? (['MINUTES'] as const) : []),
    ...(c.decision ? (['DECISION'] as const) : []),
  ];
  const [kind, setKind] = useState<LrDocumentKind | ''>(kinds[0] ?? '');
  const [hearingId, setHearingId] = useState(held[0]?.id ?? '');
  const [error, setError] = useState('');

  const submit = () => {
    setError('');
    if (!kind)
      return setError('Ainda não há nenhum documento que possa gerar.');
    generate.mutate(
      { kind, hearingId: kind === 'MINUTES' ? hearingId : undefined },
      {
        onSuccess: () => {
          notify({ title: 'Documento gerado', intent: 'success' });
          onClose();
        },
        onError: (e) => setError(e.message || 'Não foi possível gerar.'),
      },
    );
  };

  return (
    <FormModal
      title="Gerar documento"
      description="Usa o modelo ativo (ou o texto por omissão). O PDF fica guardado e não pode ser alterado."
      onClose={onClose}
      onSubmit={submit}
      pending={generate.isPending}
      error={error}
      submitLabel="Gerar PDF"
    >
      {kinds.length === 0 ? (
        <Muted>
          Só é possível gerar a nota de culpa depois de emitida, a ata depois de
          uma audiência realizada e a decisão depois de decidida.
        </Muted>
      ) : (
        <>
          <FormField label="Documento" htmlFor="doc-kind">
            <NativeSelect
              id="doc-kind"
              className="w-full"
              value={kind}
              onChange={(e) => setKind(e.target.value as LrDocumentKind)}
            >
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {DOCUMENT_KIND[k]}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          {kind === 'MINUTES' && (
            <FormField label="Audiência" htmlFor="doc-hearing">
              <NativeSelect
                id="doc-hearing"
                className="w-full"
                value={hearingId}
                onChange={(e) => setHearingId(e.target.value)}
              >
                {held.map((h) => (
                  <option key={h.id} value={h.id}>
                    {formatDateTime(h.scheduledAt)}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          )}
        </>
      )}
    </FormModal>
  );
}
