// components/administracao/FormRenderer.tsx
// Renderiza um formulário personalizado (20.7) a partir do esquema — reutilizável por outros módulos
// (Recrutamento, Integração, Avaliações…). Controlado: o pai guarda as respostas. A visibilidade
// condicional (`showIf`) e a obrigatoriedade espelham as regras do servidor (que valida de novo).
'use client';

import { Checkbox } from '@/components/ui/Checkbox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import type { FormFieldDef, FormSchemaDef } from './types';

import { t } from './i18n';
export type FormAnswers = Record<string, string | number | boolean | undefined>;

export function isFieldVisible(f: FormFieldDef, answers: FormAnswers): boolean {
  return !f.showIf || answers[f.showIf.field] === f.showIf.equals;
}

/** Erros por campo (só os visíveis), no mesmo critério do servidor. */
export function validateForm(
  schema: FormSchemaDef,
  answers: FormAnswers,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const sec of schema.sections) {
    for (const f of sec.fields) {
      if (!isFieldVisible(f, answers)) continue;
      const v = answers[f.key];
      const empty =
        v === undefined ||
        v === '' ||
        (f.type === 'BOOLEAN' && v === undefined);
      if (empty) {
        if (f.required) errors[f.key] = t('Campo obrigatório.');
        continue;
      }
      if (f.type === 'NUMBER') {
        const n = Number(v);
        if (!Number.isFinite(n)) errors[f.key] = t('Indique um número.');
        else if (f.min !== undefined && n < f.min)
          errors[f.key] = t('Mínimo {n}.', { n: f.min });
        else if (f.max !== undefined && n > f.max)
          errors[f.key] = t('Máximo {n}.', { n: f.max });
      }
    }
  }
  return errors;
}

export interface FormRendererProps {
  schema: FormSchemaDef;
  answers: FormAnswers;
  onChange: (answers: FormAnswers) => void;
  errors?: Record<string, string>;
  readOnly?: boolean;
  idPrefix?: string;
}

export function FormRenderer({
  schema,
  answers,
  onChange,
  errors = {},
  readOnly,
  idPrefix = 'fr',
}: FormRendererProps) {
  const set = (key: string, v: string | number | boolean | undefined) =>
    onChange({ ...answers, [key]: v });
  return (
    <div className="space-y-5">
      {schema.sections.map((sec) => (
        <fieldset key={sec.title} className="space-y-3">
          <legend className="font-display text-sm font-bold text-ink">
            {sec.title}
          </legend>
          {sec.fields
            .filter((f) => isFieldVisible(f, answers))
            .map((f) => {
              const id = `${idPrefix}-${f.key}`;
              const label = f.required ? `${f.label} *` : f.label;
              const v = answers[f.key];
              return (
                <FormField
                  key={f.key}
                  label={label}
                  htmlFor={id}
                  error={errors[f.key]}
                >
                  {f.type === 'LONG_TEXT' ? (
                    <Textarea
                      id={id}
                      rows={3}
                      value={String(v ?? '')}
                      disabled={readOnly}
                      onChange={(e) => set(f.key, e.target.value)}
                    />
                  ) : f.type === 'LIST' ? (
                    <NativeSelect
                      id={id}
                      className="w-full"
                      value={String(v ?? '')}
                      disabled={readOnly}
                      onChange={(e) => set(f.key, e.target.value || undefined)}
                    >
                      <option value="">{t('— Escolher —')}</option>
                      {(f.options ?? []).map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </NativeSelect>
                  ) : f.type === 'BOOLEAN' ? (
                    <label className="flex items-center gap-2 font-body text-sm text-ink">
                      <Checkbox
                        id={id}
                        checked={v === true}
                        disabled={readOnly}
                        onChange={(e) => set(f.key, e.target.checked)}
                      />{' '}
                      {t('Sim')}
                    </label>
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
                        set(
                          f.key,
                          f.type === 'NUMBER'
                            ? e.target.value === ''
                              ? undefined
                              : Number(e.target.value)
                            : e.target.value,
                        )
                      }
                    />
                  )}
                </FormField>
              );
            })}
        </fieldset>
      ))}
    </div>
  );
}
