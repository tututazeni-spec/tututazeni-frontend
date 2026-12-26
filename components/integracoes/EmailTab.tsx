// components/integracoes/EmailTab.tsx
// 19.7 Integração de e-mail: estado do canal, e-mail de teste, histórico de envios, lista de
// supressão e instruções SPF/DKIM/DMARC. Sem conector ativo, o INNOVA mantém o envio anterior.
'use client';

import { useState } from 'react';
import { Mail, Send, Trash2, XCircle } from 'lucide-react';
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
  useEmailHistory,
  useEmailSummary,
  useSuppress,
  useSuppressions,
  useTestSend,
  useUnsuppress,
} from '@/hooks/useIntegrations';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { INT_ADMIN_ROLES } from './constants';
import { t } from './i18n';
import {
  errMsg,
  NotConfigured,
  PagerBar,
  Panel,
  SectionTitle,
  StatCard,
  StatGrid,
  timeLabel,
} from './shared';
import type { IntTabId } from './types';

const LOG_INTENT = {
  SENT: 'success',
  FAILED: 'danger',
  SUPPRESSED: 'warning',
} as const;

export function EmailTab({ goTo }: { goTo: (tab: IntTabId) => void }) {
  const toast = useToast();
  const canManage = useHasRole(INT_ADMIN_ROLES);
  const summary = useEmailSummary();
  const providers = useConnectors('EMAIL');
  const [page, setPage] = useState(1);
  const history = useEmailHistory(page);
  const supp = useSuppressions();
  const testSend = useTestSend();
  const suppress = useSuppress();
  const unsuppress = useUnsuppress();
  const [to, setTo] = useState('');
  const [providerId, setProviderId] = useState('');
  const [blockEmail, setBlockEmail] = useState('');
  const fail = (e: Error) => toast({ title: errMsg(e), intent: 'danger' });

  return (
    <QueryBoundary
      query={summary}
      errorTitle={t('Não foi possível carregar o estado do e-mail.')}
    >
      {(s) => {
        const usable = (providers.data ?? []).filter(
          (c) => c.status === 'ACTIVE' || c.lastTestOk,
        );
        const chosen =
          providerId || s.activeConnector?.id || usable[0]?.id || '';
        return (
          <div className="space-y-6">
            {!s.activeConnector && (
              <NotConfigured
                icon={Mail}
                title={t('Sem canal de e-mail configurado')}
                description={t(
                  'Os e-mails continuam a sair pelo servidor atual. Configure um fornecedor para usar o seu próprio canal.',
                )}
                onConfigure={() => goTo('connectors')}
              />
            )}
            <StatGrid>
              <StatCard
                icon={Mail}
                label={t('Canal ativo')}
                value={s.activeConnector?.name ?? t('Servidor padrão')}
                tone="blue"
              />
              <StatCard
                icon={Send}
                label={t('Enviados hoje')}
                value={String(s.sentToday)}
                sub={
                  s.dailyLimit
                    ? t('Limite diário: {n}', { n: s.dailyLimit })
                    : undefined
                }
              />
              <StatCard
                icon={XCircle}
                label={t('Falhas hoje')}
                value={String(s.failedToday)}
                tone={s.failedToday > 0 ? 'red' : 'green'}
              />
              <StatCard
                icon={Trash2}
                label={t('Endereços suprimidos')}
                value={String(s.suppressed)}
              />
            </StatGrid>

            {canManage && (providers.data ?? []).length > 0 && (
              <Panel className="space-y-3">
                <SectionTitle title={t('Enviar e-mail de teste')} />
                <div className="flex flex-wrap items-end gap-3">
                  <FormField label={t('Fornecedor')} htmlFor="em-prov">
                    <NativeSelect
                      id="em-prov"
                      value={chosen}
                      onChange={(e) => setProviderId(e.target.value)}
                    >
                      {(providers.data ?? []).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </NativeSelect>
                  </FormField>
                  <FormField label={t('Destinatário')} htmlFor="em-to">
                    <Input
                      id="em-to"
                      type="email"
                      value={to}
                      onChange={(e) => setTo(e.target.value)}
                    />
                  </FormField>
                  <Button
                    loading={testSend.isPending}
                    disabled={!chosen || !to.includes('@')}
                    onClick={() =>
                      testSend.mutate(
                        { id: chosen, to },
                        {
                          onSuccess: (r) =>
                            toast({
                              title: r.message,
                              intent: r.ok ? 'success' : 'danger',
                            }),
                          onError: fail,
                        },
                      )
                    }
                  >
                    <Send size={14} aria-hidden /> {t('Enviar teste')}
                  </Button>
                </div>
              </Panel>
            )}

            <Panel className="space-y-3">
              <SectionTitle title={t('Histórico de envios')} />
              <QueryBoundary
                query={history}
                errorTitle={t('Não foi possível carregar o histórico.')}
              >
                {(p) =>
                  p.data.length === 0 ? (
                    <p className="font-body text-sm text-ink-muted">
                      {t('Ainda não há envios registados.')}
                    </p>
                  ) : (
                    <>
                      <Table>
                        <TableHead>
                          <TableRow>
                            <TableHeaderCell>{t('Quando')}</TableHeaderCell>
                            <TableHeaderCell>{t('Para')}</TableHeaderCell>
                            <TableHeaderCell>{t('Assunto')}</TableHeaderCell>
                            <TableHeaderCell>{t('Estado')}</TableHeaderCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {p.data.map((r) => (
                            <TableRow key={r.id}>
                              <TableCell>{timeLabel(r.createdAt)}</TableCell>
                              <TableCell>{r.toAddress}</TableCell>
                              <TableCell>{r.subject}</TableCell>
                              <TableCell>
                                <Badge
                                  intent={LOG_INTENT[r.status]}
                                  title={r.error ?? undefined}
                                >
                                  {r.status === 'SENT'
                                    ? t('Enviado')
                                    : r.status === 'FAILED'
                                      ? t('Falhou')
                                      : t('Suprimido')}
                                </Badge>
                              </TableCell>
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
            </Panel>

            <Panel className="space-y-3">
              <SectionTitle
                title={t('Lista de supressão')}
                hint={t(
                  'Endereços que nunca recebem e-mails enviados por este canal.',
                )}
              />
              {canManage && (
                <div className="flex flex-wrap items-end gap-3">
                  <FormField label={t('E-mail')} htmlFor="em-block">
                    <Input
                      id="em-block"
                      type="email"
                      value={blockEmail}
                      onChange={(e) => setBlockEmail(e.target.value)}
                    />
                  </FormField>
                  <Button
                    intent="secondary"
                    disabled={!blockEmail.includes('@')}
                    loading={suppress.isPending}
                    onClick={() =>
                      suppress.mutate(
                        { email: blockEmail },
                        { onSuccess: () => setBlockEmail(''), onError: fail },
                      )
                    }
                  >
                    {t('Suprimir')}
                  </Button>
                </div>
              )}
              <QueryBoundary
                query={supp}
                errorTitle={t('Não foi possível carregar a lista.')}
              >
                {(p) => (
                  <ul className="space-y-1 font-body text-sm text-ink">
                    {p.data.map((x) => (
                      <li
                        key={x.id}
                        className="flex items-center justify-between gap-3"
                      >
                        <span>
                          {x.email}{' '}
                          <span className="text-ink-muted">· {x.reason}</span>
                        </span>
                        {canManage && (
                          <Button
                            intent="ghost"
                            size="sm"
                            aria-label={t('Remover')}
                            onClick={() =>
                              unsuppress.mutate(x.id, { onError: fail })
                            }
                          >
                            <Trash2 size={14} aria-hidden />
                          </Button>
                        )}
                      </li>
                    ))}
                    {p.data.length === 0 && (
                      <li className="text-ink-muted">{t('Lista vazia.')}</li>
                    )}
                  </ul>
                )}
              </QueryBoundary>
            </Panel>

            {s.dnsHints.length > 0 && (
              <Panel className="space-y-3">
                <SectionTitle
                  title={t('Verificação de domínio')}
                  hint={t(
                    'Crie estes registos DNS no domínio do remetente para evitar que os e-mails vão para o spam.',
                  )}
                />
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>{t('Tipo')}</TableHeaderCell>
                      <TableHeaderCell>{t('Nome')}</TableHeaderCell>
                      <TableHeaderCell>{t('Finalidade')}</TableHeaderCell>
                      <TableHeaderCell>{t('Exemplo')}</TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {s.dnsHints.map((h) => (
                      <TableRow key={h.purpose}>
                        <TableCell>{h.type}</TableCell>
                        <TableCell>{h.host}</TableCell>
                        <TableCell>{h.purpose}</TableCell>
                        <TableCell>{t(h.example)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Panel>
            )}
          </div>
        );
      }}
    </QueryBoundary>
  );
}
