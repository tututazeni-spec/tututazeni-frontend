// components/administracao/CustomFieldsTab.tsx
// 20.8 Campos personalizados por entidade. A chave é imutável; o tipo só muda sem valores
// guardados; campos sensíveis ficam marcados (mascarados no Audit Trail). Limite por entidade.
'use client';

import { useState } from 'react';
import { ListPlus, Lock, Pencil, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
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
import {
  useCreateCustomField,
  useCustomFields,
  useUpdateCustomField,
} from '@/hooks/useAdministration';
import { useToast } from '@/providers/ToastProvider';
import { ENTITY_LABEL, FIELD_TYPE_LABEL } from './constants';
import { errMsg, FormGrid, FormModal, SectionTitle } from './shared';
import type {
  CustomFieldDef,
  CustomFieldEntity,
  CustomFieldType,
} from './types';

import { t } from './i18n';
import { StepPanel, useStepper } from '@/components/ui/Stepper';
const ENTITIES: CustomFieldEntity[] = [
  'USER',
  'COURSE',
  'DEPARTMENT',
  'UNIT',
  'CONTRACT',
];
const TYPES: CustomFieldType[] = ['TEXT', 'NUMBER', 'DATE', 'LIST', 'BOOLEAN'];
const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/^[0-9]/, 'f$&')
    .slice(0, 60);

function FieldModal({
  field,
  entity,
  onClose,
}: {
  field: CustomFieldDef | null;
  entity: CustomFieldEntity;
  onClose: () => void;
}) {
  const toast = useToast();
  const create = useCreateCustomField();
  const update = useUpdateCustomField();
  const [f, setF] = useState({
    entity: field?.entity ?? entity,
    label: field?.label ?? '',
    key: field?.key ?? '',
    type: (field?.type ?? 'TEXT') as CustomFieldType,
    options: (field?.options ?? []).join(', '),
    required: field?.required ?? false,
    sensitive: field?.sensitive ?? false,
    position: String(field?.position ?? 0),
  });
  const [touchedKey, setTouchedKey] = useState(false);
  const [error, setError] = useState('');
  const submit = () => {
    if (!f.label.trim()) return setError(t('Indique o rótulo do campo.'));
    if (!field && !/^[a-z][a-z0-9_]{1,59}$/.test(f.key))
      return setError(
        t(
          'Identificador inválido: minúsculas, números e _ (2 a 60), começando por letra.',
        ),
      );
    const options = f.options
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean);
    if (f.type === 'LIST' && options.length === 0)
      return setError(t('A lista precisa de pelo menos uma opção.'));
    const shared = {
      label: f.label,
      type: f.type,
      options: f.type === 'LIST' ? options : undefined,
      required: f.required,
      sensitive: f.sensitive,
      position: Number(f.position) || 0,
    };
    const done = {
      onSuccess: () => {
        toast({ title: t('Campo guardado'), intent: 'success' });
        onClose();
      },
      onError: (e: Error) => setError(errMsg(e)),
    };
    if (field) update.mutate({ id: field.id, body: shared }, done);
    else create.mutate({ entity: f.entity, key: f.key, ...shared }, done);
  };
  const validateStep = (s: number): string => {
    if (s === 0 && !f.label.trim()) return t('Indique o rótulo do campo.');
    return '';
  };
  const stepper = useStepper([t('Campo'), t('Tipo e opções')], validateStep);
  return (
    <FormModal
      stepper={stepper}
      title={
        field
          ? t('Campo — {key}', { key: field.key })
          : t('Novo campo personalizado')
      }
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending || update.isPending}
      error={error}
    >
      <StepPanel stepper={stepper} index={0}>
        <FormGrid>
          <FormField label={t('Entidade')} htmlFor="cf-ent">
            <NativeSelect
              id="cf-ent"
              className="w-full"
              value={f.entity}
              disabled={!!field}
              onChange={(e) =>
                setF((p) => ({
                  ...p,
                  entity: e.target.value as CustomFieldEntity,
                }))
              }
            >
              {ENTITIES.map((e) => (
                <option key={e} value={e}>
                  {ENTITY_LABEL[e]}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label={t('Rótulo')} htmlFor="cf-label">
            <Input
              id="cf-label"
              value={f.label}
              onChange={(e) =>
                setF((p) => ({
                  ...p,
                  label: e.target.value,
                  key: field || touchedKey ? p.key : slug(e.target.value),
                }))
              }
            />
          </FormField>
          <FormField
            label={t('Identificador técnico')}
            htmlFor="cf-key"
            hint={
              field
                ? t('Não pode ser alterado')
                : t('Ex.: numero_cartao_refeicao')
            }
          >
            <Input
              id="cf-key"
              value={f.key}
              disabled={!!field}
              onChange={(e) => {
                setTouchedKey(true);
                setF((p) => ({ ...p, key: e.target.value }));
              }}
            />
          </FormField>
        </FormGrid>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormGrid>
          <FormField
            label={t('Tipo')}
            htmlFor="cf-type"
            hint={
              field ? t('Só muda se não houver valores guardados') : undefined
            }
          >
            <NativeSelect
              id="cf-type"
              className="w-full"
              value={f.type}
              onChange={(e) =>
                setF((p) => ({ ...p, type: e.target.value as CustomFieldType }))
              }
            >
              {TYPES.map((ft) => (
                <option key={ft} value={ft}>
                  {FIELD_TYPE_LABEL[ft]}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          {f.type === 'LIST' && (
            <FormField
              label={t('Opções')}
              htmlFor="cf-opt"
              hint={t('Separadas por vírgula')}
            >
              <Input
                id="cf-opt"
                value={f.options}
                onChange={(e) =>
                  setF((p) => ({ ...p, options: e.target.value }))
                }
              />
            </FormField>
          )}
          <FormField label={t('Ordem')} htmlFor="cf-pos">
            <Input
              id="cf-pos"
              type="number"
              min={0}
              value={f.position}
              onChange={(e) =>
                setF((p) => ({ ...p, position: e.target.value }))
              }
            />
          </FormField>
        </FormGrid>
        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 font-body text-sm">
            <Checkbox
              checked={f.required}
              onChange={(e) =>
                setF((p) => ({ ...p, required: e.target.checked }))
              }
            />{' '}
            {t('Obrigatório')}
          </label>
          <label className="flex items-center gap-2 font-body text-sm">
            <Checkbox
              checked={f.sensitive}
              onChange={(e) =>
                setF((p) => ({ ...p, sensitive: e.target.checked }))
              }
            />{' '}
            Dado sensível (só visível a quem gere)
          </label>
        </div>
      </StepPanel>
    </FormModal>
  );
}

export function CustomFieldsTab() {
  const toast = useToast();
  const [entity, setEntity] = useState<CustomFieldEntity>('USER');
  const [inactive, setInactive] = useState(false);
  const q = useCustomFields(entity, inactive);
  const update = useUpdateCustomField();
  const [modal, setModal] = useState<{ field: CustomFieldDef | null } | null>(
    null,
  );
  return (
    <div className="space-y-4">
      <SectionTitle
        title={t('Campos personalizados')}
        hint={t(
          'Acrescente campos a colaboradores, cursos, departamentos, unidades e contratos sem alterar as tabelas.',
        )}
        action={
          <Button onClick={() => setModal({ field: null })}>
            <Plus size={16} aria-hidden /> {t('Novo campo')}
          </Button>
        }
      />
      <div className="flex flex-wrap items-center gap-4">
        <NativeSelect
          aria-label={t('Entidade')}
          value={entity}
          onChange={(e) => setEntity(e.target.value as CustomFieldEntity)}
        >
          {ENTITIES.map((e) => (
            <option key={e} value={e}>
              {ENTITY_LABEL[e]}
            </option>
          ))}
        </NativeSelect>
        <label className="flex items-center gap-2 font-body text-sm">
          <Checkbox
            checked={inactive}
            onChange={(e) => setInactive(e.target.checked)}
          />{' '}
          {t('Mostrar inativos')}
        </label>
        {q.data && (
          <span className="font-body text-xs text-ink-muted">
            {t('{total} de {max} campos', {
              total: q.data.meta.total,
              max: q.data.meta.limitPerEntity,
            })}
          </span>
        )}
      </div>
      <QueryBoundary query={q}>
        {(d) =>
          d.data.length === 0 ? (
            <EmptyState
              icon={ListPlus}
              title={t('Sem campos personalizados nesta entidade')}
            />
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>{t('Ordem')}</TableHeaderCell>
                  <TableHeaderCell>{t('Rótulo')}</TableHeaderCell>
                  <TableHeaderCell>{t('Identificador')}</TableHeaderCell>
                  <TableHeaderCell>{t('Tipo')}</TableHeaderCell>
                  <TableHeaderCell>{t('Opções')}</TableHeaderCell>
                  <TableHeaderCell>{t('Ações')}</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {d.data.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell>{f.position}</TableCell>
                    <TableCell>
                      <span className="font-semibold">{f.label}</span>{' '}
                      {f.required && (
                        <Badge intent="info" dot={false}>
                          {t('Obrigatório')}
                        </Badge>
                      )}{' '}
                      {f.sensitive && (
                        <Badge intent="warning" dot={false}>
                          <Lock size={10} aria-hidden /> {t('Sensível')}
                        </Badge>
                      )}{' '}
                      {!f.isActive && (
                        <Badge intent="neutral" dot={false}>
                          {t('Inativo')}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{f.key}</TableCell>
                    <TableCell>{FIELD_TYPE_LABEL[f.type]}</TableCell>
                    <TableCell>{(f.options ?? []).join(', ') || '—'}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          intent="ghost"
                          size="sm"
                          onClick={() => setModal({ field: f })}
                        >
                          <Pencil size={14} aria-hidden /> {t('Editar')}
                        </Button>
                        <Button
                          intent="ghost"
                          size="sm"
                          onClick={() =>
                            update.mutate(
                              { id: f.id, body: { isActive: !f.isActive } },
                              {
                                onError: (e) =>
                                  toast({ title: errMsg(e), intent: 'danger' }),
                              },
                            )
                          }
                        >
                          {f.isActive ? t('Desativar') : t('Reativar')}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )
        }
      </QueryBoundary>
      {modal && (
        <FieldModal
          field={modal.field}
          entity={entity}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
