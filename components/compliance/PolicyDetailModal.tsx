// components/compliance/PolicyDetailModal.tsx
// Painel de uma política (17.2): versões (rascunho → revisão → publicada), edição do rascunho,
// nova versão, arquivo e lista de quem aceitou / quem falta.

'use client';

import { useState } from 'react';
import {
  useCreatePolicyVersion,
  useDeletePolicy,
  usePolicy,
  usePolicyAcceptances,
  usePolicyAction,
  useUpdatePolicyVersion,
  type PolicyAction,
} from '@/hooks/useCompliance';
import { formatDate } from '@/lib/format';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { ExportMenu } from '@/components/ui/ExportMenu';
import type { ExportFormat } from '@/lib/tableExport';
import { fetchAllPages, useComplianceExport } from './useComplianceExport';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  POLICY_CATEGORY,
  POLICY_STATUS,
  POLICY_VERSION_STATUS,
} from './constants';
import {
  ErrorNote,
  PlainText,
  SectionTitle,
  StatusPill,
  optStr,
} from './shared';
import type {
  PolicyAcceptanceRow,
  PolicyDetail,
  PolicyFormSource,
  PolicyVersion,
} from './types';

export interface PolicyDetailModalProps {
  id: string;
  canManage: boolean;
  onEdit: (p: PolicyFormSource) => void;
  onClose: () => void;
}

export function PolicyDetailModal({
  id,
  canManage,
  onEdit,
  onClose,
}: PolicyDetailModalProps) {
  const query = usePolicy(id);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title="Política"
        description="Versões, publicação e aceites dos colaboradores."
        className="max-h-[92vh] max-w-3xl overflow-y-auto"
      >
        <div className="mt-4">
          <QueryBoundary
            query={query}
            errorTitle="Não foi possível carregar a política"
          >
            {(p) => (
              <Body
                p={p}
                canManage={canManage}
                onEdit={() => onEdit(p)}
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
  p,
  canManage,
  onEdit,
  onClose,
}: {
  p: PolicyDetail;
  canManage: boolean;
  onEdit: () => void;
  onClose: () => void;
}) {
  const notify = useToast();
  const confirm = useConfirm();
  const act = usePolicyAction(p.id);
  const remove = useDeletePolicy();
  const [error, setError] = useState('');
  const [shown, setShown] = useState<number | null>(null);
  const [editing, setEditing] = useState<PolicyVersion | null>(null);
  const [newVersion, setNewVersion] = useState(false);

  const sorted = [...p.versions].sort((a, b) => b.version - a.version);
  const current = sorted.find((v) => v.version === (shown ?? -1)) ?? sorted[0];
  const hasOpenVersion = sorted.some(
    (v) => v.status === 'DRAFT' || v.status === 'IN_REVIEW',
  );
  const archived = p.status === 'ARCHIVED';

  const run = (action: PolicyAction, version?: number, done?: string) =>
    act.mutate(
      { action, version },
      {
        onSuccess: () => {
          if (done) notify({ title: done, intent: 'success' });
          setError('');
        },
        onError: (e) => setError(e.message),
      },
    );

  const publish = async () => {
    const ok = await confirm({
      title: 'Publicar política',
      message: p.requiresAcceptance
        ? 'A versão fica imutável e todos os colaboradores abrangidos terão de a aceitar de novo.'
        : 'A versão fica imutável e visível aos colaboradores abrangidos.',
      confirmLabel: 'Publicar',
    });
    if (ok) run('publish', undefined, 'Política publicada');
  };

  const doDelete = async () => {
    const ok = await confirm({
      title: 'Eliminar política',
      message:
        'Só se eliminam políticas nunca publicadas. A acção fica no audit trail.',
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (!ok) return;
    remove.mutate(p.id, {
      onSuccess: () => {
        notify({ title: 'Política eliminada', intent: 'success' });
        onClose();
      },
      onError: (e) => setError(e.message),
    });
  };

  return (
    <div className="space-y-5">
      <ErrorNote message={error} />

      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-lg font-bold text-ink">{p.title}</h3>
          <StatusPill map={POLICY_STATUS} value={p.status} />
        </div>
        <p className="font-body text-sm text-ink-muted">
          {POLICY_CATEGORY[p.category]}
          {p.requiresAcceptance ? ' · exige aceite' : ' · só leitura'}
          {p.publishedVersion
            ? ` · versão em vigor: ${p.publishedVersion}`
            : ''}
        </p>
        {p.description && <PlainText text={p.description} />}
        {p.coverage && (
          <p className="font-body text-sm text-ink">
            <strong>{p.coverage.accepted}</strong> de {p.coverage.audience}{' '}
            colaboradores aceitaram a versão em vigor
            {p.coverage.pending > 0 ? ` (${p.coverage.pending} em falta)` : ''}.
          </p>
        )}
      </div>

      {canManage && (
        <div className="flex flex-wrap gap-2">
          {!archived && (
            <Button size="sm" intent="ghost" onClick={onEdit}>
              Editar dados e público-alvo
            </Button>
          )}
          {!archived && !hasOpenVersion && p.versions.length > 0 && (
            <Button
              size="sm"
              intent="secondary"
              onClick={() => setNewVersion(true)}
            >
              Nova versão
            </Button>
          )}
          {!archived && p.status === 'PUBLISHED' && p.requiresAcceptance && (
            <Button
              size="sm"
              intent="secondary"
              loading={act.isPending}
              onClick={() => run('remind', undefined, 'Lembrete enviado')}
            >
              Lembrar quem falta
            </Button>
          )}
          {archived ? (
            <Button
              size="sm"
              intent="secondary"
              loading={act.isPending}
              onClick={() => run('restore', undefined, 'Política restaurada')}
            >
              Restaurar
            </Button>
          ) : (
            <Button
              size="sm"
              intent="ghost"
              loading={act.isPending}
              onClick={() => run('archive', undefined, 'Política arquivada')}
            >
              Arquivar
            </Button>
          )}
          {!p.versions.some(
            (v) => v.status === 'PUBLISHED' || v.status === 'SUPERSEDED',
          ) && (
            <Button size="sm" intent="ghostDanger" onClick={doDelete}>
              Eliminar
            </Button>
          )}
        </div>
      )}

      <section className="space-y-3">
        <SectionTitle title="Versões" />
        <div className="flex flex-wrap gap-2">
          {sorted.map((v) => (
            <Button
              key={v.id}
              size="sm"
              intent={v.id === current?.id ? 'primary' : 'secondary'}
              onClick={() => setShown(v.version)}
            >
              v{v.version} · {POLICY_VERSION_STATUS[v.status].label}
            </Button>
          ))}
        </div>

        {current && (
          <div className="space-y-3 rounded-card border border-border bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-body text-xs text-ink-muted">
                Versão {current.version}
                {current.publishedAt
                  ? ` · publicada em ${formatDate(current.publishedAt)}`
                  : ''}
                {current.changeNote ? ` · ${current.changeNote}` : ''}
              </p>
              {canManage && !archived && (
                <div className="flex flex-wrap gap-2">
                  {current.status === 'DRAFT' && (
                    <>
                      <Button
                        size="sm"
                        intent="ghost"
                        onClick={() => setEditing(current)}
                      >
                        Editar texto
                      </Button>
                      <Button
                        size="sm"
                        intent="secondary"
                        loading={act.isPending}
                        onClick={() =>
                          run('submit', current.version, 'Enviada para revisão')
                        }
                      >
                        Enviar para revisão
                      </Button>
                    </>
                  )}
                  {current.status === 'IN_REVIEW' && (
                    <>
                      <Button
                        size="sm"
                        intent="ghost"
                        loading={act.isPending}
                        onClick={() =>
                          run('return', current.version, 'Devolvida a rascunho')
                        }
                      >
                        Devolver a rascunho
                      </Button>
                      <Button
                        size="sm"
                        loading={act.isPending}
                        onClick={() => void publish()}
                      >
                        Publicar
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="max-h-72 overflow-y-auto rounded-control bg-surface-sunken p-3">
              <PlainText text={current.content} />
            </div>
          </div>
        )}
      </section>

      {p.status === 'PUBLISHED' && p.requiresAcceptance && (
        <Acceptances id={p.id} title={p.title} />
      )}

      {newVersion && (
        <VersionForm
          title="Nova versão"
          policyId={p.id}
          initial={current?.content ?? ''}
          onClose={() => setNewVersion(false)}
        />
      )}
      {editing && (
        <VersionForm
          title={`Editar versão ${editing.version}`}
          policyId={p.id}
          version={editing.version}
          initial={editing.content}
          initialNote={editing.changeNote ?? ''}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function Acceptances({ id, title }: { id: string; title: string }) {
  const [pending, setPending] = useState<'all' | 'pending'>('all');
  const [page, setPage] = useState(1);
  const { exporting, run: runExport } =
    useComplianceExport('policy-acceptances');
  const exportList = (format: ExportFormat) =>
    runExport(format, async () => {
      const rows = await fetchAllPages<PolicyAcceptanceRow>(
        `/compliance/policies/${id}/acceptances`,
        { pending: pending === 'pending' ? 'true' : undefined },
      );
      return {
        title: `Aceites da política: ${title}`,
        headers: ['Colaborador', 'Departamento', 'Aceitou em'],
        rows: rows.map((r) => [
          r.fullName,
          r.department ?? '',
          r.acceptedAt ? formatDate(r.acceptedAt) : 'Por aceitar',
        ]),
      };
    });
  const list = usePolicyAcceptances(id, {
    page,
    limit: 10,
    pending: pending === 'pending' ? 'true' : undefined,
  });
  return (
    <section className="space-y-3">
      <SectionTitle
        title="Aceites da versão em vigor"
        action={<ExportMenu loading={exporting} onExport={exportList} />}
      />
      <PeriodPills
        label="Filtrar aceites"
        options={[
          { value: 'all', label: 'Todos' },
          { value: 'pending', label: 'Por aceitar' },
        ]}
        value={pending}
        onChange={(v) => {
          setPending(v);
          setPage(1);
        }}
      />
      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar os aceites"
      >
        {({ data, meta }) =>
          data.length === 0 ? (
            <p className="font-body text-sm text-ink-muted">
              Ninguém por mostrar.
            </p>
          ) : (
            <>
              <ul className="divide-y divide-border rounded-card border border-border bg-surface">
                {data.map((r) => (
                  <li
                    key={r.userId}
                    className="flex items-center justify-between gap-3 px-3 py-2 font-body text-sm"
                  >
                    <span className="min-w-0 truncate">
                      <span className="font-medium text-ink">{r.fullName}</span>
                      {r.department && (
                        <span className="text-ink-muted">
                          {' '}
                          · {r.department}
                        </span>
                      )}
                    </span>
                    <span
                      className={
                        r.acceptedAt ? 'text-success-ink' : 'text-warning-ink'
                      }
                    >
                      {r.acceptedAt
                        ? `Aceitou em ${formatDate(r.acceptedAt)}`
                        : 'Por aceitar'}
                    </span>
                  </li>
                ))}
              </ul>
              <Pagination
                page={meta.page}
                totalPages={meta.totalPages}
                onPageChange={setPage}
                compact
              />
            </>
          )
        }
      </QueryBoundary>
    </section>
  );
}

function VersionForm({
  title,
  policyId,
  version,
  initial,
  initialNote = '',
  onClose,
}: {
  title: string;
  policyId: string;
  version?: number;
  initial: string;
  initialNote?: string;
  onClose: () => void;
}) {
  const notify = useToast();
  const create = useCreatePolicyVersion(policyId);
  const update = useUpdatePolicyVersion(policyId);
  const [content, setContent] = useState(initial);
  const [note, setNote] = useState(initialNote);
  const [error, setError] = useState('');
  const pending = create.isPending || update.isPending;

  const submit = () => {
    setError('');
    if (!content.trim()) return setError('O texto não pode ficar vazio.');
    const handlers = {
      onSuccess: () => {
        notify({ title: 'Versão guardada', intent: 'success' });
        onClose();
      },
      onError: (e: Error) => setError(e.message),
    };
    if (version !== undefined) {
      update.mutate(
        { version, content: content.trim(), changeNote: optStr(note) },
        handlers,
      );
    } else {
      create.mutate(
        { content: content.trim(), changeNote: optStr(note) },
        handlers,
      );
    }
  };

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={title}
        description="Fica em rascunho até a enviar para revisão e publicar."
        className="max-h-[92vh] max-w-2xl overflow-y-auto"
      >
        <form
          className="mt-4 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <ErrorNote message={error} />
          <FormField label="O que mudou" htmlFor="ver-note">
            <Input
              id="ver-note"
              value={note}
              maxLength={1000}
              onChange={(e) => setNote(e.target.value)}
            />
          </FormField>
          <FormField label="Texto *" htmlFor="ver-content">
            <Textarea
              id="ver-content"
              rows={14}
              maxLength={200000}
              className="w-full"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button intent="ghost" type="button" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" loading={pending}>
              Guardar
            </Button>
          </div>
        </form>
      </ModalContent>
    </Modal>
  );
}
