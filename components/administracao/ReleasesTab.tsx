// components/administracao/ReleasesTab.tsx
// 20.11 Gestão de versões — só Super Admin: versões da plataforma, notas por idioma, janela de
// manutenção, versão mínima da app móvel e feature flags com lançamento gradual.
'use client';

import { useState } from 'react';
import { Flag, Plus, Rocket, Trash2, Undo2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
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
import { Textarea } from '@/components/ui/Textarea';
import {
  useCompanies,
  useCreateRelease,
  useDeleteFeatureFlag,
  useFeatureFlags,
  useReleaseAction,
  useReleases,
  useSetFeatureFlag,
} from '@/hooks/useAdministration';
import { useToast } from '@/providers/ToastProvider';
import { RELEASE_STATUS_LABEL } from './constants';
import { dayLabel, errMsg, FormGrid, FormModal, SectionTitle } from './shared';
import type { Release } from './types';

import { t } from './i18n';
import { StepPanel, useStepper } from '@/components/ui/Stepper';
const SEMVER = /^\d+\.\d+\.\d+$/;
const STATUS_INTENT = {
  PLANNED: 'info',
  PUBLISHED: 'success',
  REVERTED: 'warning',
} as const;

function ReleaseModal({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const create = useCreateRelease();
  const [f, setF] = useState({
    version: '',
    channel: 'STABLE' as 'STABLE' | 'BETA',
    pt: '',
    en: '',
    fr: '',
    minAppVersion: '',
    maintenanceStart: '',
    maintenanceEnd: '',
  });
  const [error, setError] = useState('');
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));
  const submit = () => {
    if (!SEMVER.test(f.version))
      return setError(
        t('Use o formato MAJOR.MINOR.PATCH (por exemplo 1.4.0).'),
      );
    if (!f.pt.trim()) return setError(t('Escreva as notas em português.'));
    if (f.minAppVersion && !SEMVER.test(f.minAppVersion))
      return setError(t('Versão mínima da app inválida.'));
    if (!!f.maintenanceStart !== !!f.maintenanceEnd)
      return setError(t('A manutenção precisa de início e fim.'));
    if (
      f.maintenanceStart &&
      new Date(f.maintenanceEnd) <= new Date(f.maintenanceStart)
    )
      return setError(t('O fim da manutenção tem de ser depois do início.'));
    create.mutate(
      {
        version: f.version,
        channel: f.channel,
        notes: { pt: f.pt, en: f.en || undefined, fr: f.fr || undefined },
        minAppVersion: f.minAppVersion || undefined,
        maintenanceStart: f.maintenanceStart
          ? new Date(f.maintenanceStart).toISOString()
          : undefined,
        maintenanceEnd: f.maintenanceEnd
          ? new Date(f.maintenanceEnd).toISOString()
          : undefined,
      },
      {
        onSuccess: () => {
          toast({ title: t('Versão registada'), intent: 'success' });
          onClose();
        },
        onError: (e) => setError(errMsg(e)),
      },
    );
  };
  const stepper = useStepper([t('Versão'), t('Manutenção'), t('Notas')]);
  return (
    <FormModal
      stepper={stepper}
      title={t('Nova versão')}
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending}
      error={error}
      wide
    >
      <StepPanel stepper={stepper} index={0}>
        <FormGrid>
          <FormField label={t('Versão')} htmlFor="r-ver" hint={t('Ex.: 1.4.0')}>
            <Input
              id="r-ver"
              value={f.version}
              onChange={(e) => set('version', e.target.value)}
            />
          </FormField>
          <FormField label={t('Canal')} htmlFor="r-ch">
            <NativeSelect
              id="r-ch"
              className="w-full"
              value={f.channel}
              onChange={(e) => set('channel', e.target.value)}
            >
              <option value="STABLE">{t('Estável')}</option>
              <option value="BETA">{t('Beta')}</option>
            </NativeSelect>
          </FormField>
          <FormField
            label={t('Versão mínima da app móvel')}
            htmlFor="r-min"
            hint={t('Quem tiver menos é obrigado a atualizar')}
          >
            <Input
              id="r-min"
              value={f.minAppVersion}
              onChange={(e) => set('minAppVersion', e.target.value)}
            />
          </FormField>
          <span />
        </FormGrid>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormGrid>
          <FormField label={t('Início da manutenção')} htmlFor="r-ms">
            <Input
              id="r-ms"
              type="datetime-local"
              value={f.maintenanceStart}
              onChange={(e) => set('maintenanceStart', e.target.value)}
            />
          </FormField>
          <FormField label={t('Fim da manutenção')} htmlFor="r-me">
            <Input
              id="r-me"
              type="datetime-local"
              value={f.maintenanceEnd}
              onChange={(e) => set('maintenanceEnd', e.target.value)}
            />
          </FormField>
        </FormGrid>
      </StepPanel>
      <StepPanel stepper={stepper} index={2}>
        <FormField label={t('Notas — Português')} htmlFor="r-pt">
          <Textarea
            id="r-pt"
            rows={3}
            value={f.pt}
            onChange={(e) => set('pt', e.target.value)}
          />
        </FormField>
        <FormField label={t('Notas — English')} htmlFor="r-en">
          <Textarea
            id="r-en"
            rows={2}
            value={f.en}
            onChange={(e) => set('en', e.target.value)}
          />
        </FormField>
        <FormField label={t('Notas — Français')} htmlFor="r-fr">
          <Textarea
            id="r-fr"
            rows={2}
            value={f.fr}
            onChange={(e) => set('fr', e.target.value)}
          />
        </FormField>
      </StepPanel>
    </FormModal>
  );
}

function FlagModal({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const set = useSetFeatureFlag();
  const companies = useCompanies();
  const [f, setF] = useState({
    key: '',
    tenantId: '',
    enabled: true,
    rollout: '',
  });
  const [error, setError] = useState('');
  const submit = () => {
    if (!/^[a-z][a-z0-9._-]{2,60}$/.test(f.key))
      return setError(
        t('Chave: minúsculas, números, ponto, hífen ou _ (3 a 61).'),
      );
    const rollout = f.rollout ? Number(f.rollout) : undefined;
    if (
      rollout !== undefined &&
      (!Number.isInteger(rollout) || rollout < 0 || rollout > 100)
    )
      return setError(t('A percentagem vai de 0 a 100.'));
    set.mutate(
      {
        key: f.key,
        tenantId: f.tenantId || undefined,
        enabled: f.enabled,
        rollout,
      },
      {
        onSuccess: () => {
          toast({ title: t('Flag guardada'), intent: 'success' });
          onClose();
        },
        onError: (e) => setError(errMsg(e)),
      },
    );
  };
  return (
    <FormModal
      title={t('Feature flag')}
      onClose={onClose}
      onSubmit={submit}
      pending={set.isPending}
      error={error}
    >
      <FormGrid>
        <FormField label={t('Chave')} htmlFor="ff-key">
          <Input
            id="ff-key"
            value={f.key}
            onChange={(e) => setF((p) => ({ ...p, key: e.target.value }))}
          />
        </FormField>
        <FormField label={t('Âmbito')} htmlFor="ff-ten">
          <NativeSelect
            id="ff-ten"
            className="w-full"
            value={f.tenantId}
            onChange={(e) => setF((p) => ({ ...p, tenantId: e.target.value }))}
          >
            <option value="">{t('Global (todas as empresas)')}</option>
            {(companies.data?.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.tenantName}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField
          label={t('Lançamento gradual (%)')}
          htmlFor="ff-roll"
          hint={t('Vazio = 100%')}
        >
          <Input
            id="ff-roll"
            type="number"
            min={0}
            max={100}
            value={f.rollout}
            onChange={(e) => setF((p) => ({ ...p, rollout: e.target.value }))}
          />
        </FormField>
      </FormGrid>
      <label className="flex items-center gap-2 font-body text-sm">
        <Checkbox
          checked={f.enabled}
          onChange={(e) => setF((p) => ({ ...p, enabled: e.target.checked }))}
        />{' '}
        {t('Ligada')}
      </label>
    </FormModal>
  );
}

export function ReleasesTab() {
  const toast = useToast();
  const q = useReleases();
  const flags = useFeatureFlags();
  const act = useReleaseAction();
  const delFlag = useDeleteFeatureFlag();
  const [modal, setModal] = useState<'release' | 'flag' | null>(null);
  const [revert, setRevert] = useState<Release | null>(null);
  const run = (r: Release, a: 'publish' | 'revert') =>
    act.mutate(
      { id: r.id, action: a },
      {
        onSuccess: () =>
          toast({
            title:
              a === 'publish'
                ? t('Versão publicada')
                : t('Versão marcada como revertida'),
            intent: 'success',
          }),
        onError: (e) => toast({ title: errMsg(e), intent: 'danger' }),
      },
    );
  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <SectionTitle
          title={t('Versões da plataforma')}
          hint={t(
            'Versionamento semântico. Uma versão revertida nunca é apagada.',
          )}
          action={
            <Button onClick={() => setModal('release')}>
              <Plus size={16} aria-hidden /> {t('Nova versão')}
            </Button>
          }
        />
        <QueryBoundary query={q}>
          {(d) =>
            d.data.length === 0 ? (
              <EmptyState
                icon={Rocket}
                title={t('Ainda não há versões registadas')}
              />
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>{t('Versão')}</TableHeaderCell>
                    <TableHeaderCell>{t('Canal')}</TableHeaderCell>
                    <TableHeaderCell>{t('Estado')}</TableHeaderCell>
                    <TableHeaderCell>{t('Publicada')}</TableHeaderCell>
                    <TableHeaderCell>{t('App mínima')}</TableHeaderCell>
                    <TableHeaderCell>{t('Manutenção')}</TableHeaderCell>
                    <TableHeaderCell>{t('Ações')}</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {d.data.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-semibold">
                        {r.version}
                        {r.version === d.current ? ' · atual' : ''}
                      </TableCell>
                      <TableCell>
                        {r.channel === 'STABLE' ? t('Estável') : t('Beta')}
                      </TableCell>
                      <TableCell>
                        <Badge intent={STATUS_INTENT[r.status]}>
                          {RELEASE_STATUS_LABEL[r.status]}
                        </Badge>
                      </TableCell>
                      <TableCell>{dayLabel(r.publishedAt)}</TableCell>
                      <TableCell>{r.minAppVersion ?? '—'}</TableCell>
                      <TableCell>
                        {r.maintenanceStart
                          ? `${dayLabel(r.maintenanceStart)} → ${dayLabel(r.maintenanceEnd)}`
                          : '—'}
                      </TableCell>
                      <TableCell>
                        {r.status === 'PLANNED' && (
                          <Button size="sm" onClick={() => run(r, 'publish')}>
                            {t('Publicar')}
                          </Button>
                        )}
                        {r.status === 'PUBLISHED' && (
                          <Button
                            intent="ghost"
                            size="sm"
                            onClick={() => setRevert(r)}
                          >
                            <Undo2 size={14} aria-hidden /> {t('Reverter')}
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
      </div>
      <div className="space-y-4">
        <SectionTitle
          title={t('Feature flags')}
          hint={t(
            'Funcionalidades ligadas por empresa ou para todos, com lançamento gradual.',
          )}
          action={
            <Button intent="secondary" onClick={() => setModal('flag')}>
              <Flag size={16} aria-hidden /> {t('Nova flag')}
            </Button>
          }
        />
        <QueryBoundary query={flags}>
          {(d) =>
            d.data.length === 0 ? (
              <EmptyState icon={Flag} title={t('Sem feature flags')} />
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>{t('Chave')}</TableHeaderCell>
                    <TableHeaderCell>{t('Âmbito')}</TableHeaderCell>
                    <TableHeaderCell>{t('Estado')}</TableHeaderCell>
                    <TableHeaderCell>{t('Lançamento')}</TableHeaderCell>
                    <TableHeaderCell>{t('Ações')}</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {d.data.map((f) => (
                    <TableRow key={f.id}>
                      <TableCell className="font-mono text-xs">
                        {f.key}
                      </TableCell>
                      <TableCell>
                        {f.scope === 'GLOBAL' ? t('Global') : t('Empresa')}
                      </TableCell>
                      <TableCell>
                        <Badge intent={f.enabled ? 'success' : 'neutral'}>
                          {f.enabled ? t('Ligada') : t('Desligada')}
                        </Badge>
                      </TableCell>
                      <TableCell>{f.rollout ?? 100}%</TableCell>
                      <TableCell>
                        <Button
                          intent="ghostDanger"
                          size="icon"
                          aria-label={t('Remover {key}', { key: f.key })}
                          onClick={() =>
                            delFlag.mutate(f.id, {
                              onError: (e) =>
                                toast({ title: errMsg(e), intent: 'danger' }),
                            })
                          }
                        >
                          <Trash2 size={14} aria-hidden />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )
          }
        </QueryBoundary>
      </div>
      {modal === 'release' && <ReleaseModal onClose={() => setModal(null)} />}
      {modal === 'flag' && <FlagModal onClose={() => setModal(null)} />}
      {revert && (
        <ConfirmDialog
          title={t('Reverter a versão {v}?', { v: revert.version })}
          message={t(
            'A versão fica marcada como revertida (não é apagada) e deixa de contar como a versão atual.',
          )}
          confirmLabel={t('Reverter')}
          destructive
          onCancel={() => setRevert(null)}
          onConfirm={() => {
            run(revert, 'revert');
            setRevert(null);
          }}
        />
      )}
    </div>
  );
}
