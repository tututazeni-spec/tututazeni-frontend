// components/integracoes/BiometricTab.tsx
// 19.11 Integração biométrica: relógios de ponto (token por dispositivo), mapeamento do ID no relógio
// para o colaborador e marcações sem correspondência. O INNOVA nunca guarda impressões digitais nem
// rostos — só o ID e o instante da marcação; os modelos ficam no relógio.
'use client';

import { useState } from 'react';
import { Copy, Fingerprint, RotateCw, Trash2 } from 'lucide-react';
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
  useBioMaps,
  useBioSummary,
  useCreateDevice,
  useDeleteBioMap,
  useDeleteDevice,
  useDevices,
  useEmployeeLookup,
  useRotateDeviceToken,
  useSaveBioMap,
  useUnmatched,
  useUpdateDevice,
} from '@/hooks/useIntegrations';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { BRAND_LABEL, BRANDS, INT_HR_ROLES, MODE_LABEL } from './constants';
import { t } from './i18n';
import {
  errMsg,
  FormGrid,
  FormModal,
  NotConfigured,
  Panel,
  SectionTitle,
  StatCard,
  StatGrid,
  timeLabel,
} from './shared';
import type { BiometricDevice } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

const STATUS_INTENT = {
  ONLINE: 'success',
  OFFLINE: 'warning',
  DISABLED: 'neutral',
} as const;
const STATUS_LABEL = {
  ONLINE: 'Online',
  OFFLINE: 'Offline',
  DISABLED: 'Desativado',
} as const;

function TokenNotice({
  token,
  onClose,
}: {
  token: string;
  onClose: () => void;
}) {
  const toast = useToast();
  const url = `${window.location.origin}/api/integrations/biometric/ingest`;
  return (
    <FormModal
      title={t('Token do dispositivo')}
      onClose={onClose}
      onSubmit={onClose}
      pending={false}
      readOnly
    >
      <AlertCard
        variant="warning"
        title={t('Copie o token agora')}
        message={t(
          'Não voltará a ser mostrado. Configure o relógio (ou o agente local) para enviar as marcações por HTTPS.',
        )}
      />
      <div className="flex gap-2">
        <Input aria-label={t('Token do dispositivo')} readOnly value={token} />
        <Button
          intent="secondary"
          onClick={() =>
            void navigator.clipboard
              .writeText(token)
              .then(() =>
                toast({ title: t('Token copiado.'), intent: 'success' }),
              )
          }
        >
          <Copy size={14} aria-hidden /> {t('Copiar')}
        </Button>
      </div>
      <p className="font-body text-xs text-ink-muted">
        {t('POST {url} com o cabeçalho X-Device-Token e o corpo {example}', {
          url,
          example:
            '{"events":[{"userId":"12","timestamp":"2026-12-22T08:01:00+01:00","type":"IN"}]}',
        })}
      </p>
    </FormModal>
  );
}

function NewDeviceModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (token: string) => void;
}) {
  const create = useCreateDevice();
  const [f, setF] = useState({
    name: '',
    brand: 'ZKTECO',
    serialNumber: '',
    mode: 'PUSH',
    timezone: 'Africa/Luanda',
  });
  const [error, setError] = useState('');
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));
  const stepper = useStepper([t('Dispositivo'), t('Ligação')]);
  return (
    <FormModal
      stepper={stepper}
      title={t('Novo relógio de ponto')}
      onClose={onClose}
      pending={create.isPending}
      error={error}
      onSubmit={() => {
        if (f.name.trim().length < 2 || f.serialNumber.trim().length < 3) {
          return setError(t('Indique o nome e o número de série.'));
        }
        create.mutate(f, {
          onSuccess: (d) => onCreated(d.token),
          onError: (e) => setError(errMsg(e)),
        });
      }}
    >
      <StepPanel stepper={stepper} index={0}>
        <FormGrid>
          <FormField label={`${t('Nome')} *`} htmlFor="bd-name">
            <Input
              id="bd-name"
              value={f.name}
              onChange={(e) => set('name', e.target.value)}
            />
          </FormField>
          <FormField label={`${t('Número de série')} *`} htmlFor="bd-sn">
            <Input
              id="bd-sn"
              value={f.serialNumber}
              onChange={(e) => set('serialNumber', e.target.value)}
            />
          </FormField>
        </FormGrid>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormGrid>
          <FormField label={t('Marca')} htmlFor="bd-brand">
            <NativeSelect
              id="bd-brand"
              className="w-full"
              value={f.brand}
              onChange={(e) => set('brand', e.target.value)}
            >
              {BRANDS.map((b) => (
                <option key={b} value={b}>
                  {t(BRAND_LABEL[b])}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label={t('Modo de ligação')} htmlFor="bd-mode">
            <NativeSelect
              id="bd-mode"
              className="w-full"
              value={f.mode}
              onChange={(e) => set('mode', e.target.value)}
            >
              {Object.entries(MODE_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {t(l)}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label={t('Fuso horário do relógio')} htmlFor="bd-tz">
            <Input
              id="bd-tz"
              value={f.timezone}
              onChange={(e) => set('timezone', e.target.value)}
            />
          </FormField>
        </FormGrid>
      </StepPanel>
    </FormModal>
  );
}

function DevicesPanel({ canManage }: { canManage: boolean }) {
  const toast = useToast();
  const confirm = useConfirm();
  const q = useDevices();
  const update = useUpdateDevice();
  const rotate = useRotateDeviceToken();
  const del = useDeleteDevice();
  const [creating, setCreating] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const fail = (e: Error) => toast({ title: errMsg(e), intent: 'danger' });

  const rotateToken = async (d: BiometricDevice) => {
    const ok = await confirm({
      title: t('Gerar novo token?'),
      message: t(
        'O token atual de «{name}» deixa de funcionar e o relógio tem de ser reconfigurado.',
        { name: d.name },
      ),
      confirmLabel: t('Gerar'),
      destructive: true,
    });
    if (ok)
      rotate.mutate(d.id, {
        onSuccess: (r) => setToken(r.token),
        onError: fail,
      });
  };

  return (
    <Panel className="space-y-3">
      <SectionTitle
        title={t('Relógios de ponto')}
        action={
          canManage ? (
            <Button onClick={() => setCreating(true)}>
              {t('Novo relógio')}
            </Button>
          ) : undefined
        }
      />
      <QueryBoundary
        query={q}
        errorTitle={t('Não foi possível carregar os relógios.')}
      >
        {(rows) =>
          rows.length === 0 ? (
            <NotConfigured
              icon={Fingerprint}
              title={t('Sem relógios registados')}
              description={t(
                'Registe o primeiro relógio para receber marcações automáticas.',
              )}
              onConfigure={canManage ? () => setCreating(true) : undefined}
            />
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>{t('Relógio')}</TableHeaderCell>
                  <TableHeaderCell>{t('Modo')}</TableHeaderCell>
                  <TableHeaderCell>{t('Último contacto')}</TableHeaderCell>
                  <TableHeaderCell>{t('Estado')}</TableHeaderCell>
                  <TableHeaderCell>{t('Ações')}</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell>
                      {d.name}{' '}
                      <span className="text-ink-muted">
                        · {t(BRAND_LABEL[d.brand] ?? d.brand)} ·{' '}
                        {d.serialNumber}
                      </span>
                    </TableCell>
                    <TableCell>{t(MODE_LABEL[d.mode] ?? d.mode)}</TableCell>
                    <TableCell>{timeLabel(d.lastContactAt)}</TableCell>
                    <TableCell>
                      <Badge intent={STATUS_INTENT[d.status]}>
                        {t(STATUS_LABEL[d.status])}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {canManage && (
                        <div className="flex gap-1">
                          <Button
                            intent="ghost"
                            size="sm"
                            onClick={() =>
                              update.mutate(
                                { id: d.id, active: !d.active },
                                { onError: fail },
                              )
                            }
                          >
                            {d.active ? t('Desativar') : t('Ativar')}
                          </Button>
                          <Button
                            intent="ghost"
                            size="sm"
                            aria-label={t('Novo token')}
                            onClick={() => void rotateToken(d)}
                          >
                            <RotateCw size={14} aria-hidden />
                          </Button>
                          <Button
                            intent="ghost"
                            size="sm"
                            aria-label={t('Eliminar')}
                            onClick={() => del.mutate(d.id, { onError: fail })}
                          >
                            <Trash2 size={14} aria-hidden />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )
        }
      </QueryBoundary>
      {creating && (
        <NewDeviceModal
          onClose={() => setCreating(false)}
          onCreated={(tk) => {
            setCreating(false);
            setToken(tk);
          }}
        />
      )}
      {token && <TokenNotice token={token} onClose={() => setToken(null)} />}
    </Panel>
  );
}

function MapsPanel({ canManage }: { canManage: boolean }) {
  const toast = useToast();
  const devices = useDevices();
  const unmatched = useUnmatched();
  const maps = useBioMaps();
  const save = useSaveBioMap();
  const del = useDeleteBioMap();
  const [deviceId, setDeviceId] = useState('');
  const [deviceUserId, setDeviceUserId] = useState('');
  const [search, setSearch] = useState('');
  const [userId, setUserId] = useState('');
  const lookup = useEmployeeLookup(search);
  const fail = (e: Error) => toast({ title: errMsg(e), intent: 'danger' });

  return (
    <div className="space-y-6">
      <Panel className="space-y-3">
        <SectionTitle
          title={t('Marcações sem colaborador')}
          hint={t(
            'IDs de relógio que ainda não estão associados a ninguém. Escolha um para o associar abaixo.',
          )}
        />
        <QueryBoundary
          query={unmatched}
          errorTitle={t('Não foi possível carregar as marcações pendentes.')}
        >
          {(rows) =>
            rows.length === 0 ? (
              <p className="font-body text-sm text-ink-muted">
                {t('Tudo associado.')}
              </p>
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>{t('Relógio')}</TableHeaderCell>
                    <TableHeaderCell>{t('ID no relógio')}</TableHeaderCell>
                    <TableHeaderCell>{t('Marcações')}</TableHeaderCell>
                    <TableHeaderCell>{t('Última')}</TableHeaderCell>
                    <TableHeaderCell>{t('Ações')}</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((u) => (
                    <TableRow key={`${u.deviceId}-${u.deviceUserId}`}>
                      <TableCell>{u.deviceName ?? '—'}</TableCell>
                      <TableCell>{u.deviceUserId}</TableCell>
                      <TableCell>{u.events}</TableCell>
                      <TableCell>{timeLabel(u.lastAt)}</TableCell>
                      <TableCell>
                        {canManage && (
                          <Button
                            intent="secondary"
                            size="sm"
                            onClick={() => {
                              setDeviceId(u.deviceId);
                              setDeviceUserId(u.deviceUserId);
                            }}
                          >
                            {t('Associar')}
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
      </Panel>

      <Panel className="space-y-3">
        <SectionTitle title={t('Mapeamento ID do relógio ↔ colaborador')} />
        {canManage && (
          <div className="space-y-3">
            <FormGrid>
              <FormField label={t('Relógio')} htmlFor="bm-dev">
                <NativeSelect
                  id="bm-dev"
                  className="w-full"
                  value={deviceId}
                  onChange={(e) => setDeviceId(e.target.value)}
                >
                  <option value="">{t('— Escolher —')}</option>
                  {(devices.data ?? []).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField label={t('ID no relógio')} htmlFor="bm-id">
                <Input
                  id="bm-id"
                  value={deviceUserId}
                  onChange={(e) => setDeviceUserId(e.target.value)}
                />
              </FormField>
              <FormField label={t('Procurar colaborador')} htmlFor="bm-search">
                <Input
                  id="bm-search"
                  placeholder={t('Pelo menos 2 letras')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </FormField>
              <FormField label={t('Colaborador')} htmlFor="bm-user">
                <NativeSelect
                  id="bm-user"
                  className="w-full"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                >
                  <option value="">{t('— Escolher —')}</option>
                  {(lookup.data?.data ?? []).map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
            </FormGrid>
            <Button
              loading={save.isPending}
              disabled={!deviceId || !deviceUserId.trim() || !userId}
              onClick={() =>
                save.mutate(
                  {
                    deviceId,
                    deviceUserId: deviceUserId.trim(),
                    userId: Number(userId),
                  },
                  {
                    onSuccess: () => {
                      setDeviceUserId('');
                      setUserId('');
                      toast({
                        title: t('Associação guardada.'),
                        intent: 'success',
                      });
                    },
                    onError: fail,
                  },
                )
              }
            >
              {t('Associar')}
            </Button>
          </div>
        )}
        <QueryBoundary
          query={maps}
          errorTitle={t('Não foi possível carregar o mapeamento.')}
        >
          {(p) => (
            <ul className="space-y-1 font-body text-sm text-ink">
              {p.data.map((m) => (
                <li
                  key={m.id}
                  className="flex items-center justify-between gap-3"
                >
                  <span>
                    {m.deviceUserId} → {m.fullName ?? m.userId}
                  </span>
                  {canManage && (
                    <Button
                      intent="ghost"
                      size="sm"
                      aria-label={t('Remover')}
                      onClick={() => del.mutate(m.id, { onError: fail })}
                    >
                      <Trash2 size={14} aria-hidden />
                    </Button>
                  )}
                </li>
              ))}
              {p.data.length === 0 && (
                <li className="text-ink-muted">{t('Sem associações.')}</li>
              )}
            </ul>
          )}
        </QueryBoundary>
      </Panel>
    </div>
  );
}

export function BiometricTab() {
  const canManage = useHasRole(INT_HR_ROLES);
  const summary = useBioSummary();
  return (
    <div className="space-y-6">
      <AlertCard
        variant="info"
        title={t('Dados biométricos')}
        message={t(
          'O INNOVA não guarda impressões digitais nem rostos: recebe apenas o ID do utilizador no relógio e a hora da marcação. Garanta o consentimento dos colaboradores no módulo de Conformidade.',
        )}
      />
      <QueryBoundary
        query={summary}
        errorTitle={t('Não foi possível carregar o resumo.')}
      >
        {(s) => (
          <StatGrid>
            <StatCard
              icon={Fingerprint}
              label={t('Relógios')}
              value={String(s.devices)}
              tone="blue"
            />
            <StatCard
              icon={Fingerprint}
              label={t('Online')}
              value={String(s.online)}
              tone="green"
            />
            <StatCard
              icon={Fingerprint}
              label={t('Offline')}
              value={String(s.offline)}
              tone={s.offline > 0 ? 'orange' : 'green'}
            />
            <StatCard
              icon={Fingerprint}
              label={t('Marcações por associar')}
              value={String(s.unmatchedEvents)}
              tone={s.unmatchedEvents > 0 ? 'orange' : 'green'}
            />
          </StatGrid>
        )}
      </QueryBoundary>
      <DevicesPanel canManage={canManage} />
      <MapsPanel canManage={canManage} />
    </div>
  );
}
