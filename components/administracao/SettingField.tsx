// components/administracao/SettingField.tsx
// Linha de um parâmetro (20.5 / 20.6): rótulo, descrição, controlo conforme o tipo, «Guardar» e
// «Repor defeito». Valida tipo e intervalo no cliente (o servidor valida de novo).
'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import type { SettingItem, SettingScalar } from './types';

import { t } from './i18n';
export interface SettingFieldProps {
  item: SettingItem;
  disabled?: boolean;
  pending?: boolean;
  onSave: (value: SettingScalar) => void;
  onReset: () => void;
}

export function SettingField({
  item,
  disabled,
  pending,
  onSave,
  onReset,
}: SettingFieldProps) {
  const [draft, setDraft] = useState<string>(String(item.value));
  const [error, setError] = useState('');
  const dirty = draft !== String(item.value);
  const id = `set-${item.key}`;

  const save = () => {
    if (item.type === 'NUMBER') {
      const n = Number(draft);
      if (!draft.trim() || !Number.isFinite(n))
        return setError(t('Indique um número.'));
      if (item.min !== null && n < item.min)
        return setError(t('O mínimo é {n}.', { n: item.min }));
      if (item.max !== null && n > item.max)
        return setError(t('O máximo é {n}.', { n: item.max }));
      setError('');
      return onSave(n);
    }
    if (!draft.trim()) return setError(t('Indique um valor.'));
    setError('');
    onSave(item.type === 'BOOLEAN' ? draft === 'true' : draft.trim());
  };

  return (
    <div className="flex flex-col gap-2 border-b border-brand-line py-3 last:border-b-0 sm:flex-row sm:items-center sm:gap-4">
      <div className="min-w-0 flex-1">
        <label
          htmlFor={id}
          className="font-body text-sm font-semibold text-ink"
        >
          {item.label}
        </label>
        <p className="font-body text-xs text-ink-muted">{item.description}</p>
        {item.type === 'NUMBER' && (item.min !== null || item.max !== null) && (
          <p className="font-body text-xs text-ink-faint">
            {t('Intervalo:')} {item.min ?? '—'} {t('a')} {item.max ?? '—'} ·{' '}
            {t('defeito')} {String(item.default)}
          </p>
        )}
        {error && (
          <p role="alert" className="font-body text-xs text-danger-ink">
            {error}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {item.type === 'BOOLEAN' ? (
          <Checkbox
            id={id}
            checked={draft === 'true'}
            disabled={disabled}
            onChange={(e) => setDraft(String(e.target.checked))}
          />
        ) : item.type === 'ENUM' ? (
          <NativeSelect
            id={id}
            value={draft}
            disabled={disabled}
            onChange={(e) => setDraft(e.target.value)}
          >
            {(item.options ?? []).map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </NativeSelect>
        ) : (
          <Input
            id={id}
            className="w-full sm:w-56"
            type={item.type === 'NUMBER' ? 'number' : 'text'}
            value={draft}
            disabled={disabled}
            onChange={(e) => setDraft(e.target.value)}
          />
        )}
        {!disabled && (
          <>
            <Button
              size="sm"
              disabled={!dirty}
              loading={pending}
              onClick={save}
            >
              {t('Guardar')}
            </Button>
            <Button
              intent="ghost"
              size="sm"
              disabled={item.isDefault}
              onClick={onReset}
              aria-label={t('Repor o valor por defeito de {name}', {
                name: item.label,
              })}
            >
              <RotateCcw size={14} aria-hidden />
            </Button>
          </>
        )}
        {item.isDefault && (
          <Badge intent="neutral" dot={false}>
            {t('Defeito')}
          </Badge>
        )}
      </div>
    </div>
  );
}
