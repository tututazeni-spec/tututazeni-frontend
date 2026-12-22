// components/administracao/FormsTab.tsx
// 20.7 Gestão de formulários: lista + construtor (campos à esquerda, pré-visualização à direita).
// Publicado é imutável: «Nova versão» cria um rascunho com o mesmo formulário de origem.
'use client';

import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  Pencil,
  Plus,
  Trash2,
  Workflow,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Checkbox } from '@/components/ui/Checkbox';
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
  useCreateForm,
  useDeleteForm,
  useForm,
  useFormAction,
  useForms,
  useUpdateForm,
} from '@/hooks/useAdministration';
import { useToast } from '@/providers/ToastProvider';
import {
  FIELD_TYPE_LABEL,
  FORM_MODULE_LABEL,
  FORM_STATUS_LABEL,
} from './constants';
import { FormRenderer, type FormAnswers } from './FormRenderer';
import { errMsg, FormModal, Panel, SectionTitle } from './shared';
import type {
  FormFieldDef,
  FormFieldType,
  FormRow,
  FormSchemaDef,
} from './types';

import { t } from './i18n';
const STATUS_INTENT = {
  DRAFT: 'warning',
  PUBLISHED: 'success',
  ARCHIVED: 'neutral',
} as const;
const EMPTY: FormSchemaDef = {
  sections: [{ title: t('Dados gerais'), fields: [] }],
};
const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/^[0-9]/, 'f$&')
    .slice(0, 40);

function Builder({ id, onClose }: { id: string | null; onClose: () => void }) {
  const toast = useToast();
  const existing = useForm(id);
  const create = useCreateForm();
  const update = useUpdateForm();
  const [name, setName] = useState('');
  const [module, setModule] = useState('');
  const [schema, setSchema] = useState<FormSchemaDef>(EMPTY);
  const [loaded, setLoaded] = useState(!id);
  const [answers, setAnswers] = useState<FormAnswers>({});
  const [error, setError] = useState('');

  if (id && existing.data && !loaded) {
    setName(existing.data.name);
    setModule(existing.data.module ?? '');
    setSchema(existing.data.schema);
    setLoaded(true);
  }
  const readOnly = !!existing.data && existing.data.status !== 'DRAFT';

  const patchField = (si: number, fi: number, p: Partial<FormFieldDef>) =>
    setSchema((s) => ({
      sections: s.sections.map((sec, i) =>
        i !== si
          ? sec
          : {
              ...sec,
              fields: sec.fields.map((f, j) => (j === fi ? { ...f, ...p } : f)),
            },
      ),
    }));
  const addField = (si: number) =>
    setSchema((s) => ({
      sections: s.sections.map((sec, i) =>
        i !== si
          ? sec
          : {
              ...sec,
              fields: [
                ...sec.fields,
                {
                  key: `campo_${sec.fields.length + 1}_${Date.now() % 1000}`,
                  type: 'TEXT' as FormFieldType,
                  label: t('Novo campo'),
                },
              ],
            },
      ),
    }));
  const removeField = (si: number, fi: number) =>
    setSchema((s) => ({
      sections: s.sections.map((sec, i) =>
        i !== si
          ? sec
          : { ...sec, fields: sec.fields.filter((_, j) => j !== fi) },
      ),
    }));
  const moveField = (si: number, fi: number, d: -1 | 1) =>
    setSchema((s) => ({
      sections: s.sections.map((sec, i) => {
        if (i !== si) return sec;
        const a = [...sec.fields];
        const t = fi + d;
        if (t < 0 || t >= a.length) return sec;
        [a[fi], a[t]] = [a[t], a[fi]];
        return { ...sec, fields: a };
      }),
    }));

  const submit = () => {
    if (!name.trim()) return setError(t('Indique o nome do formulário.'));
    const body = { name, module: module || undefined, schema };
    const done = {
      onSuccess: () => {
        toast({ title: t('Formulário guardado'), intent: 'success' });
        onClose();
      },
      onError: (e: Error) => setError(errMsg(e)),
    };
    if (id) update.mutate({ id, body }, done);
    else create.mutate(body, done);
  };

  return (
    <FormModal
      title={
        id
          ? readOnly
            ? t('Formulário (só leitura)')
            : t('Editar formulário')
          : t('Novo formulário')
      }
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending || update.isPending}
      error={error}
      readOnly={readOnly}
      wide
      description={
        readOnly
          ? t(
              'Está publicado ou arquivado: para alterar, crie uma nova versão.',
            )
          : undefined
      }
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <FormField label={t('Nome')} htmlFor="b-name">
              <Input
                id="b-name"
                value={name}
                disabled={readOnly}
                onChange={(e) => setName(e.target.value)}
              />
            </FormField>
            <FormField label={t('Utilizado em')} htmlFor="b-mod">
              <NativeSelect
                id="b-mod"
                className="w-full"
                value={module}
                disabled={readOnly}
                onChange={(e) => setModule(e.target.value)}
              >
                <option value="">{t('— Geral —')}</option>
                {Object.entries(FORM_MODULE_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          </div>
          {schema.sections.map((sec, si) => (
            <Panel key={si} className="space-y-3">
              <FormField label={t('Título da secção')} htmlFor={`b-sec-${si}`}>
                <Input
                  id={`b-sec-${si}`}
                  value={sec.title}
                  disabled={readOnly}
                  onChange={(e) =>
                    setSchema((s) => ({
                      sections: s.sections.map((x, i) =>
                        i === si ? { ...x, title: e.target.value } : x,
                      ),
                    }))
                  }
                />
              </FormField>
              {sec.fields.map((f, fi) => {
                const previous = sec.fields
                  .slice(0, fi)
                  .concat(
                    schema.sections.slice(0, si).flatMap((x) => x.fields),
                  );
                return (
                  <div
                    key={fi}
                    className="space-y-2 rounded-card border border-brand-line p-3"
                  >
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        aria-label={t('Rótulo do campo')}
                        value={f.label}
                        disabled={readOnly}
                        onChange={(e) =>
                          patchField(si, fi, {
                            label: e.target.value,
                            key: id ? f.key : slug(e.target.value) || f.key,
                          })
                        }
                      />
                      <NativeSelect
                        aria-label={t('Tipo do campo')}
                        className="w-full"
                        value={f.type}
                        disabled={readOnly}
                        onChange={(e) =>
                          patchField(si, fi, {
                            type: e.target.value as FormFieldType,
                          })
                        }
                      >
                        {Object.entries(FIELD_TYPE_LABEL).map(([v, l]) => (
                          <option key={v} value={v}>
                            {l}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                    {f.type === 'LIST' && (
                      <Input
                        aria-label={t('Opções (separadas por vírgula)')}
                        placeholder={t('Opções separadas por vírgula')}
                        value={(f.options ?? []).join(', ')}
                        disabled={readOnly}
                        onChange={(e) =>
                          patchField(si, fi, {
                            options: e.target.value
                              .split(',')
                              .map((o) => o.trim())
                              .filter(Boolean),
                          })
                        }
                      />
                    )}
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-1.5 font-body text-xs text-ink">
                        <Checkbox
                          size="sm"
                          checked={!!f.required}
                          disabled={readOnly}
                          onChange={(e) =>
                            patchField(si, fi, { required: e.target.checked })
                          }
                        />{' '}
                        {t('Obrigatório')}
                      </label>
                      {previous.length > 0 && (
                        <NativeSelect
                          aria-label={t('Mostrar só se')}
                          density="sm"
                          value={f.showIf?.field ?? ''}
                          disabled={readOnly}
                          onChange={(e) =>
                            patchField(si, fi, {
                              showIf: e.target.value
                                ? {
                                    field: e.target.value,
                                    equals: f.showIf?.equals ?? '',
                                  }
                                : undefined,
                            })
                          }
                        >
                          <option value="">{t('Sempre visível')}</option>
                          {previous.map((p) => (
                            <option key={p.key} value={p.key}>
                              Só se «{p.label}» =
                            </option>
                          ))}
                        </NativeSelect>
                      )}
                      {f.showIf && (
                        <Input
                          aria-label={t('Valor da condição')}
                          className="w-32"
                          value={String(f.showIf.equals)}
                          disabled={readOnly}
                          onChange={(e) =>
                            patchField(si, fi, {
                              showIf: {
                                field: f.showIf!.field,
                                equals: e.target.value,
                              },
                            })
                          }
                        />
                      )}
                      {!readOnly && (
                        <span className="ml-auto flex gap-1">
                          <Button
                            type="button"
                            intent="ghost"
                            size="icon"
                            aria-label={t('Subir')}
                            onClick={() => moveField(si, fi, -1)}
                          >
                            <ArrowUp size={14} aria-hidden />
                          </Button>
                          <Button
                            type="button"
                            intent="ghost"
                            size="icon"
                            aria-label={t('Descer')}
                            onClick={() => moveField(si, fi, 1)}
                          >
                            <ArrowDown size={14} aria-hidden />
                          </Button>
                          <Button
                            type="button"
                            intent="ghostDanger"
                            size="icon"
                            aria-label={t('Remover campo')}
                            onClick={() => removeField(si, fi)}
                          >
                            <Trash2 size={14} aria-hidden />
                          </Button>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
              {!readOnly && (
                <Button
                  type="button"
                  intent="secondary"
                  size="sm"
                  onClick={() => addField(si)}
                >
                  <Plus size={14} aria-hidden /> {t('Adicionar campo')}
                </Button>
              )}
            </Panel>
          ))}
          {!readOnly && (
            <Button
              type="button"
              intent="ghost"
              size="sm"
              onClick={() =>
                setSchema((s) => ({
                  sections: [
                    ...s.sections,
                    {
                      title: t('Secção {n}', { n: s.sections.length + 1 }),
                      fields: [],
                    },
                  ],
                }))
              }
            >
              <Plus size={14} aria-hidden /> {t('Nova secção')}
            </Button>
          )}
        </div>
        <Panel className="space-y-2">
          <h3 className="flex items-center gap-2 font-display text-sm font-bold text-ink">
            <Eye size={14} aria-hidden /> {t('Pré-visualização')}
          </h3>
          <FormRenderer
            schema={schema}
            answers={answers}
            onChange={setAnswers}
            idPrefix="pv"
          />
        </Panel>
      </div>
    </FormModal>
  );
}

export function FormsTab() {
  const toast = useToast();
  const q = useForms();
  const action = useFormAction();
  const remove = useDeleteForm();
  const [builder, setBuilder] = useState<{ id: string | null } | null>(null);
  const [del, setDel] = useState<FormRow | null>(null);
  const run = (f: FormRow, a: 'publish' | 'versions' | 'archive', ok: string) =>
    action.mutate(
      { id: f.id, action: a },
      {
        onSuccess: () => toast({ title: ok, intent: 'success' }),
        onError: (e) => toast({ title: errMsg(e), intent: 'danger' }),
      },
    );
  return (
    <div className="space-y-4">
      <SectionTitle
        title={t('Formulários')}
        hint={t(
          'Formulários personalizados para Recrutamento, Integração, Avaliações e pedidos internos.',
        )}
        action={
          <Button onClick={() => setBuilder({ id: null })}>
            <Plus size={16} aria-hidden /> {t('Novo formulário')}
          </Button>
        }
      />
      <QueryBoundary query={q}>
        {(d) =>
          d.data.length === 0 ? (
            <EmptyState
              icon={Workflow}
              title={t('Ainda não há formulários')}
              description={t('Crie o primeiro com o construtor.')}
            />
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>{t('Nome')}</TableHeaderCell>
                  <TableHeaderCell>{t('Utilizado em')}</TableHeaderCell>
                  <TableHeaderCell>{t('Versão')}</TableHeaderCell>
                  <TableHeaderCell>{t('Estado')}</TableHeaderCell>
                  <TableHeaderCell>{t('Submissões')}</TableHeaderCell>
                  <TableHeaderCell>{t('Ações')}</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {d.data.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell className="font-semibold">{f.name}</TableCell>
                    <TableCell>
                      {f.module ? FORM_MODULE_LABEL[f.module] : t('Geral')}
                    </TableCell>
                    <TableCell>v{f.version}</TableCell>
                    <TableCell>
                      <Badge intent={STATUS_INTENT[f.status]}>
                        {FORM_STATUS_LABEL[f.status]}
                      </Badge>
                    </TableCell>
                    <TableCell>{f.submissionCount}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        <Button
                          intent="ghost"
                          size="sm"
                          onClick={() => setBuilder({ id: f.id })}
                        >
                          {f.status === 'DRAFT' ? (
                            <>
                              <Pencil size={14} aria-hidden /> {t('Editar')}
                            </>
                          ) : (
                            <>
                              <Eye size={14} aria-hidden /> {t('Ver')}
                            </>
                          )}
                        </Button>
                        {f.status === 'DRAFT' && (
                          <Button
                            size="sm"
                            onClick={() =>
                              run(f, 'publish', t('Formulário publicado'))
                            }
                          >
                            {t('Publicar')}
                          </Button>
                        )}
                        {f.status !== 'DRAFT' && (
                          <Button
                            intent="secondary"
                            size="sm"
                            onClick={() =>
                              run(
                                f,
                                'versions',
                                t('Nova versão criada em rascunho'),
                              )
                            }
                          >
                            {t('Nova versão')}
                          </Button>
                        )}
                        {f.status === 'PUBLISHED' && (
                          <Button
                            intent="ghost"
                            size="sm"
                            onClick={() =>
                              run(f, 'archive', t('Formulário arquivado'))
                            }
                          >
                            {t('Arquivar')}
                          </Button>
                        )}
                        {f.status === 'DRAFT' && f.submissionCount === 0 && (
                          <Button
                            intent="ghostDanger"
                            size="icon"
                            aria-label={t('Eliminar rascunho')}
                            onClick={() => setDel(f)}
                          >
                            <Trash2 size={14} aria-hidden />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )
        }
      </QueryBoundary>
      {builder && (
        <Builder
          key={builder.id ?? 'new'}
          id={builder.id}
          onClose={() => setBuilder(null)}
        />
      )}
      {del && (
        <ConfirmDialog
          title={t('Eliminar rascunho?')}
          message={t('«{name}» será eliminado definitivamente.', {
            name: del.name,
          })}
          confirmLabel={t('Eliminar')}
          destructive
          onCancel={() => setDel(null)}
          onConfirm={() =>
            remove.mutate(del.id, {
              onSuccess: () => {
                toast({ title: t('Rascunho eliminado'), intent: 'success' });
                setDel(null);
              },
              onError: (e) => {
                toast({ title: errMsg(e), intent: 'danger' });
                setDel(null);
              },
            })
          }
        />
      )}
    </div>
  );
}
