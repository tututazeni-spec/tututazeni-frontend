// components/administracao/UnitsTab.tsx
// 20.3 Unidades organizacionais (sede, filiais, delegações): árvore + lista, com regras no servidor
// (uma só sede, sem ciclos, desativar com destino). Diferença para departamentos: unidade = local.
'use client';

import { useState } from 'react';
import { GitBranch, Pencil, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  useActivateOrgUnit,
  useCreateOrgUnit,
  useDeactivateOrgUnit,
  useOrgUnits,
  useOrgUnitTree,
  useUpdateOrgUnit,
} from '@/hooks/useAdministration';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { ADM_MANAGE_ROLES, UNIT_TYPE_LABEL } from './constants';
import { errMsg, FormGrid, FormModal, Panel, SectionTitle } from './shared';
import type { OrgUnit, OrgUnitNode, UnitType } from './types';

import { t } from './i18n';
import { StepPanel, useStepper } from '@/components/ui/Stepper';
function UnitModal({
  unit,
  units,
  onClose,
}: {
  unit: OrgUnit | null;
  units: OrgUnit[];
  onClose: () => void;
}) {
  const toast = useToast();
  const create = useCreateOrgUnit();
  const update = useUpdateOrgUnit();
  const [f, setF] = useState({
    code: unit?.code ?? '',
    name: unit?.name ?? '',
    type: (unit?.type ?? 'BRANCH') as UnitType,
    parentId: unit?.parentId ? String(unit.parentId) : '',
    province: unit?.province ?? '',
    city: unit?.city ?? '',
    country: unit?.country ?? '',
    address: unit?.address ?? '',
    phone: unit?.phone ?? '',
    email: unit?.email ?? '',
  });
  const [error, setError] = useState('');
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));
  const submit = () => {
    if (!f.name.trim()) return setError(t('Indique o nome da unidade.'));
    if (!unit && !/^[A-Za-z0-9_-]{2,30}$/.test(f.code))
      return setError(t('Código inválido (2 a 30 letras, números, - ou _).'));
    const base = {
      name: f.name,
      type: f.type,
      province: f.province || undefined,
      city: f.city || undefined,
      country: f.country || undefined,
      address: f.address || undefined,
      phone: f.phone || undefined,
      email: f.email || undefined,
    };
    const done = {
      onSuccess: () => {
        toast({
          title: unit ? t('Unidade atualizada') : t('Unidade criada'),
          intent: 'success',
        });
        onClose();
      },
      onError: (e: Error) => setError(errMsg(e)),
    };
    if (unit)
      update.mutate(
        {
          id: unit.id,
          body: { ...base, parentId: f.parentId ? Number(f.parentId) : null },
        },
        done,
      );
    else
      create.mutate(
        {
          ...base,
          code: f.code,
          parentId: f.parentId ? Number(f.parentId) : undefined,
        },
        done,
      );
  };
  const validateStep = (s: number): string => {
    if (s === 0 && !f.name.trim()) return t('Indique o nome da unidade.');
    return '';
  };
  const stepper = useStepper(
    [t('Identificação'), t('Localização e contactos')],
    validateStep,
  );
  return (
    <FormModal
      stepper={stepper}
      title={
        unit ? t('Unidade — {code}', { code: unit.code }) : t('Nova unidade')
      }
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending || update.isPending}
      error={error}
      wide
    >
      <StepPanel stepper={stepper} index={0}>
        <FormGrid>
          <FormField label={t('Código')} htmlFor="u-code">
            <Input
              id="u-code"
              value={f.code}
              disabled={!!unit}
              onChange={(e) => set('code', e.target.value.toUpperCase())}
            />
          </FormField>
          <FormField label={t('Nome')} htmlFor="u-name">
            <Input
              id="u-name"
              value={f.name}
              onChange={(e) => set('name', e.target.value)}
            />
          </FormField>
          <FormField label={t('Tipo')} htmlFor="u-type">
            <NativeSelect
              id="u-type"
              className="w-full"
              value={f.type}
              onChange={(e) => set('type', e.target.value)}
            >
              {Object.entries(UNIT_TYPE_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label={t('Unidade superior')} htmlFor="u-parent">
            <NativeSelect
              id="u-parent"
              className="w-full"
              value={f.parentId}
              onChange={(e) => set('parentId', e.target.value)}
            >
              <option value="">{t('— Nenhuma —')}</option>
              {units
                .filter((u) => u.id !== unit?.id && u.isActive)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
            </NativeSelect>
          </FormField>
        </FormGrid>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormGrid>
          <FormField label={t('Província')} htmlFor="u-prov">
            <Input
              id="u-prov"
              value={f.province}
              onChange={(e) => set('province', e.target.value)}
            />
          </FormField>
          <FormField label={t('Cidade')} htmlFor="u-city">
            <Input
              id="u-city"
              value={f.city}
              onChange={(e) => set('city', e.target.value)}
            />
          </FormField>
          <FormField label={t('País')} htmlFor="u-cty">
            <Input
              id="u-cty"
              value={f.country}
              onChange={(e) => set('country', e.target.value)}
            />
          </FormField>
          <FormField label={t('Telefone')} htmlFor="u-tel">
            <Input
              id="u-tel"
              value={f.phone}
              onChange={(e) => set('phone', e.target.value)}
            />
          </FormField>
          <FormField label={t('E-mail')} htmlFor="u-mail">
            <Input
              id="u-mail"
              type="email"
              value={f.email}
              onChange={(e) => set('email', e.target.value)}
            />
          </FormField>
          <FormField label={t('Morada')} htmlFor="u-addr">
            <Input
              id="u-addr"
              value={f.address}
              onChange={(e) => set('address', e.target.value)}
            />
          </FormField>
        </FormGrid>
      </StepPanel>
    </FormModal>
  );
}

function DeactivateModal({
  unit,
  units,
  onClose,
}: {
  unit: OrgUnit;
  units: OrgUnit[];
  onClose: () => void;
}) {
  const toast = useToast();
  const deactivate = useDeactivateOrgUnit();
  const [dest, setDest] = useState('');
  const [error, setError] = useState('');
  const submit = () =>
    deactivate.mutate(
      { id: unit.id, moveToUnitId: dest ? Number(dest) : undefined },
      {
        onSuccess: () => {
          toast({ title: t('Unidade desativada'), intent: 'success' });
          onClose();
        },
        onError: (e) => setError(errMsg(e)),
      },
    );
  return (
    <FormModal
      title={t('Desativar {name}', { name: unit.name })}
      description={t(
        'O histórico mantém-se. Os colaboradores desta unidade passam para a unidade de destino.',
      )}
      onClose={onClose}
      onSubmit={submit}
      pending={deactivate.isPending}
      error={error}
      submitLabel={t('Desativar')}
    >
      <FormField
        label={t('Unidade de destino ({n} colaborador(es))', {
          n: unit.employeeCount,
        })}
        htmlFor="d-dest"
      >
        <NativeSelect
          id="d-dest"
          className="w-full"
          value={dest}
          onChange={(e) => setDest(e.target.value)}
        >
          <option value="">{t('— Sem colaboradores a mover —')}</option>
          {units
            .filter((u) => u.id !== unit.id && u.isActive)
            .map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
        </NativeSelect>
      </FormField>
    </FormModal>
  );
}

function TreeNode({
  node,
  depth,
  onEdit,
  onDeactivate,
  canManage,
}: {
  node: OrgUnitNode;
  depth: number;
  onEdit: (u: OrgUnit) => void;
  onDeactivate: (u: OrgUnit) => void;
  canManage: boolean;
}) {
  const activate = useActivateOrgUnit();
  return (
    <li>
      <div
        className="flex flex-wrap items-center gap-2 py-1.5"
        style={{ paddingLeft: depth * 20 }}
      >
        <GitBranch size={14} className="text-ink-muted" aria-hidden />
        <span className="font-body text-sm font-semibold text-ink">
          {node.name}
        </span>
        <Badge intent={node.type === 'HEADQUARTERS' ? 'info' : 'neutral'}>
          {UNIT_TYPE_LABEL[node.type]}
        </Badge>
        {!node.isActive && <Badge intent="warning">{t('Inativa')}</Badge>}
        <span className="font-body text-xs text-ink-muted">
          {[node.city, node.province].filter(Boolean).join(', ')} ·{' '}
          {t('{n} colaborador(es)', { n: node.employeeCount })}
        </span>
        {canManage && (
          <span className="ml-auto flex gap-1">
            <Button intent="ghost" size="sm" onClick={() => onEdit(node)}>
              <Pencil size={14} aria-hidden /> {t('Editar')}
            </Button>
            {node.isActive ? (
              node.type !== 'HEADQUARTERS' && (
                <Button
                  intent="ghostDanger"
                  size="sm"
                  onClick={() => onDeactivate(node)}
                >
                  {t('Desativar')}
                </Button>
              )
            ) : (
              <Button
                intent="ghost"
                size="sm"
                loading={activate.isPending}
                onClick={() => activate.mutate(node.id)}
              >
                {t('Reativar')}
              </Button>
            )}
          </span>
        )}
      </div>
      {node.children.length > 0 && (
        <ul>
          {node.children.map((c) => (
            <TreeNode
              key={c.id}
              node={c}
              depth={depth + 1}
              onEdit={onEdit}
              onDeactivate={onDeactivate}
              canManage={canManage}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function UnitsTab() {
  const canManage = useHasRole(ADM_MANAGE_ROLES);
  const [inactive, setInactive] = useState(false);
  const tree = useOrgUnitTree(inactive);
  const list = useOrgUnits(true);
  const [modal, setModal] = useState<{ unit: OrgUnit | null } | null>(null);
  const [deact, setDeact] = useState<OrgUnit | null>(null);
  const units = list.data?.data ?? [];
  return (
    <div className="space-y-4">
      <SectionTitle
        title={t('Unidades organizacionais')}
        hint={t(
          'Sede, filiais e delegações. Um colaborador pode ter departamento (função) e unidade (local).',
        )}
        action={
          canManage ? (
            <Button onClick={() => setModal({ unit: null })}>
              <Plus size={16} aria-hidden /> {t('Nova unidade')}
            </Button>
          ) : undefined
        }
      />
      <label className="flex items-center gap-2 font-body text-sm text-ink">
        <Checkbox
          checked={inactive}
          onChange={(e) => setInactive(e.target.checked)}
        />{' '}
        {t('Mostrar unidades inativas')}
      </label>
      <QueryBoundary query={tree}>
        {(d) =>
          d.data.length === 0 ? (
            <EmptyState
              icon={GitBranch}
              title={t('Ainda não há unidades')}
              description={t('Crie a sede e depois as filiais.')}
            />
          ) : (
            <Panel>
              <ul>
                {d.data.map((n) => (
                  <TreeNode
                    key={n.id}
                    node={n}
                    depth={0}
                    canManage={canManage}
                    onEdit={(u) => setModal({ unit: u })}
                    onDeactivate={setDeact}
                  />
                ))}
              </ul>
            </Panel>
          )
        }
      </QueryBoundary>
      {modal && (
        <UnitModal
          unit={modal.unit}
          units={units}
          onClose={() => setModal(null)}
        />
      )}
      {deact && (
        <DeactivateModal
          unit={deact}
          units={units}
          onClose={() => setDeact(null)}
        />
      )}
    </div>
  );
}
