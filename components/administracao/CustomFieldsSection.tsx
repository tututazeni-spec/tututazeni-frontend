// components/administracao/CustomFieldsSection.tsx
// Secção que qualquer ecrã de edição pode acrescentar (20.8) sem reescrever o formulário:
// <CustomFieldsSection entity="USER" entityId={user.id} /> mostra e grava os campos
// personalizados dessa entidade. Se a empresa não definiu campos, não mostra nada.
'use client';

import { useState } from 'react';
import { Lock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import {
  useCustomFieldValues,
  useSetCustomFieldValues,
} from '@/hooks/useAdministration';
import { useToast } from '@/providers/ToastProvider';
import { errMsg, Panel } from './shared';
import type { CustomFieldEntity, CustomFieldValues } from './types';

import { t } from './i18n';
type Draft = Record<string, string | number | boolean | null>;

function Editor({
  entity,
  entityId,
  data,
  readOnly,
}: {
  entity: CustomFieldEntity;
  entityId: string | number;
  data: CustomFieldValues;
  readOnly?: boolean;
}) {
  const toast = useToast();
  const save = useSetCustomFieldValues();
  const [draft, setDraft] = useState<Draft>(() =>
    Object.fromEntries(data.fields.map((f) => [f.key, f.value])),
  );
  const submit = () => {
    const missing = data.fields.find(
      (f) =>
        f.required &&
        (draft[f.key] === null ||
          draft[f.key] === '' ||
          draft[f.key] === undefined),
    );
    if (missing)
      return toast({
        title: t('«{label}» é obrigatório.', { label: missing.label }),
        intent: 'danger',
      });
    save.mutate(
      { entity, entityId, values: draft },
      {
        onSuccess: () =>
          toast({ title: t('Campos guardados'), intent: 'success' }),
        onError: (e) => toast({ title: errMsg(e), intent: 'danger' }),
      },
    );
  };
  return (
    <Panel className="space-y-3">
      <h3 className="font-display text-sm font-bold text-ink">
        {t('Campos adicionais')}
      </h3>
      {data.fields.map((f) => {
        const id = `cf-${f.key}`;
        const v = draft[f.key];
        const label = `${f.label}${f.required ? ' *' : ''}`;
        return (
          <FormField
            key={f.id}
            label={f.sensitive ? `${label} ${t('(sensível)')}` : label}
            htmlFor={id}
          >
            {f.type === 'BOOLEAN' ? (
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  id={id}
                  checked={v === true}
                  disabled={readOnly}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, [f.key]: e.target.checked }))
                  }
                />{' '}
                {t('Sim')}
              </label>
            ) : f.type === 'LIST' ? (
              <NativeSelect
                id={id}
                className="w-full"
                value={String(v ?? '')}
                disabled={readOnly}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, [f.key]: e.target.value || null }))
                }
              >
                <option value="">{t('— Escolher —')}</option>
                {(f.options ?? []).map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </NativeSelect>
            ) : (
              <Input
                id={id}
                type={
                  f.type === 'NUMBER'
                    ? 'number'
                    : f.type === 'DATE'
                      ? 'date'
                      : 'text'
                }
                value={String(v ?? '')}
                disabled={readOnly}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    [f.key]:
                      e.target.value === ''
                        ? null
                        : f.type === 'NUMBER'
                          ? Number(e.target.value)
                          : e.target.value,
                  }))
                }
              />
            )}
          </FormField>
        );
      })}
      {!readOnly && (
        <div className="flex justify-end">
          <Button loading={save.isPending} onClick={submit}>
            {t('Guardar campos')}
          </Button>
        </div>
      )}
      {readOnly && (
        <p className="flex items-center gap-1 font-body text-xs text-ink-muted">
          <Lock size={12} aria-hidden /> {t('Só leitura')}
        </p>
      )}
    </Panel>
  );
}

export interface CustomFieldsSectionProps {
  entity: CustomFieldEntity;
  entityId: string | number | null;
  readOnly?: boolean;
}

export function CustomFieldsSection({
  entity,
  entityId,
  readOnly,
}: CustomFieldsSectionProps) {
  const q = useCustomFieldValues(entity, entityId);
  if (entityId === null || !q.data || q.data.fields.length === 0) return null;
  // key = valores atuais: reinicia o rascunho quando o servidor devolve dados novos.
  return (
    <Editor
      key={JSON.stringify(q.data.fields.map((f) => f.value))}
      entity={entity}
      entityId={entityId}
      data={q.data}
      readOnly={readOnly}
    />
  );
}
