// components/integracoes/ApiTab.tsx
// 19.1 API Management: chaves e webhooks (componentes já existentes em components/api-integrations/,
// reutilizados), métricas de uso, entregas de webhook com reenvio manual e documentação da API.
'use client';

import { useState } from 'react';
import {
  ExternalLink,
  KeyRound,
  Send,
  Webhook as WebhookIcon,
} from 'lucide-react';
import { ApiKeysTab } from '@/components/api-integrations/ApiKeysTab';
import { WebhooksTab } from '@/components/api-integrations/WebhooksTab';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { PeriodPills } from '@/components/ui/Pills';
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
  useApiDocs,
  useApiOverview,
  useApiUsage,
  useResendDelivery,
  useWebhookDeliveries,
  useWebhooks,
} from '@/hooks/useIntegrations';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { INT_ADMIN_ROLES } from './constants';
import { t } from './i18n';
import {
  errMsg,
  Panel,
  SectionTitle,
  StatCard,
  StatGrid,
  timeLabel,
} from './shared';

function UsagePanel() {
  const [days, setDays] = useState(7);
  const q = useApiUsage(days);
  return (
    <Panel className="space-y-4">
      <SectionTitle
        title={t('Uso da API pública')}
        hint={t(
          'Pedidos autenticados por chave. Só se guarda o método, a rota, o estado e a duração.',
        )}
        action={
          <PeriodPills
            label={t('Período')}
            value={String(days)}
            onChange={(v) => setDays(Number(v))}
            options={[
              { value: '7', label: t('7 dias') },
              { value: '30', label: t('30 dias') },
              { value: '90', label: t('90 dias') },
            ]}
          />
        }
      />
      <QueryBoundary
        query={q}
        errorTitle={t('Não foi possível carregar o uso da API.')}
      >
        {(u) => {
          const max = Math.max(1, ...u.perDay.map((d) => d.calls));
          return (
            <div className="space-y-4">
              <p className="font-body text-sm text-ink-muted">
                {t('{calls} pedidos, {err} com erro, duração média {ms} ms.', {
                  calls: u.totalCalls,
                  err: u.errorCalls,
                  ms: u.avgDurationMs,
                })}
              </p>
              {u.perDay.length === 0 ? (
                <p className="font-body text-sm text-ink-muted">
                  {t('Sem pedidos neste período.')}
                </p>
              ) : (
                <ul className="space-y-1" aria-label={t('Pedidos por dia')}>
                  {u.perDay.map((d) => (
                    <li
                      key={d.day}
                      className="flex items-center gap-3 font-body text-xs text-ink"
                    >
                      <span className="w-20 shrink-0 text-ink-muted">
                        {d.day}
                      </span>
                      <span
                        className="h-3 rounded-pill bg-brand"
                        style={{
                          width: `${Math.max(2, (d.calls / max) * 100)}%`,
                        }}
                        aria-hidden
                      />
                      <span>
                        {d.calls}
                        {d.errors > 0
                          ? ` (${t('{n} erro(s)', { n: d.errors })})`
                          : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {u.topRoutes.length > 0 && (
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>{t('Rota')}</TableHeaderCell>
                      <TableHeaderCell>{t('Pedidos')}</TableHeaderCell>
                      <TableHeaderCell>{t('Duração média')}</TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {u.topRoutes.map((r) => (
                      <TableRow key={`${r.method}-${r.route}`}>
                        <TableCell>
                          {r.method} {r.route}
                        </TableCell>
                        <TableCell>{r.calls}</TableCell>
                        <TableCell>{r.avgDurationMs} ms</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          );
        }}
      </QueryBoundary>
    </Panel>
  );
}

function DeliveriesPanel() {
  const toast = useToast();
  const canManage = useHasRole(INT_ADMIN_ROLES);
  const hooks = useWebhooks();
  const [hookId, setHookId] = useState<number | null>(null);
  const deliveries = useWebhookDeliveries(hookId);
  const resend = useResendDelivery();
  return (
    <Panel className="space-y-4">
      <SectionTitle
        title={t('Entregas de webhooks')}
        hint={t(
          'Escolha um webhook para ver as entregas e reenviar as que falharam.',
        )}
      />
      <NativeSelect
        aria-label={t('Webhook')}
        value={hookId ?? ''}
        onChange={(e) =>
          setHookId(e.target.value ? Number(e.target.value) : null)
        }
      >
        <option value="">{t('— Escolher webhook —')}</option>
        {(hooks.data ?? []).map((h) => (
          <option key={h.id} value={h.id}>
            {h.name}
          </option>
        ))}
      </NativeSelect>
      {hookId !== null && (
        <QueryBoundary
          query={deliveries}
          errorTitle={t('Não foi possível carregar as entregas.')}
        >
          {(rows) =>
            rows.length === 0 ? (
              <p className="font-body text-sm text-ink-muted">
                {t('Sem entregas registadas.')}
              </p>
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>{t('Quando')}</TableHeaderCell>
                    <TableHeaderCell>{t('Evento')}</TableHeaderCell>
                    <TableHeaderCell>{t('Estado')}</TableHeaderCell>
                    <TableHeaderCell>{t('Ações')}</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell>{timeLabel(d.createdAt)}</TableCell>
                      <TableCell>{d.event}</TableCell>
                      <TableCell>
                        <Badge
                          intent={
                            d.status === 'DELIVERED'
                              ? 'success'
                              : d.status === 'FAILED'
                                ? 'danger'
                                : 'neutral'
                          }
                        >
                          {d.status === 'DELIVERED'
                            ? t('Entregue')
                            : d.status === 'FAILED'
                              ? t('Falhou')
                              : t('Pendente')}
                          {d.responseCode ? ` · ${d.responseCode}` : ''}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {canManage && d.status === 'FAILED' && (
                          <Button
                            intent="secondary"
                            size="sm"
                            loading={resend.isPending}
                            onClick={() =>
                              resend.mutate(d.id, {
                                onSuccess: () =>
                                  toast({
                                    title: t('Reenvio agendado.'),
                                    intent: 'success',
                                  }),
                                onError: (e) =>
                                  toast({ title: errMsg(e), intent: 'danger' }),
                              })
                            }
                          >
                            <Send size={14} aria-hidden /> {t('Reenviar')}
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
    </Panel>
  );
}

function DocsPanel() {
  const q = useApiDocs();
  return (
    <Panel className="space-y-3">
      <SectionTitle title={t('Documentação da API')} />
      <QueryBoundary
        query={q}
        errorTitle={t('Não foi possível carregar a documentação.')}
      >
        {(d) => (
          <div className="space-y-3 font-body text-sm text-ink">
            <p>
              {t(
                'Autentique com o cabeçalho {h}. Rota base: {base}. Limite por omissão: {n} pedidos/minuto por chave.',
                {
                  h: d.authHeader,
                  base: d.basePath,
                  n: d.defaultRateLimitPerMinute,
                },
              )}
            </p>
            <ul className="list-disc space-y-1 pl-5">
              {d.scopes.map((s) => (
                <li key={s.scope}>
                  <code>{s.scope}</code> — {t(s.description)}
                </li>
              ))}
            </ul>
            <ul className="list-disc space-y-1 pl-5 text-ink-muted">
              {d.notes.map((n) => (
                <li key={n}>{t(n)}</li>
              ))}
            </ul>
            <a
              className="inline-flex items-center gap-1 font-semibold text-brand underline"
              href={d.swaggerPath}
              target="_blank"
              rel="noreferrer"
            >
              {t('Abrir documentação interativa (Swagger)')}{' '}
              <ExternalLink size={14} aria-hidden />
            </a>
          </div>
        )}
      </QueryBoundary>
    </Panel>
  );
}

export function ApiTab() {
  const ov = useApiOverview();
  return (
    <div className="space-y-6">
      <QueryBoundary
        query={ov}
        errorTitle={t('Não foi possível carregar o resumo da API.')}
      >
        {(d) => (
          <StatGrid>
            <StatCard
              icon={KeyRound}
              label={t('Chaves ativas')}
              value={String(d.activeKeys)}
              tone="blue"
            />
            <StatCard
              icon={KeyRound}
              label={t('Chaves a expirar (14 dias)')}
              value={String(d.expiringSoon)}
              tone={d.expiringSoon > 0 ? 'orange' : 'green'}
            />
            <StatCard
              icon={WebhookIcon}
              label={t('Webhooks ativos')}
              value={String(d.webhooks)}
            />
            <StatCard
              icon={Send}
              label={t('Entregas falhadas (24 h)')}
              value={String(d.failedDeliveries)}
              tone={d.failedDeliveries > 0 ? 'red' : 'green'}
            />
            <StatCard
              icon={ExternalLink}
              label={t('Chamadas hoje')}
              value={String(d.callsToday)}
            />
          </StatGrid>
        )}
      </QueryBoundary>
      <ApiKeysTab />
      <WebhooksTab />
      <DeliveriesPanel />
      <UsagePanel />
      <DocsPanel />
    </div>
  );
}
