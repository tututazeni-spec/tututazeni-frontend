// components/ui/Select.tsx
'use client';

import { Select as RadixSelect } from 'radix-ui';
import { Check, ChevronDown, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SelectItemOption {
  value: string;
  label: string;
}

export interface SelectProps {
  items: SelectItemOption[];
  /** id do botão, para ligar um `<label htmlFor>`. */
  id?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  /** Rótulo flutuante; por omissão usa o placeholder. */
  label?: string;
  invalid?: boolean;
  disabled?: boolean;
  className?: string;
  /**
   * `box` (por omissão): campo com caixa e rótulo flutuante.
   * `underline`: filtro minimalista — ícone à esquerda, só uma linha por baixo
   * e seta à direita (design dos filtros).
   */
  variant?: 'box' | 'underline' | 'dark';
  /** Só na variante `underline`: ícone à esquerda do filtro. */
  icon?: LucideIcon;
  /**
   * `pills`: lista suspensa com cantos de pílula (como os PeriodPills), a
   * opção escolhida em navy com letra branca. Só altera a lista aberta.
   */
  listStyle?: 'default' | 'pills';
}

export function Select({
  items,
  id,
  value,
  onValueChange,
  placeholder = 'Selecionar…',
  label,
  invalid,
  disabled,
  className,
  variant = 'box',
  icon: Icon,
  listStyle = 'default',
}: SelectProps) {
  const pills = listStyle === 'pills';
  const emptyItem = items.find((i) => i.value === '');
  const shownLabel = label ?? emptyItem?.label ?? placeholder;

  return (
    <RadixSelect.Root
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
    >
      {variant !== 'box' ? (
        <RadixSelect.Trigger
          id={id}
          aria-invalid={invalid || undefined}
          className={cn(
            'group flex min-h-[44px] min-w-[10rem] max-w-full items-center gap-3 text-left font-body text-sm',
            variant === 'dark'
              ? 'rounded-full bg-white/10 px-4 text-white transition-colors hover:bg-white/15 focus-visible:bg-white/15 focus-visible:outline-none'
              : 'border-b border-brand-line bg-transparent px-1 pb-2.5 pt-3 text-brand transition-colors hover:border-brand-muted focus-visible:border-brand focus-visible:outline-none',
            'disabled:cursor-not-allowed disabled:opacity-50',
            invalid && 'border-danger',
            className,
          )}
        >
          {Icon && (
            <Icon
              aria-hidden
              size={20}
              strokeWidth={1.5}
              className={cn(
                'shrink-0',
                variant === 'dark' ? 'text-white' : 'text-brand-muted',
              )}
            />
          )}
          {/* Reserva a largura do rótulo mais comprido: não salta ao mudar de opção. */}
          <span className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] overflow-hidden">
            {[placeholder, ...items.map((i) => i.label)].map((t, n) => (
              <span
                key={n}
                aria-hidden
                className="invisible col-start-1 row-start-1 whitespace-nowrap"
              >
                {t}
              </span>
            ))}
            <span className="col-start-1 row-start-1 min-w-0 truncate whitespace-nowrap">
              <RadixSelect.Value placeholder={placeholder} />
            </span>
          </span>
          <RadixSelect.Icon>
            <ChevronDown
              size={16}
              strokeWidth={1.75}
              className={cn(
                'shrink-0',
                variant === 'dark' ? 'text-white' : 'text-brand-muted',
              )}
            />
          </RadixSelect.Icon>
        </RadixSelect.Trigger>
      ) : (
        <RadixSelect.Trigger
          id={id}
          aria-invalid={invalid || undefined}
          className={cn(
            'group relative inline-flex min-h-[40px] max-w-full items-center justify-between gap-2 rounded-lg border border-gray-200',
            'bg-white px-3 py-2 text-left font-body text-sm text-field-ink',
            'focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 data-[state=open]:border-indigo-500',
            'disabled:cursor-not-allowed disabled:opacity-50',
            invalid &&
              'border-danger focus:border-danger focus:ring-danger-subtle',
            className,
          )}
        >
          <span className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] overflow-hidden">
            {[shownLabel, ...items.map((i) => i.label)].map((t, n) => (
              <span
                key={n}
                aria-hidden
                className="invisible col-start-1 row-start-1 whitespace-nowrap"
              >
                {t}
              </span>
            ))}
            <span className="col-start-1 row-start-1 min-w-0 truncate whitespace-nowrap">
              <span className="group-data-[placeholder]:text-ink-muted">
                <RadixSelect.Value placeholder={shownLabel} />
              </span>
            </span>
          </span>
          <RadixSelect.Icon>
            <ChevronDown
              size={16}
              strokeWidth={1.75}
              className="shrink-0 text-brand-muted"
            />
          </RadixSelect.Icon>
        </RadixSelect.Trigger>
      )}
      <RadixSelect.Portal>
        <RadixSelect.Content
          className={cn(
            'z-[700] min-w-[var(--radix-select-trigger-width)] max-w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-card border border-field bg-surface shadow-elevated',
            pills &&
              'max-w-[min(32rem,calc(100vw-2rem))] rounded-[18px] border-brand-line shadow-[0_8px_24px_rgba(21,47,89,0.18)]',
          )}
          position="popper"
          sideOffset={4}
          collisionPadding={8}
        >
          <RadixSelect.Viewport
            className={cn(
              'list-scroll p-1 max-h-[min(16rem,var(--radix-select-content-available-height))]',
              pills && 'space-y-1 p-2',
            )}
          >
            {items.map((item) => (
              <RadixSelect.Item
                key={item.value}
                value={item.value}
                className={cn(
                  'flex cursor-pointer items-center justify-between gap-2 rounded-control px-3 py-2 font-body text-sm text-field-ink',
                  'outline-none data-[highlighted]:bg-field-soft',
                  pills &&
                    'rounded-pill px-4 py-2.5 font-semibold text-[#0F1F3D] data-[highlighted]:bg-brand-subtle data-[state=checked]:bg-[#0F1F3D] data-[state=checked]:text-white',
                )}
              >
                <span className="min-w-0 whitespace-normal break-words">
                  <RadixSelect.ItemText>{item.label}</RadixSelect.ItemText>
                </span>
                <RadixSelect.ItemIndicator>
                  <Check
                    size={14}
                    strokeWidth={1.75}
                    className={pills ? 'text-white' : 'text-primary'}
                  />
                </RadixSelect.ItemIndicator>
              </RadixSelect.Item>
            ))}
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  );
}
