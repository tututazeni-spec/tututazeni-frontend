// components/administracao/TransferTab.tsx
// 20.10 Importação e exportação: assistente em passos — 1) modelo de ficheiro → 2) carregar →
// 3) validação sem gravar (erros por linha) → 4) confirmar → 5) relatório. Exportações de dados
// pessoais ficam no Audit Trail (no servidor).
'use client';

import { useState } from 'react';
import { CheckCircle2, Download, FileUp, Upload } from 'lucide-react';
import { AlertCard } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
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
  transferEntities,
  useConfirmImport,
  useTransferJob,
  useTransferJobs,
  useValidateImport,
} from '@/hooks/useAdministration';
import { downloadFromApi } from '@/lib/download';
import { useToast } from '@/providers/ToastProvider';
import { ENTITY_LABEL, TRANSFER_STATUS_LABEL } from './constants';
import {
  dayLabel,
  errMsg,
  FilePicker,
  Panel,
  readFile,
  SectionTitle,
} from './shared';
import type { ImportValidation, TransferEntity } from './types';

import { t } from './i18n';
const BASE = '/administration/data-transfer';
const STATUS_INTENT = {
  PENDING: 'neutral',
  VALIDATED: 'info',
  RUNNING: 'warning',
  DONE: 'success',
  FAILED: 'danger',
} as const;

function Importer() {
  const toast = useToast();
  const validate = useValidateImport();
  const confirm = useConfirmImport();
  const [entity, setEntity] = useState<TransferEntity>('DEPARTMENTS');
  const [mode, setMode] = useState<'SKIP' | 'UPDATE'>('SKIP');
  const [fileName, setFileName] = useState('');
  const [result, setResult] = useState<ImportValidation | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const job = useTransferJob(jobId);

  const onFile = async (file: File) => {
    try {
      const { format, content } = await readFile(file);
      setFileName(file.name);
      setJobId(null);
      validate.mutate(
        { entity, format, content, mode },
        {
          onSuccess: setResult,
          onError: (e) => {
            setResult(null);
            toast({ title: errMsg(e), intent: 'danger' });
          },
        },
      );
    } catch (e) {
      toast({ title: errMsg(e), intent: 'danger' });
    }
  };
  const run = () =>
    result &&
    confirm.mutate(result.jobId, {
      onSuccess: () => {
        setJobId(result.jobId);
        setResult(null);
      },
      onError: (e) => toast({ title: errMsg(e), intent: 'danger' }),
    });
  const download = (
    path: string,
    name: string,
    params?: Record<string, string>,
  ) =>
    downloadFromApi(path, { params, fallbackName: name }).catch((e) =>
      toast({ title: errMsg(e), intent: 'danger' }),
    );

  return (
    <Panel className="space-y-4">
      <h3 className="flex items-center gap-2 font-display text-sm font-bold text-ink">
        <Upload size={16} aria-hidden /> {t('Importar')}
      </h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <FormField label={t('O que importar')} htmlFor="i-ent">
          <NativeSelect
            id="i-ent"
            className="w-full"
            value={entity}
            onChange={(e) => {
              setEntity(e.target.value as TransferEntity);
              setResult(null);
            }}
          >
            {transferEntities.map((e) => (
              <option key={e} value={e}>
                {ENTITY_LABEL[e]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label={t('Se já existir')} htmlFor="i-mode">
          <NativeSelect
            id="i-mode"
            className="w-full"
            value={mode}
            onChange={(e) => setMode(e.target.value as 'SKIP' | 'UPDATE')}
          >
            <option value="SKIP">{t('Ignorar (não alterar)')}</option>
            <option value="UPDATE">{t('Atualizar')}</option>
          </NativeSelect>
        </FormField>
        <div className="flex items-end gap-2">
          <Button
            intent="ghost"
            onClick={() =>
              download(
                `${BASE}/template/${entity}`,
                `${entity.toLowerCase()}-modelo.csv`,
                { format: 'CSV' },
              )
            }
          >
            <Download size={16} aria-hidden /> {t('Modelo CSV')}
          </Button>
          <Button
            intent="ghost"
            onClick={() =>
              download(
                `${BASE}/template/${entity}`,
                `${entity.toLowerCase()}-modelo.xlsx`,
                { format: 'XLSX' },
              )
            }
          >
            XLSX
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <FilePicker
          label={t('Carregar ficheiro (CSV ou XLSX)')}
          onFile={onFile}
        />
        {fileName && (
          <span className="font-body text-xs text-ink-muted">{fileName}</span>
        )}
        {validate.isPending && (
          <span className="font-body text-xs text-ink-muted">
            {t('A validar…')}
          </span>
        )}
      </div>
      {entity === 'USERS' && (
        <AlertCard
          variant="info"
          title={t('Colaboradores novos recebem convite')}
          message={t(
            'Não se define palavra-passe: cada pessoa define a sua pelo convite. Perfil e e-mail de colaboradores existentes nunca são alterados por ficheiro.',
          )}
        />
      )}

      {result && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge intent="success">{result.toCreate} a criar</Badge>
            <Badge intent="info">{result.toUpdate} a atualizar</Badge>
            <Badge intent="neutral">
              {t('{n} a ignorar', { n: result.toSkip })}
            </Badge>
            <Badge intent={result.errorRows ? 'danger' : 'success'}>
              {t('{n} linha(s) com erro', { n: result.errorRows })}
            </Badge>
          </div>
          {result.errors.length > 0 && (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>{t('Linha')}</TableHeaderCell>
                  <TableHeaderCell>{t('Coluna')}</TableHeaderCell>
                  <TableHeaderCell>{t('Problema')}</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {result.errors.slice(0, 50).map((er, i) => (
                  <TableRow key={i}>
                    <TableCell>{er.line}</TableCell>
                    <TableCell>{er.field ?? '—'}</TableCell>
                    <TableCell>{er.message}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              loading={confirm.isPending}
              disabled={result.toCreate + result.toUpdate === 0}
              onClick={run}
            >
              <CheckCircle2 size={16} aria-hidden />{' '}
              {t('Confirmar e processar')}
            </Button>
            {result.errorRows > 0 && (
              <Button
                intent="secondary"
                onClick={() =>
                  download(`${BASE}/jobs/${result.jobId}/errors`, 'erros.csv')
                }
              >
                {t('Descarregar erros')}
              </Button>
            )}
            <p className="self-center font-body text-xs text-ink-muted">
              As linhas com erro são ignoradas; as válidas são gravadas.
            </p>
          </div>
        </div>
      )}

      {job.data && (
        <AlertCard
          variant={
            job.data.status === 'DONE'
              ? 'success'
              : job.data.status === 'FAILED'
                ? 'danger'
                : 'info'
          }
          title={
            job.data.status === 'DONE'
              ? t('Importação concluída')
              : job.data.status === 'FAILED'
                ? t('A importação falhou')
                : t('A processar em segundo plano')
          }
          message={
            job.data.status === 'DONE'
              ? t('{ok} registo(s) gravado(s); {err} linha(s) com erro.', {
                  ok: job.data.okRows ?? 0,
                  err: job.data.errorRows ?? 0,
                })
              : t('Pode continuar a trabalhar; o estado atualiza sozinho.')
          }
          {...(job.data.status === 'DONE' && (job.data.errorRows ?? 0) > 0
            ? {
                actionLabel: t('Descarregar erros'),
                onAction: () =>
                  download(`${BASE}/jobs/${job.data!.id}/errors`, 'erros.csv'),
              }
            : {})}
        />
      )}
    </Panel>
  );
}

function Exporter() {
  const toast = useToast();
  const [entity, setEntity] = useState<TransferEntity>('DEPARTMENTS');
  const [busy, setBusy] = useState(false);
  const go = async (format: 'CSV' | 'XLSX') => {
    setBusy(true);
    try {
      await downloadFromApi(`${BASE}/export`, {
        params: { entity, format },
        fallbackName: `${entity.toLowerCase()}.${format.toLowerCase()}`,
      });
    } catch (e) {
      toast({ title: errMsg(e), intent: 'danger' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel className="space-y-3">
      <h3 className="flex items-center gap-2 font-display text-sm font-bold text-ink">
        <Download size={16} aria-hidden /> {t('Exportar')}
      </h3>
      <FormField label={t('O que exportar')} htmlFor="x-ent">
        <NativeSelect
          id="x-ent"
          className="w-full"
          value={entity}
          onChange={(e) => setEntity(e.target.value as TransferEntity)}
        >
          {transferEntities.map((e) => (
            <option key={e} value={e}>
              {ENTITY_LABEL[e]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      {entity === 'USERS' && (
        <p className="font-body text-xs text-warning-ink">
          Contém dados pessoais: a exportação fica registada (quem, quando e
          quantas linhas).
        </p>
      )}
      <div className="flex gap-2">
        <Button loading={busy} onClick={() => go('CSV')}>
          CSV
        </Button>
        <Button intent="secondary" loading={busy} onClick={() => go('XLSX')}>
          Excel (XLSX)
        </Button>
      </div>
    </Panel>
  );
}

export function TransferTab() {
  const [page, setPage] = useState(1);
  const q = useTransferJobs(page);
  return (
    <div className="space-y-6">
      <SectionTitle
        title={t('Importação e exportação')}
        hint={t(
          'Valida primeiro sem gravar; só grava depois de confirmar. Ficheiros temporários são limpos ao fim de 30 dias.',
        )}
      />
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Importer />
        <Exporter />
      </div>
      <div className="space-y-3">
        <SectionTitle title={t('Histórico')} />
        <QueryBoundary query={q}>
          {(d) =>
            d.data.length === 0 ? (
              <EmptyState
                icon={FileUp}
                title={t('Ainda não há importações nem exportações')}
              />
            ) : (
              <>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>{t('Data')}</TableHeaderCell>
                      <TableHeaderCell>{t('Tipo')}</TableHeaderCell>
                      <TableHeaderCell>{t('Dados')}</TableHeaderCell>
                      <TableHeaderCell>{t('Estado')}</TableHeaderCell>
                      <TableHeaderCell>{t('Linhas')}</TableHeaderCell>
                      <TableHeaderCell>{t('Erros')}</TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {d.data.map((j) => (
                      <TableRow key={j.id}>
                        <TableCell>{dayLabel(j.createdAt)}</TableCell>
                        <TableCell>
                          {j.direction === 'IMPORT'
                            ? t('Importação')
                            : t('Exportação')}{' '}
                          ({j.format})
                        </TableCell>
                        <TableCell>{ENTITY_LABEL[j.entity]}</TableCell>
                        <TableCell>
                          <Badge intent={STATUS_INTENT[j.status]}>
                            {TRANSFER_STATUS_LABEL[j.status]}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {j.okRows ?? '—'} / {j.totalRows ?? '—'}
                        </TableCell>
                        <TableCell>{j.errorRows ?? 0}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {d.meta.totalPages > 1 && (
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      intent="ghost"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      {t('Anterior')}
                    </Button>
                    <span className="font-body text-xs text-ink-muted">
                      {t('Página {page} de {total}', {
                        page: d.meta.page,
                        total: d.meta.totalPages,
                      })}
                    </span>
                    <Button
                      intent="ghost"
                      size="sm"
                      disabled={page >= d.meta.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      {t('Seguinte')}
                    </Button>
                  </div>
                )}
              </>
            )
          }
        </QueryBoundary>
      </div>
    </div>
  );
}
