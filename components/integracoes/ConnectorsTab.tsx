// components/integracoes/ConnectorsTab.tsx
// 19.4 Gestão de conectores: catálogo por categoria, configuração por empresa, «Testar ligação»,
// ativar/desativar. Campos de segredo nunca vêm preenchidos (máscara) e só mudam se se escrever.
'use client';

import { useMemo, useState } from 'react';
import { Pencil, Plug, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  useCatalog,
  useConnectorAction,
  useConnectors,
  useCreateConnector,
  useDeleteConnector,
  useTestConnector,
  useUpdateConnector,
} from '@/hooks/useIntegrations';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import {
  CATEGORY_LABEL,
  CONFLICT_LABEL,
  CONNECTOR_STATUS,
  INT_ADMIN_ROLES,
} from './constants';
import { t } from './i18n';
import {
  errMsg,
  FormGrid,
  FormModal,
  Panel,
  SectionTitle,
  StateBadge,
  timeLabel,
} from './shared';
import type {
  CatalogEntry,
  Connector,
  ConnectorCategory,
  ConnectorField,
} from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

type Values = Record<string, string | number | boolean>;

function FieldInput({
  field,
  value,
  masked,
  onChange,
}: {
  field: ConnectorField;
  value: string | number | boolean | undefined;
  masked: boolean;
  onChange: (v: string | number | boolean) => void;
}) {
  const id = `cf-${field.key}`;
  if (field.type === 'boolean') {
    return (
      <label className="flex items-center gap-2 font-body text-sm text-ink">
        <Checkbox
          checked={value === true}
          onChange={(e) => onChange(e.target.checked)}
          aria-label={t(field.label)}
        />
        {t(field.label)}
      </label>
    );
  }
  if (field.type === 'select') {
    return (
      <FormField label={t(field.label)} htmlFor={id}>
        <NativeSelect
          id={id}
          className="w-full"
          value={String(value ?? field.options?.[0] ?? '')}
          onChange={(e) => onChange(e.target.value)}
        >
          {(field.options ?? []).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </NativeSelect>
      </FormField>
    );
  }
  return (
    <FormField
      label={`${t(field.label)}${field.required ? ' *' : ''}`}
      htmlFor={id}
    >
      <Input
        id={id}
        type={
          field.secret
            ? 'password'
            : field.type === 'number'
              ? 'number'
              : 'text'
        }
        autoComplete="off"
        placeholder={masked ? t('•••••• (deixe vazio para manter)') : undefined}
        value={String(value ?? '')}
        onChange={(e) => onChange(e.target.value)}
      />
    </FormField>
  );
}

function ConnectorModal({
  entry,
  connector,
  onClose,
}: {
  entry: CatalogEntry;
  connector: Connector | null;
  onClose: () => void;
}) {
  const toast = useToast();
  const create = useCreateConnector();
  const update = useUpdateConnector();
  const [name, setName] = useState(connector?.name ?? entry.name);
  const [values, setValues] = useState<Values>({
    ...(connector?.config ?? {}),
  });
  const [conflict, setConflict] = useState(
    connector?.conflictPolicy ?? 'MANUAL',
  );
  const [freq, setFreq] = useState(
    connector?.syncFrequencyMinutes?.toString() ?? '',
  );
  const [error, setError] = useState('');
  const set = (k: string, v: string | number | boolean) =>
    setValues((p) => ({ ...p, [k]: v }));

  const submit = () => {
    if (name.trim().length < 2)
      return setError(t('Indique o nome do conector.'));
    const missing = entry.fields.filter(
      (f) =>
        f.required &&
        !(f.secret && connector?.secrets[f.key]) &&
        (values[f.key] === undefined || values[f.key] === ''),
    );
    if (missing.length > 0) {
      return setError(
        t('Campos em falta: {list}.', {
          list: missing.map((f) => t(f.label)).join(', '),
        }),
      );
    }
    const body = {
      name: name.trim(),
      config: values,
      conflictPolicy: conflict,
      syncFrequencyMinutes: freq ? Number(freq) : undefined,
    };
    const done = {
      onSuccess: () => {
        toast({
          title: t('Conector guardado. Teste a ligação antes de ativar.'),
          intent: 'success',
        });
        onClose();
      },
      onError: (e: Error) => setError(errMsg(e)),
    };
    if (connector) update.mutate({ id: connector.id, body }, done);
    else create.mutate({ ...body, code: entry.code }, done);
  };

  const stepper = useStepper([t('Conector'), t('Sincronização')]);
  return (
    <FormModal
      stepper={stepper}
      title={
        connector
          ? t('Editar conector')
          : t('Novo conector — {name}', { name: t(entry.name) })
      }
      description={t(entry.description)}
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending || update.isPending}
      error={error}
      wide
    >
      <StepPanel stepper={stepper} index={0}>
        <FormGrid>
          <FormField label={`${t('Nome')} *`} htmlFor="cn-name">
            <Input
              id="cn-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>
          {entry.fields.map((f) => (
            <FieldInput
              key={f.key}
              field={f}
              value={values[f.key]}
              masked={!!f.secret && !!connector?.secrets[f.key]}
              onChange={(v) => set(f.key, v)}
            />
          ))}
        </FormGrid>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormGrid>
          <FormField
            label={t('Se houver conflito de dados')}
            htmlFor="cn-conflict"
          >
            <NativeSelect
              id="cn-conflict"
              className="w-full"
              value={conflict}
              onChange={(e) =>
                setConflict(e.target.value as Connector['conflictPolicy'])
              }
            >
              {Object.entries(CONFLICT_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {t(l)}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            label={t('Sincronizar a cada (minutos, opcional)')}
            htmlFor="cn-freq"
          >
            <Input
              id="cn-freq"
              type="number"
              min={5}
              value={freq}
              onChange={(e) => setFreq(e.target.value)}
            />
          </FormField>
        </FormGrid>
      </StepPanel>
    </FormModal>
  );
}

function ConnectorCard({
  c,
  canManage,
  onEdit,
}: {
  c: Connector;
  canManage: boolean;
  onEdit: () => void;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const test = useTestConnector();
  const action = useConnectorAction();
  const del = useDeleteConnector();
  const fail = (e: Error) => toast({ title: errMsg(e), intent: 'danger' });

  const runTest = () =>
    test.mutate(c.id, {
      onSuccess: (r) =>
        toast({ title: r.message, intent: r.ok ? 'success' : 'danger' }),
      onError: fail,
    });
  const toggle = async () => {
    if (c.status === 'ACTIVE') {
      const ok = await confirm({
        title: t('Desativar conector?'),
        message: t('«{name}» deixa de ser usado até ser ativado outra vez.', {
          name: c.name,
        }),
        confirmLabel: t('Desativar'),
        destructive: true,
      });
      if (!ok) return;
    }
    action.mutate(
      { id: c.id, action: c.status === 'ACTIVE' ? 'deactivate' : 'activate' },
      { onError: fail },
    );
  };
  const remove = async () => {
    const ok = await confirm({
      title: t('Eliminar conector?'),
      message: t('«{name}» e os seus mapeamentos serão eliminados.', {
        name: c.name,
      }),
      confirmLabel: t('Eliminar'),
      destructive: true,
    });
    if (ok) del.mutate(c.id, { onError: fail });
  };

  return (
    <Panel className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-display text-sm font-bold text-ink">{c.name}</p>
          <p className="font-body text-xs text-ink-muted">
            {t(CATEGORY_LABEL[c.category])} · {c.code} ·{' '}
            {t('Nível {n}', { n: c.level })}
          </p>
        </div>
        <StateBadge map={CONNECTOR_STATUS} value={c.status} />
      </div>
      <p className="font-body text-xs text-ink-muted">
        {c.lastTestAt
          ? t('Último teste: {when} — {result}', {
              when: timeLabel(c.lastTestAt),
              result: c.lastTestOk ? t('com sucesso') : t('falhou'),
            })
          : t('Ainda não testado.')}
      </p>
      {c.lastTestMessage && !c.lastTestOk && (
        <p
          className="line-clamp-2 font-body text-xs text-danger-ink"
          title={c.lastTestMessage}
        >
          {c.lastTestMessage}
        </p>
      )}
      {canManage && (
        <div className="flex flex-wrap gap-2">
          <Button
            intent="secondary"
            size="sm"
            onClick={runTest}
            loading={test.isPending}
          >
            {t('Testar ligação')}
          </Button>
          <Button
            intent={c.status === 'ACTIVE' ? 'secondary' : 'primary'}
            size="sm"
            onClick={toggle}
            loading={action.isPending}
            disabled={c.status !== 'ACTIVE' && c.lastTestOk !== true}
            title={
              c.lastTestOk !== true
                ? t('Teste a ligação antes de ativar.')
                : undefined
            }
          >
            {c.status === 'ACTIVE' ? t('Desativar') : t('Ativar')}
          </Button>
          <Button
            intent="ghost"
            size="sm"
            onClick={onEdit}
            aria-label={t('Editar')}
          >
            <Pencil size={14} aria-hidden />
          </Button>
          <Button
            intent="ghost"
            size="sm"
            onClick={remove}
            disabled={c.status === 'ACTIVE'}
            aria-label={t('Eliminar')}
          >
            <Trash2 size={14} aria-hidden />
          </Button>
        </div>
      )}
    </Panel>
  );
}

export function ConnectorsTab() {
  const canManage = useHasRole(INT_ADMIN_ROLES);
  const catalog = useCatalog();
  const instances = useConnectors();
  const [editing, setEditing] = useState<{
    entry: CatalogEntry;
    connector: Connector | null;
  } | null>(null);
  const [filter, setFilter] = useState<ConnectorCategory | ''>('');

  const byCode = useMemo(
    () => new Map((catalog.data ?? []).map((e) => [e.code, e])),
    [catalog.data],
  );
  const categories = useMemo(
    () => [...new Set((catalog.data ?? []).map((e) => e.category))],
    [catalog.data],
  );

  return (
    <div className="space-y-6">
      <SectionTitle
        title={t('Conectores configurados')}
        hint={t(
          'Os módulos do INNOVA nunca falam com sistemas externos diretamente: passam sempre por estes conectores.',
        )}
        action={
          <NativeSelect
            aria-label={t('Categoria')}
            value={filter}
            onChange={(e) =>
              setFilter(e.target.value as ConnectorCategory | '')
            }
          >
            <option value="">{t('Todas as categorias')}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {t(CATEGORY_LABEL[c])}
              </option>
            ))}
          </NativeSelect>
        }
      />
      <QueryBoundary
        query={instances}
        errorTitle={t('Não foi possível carregar os conectores.')}
      >
        {(rows) => {
          const shown = rows.filter((r) => !filter || r.category === filter);
          return shown.length === 0 ? (
            <EmptyState
              icon={Plug}
              title={t('Sem conectores configurados')}
              description={t(
                'Escolha um conector no catálogo abaixo para começar.',
              )}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((c) => (
                <ConnectorCard
                  key={c.id}
                  c={c}
                  canManage={canManage}
                  onEdit={() => {
                    const entry = byCode.get(c.code);
                    if (entry) setEditing({ entry, connector: c });
                  }}
                />
              ))}
            </div>
          );
        }}
      </QueryBoundary>

      <SectionTitle
        title={t('Catálogo')}
        hint={t('Conectores disponíveis para a sua empresa.')}
      />
      <QueryBoundary
        query={catalog}
        errorTitle={t('Não foi possível carregar o catálogo.')}
      >
        {(entries) => (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {entries
              .filter((e) => !filter || e.category === filter)
              .map((e) => (
                <Panel key={e.code} className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-sm font-bold text-ink">
                        {t(e.name)}
                      </p>
                      <p className="font-body text-xs text-ink-muted">
                        {t(CATEGORY_LABEL[e.category])}
                      </p>
                    </div>
                    <Badge intent={e.available ? 'info' : 'neutral'}>
                      {e.available
                        ? t('Nível {n}', { n: e.level })
                        : t('Em breve')}
                    </Badge>
                  </div>
                  <p className="flex-1 font-body text-xs text-ink-muted">
                    {t(e.description)}
                  </p>
                  {canManage && (
                    <Button
                      intent="secondary"
                      size="sm"
                      disabled={!e.available}
                      onClick={() => setEditing({ entry: e, connector: null })}
                    >
                      <Plus size={14} aria-hidden /> {t('Configurar')}
                    </Button>
                  )}
                </Panel>
              ))}
          </div>
        )}
      </QueryBoundary>

      {editing && (
        <ConnectorModal
          entry={editing.entry}
          connector={editing.connector}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
