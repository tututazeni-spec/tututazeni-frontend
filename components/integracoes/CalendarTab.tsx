// components/integracoes/CalendarTab.tsx
// 19.8 Integração de calendário: feed ICS privado (INNOVA → Google/Outlook/Apple), sincronização
// unidirecional. O URL com o token só é mostrado uma vez; revogar corta o acesso de imediato.
'use client';

import { useState } from 'react';
import { CalendarDays, Copy, Link2, Trash2 } from 'lucide-react';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  useCalendarSummary,
  useCreateFeed,
  useMyFeeds,
  useRevokeFeed,
} from '@/hooks/useIntegrations';
import { useHasRole } from '@/hooks/useCurrentRole';
import { API_URL } from '@/lib/api';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { t } from './i18n';
import {
  errMsg,
  Panel,
  SectionTitle,
  StatCard,
  StatGrid,
  timeLabel,
} from './shared';

const COMPANY_ROLES = ['ADMIN', 'RH', 'DIRECTOR'] as const;

export function CalendarTab() {
  const toast = useToast();
  const confirm = useConfirm();
  const canCompany = useHasRole(COMPANY_ROLES);
  const summary = useCalendarSummary();
  const feeds = useMyFeeds();
  const create = useCreateFeed();
  const revoke = useRevokeFeed();
  const [created, setCreated] = useState<string | null>(null);
  const fail = (e: Error) => toast({ title: errMsg(e), intent: 'danger' });

  const make = (scope: 'MINE' | 'COMPANY') =>
    create.mutate(
      { scope },
      {
        onSuccess: (f) =>
          setCreated(`${window.location.origin}${API_URL}${f.path}`),
        onError: fail,
      },
    );

  return (
    <div className="space-y-6">
      <QueryBoundary
        query={summary}
        errorTitle={t('Não foi possível carregar o resumo do calendário.')}
      >
        {(s) => (
          <StatGrid>
            <StatCard
              icon={Link2}
              label={t('Ligações ativas')}
              value={String(s.activeFeeds)}
              tone="blue"
            />
            <StatCard
              icon={CalendarDays}
              label={t('Pessoas ligadas')}
              value={String(s.users)}
            />
            <StatCard
              icon={CalendarDays}
              label={t('Usadas nos últimos 7 dias')}
              value={String(s.usedLast7Days)}
            />
          </StatGrid>
        )}
      </QueryBoundary>

      <Panel className="space-y-3">
        <SectionTitle
          title={t('Ligar o meu calendário')}
          hint={t(
            'Gera um URL privado para subscrever no Google Calendar, Outlook ou Apple Calendar. As ausências aparecem só como «Ausente».',
          )}
        />
        {created && (
          <AlertCard
            variant="success"
            title={t('Ligação criada')}
            message={t(
              'Copie o URL agora: não voltará a ser mostrado. Cole-o em «Adicionar calendário por URL».',
            )}
          />
        )}
        {created && (
          <div className="flex gap-2">
            <Input
              aria-label={t('URL do calendário')}
              readOnly
              value={created}
            />
            <Button
              intent="secondary"
              onClick={() => {
                void navigator.clipboard
                  .writeText(created)
                  .then(() =>
                    toast({ title: t('URL copiado.'), intent: 'success' }),
                  );
              }}
            >
              <Copy size={14} aria-hidden /> {t('Copiar')}
            </Button>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button loading={create.isPending} onClick={() => make('MINE')}>
            {t('Criar ligação pessoal')}
          </Button>
          {canCompany && (
            <Button
              intent="secondary"
              loading={create.isPending}
              onClick={() => make('COMPANY')}
            >
              {t('Criar ligação da empresa')}
            </Button>
          )}
        </div>
        <QueryBoundary
          query={feeds}
          errorTitle={t('Não foi possível carregar as suas ligações.')}
        >
          {(rows) => (
            <ul className="space-y-2 font-body text-sm text-ink">
              {rows.map((f) => (
                <li
                  key={f.id}
                  className="flex items-center justify-between gap-3"
                >
                  <span>
                    {f.scope === 'COMPANY'
                      ? t('Calendário da empresa')
                      : t('O meu calendário')}{' '}
                    · {t('criada em {when}', { when: timeLabel(f.createdAt) })}{' '}
                    ·{' '}
                    {f.lastUsedAt
                      ? t('usada em {when}', { when: timeLabel(f.lastUsedAt) })
                      : t('ainda não usada')}
                  </span>
                  <Button
                    intent="ghost"
                    size="sm"
                    aria-label={t('Revogar')}
                    onClick={async () => {
                      const ok = await confirm({
                        title: t('Revogar ligação?'),
                        message: t(
                          'O calendário deixa de atualizar de imediato.',
                        ),
                        confirmLabel: t('Revogar'),
                        destructive: true,
                      });
                      if (ok) revoke.mutate(f.id, { onError: fail });
                    }}
                  >
                    <Trash2 size={14} aria-hidden />
                  </Button>
                </li>
              ))}
              {rows.length === 0 && (
                <li className="text-ink-muted">
                  {t('Ainda não tem ligações.')}
                </li>
              )}
            </ul>
          )}
        </QueryBoundary>
      </Panel>
    </div>
  );
}
