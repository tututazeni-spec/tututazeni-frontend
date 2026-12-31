// components/roi-impact/CostItemsField.tsx
// Um tipo de custo: escolher/escrever itens e dar um valor a cada um.
'use client';

import { MultiCombobox } from '@/components/ui/MultiCombobox';
import { MoneyInput } from '@/components/recruitment/MoneyInput';
import { formatAmount } from '@/lib/format';
import { MAX_COST_ITEMS, sumItems, type CostItem } from './costItems';

export interface CostItemsFieldProps {
  id: string;
  label: string;
  suggestions: string[];
  value: CostItem[];
  onChange: (items: CostItem[]) => void;
}

export function CostItemsField({
  id,
  label,
  suggestions,
  value,
  onChange,
}: CostItemsFieldProps) {
  const selected = value.map((i) => i.label);
  const options = [
    ...suggestions,
    ...selected.filter((l) => !suggestions.includes(l)),
  ].map((l) => ({ value: l, label: l }));
  const total = sumItems(value);

  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 font-body text-sm font-medium text-ink">
        {label}
      </legend>
      <MultiCombobox
        label={`Selecionar ou escrever ${label.toLowerCase()}`}
        items={options}
        value={selected}
        max={MAX_COST_ITEMS}
        searchPlaceholder="Escreva para filtrar ou adicionar…"
        onValueChange={(next) =>
          onChange(
            next.map(
              (l) =>
                value.find((i) => i.label === l) ?? { label: l, amount: '' },
            ),
          )
        }
        onCreate={(l) =>
          onChange([...value, { label: l.slice(0, 200), amount: '' }])
        }
      />
      {value.map((item, index) => (
        <div
          key={item.label}
          className="grid grid-cols-[1fr_12rem] items-center gap-3"
        >
          <label
            htmlFor={`${id}-${index}`}
            className="min-w-0 break-words font-body text-sm text-ink"
          >
            {item.label}
          </label>
          <MoneyInput
            id={`${id}-${index}`}
            value={item.amount}
            onChange={(amount) =>
              onChange(value.map((i) => (i === item ? { ...i, amount } : i)))
            }
          />
        </div>
      ))}
      {total !== null && (
        <p className="text-right font-body text-sm font-semibold text-ink">
          Total: {formatAmount(total)}
        </p>
      )}
    </fieldset>
  );
}
