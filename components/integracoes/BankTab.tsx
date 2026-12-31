// components/integracoes/BankTab.tsx
// 19.6 Integração bancária (Nível 1): lote de pagamentos a partir de uma folha aprovada, dupla
// aprovação (quem prepara ≠ quem aprova), ficheiro de transferências, envio e importação do retorno.
'use client';

import { formatAmount, formatOfficial } from '@/lib/format';
import { useState } from 'react';
import { Banknote, Download, FileUp, Plus } from 'lucide-react';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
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
  useBatch,
  useBatchAction,
  useBatchFile,
  useBatches,
  useConnectors,
  useCreateBatch,
  useDiscardBatch,
  useFinanceRuns,
  useImportReturn,
} from '@/hooks/useIntegrations';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { BATCH_STATUS, INT_ADMIN_ROLES, INT_HR_ROLES } from './constants';
import { t } from './i18n';
import {
  downloadText,
  errMsg,
  FormGrid,
  FormModal,
  NotConfigured,
  PagerBar,
  SectionTitle,
  StateBadge,
  timeLabel,
} from './shared';
import { FilePicker, readFile } from '@/components/administracao/shared';
import type { BatchStatus, IntTabId, ReturnResult } from './types';

function NewBatchModal({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const runs = useFinanceRuns();
  const create = useCreateBatch();
  const [runId, setRunId] = useState('');
  const [reference, setReference] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    if (!runId) return setError(t('Escolha a folha de salários.'));
    create.mutate(
      { payrollRunId: Number(runId), reference: reference.trim() || undefined },
      {
        onSuccess: (b) => {
          toast({
            title:
              b.excludedCount > 0
                ? t(
                    'Lote criado. {n} colaborador(es) ficaram de fora (sem IBAN válido).',
                    { n: b.excludedCount },
                  )
                : t('Lote criado.'),
            intent: 'success',
          });
          onClose();
        },
        onError: (e) => setError(errMsg(e)),
      },
    );
  };
  return (
    <FormModal
      title={t('Novo lote de pagamentos')}
      description={t('O lote fica em rascunho até outra pessoa o aprovar.')}
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending}
      error={error}
    >
      <FormGrid>
        <FormField label={`${t('Folha de salários')} *`} htmlFor="nb-run">
          <NativeSelect
            id="nb-run"
            className="w-full"
            value={runId}
            onChange={(e) => setRunId(e.target.value)}
          >
            <option value="">{t('— Escolher —')}</option>
            {(runs.data ?? []).map((r) => (
              <option key={r.id} value={r.id}>
                {r.period}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label={t('Referência (opcional)')} htmlFor="nb-ref">
          <Input
            id="nb-ref"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
        </FormField>
      </FormGrid>
    </FormModal>
  );
}

function BatchModal({ id, onClose }: { id: string; onClose: () => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const me = useCurrentUser();
  const canApprove = useHasRole(INT_ADMIN_ROLES);
  const canPrepare = useHasRole(INT_HR_ROLES);
  const q = useBatch(id);
  const action = useBatchAction();
  const file = useBatchFile();
  const discard = useDiscardBatch();
  const importReturn = useImportReturn();
  const [result, setResult] = useState<ReturnResult | null>(null);
  const fail = (e: Error) => toast({ title: errMsg(e), intent: 'danger' });

  return (
    <FormModal
      title={t('Lote de pagamentos')}
      onClose={onClose}
      onSubmit={onClose}
      pending={false}
      readOnly
      wide
    >
      <QueryBoundary
        query={q}
        errorTitle={t('Não foi possível carregar o lote.')}
      >
        {(b) => {
          const mine = me.data?.id === b.preparedById;
          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 font-body text-sm text-ink">
                <StateBadge map={BATCH_STATUS} value={b.status} />
                <strong>{b.reference}</strong>
                <span>
                  {formatOfficial(Number(b.totalAmount), b.currency)} ·{' '}
                  {t('{n} pagamento(s)', { n: b.totalLines })}
                </span>
              </div>
              {b.status === 'DRAFT' && mine && canApprove && (
                <AlertCard
                  variant="info"
                  title={t('Dupla aprovação')}
                  message={t(
                    'Preparou este lote, por isso outra pessoa tem de o aprovar.',
                  )}
                  compact
                />
              )}
              {b.excluded.length > 0 && (
                <AlertCard
                  variant="warning"
                  title={t('Colaboradores fora do lote')}
                  message={b.excluded
                    .map((e) => `${e.fullName} (${t(e.reason)})`)
                    .join('; ')}
                />
              )}
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>{t('Colaborador')}</TableHeaderCell>
                    <TableHeaderCell>IBAN</TableHeaderCell>
                    <TableHeaderCell>{t('Valor')}</TableHeaderCell>
                    <TableHeaderCell>{t('Estado')}</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {b.lines.map((l) => (
                    <TableRow key={l.id}>
                      <TableCell>{l.fullName ?? '—'}</TableCell>
                      <TableCell>{l.iban}</TableCell>
                      <TableCell>{formatAmount(Number(l.amount))}</TableCell>
                      <TableCell>
                        {l.status === 'PAID'
                          ? t('Pago')
                          : l.status === 'REJECTED'
                            ? `${t('Rejeitado')}${l.rejectionReason ? ` — ${l.rejectionReason}` : ''}`
                            : t('Pendente')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {result && (
                <AlertCard
                  variant={result.errors.length ? 'warning' : 'success'}
                  title={t('Retorno importado')}
                  message={t(
                    '{paid} pago(s), {rej} rejeitado(s), {pend} pendente(s).',
                    {
                      paid: result.paid,
                      rej: result.rejected,
                      pend: result.pending,
                    },
                  )}
                  detail={result.errors[0]?.message}
                />
              )}
              <div className="flex flex-wrap gap-2">
                {b.status === 'DRAFT' && canApprove && !mine && (
                  <Button
                    loading={action.isPending}
                    onClick={async () => {
                      const ok = await confirm({
                        title: t('Aprovar lote?'),
                        message: t(
                          'Depois de aprovado o lote fica imutável: correções fazem-se com um novo lote.',
                        ),
                        confirmLabel: t('Aprovar'),
                      });
                      if (ok)
                        action.mutate(
                          { id, action: 'approve' },
                          { onError: fail },
                        );
                    }}
                  >
                    {t('Aprovar')}
                  </Button>
                )}
                {b.status === 'DRAFT' && mine && canPrepare && (
                  <Button
                    intent="danger"
                    loading={discard.isPending}
                    onClick={() =>
                      discard.mutate(id, { onSuccess: onClose, onError: fail })
                    }
                  >
                    {t('Eliminar rascunho')}
                  </Button>
                )}
                {canApprove &&
                  b.status !== 'DRAFT' &&
                  b.status !== 'REJECTED' && (
                    <Button
                      intent="secondary"
                      loading={file.isPending}
                      onClick={() =>
                        file.mutate(id, {
                          onSuccess: (f) => downloadText(f.filename, f.content),
                          onError: fail,
                        })
                      }
                    >
                      <Download size={14} aria-hidden />{' '}
                      {t('Ficheiro do banco')}
                    </Button>
                  )}
                {canApprove && b.status === 'APPROVED' && (
                  <Button
                    disabled={!b.fileGenerated}
                    title={
                      !b.fileGenerated
                        ? t('Descarregue o ficheiro antes de enviar.')
                        : undefined
                    }
                    loading={action.isPending}
                    onClick={async () => {
                      const ok = await confirm({
                        title: t('Marcar lote como enviado?'),
                        message: t(
                          'Confirme que carregou o ficheiro no portal do banco. Esta ação não se repete.',
                        ),
                        confirmLabel: t('Confirmar envio'),
                      });
                      if (ok)
                        action.mutate(
                          { id, action: 'send' },
                          { onError: fail },
                        );
                    }}
                  >
                    {t('Marcar como enviado')}
                  </Button>
                )}
                {canApprove &&
                  (b.status === 'SENT' || b.status === 'PARTIAL') && (
                    <FilePicker
                      accept=".csv"
                      label={t('Importar retorno do banco')}
                      onFile={async (f) => {
                        try {
                          const { content } = await readFile(f);
                          importReturn.mutate(
                            { id, content },
                            { onSuccess: setResult, onError: fail },
                          );
                        } catch (e) {
                          fail(e as Error);
                        }
                      }}
                    />
                  )}
              </div>
              <p className="flex items-center gap-1 font-body text-xs text-ink-muted">
                <FileUp size={12} aria-hidden />
                {t(
                  'Retorno: CSV com as colunas referencia, estado (PAGO/REJEITADO) e motivo.',
                )}
              </p>
            </div>
          );
        }}
      </QueryBoundary>
    </FormModal>
  );
}

export function BankTab({ goTo }: { goTo: (tab: IntTabId) => void }) {
  const connectors = useConnectors('BANK');
  const canPrepare = useHasRole(INT_HR_ROLES);
  const [status, setStatus] = useState<BatchStatus | ''>('');
  const [page, setPage] = useState(1);
  const list = useBatches(status, page);
  const [open, setOpen] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const hasActive = (connectors.data ?? []).some((c) => c.status === 'ACTIVE');

  return (
    <QueryBoundary
      query={connectors}
      errorTitle={t('Não foi possível carregar os conectores.')}
    >
      {() =>
        !hasActive ? (
          <NotConfigured
            icon={Banknote}
            title={t('Sem conector bancário ativo')}
            description={t(
              'Configure o ficheiro de transferências do seu banco para gerar lotes de pagamentos.',
            )}
            onConfigure={() => goTo('connectors')}
          />
        ) : (
          <div className="space-y-4">
            <SectionTitle
              title={t('Lotes de pagamentos')}
              hint={t('Quem prepara um lote não o pode aprovar.')}
              action={
                <div className="flex gap-3">
                  <NativeSelect
                    aria-label={t('Estado')}
                    value={status}
                    onChange={(e) => {
                      setStatus(e.target.value as BatchStatus | '');
                      setPage(1);
                    }}
                  >
                    <option value="">{t('Todos os estados')}</option>
                    {Object.entries(BATCH_STATUS).map(([v, b]) => (
                      <option key={v} value={v}>
                        {t(b.label)}
                      </option>
                    ))}
                  </NativeSelect>
                  {canPrepare && (
                    <Button onClick={() => setCreating(true)}>
                      <Plus size={14} aria-hidden /> {t('Novo lote')}
                    </Button>
                  )}
                </div>
              }
            />
            <QueryBoundary
              query={list}
              errorTitle={t('Não foi possível carregar os lotes.')}
            >
              {(p) =>
                p.data.length === 0 ? (
                  <p className="font-body text-sm text-ink-muted">
                    {t('Ainda não há lotes de pagamentos.')}
                  </p>
                ) : (
                  <>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableHeaderCell>{t('Referência')}</TableHeaderCell>
                          <TableHeaderCell>{t('Total')}</TableHeaderCell>
                          <TableHeaderCell>{t('Pagamentos')}</TableHeaderCell>
                          <TableHeaderCell>{t('Estado')}</TableHeaderCell>
                          <TableHeaderCell>{t('Criado em')}</TableHeaderCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {p.data.map((b) => (
                          <TableRow key={b.id}>
                            <TableCell>
                              <Button
                                intent="ghost"
                                size="sm"
                                onClick={() => setOpen(b.id)}
                              >
                                {b.reference}
                              </Button>
                            </TableCell>
                            <TableCell>
                              {formatOfficial(
                                Number(b.totalAmount),
                                b.currency,
                              )}
                            </TableCell>
                            <TableCell>{b.totalLines}</TableCell>
                            <TableCell>
                              <StateBadge map={BATCH_STATUS} value={b.status} />
                            </TableCell>
                            <TableCell>{timeLabel(b.createdAt)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    <PagerBar
                      page={p.meta.page}
                      totalPages={p.meta.totalPages}
                      onPage={setPage}
                    />
                  </>
                )
              }
            </QueryBoundary>
            {creating && <NewBatchModal onClose={() => setCreating(false)} />}
            {open && <BatchModal id={open} onClose={() => setOpen(null)} />}
          </div>
        )
      }
    </QueryBoundary>
  );
}
