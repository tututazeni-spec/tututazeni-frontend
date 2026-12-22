// components/integracoes/FinanceTab.tsx
'use client';

// 19.5 Integração financeira (ERP): pré-visualização dos lançamentos de uma folha aprovada,
// mapeamento departamento→centro de custo e rubrica→conta, exportação CSV (Nível 1) e envio por API
// (Nível 2). O envio é idempotente e exige confirmação humana.
import { useState } from 'react';
import { Download, Send, Wallet } from 'lucide-react';
import { AlertCard } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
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
  useConnectors,
  useExportPostings,
  useFinanceRuns,
  useMappingSheet,
  usePostingsPreview,
  useSaveMapping,
  useSendPostings,
} from '@/hooks/useIntegrations';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { t } from './i18n';
import {
  downloadText,
  errMsg,
  NotConfigured,
  Panel,
  SectionTitle,
} from './shared';
import type { IntTabId } from './types';

function MappingSheetPanel({ connectorId }: { connectorId: string }) {
  const toast = useToast();
  const q = useMappingSheet(connectorId);
  const save = useSaveMapping();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const put = (
    entity: 'PAYSLIP_ACCOUNT' | 'DEPARTMENT_COST_CENTER',
    internalId: string,
  ) => {
    const k = `${entity}:${internalId}`;
    const externalId = (draft[k] ?? '').trim();
    if (!externalId) return;
    save.mutate(
      { connectorId, entity, internalId, externalId },
      {
        onSuccess: () =>
          toast({ title: t('Mapeamento guardado'), intent: 'success' }),
        onError: (e) => toast({ title: errMsg(e), intent: 'danger' }),
      },
    );
  };
  return (
    <Panel className="space-y-4">
      <SectionTitle
        title={t('Mapeamento contabilístico')}
        hint={t(
          'Indique a conta e o centro de custo do ERP para cada rubrica e departamento.',
        )}
      />
      <QueryBoundary
        query={q}
        errorTitle={t('Não foi possível carregar o mapeamento.')}
      >
        {(s) => (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              <h3 className="font-display text-sm font-bold text-ink">
                {t('Rubricas → contas')}
              </h3>
              {s.accounts.map((a) => (
                <div key={a.key} className="flex items-end gap-2">
                  <FormField label={t(a.label)} htmlFor={`acc-${a.key}`}>
                    <Input
                      id={`acc-${a.key}`}
                      defaultValue={a.externalId}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          [`PAYSLIP_ACCOUNT:${a.key}`]: e.target.value,
                        }))
                      }
                    />
                  </FormField>
                  <Button
                    intent="secondary"
                    size="sm"
                    onClick={() => put('PAYSLIP_ACCOUNT', a.key)}
                  >
                    {t('Guardar')}
                  </Button>
                </div>
              ))}
            </div>
            <div className="space-y-3">
              <h3 className="font-display text-sm font-bold text-ink">
                {t('Departamentos → centros de custo')}
              </h3>
              {s.departments.map((d) => (
                <div key={d.id} className="flex items-end gap-2">
                  <FormField
                    label={`${d.name}${d.defaultCostCenter ? ` (${d.defaultCostCenter})` : ''}`}
                    htmlFor={`dept-${d.id}`}
                  >
                    <Input
                      id={`dept-${d.id}`}
                      defaultValue={d.externalId}
                      placeholder={d.defaultCostCenter ?? ''}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          [`DEPARTMENT_COST_CENTER:${d.id}`]: e.target.value,
                        }))
                      }
                    />
                  </FormField>
                  <Button
                    intent="secondary"
                    size="sm"
                    onClick={() => put('DEPARTMENT_COST_CENTER', String(d.id))}
                  >
                    {t('Guardar')}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </QueryBoundary>
    </Panel>
  );
}

function PreviewPanel({
  runId,
  connectorId,
}: {
  runId: number;
  connectorId: string;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const q = usePostingsPreview(runId, connectorId);
  const exportFile = useExportPostings();
  const send = useSendPostings();
  const fail = (e: Error) => toast({ title: errMsg(e), intent: 'danger' });

  return (
    <QueryBoundary
      query={q}
      errorTitle={t('Não foi possível gerar a pré-visualização.')}
    >
      {(p) => (
        <Panel className="space-y-4">
          <SectionTitle
            title={t('Lançamentos de {period}', { period: p.period })}
            hint={t(
              'Conferir antes de enviar: nada segue para o ERP sem a sua confirmação.',
            )}
          />
          {p.missingMappings.length > 0 && (
            <AlertCard
              variant="warning"
              title={t('Mapeamento incompleto')}
              message={t('Falta mapear: {list}.', {
                list: p.missingMappings.join('; '),
              })}
            />
          )}
          {!p.balanced && (
            <AlertCard
              variant="danger"
              title={t('Lançamento desequilibrado')}
              message={t(
                'O total a débito é diferente do total a crédito. Verifique a folha.',
              )}
            />
          )}
          {p.issues.map((i) => (
            <AlertCard
              key={i}
              variant="warning"
              title={t('Atenção')}
              message={i}
              compact
            />
          ))}
          <div className="flex flex-wrap gap-3 font-body text-sm text-ink">
            <Badge intent="info">
              {t('Débito')}: {p.totalDebit}
            </Badge>
            <Badge intent="info">
              {t('Crédito')}: {p.totalCredit}
            </Badge>
            <Badge intent={p.balanced ? 'success' : 'danger'}>
              {p.balanced ? t('Equilibrado') : t('Desequilibrado')}
            </Badge>
          </div>
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>{t('Departamento')}</TableHeaderCell>
                <TableHeaderCell>{t('Centro de custo')}</TableHeaderCell>
                <TableHeaderCell>{t('Conta')}</TableHeaderCell>
                <TableHeaderCell>{t('Débito')}</TableHeaderCell>
                <TableHeaderCell>{t('Crédito')}</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {p.lines.map((l, i) => (
                <TableRow key={`${l.departmentId}-${l.accountKey}-${i}`}>
                  <TableCell>{l.department}</TableCell>
                  <TableCell>{l.costCenter ?? '—'}</TableCell>
                  <TableCell>{l.account ?? '—'}</TableCell>
                  <TableCell>{l.side === 'DEBIT' ? l.amount : ''}</TableCell>
                  <TableCell>{l.side === 'CREDIT' ? l.amount : ''}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="flex flex-wrap gap-2">
            <Button
              intent="secondary"
              disabled={!p.ready}
              loading={exportFile.isPending}
              onClick={() =>
                exportFile.mutate(
                  { payrollRunId: runId, connectorId },
                  {
                    onSuccess: (f) => downloadText(f.filename, f.content),
                    onError: fail,
                  },
                )
              }
            >
              <Download size={14} aria-hidden /> {t('Exportar CSV')}
            </Button>
            <Button
              disabled={!p.ready}
              loading={send.isPending}
              onClick={async () => {
                const ok = await confirm({
                  title: t('Enviar lançamentos?'),
                  message: t(
                    'Os lançamentos de {period} seguem para o conector «{name}». Cada folha só pode ser enviada uma vez.',
                    {
                      period: p.period,
                      name: p.connector.name,
                    },
                  ),
                  confirmLabel: t('Enviar'),
                });
                if (!ok) return;
                send.mutate(
                  { payrollRunId: runId, connectorId },
                  {
                    onSuccess: (j) =>
                      toast({
                        title:
                          j.status === 'COMPLETED'
                            ? t('Lançamentos enviados.')
                            : t('Envio com problemas — veja a Sincronização.'),
                        intent: j.status === 'COMPLETED' ? 'success' : 'danger',
                      }),
                    onError: fail,
                  },
                );
              }}
            >
              <Send size={14} aria-hidden /> {t('Enviar ao ERP')}
            </Button>
          </div>
        </Panel>
      )}
    </QueryBoundary>
  );
}

export function FinanceTab({ goTo }: { goTo: (tab: IntTabId) => void }) {
  const connectors = useConnectors('ERP');
  const [connectorId, setConnectorId] = useState('');
  const active = (connectors.data ?? []).filter((c) => c.status === 'ACTIVE');
  const current = connectorId || active[0]?.id || '';
  const runs = useFinanceRuns(current || undefined);
  const [runId, setRunId] = useState<number | null>(null);

  return (
    <QueryBoundary
      query={connectors}
      errorTitle={t('Não foi possível carregar os conectores.')}
    >
      {() =>
        active.length === 0 ? (
          <NotConfigured
            icon={Wallet}
            title={t('Sem conector ERP ativo')}
            description={t(
              'Configure e ative um conector ERP (ficheiro CSV ou API) para gerar lançamentos.',
            )}
            onConfigure={() => goTo('connectors')}
          />
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <NativeSelect
                aria-label={t('Conector')}
                value={current}
                onChange={(e) => {
                  setConnectorId(e.target.value);
                  setRunId(null);
                }}
              >
                {active.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <Panel className="space-y-3">
              <SectionTitle
                title={t('Folhas aprovadas')}
                hint={t('Só folhas aprovadas ou publicadas geram lançamentos.')}
              />
              <QueryBoundary
                query={runs}
                errorTitle={t('Não foi possível carregar as folhas.')}
              >
                {(rows) =>
                  rows.length === 0 ? (
                    <p className="font-body text-sm text-ink-muted">
                      {t('Ainda não há folhas aprovadas.')}
                    </p>
                  ) : (
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableHeaderCell>{t('Período')}</TableHeaderCell>
                          <TableHeaderCell>
                            {t('Colaboradores')}
                          </TableHeaderCell>
                          <TableHeaderCell>{t('Estado')}</TableHeaderCell>
                          <TableHeaderCell>{t('Ações')}</TableHeaderCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {rows.map((r) => (
                          <TableRow key={r.id}>
                            <TableCell>{r.period}</TableCell>
                            <TableCell>{r.employeeCount ?? '—'}</TableCell>
                            <TableCell>
                              <Badge intent={r.sent ? 'success' : 'neutral'}>
                                {r.sent ? t('Enviado') : t('Por enviar')}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Button
                                intent="secondary"
                                size="sm"
                                onClick={() => setRunId(r.id)}
                              >
                                {t('Pré-visualizar')}
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )
                }
              </QueryBoundary>
            </Panel>
            {runId !== null && (
              <PreviewPanel runId={runId} connectorId={current} />
            )}
            <MappingSheetPanel connectorId={current} />
          </div>
        )
      }
    </QueryBoundary>
  );
}
