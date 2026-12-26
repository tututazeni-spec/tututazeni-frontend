// components/integracoes/SyncTab.tsx
// 19.12 Gestão de sincronização: todas as execuções (o que correu, o que falhou), detalhe com os
// itens falhados, «Repetir só os falhados» e mapeamentos de IDs externos.
'use client';

import { useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import {
  useConnectors,
  useDeleteMapping,
  useResolveSyncError,
  useRetrySync,
  useSaveMapping,
  useSyncJob,
  useSyncJobs,
  useSyncMappings,
} from '@/hooks/useIntegrations';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import {
  ENTITY_LABEL,
  INT_ADMIN_ROLES,
  INT_HR_ROLES,
  SYNC_STATUS,
} from './constants';
import { t } from './i18n';
import {
  errMsg,
  FormGrid,
  FormModal,
  PagerBar,
  Panel,
  SectionTitle,
  StateBadge,
  timeLabel,
} from './shared';
import type { SyncStatus } from './types';

function JobModal({ id, onClose }: { id: string; onClose: () => void }) {
  const toast = useToast();
  const canManage = useHasRole(INT_ADMIN_ROLES);
  const q = useSyncJob(id);
  const retry = useRetrySync();
  const resolve = useResolveSyncError();
  const fail = (e: Error) => toast({ title: errMsg(e), intent: 'danger' });
  const doRetry = (onlyFailed: boolean) =>
    retry.mutate(
      { id, onlyFailed },
      {
        onSuccess: () =>
          toast({ title: t('Sincronização repetida.'), intent: 'success' }),
        onError: fail,
      },
    );
  return (
    <FormModal
      title={t('Detalhe da sincronização')}
      onClose={onClose}
      onSubmit={onClose}
      pending={false}
      readOnly
      wide
    >
      <QueryBoundary
        query={q}
        errorTitle={t('Não foi possível carregar o detalhe.')}
      >
        {(j) => (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 font-body text-sm text-ink">
              <StateBadge map={SYNC_STATUS} value={j.status} />
              <span>{t(ENTITY_LABEL[j.entity] ?? j.entity)}</span>
              <span className="text-ink-muted">
                {j.direction === 'PUSH' ? t('Envio') : t('Receção')} ·{' '}
                {t('{n} tentativa(s)', { n: j.attempts })}
              </span>
            </div>
            <p className="font-body text-sm text-ink-muted">
              {t('{ok} de {total} itens com sucesso; {err} com erro.', {
                ok: j.okItems ?? 0,
                total: j.totalItems ?? 0,
                err: j.errorItems ?? 0,
              })}
            </p>
            {j.error && (
              <p className="font-body text-sm text-danger-ink">{j.error}</p>
            )}
            {j.nextAttemptAt && (
              <p className="font-body text-xs text-ink-muted">
                {t('Próxima tentativa: {when}', {
                  when: timeLabel(j.nextAttemptAt),
                })}
              </p>
            )}
            {j.errors.length > 0 && (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>{t('Referência')}</TableHeaderCell>
                    <TableHeaderCell>{t('Motivo')}</TableHeaderCell>
                    <TableHeaderCell>{t('Resolvido')}</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {j.errors.map((er) => (
                    <TableRow key={er.id}>
                      <TableCell>{er.reference ?? '—'}</TableCell>
                      <TableCell>{er.message}</TableCell>
                      <TableCell>
                        <Button
                          intent="ghost"
                          size="sm"
                          disabled={!canManage}
                          onClick={() =>
                            resolve.mutate(
                              { id: er.id, resolved: !er.resolved },
                              { onError: fail },
                            )
                          }
                        >
                          {er.resolved ? t('Sim') : t('Marcar')}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            {canManage && (j.status === 'FAILED' || j.status === 'PARTIAL') && (
              <div className="flex flex-wrap gap-2">
                <Button
                  intent="secondary"
                  onClick={() => doRetry(false)}
                  loading={retry.isPending}
                >
                  <RefreshCw size={14} aria-hidden /> {t('Repetir tudo')}
                </Button>
                {j.errors.some((e) => !e.resolved && e.reference) && (
                  <Button
                    onClick={() => doRetry(true)}
                    loading={retry.isPending}
                  >
                    {t('Repetir só os falhados')}
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </QueryBoundary>
    </FormModal>
  );
}

function MappingsPanel() {
  const toast = useToast();
  const canEdit = useHasRole(INT_HR_ROLES);
  const connectors = useConnectors();
  const [connectorId, setConnectorId] = useState('');
  const [entity, setEntity] = useState('');
  const q = useSyncMappings(
    connectorId || undefined,
    entity.trim() || undefined,
  );
  const save = useSaveMapping();
  const del = useDeleteMapping();
  const [form, setForm] = useState({
    entity: '',
    internalId: '',
    externalId: '',
  });
  const [error, setError] = useState('');
  const fail = (e: Error) => setError(errMsg(e));

  const add = () => {
    if (!connectorId) return setError(t('Escolha o conector.'));
    if (
      !form.entity.trim() ||
      !form.internalId.trim() ||
      !form.externalId.trim()
    ) {
      return setError(t('Preencha a entidade e os dois identificadores.'));
    }
    setError('');
    save.mutate(
      {
        connectorId,
        entity: form.entity.trim().toUpperCase(),
        internalId: form.internalId.trim(),
        externalId: form.externalId.trim(),
      },
      {
        onSuccess: () => {
          setForm({ entity: '', internalId: '', externalId: '' });
          toast({ title: t('Mapeamento guardado'), intent: 'success' });
        },
        onError: fail,
      },
    );
  };

  return (
    <Panel className="space-y-4">
      <SectionTitle
        title={t('Mapeamentos de IDs externos')}
        hint={t(
          'Liga um identificador do INNOVA ao do sistema externo, para atualizar em vez de duplicar.',
        )}
      />
      <div className="flex flex-wrap gap-3">
        <NativeSelect
          aria-label={t('Conector')}
          value={connectorId}
          onChange={(e) => setConnectorId(e.target.value)}
        >
          <option value="">{t('— Escolher conector —')}</option>
          {(connectors.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
        <Input
          aria-label={t('Filtrar por entidade')}
          placeholder={t('Filtrar por entidade')}
          value={entity}
          onChange={(e) => setEntity(e.target.value)}
        />
      </div>
      {connectorId && (
        <QueryBoundary
          query={q}
          errorTitle={t('Não foi possível carregar os mapeamentos.')}
        >
          {(p) =>
            p.data.length === 0 ? (
              <p className="font-body text-sm text-ink-muted">
                {t('Sem mapeamentos para este conector.')}
              </p>
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>{t('Entidade')}</TableHeaderCell>
                    <TableHeaderCell>{t('ID no INNOVA')}</TableHeaderCell>
                    <TableHeaderCell>{t('ID externo')}</TableHeaderCell>
                    <TableHeaderCell>{t('Ações')}</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {p.data.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell>{m.entity}</TableCell>
                      <TableCell>{m.internalId}</TableCell>
                      <TableCell>{m.externalId}</TableCell>
                      <TableCell>
                        {canEdit && (
                          <Button
                            intent="ghost"
                            size="sm"
                            aria-label={t('Eliminar')}
                            onClick={() => del.mutate(m.id, { onError: fail })}
                          >
                            <Trash2 size={14} aria-hidden />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )
          }
        </QueryBoundary>
      )}
      {canEdit && connectorId && (
        <div className="space-y-3">
          {error && (
            <p role="alert" className="font-body text-sm text-danger-ink">
              {error}
            </p>
          )}
          <FormGrid>
            <FormField label={t('Entidade')} htmlFor="mp-ent">
              <Input
                id="mp-ent"
                value={form.entity}
                onChange={(e) =>
                  setForm((p) => ({ ...p, entity: e.target.value }))
                }
              />
            </FormField>
            <FormField label={t('ID no INNOVA')} htmlFor="mp-int">
              <Input
                id="mp-int"
                value={form.internalId}
                onChange={(e) =>
                  setForm((p) => ({ ...p, internalId: e.target.value }))
                }
              />
            </FormField>
            <FormField label={t('ID externo')} htmlFor="mp-ext">
              <Input
                id="mp-ext"
                value={form.externalId}
                onChange={(e) =>
                  setForm((p) => ({ ...p, externalId: e.target.value }))
                }
              />
            </FormField>
          </FormGrid>
          <Button onClick={add} loading={save.isPending}>
            {t('Adicionar mapeamento')}
          </Button>
        </div>
      )}
    </Panel>
  );
}

export function SyncTab() {
  const connectors = useConnectors();
  const [filters, setFilters] = useState<{
    connectorId: string;
    status: SyncStatus | '';
    page: number;
  }>({
    connectorId: '',
    status: '',
    page: 1,
  });
  const jobs = useSyncJobs(filters);
  const [open, setOpen] = useState<string | null>(null);
  const names = new Map((connectors.data ?? []).map((c) => [c.id, c.name]));

  return (
    <div className="space-y-6">
      <SectionTitle
        title={t('Execuções')}
        hint={t('Cada envio ou receção de dados fica registado aqui.')}
      />
      <div className="flex flex-wrap gap-3">
        <NativeSelect
          aria-label={t('Conector')}
          value={filters.connectorId}
          onChange={(e) =>
            setFilters({ ...filters, connectorId: e.target.value, page: 1 })
          }
        >
          <option value="">{t('Todos os conectores')}</option>
          {(connectors.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label={t('Estado')}
          value={filters.status}
          onChange={(e) =>
            setFilters({
              ...filters,
              status: e.target.value as SyncStatus | '',
              page: 1,
            })
          }
        >
          <option value="">{t('Todos os estados')}</option>
          {Object.entries(SYNC_STATUS).map(([v, b]) => (
            <option key={v} value={v}>
              {t(b.label)}
            </option>
          ))}
        </NativeSelect>
      </div>
      <QueryBoundary
        query={jobs}
        errorTitle={t('Não foi possível carregar as sincronizações.')}
      >
        {(p) =>
          p.data.length === 0 ? (
            <EmptyState
              icon={RefreshCw}
              title={t('Sem sincronizações')}
              description={t(
                'Quando houver envios ou receções de dados, aparecem aqui.',
              )}
            />
          ) : (
            <>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>{t('Quando')}</TableHeaderCell>
                    <TableHeaderCell>{t('Conector')}</TableHeaderCell>
                    <TableHeaderCell>{t('O quê')}</TableHeaderCell>
                    <TableHeaderCell>{t('Estado')}</TableHeaderCell>
                    <TableHeaderCell>{t('Itens')}</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {p.data.map((j) => (
                    <TableRow key={j.id}>
                      <TableCell>
                        <Button
                          intent="ghost"
                          size="sm"
                          onClick={() => setOpen(j.id)}
                        >
                          {timeLabel(j.createdAt)}
                        </Button>
                      </TableCell>
                      <TableCell>
                        {j.connectorId
                          ? (names.get(j.connectorId) ?? '—')
                          : '—'}
                      </TableCell>
                      <TableCell>
                        {t(ENTITY_LABEL[j.entity] ?? j.entity)} (
                        {j.direction === 'PUSH' ? t('envio') : t('receção')})
                      </TableCell>
                      <TableCell>
                        <StateBadge map={SYNC_STATUS} value={j.status} />
                      </TableCell>
                      <TableCell>
                        {j.okItems ?? 0}/{j.totalItems ?? 0}
                        {j.errorItems
                          ? ` · ${t('{n} erro(s)', { n: j.errorItems })}`
                          : ''}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <PagerBar
                page={p.meta.page}
                totalPages={p.meta.totalPages}
                onPage={(page) => setFilters({ ...filters, page })}
              />
            </>
          )
        }
      </QueryBoundary>
      <MappingsPanel />
      {open && <JobModal id={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
