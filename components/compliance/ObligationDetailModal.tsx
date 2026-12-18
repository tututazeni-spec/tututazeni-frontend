// components/compliance/ObligationDetailModal.tsx
// Painel de uma obrigação (17.1): dados, mudança de estado e evidências (ligação, ficheiro ou nota).

'use client';

import { useState } from 'react';
import { FileText, Link2, Trash2 } from 'lucide-react';
import {
  useAddEvidence,
  useDeleteObligation,
  useObligation,
  useObligationStatus,
  useRemoveEvidence,
} from '@/hooks/useCompliance';
import { formatDate } from '@/lib/format';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { Button, IconButton } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  FREQUENCY_LABEL,
  OBLIGATION_CATEGORY,
  OBLIGATION_STATUS,
} from './constants';
import {
  ErrorNote,
  PlainText,
  SectionTitle,
  StatusPill,
  optStr,
} from './shared';
import type { Obligation } from './types';

/** Limite do backend (FILE_POLICIES.EVIDENCE): 5 MB. */
const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024;

function readDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Não foi possível ler o ficheiro.'));
    r.readAsDataURL(file);
  });
}

export interface ObligationDetailModalProps {
  id: string;
  canManage: boolean;
  onEdit: (o: Obligation) => void;
  onClose: () => void;
}

export function ObligationDetailModal({
  id,
  canManage,
  onEdit,
  onClose,
}: ObligationDetailModalProps) {
  const query = useObligation(id);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title="Obrigação"
        description="Prazo, responsável e evidências de cumprimento."
        className="max-h-[90vh] max-w-2xl overflow-y-auto"
      >
        <div className="mt-4">
          <QueryBoundary
            query={query}
            errorTitle="Não foi possível carregar a obrigação"
          >
            {(o) => (
              <Body
                o={o}
                canManage={canManage}
                onEdit={() => onEdit(o)}
                onClose={onClose}
              />
            )}
          </QueryBoundary>
        </div>
      </ModalContent>
    </Modal>
  );
}

function Body({
  o,
  canManage,
  onEdit,
  onClose,
}: {
  o: Obligation;
  canManage: boolean;
  onEdit: () => void;
  onClose: () => void;
}) {
  const notify = useToast();
  const confirm = useConfirm();
  const setStatus = useObligationStatus(o.id);
  const remove = useDeleteObligation();
  const addEvidence = useAddEvidence(o.id);
  const removeEvidence = useRemoveEvidence(o.id);

  const [evTitle, setEvTitle] = useState('');
  const [evUrl, setEvUrl] = useState('');
  const [evNote, setEvNote] = useState('');
  const [evFile, setEvFile] = useState<File | null>(null);
  const [error, setError] = useState('');

  const changeStatus = (s: 'PENDING' | 'IN_PROGRESS' | 'FULFILLED') =>
    setStatus.mutate(s, {
      onSuccess: () =>
        notify({ title: 'Estado atualizado', intent: 'success' }),
      onError: (e) => setError(e.message),
    });

  const submitEvidence = async () => {
    setError('');
    if (!evTitle.trim()) return setError('Indique o título da evidência.');
    if (!evUrl.trim() && !evNote.trim() && !evFile) {
      return setError('Indique uma ligação, um ficheiro ou uma nota.');
    }
    let url: string | undefined = optStr(evUrl);
    if (evFile) {
      if (evFile.size > MAX_EVIDENCE_BYTES) {
        return setError('O ficheiro tem mais de 5 MB.');
      }
      try {
        url = await readDataUrl(evFile);
      } catch (e) {
        return setError(e instanceof Error ? e.message : 'Ficheiro inválido.');
      }
    }
    addEvidence.mutate(
      { title: evTitle.trim(), url, note: optStr(evNote) },
      {
        onSuccess: () => {
          notify({ title: 'Evidência junta', intent: 'success' });
          setEvTitle('');
          setEvUrl('');
          setEvNote('');
          setEvFile(null);
        },
        onError: (e) => setError(e.message),
      },
    );
  };

  const doDelete = async () => {
    const ok = await confirm({
      title: 'Eliminar obrigação',
      message:
        'A obrigação e as suas evidências serão removidas. A acção fica no audit trail.',
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (!ok) return;
    remove.mutate(o.id, {
      onSuccess: () => {
        notify({ title: 'Obrigação eliminada', intent: 'success' });
        onClose();
      },
      onError: (e) => setError(e.message),
    });
  };

  const done = o.status === 'FULFILLED';

  return (
    <div className="space-y-5">
      <ErrorNote message={error} />

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-lg font-bold text-ink">{o.title}</h3>
          <StatusPill map={OBLIGATION_STATUS} value={o.status} />
        </div>
        <dl className="grid gap-x-6 gap-y-2 font-body text-sm sm:grid-cols-2">
          <Info label="Categoria" value={OBLIGATION_CATEGORY[o.category]} />
          <Info label="Periodicidade" value={FREQUENCY_LABEL[o.frequency]} />
          <Info label="Prazo" value={o.dueDate ? formatDate(o.dueDate) : '—'} />
          <Info label="Responsável" value={o.ownerName ?? '—'} />
          <Info label="Fonte legal" value={o.legalSource ?? '—'} />
          <Info
            label="Norma associada"
            value={
              o.lawItem ? `${o.lawItem.title} (${o.lawItem.reference})` : '—'
            }
          />
          {done && o.fulfilledAt && (
            <Info label="Cumprida em" value={formatDate(o.fulfilledAt)} />
          )}
        </dl>
        {o.description && <PlainText text={o.description} />}
      </div>

      {canManage && (
        <div className="flex flex-wrap gap-2">
          {o.status === 'PENDING' || o.status === 'OVERDUE' ? (
            <Button
              size="sm"
              intent="secondary"
              loading={setStatus.isPending}
              onClick={() => changeStatus('IN_PROGRESS')}
            >
              Iniciar
            </Button>
          ) : null}
          {!done && (
            <Button
              size="sm"
              intent="success"
              loading={setStatus.isPending}
              onClick={() => changeStatus('FULFILLED')}
            >
              Dar por cumprida
            </Button>
          )}
          {done && (
            <Button
              size="sm"
              intent="secondary"
              loading={setStatus.isPending}
              onClick={() => changeStatus('IN_PROGRESS')}
            >
              Reabrir
            </Button>
          )}
          {!done && (
            <Button size="sm" intent="ghost" onClick={onEdit}>
              Editar
            </Button>
          )}
          <Button size="sm" intent="ghostDanger" onClick={doDelete}>
            Eliminar
          </Button>
        </div>
      )}

      <section className="space-y-3">
        <SectionTitle
          title="Evidências"
          hint="Documentos, ligações ou notas que provam o cumprimento."
        />
        {(o.evidences ?? []).length === 0 ? (
          <p className="font-body text-sm text-ink-muted">
            Ainda não há evidências.
          </p>
        ) : (
          <ul className="space-y-2">
            {(o.evidences ?? []).map((ev) => (
              <li
                key={ev.id}
                className="flex items-start gap-3 rounded-card border border-border bg-surface p-3"
              >
                {ev.url ? (
                  <Link2
                    size={16}
                    strokeWidth={1.75}
                    className="mt-0.5 shrink-0 text-ink-muted"
                  />
                ) : (
                  <FileText
                    size={16}
                    strokeWidth={1.75}
                    className="mt-0.5 shrink-0 text-ink-muted"
                  />
                )}
                <div className="min-w-0 flex-1 font-body text-sm">
                  <p className="font-semibold text-ink">{ev.title}</p>
                  {ev.url && (
                    <a
                      href={ev.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      download={
                        ev.url.startsWith('data:') ? ev.title : undefined
                      }
                      className="text-info-ink underline"
                    >
                      {ev.url.startsWith('data:')
                        ? 'Abrir ficheiro'
                        : 'Abrir ligação'}
                    </a>
                  )}
                  {ev.note && <p className="text-ink-muted">{ev.note}</p>}
                  <p className="text-xs text-ink-faint">
                    {formatDate(ev.createdAt)}
                  </p>
                </div>
                {canManage && !done && (
                  <IconButton
                    icon={Trash2}
                    label="Remover evidência"
                    intent="ghostDanger"
                    size="compact"
                    onClick={() =>
                      removeEvidence.mutate(ev.id, {
                        onError: (e) => setError(e.message),
                      })
                    }
                  />
                )}
              </li>
            ))}
          </ul>
        )}

        {canManage && !done && (
          <div className="space-y-3 rounded-card border border-dashed border-border-strong p-3">
            <FormField label="Título da evidência" htmlFor="ev-title">
              <Input
                id="ev-title"
                value={evTitle}
                maxLength={200}
                onChange={(e) => setEvTitle(e.target.value)}
              />
            </FormField>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Ligação (https)" htmlFor="ev-url">
                <Input
                  id="ev-url"
                  value={evUrl}
                  placeholder="https://…"
                  disabled={!!evFile}
                  onChange={(e) => setEvUrl(e.target.value)}
                />
              </FormField>
              <FormField
                label="Ou ficheiro (PDF ou imagem, até 5 MB)"
                htmlFor="ev-file"
              >
                <Input
                  id="ev-file"
                  type="file"
                  accept="application/pdf,image/*"
                  disabled={!!evUrl.trim()}
                  onChange={(e) => setEvFile(e.target.files?.[0] ?? null)}
                />
              </FormField>
            </div>
            <FormField label="Nota" htmlFor="ev-note">
              <Textarea
                id="ev-note"
                rows={2}
                maxLength={2000}
                className="w-full"
                value={evNote}
                onChange={(e) => setEvNote(e.target.value)}
              />
            </FormField>
            <div className="flex justify-end">
              <Button
                size="sm"
                loading={addEvidence.isPending}
                onClick={() => void submitEvidence()}
              >
                Juntar evidência
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="font-medium text-ink">{value}</dd>
    </div>
  );
}
