// components/health-safety/RuleFields.tsx
// Regras por cargo e por risco (10.2/10.4/10.6/10.7): que cargos e categorias de risco obrigam a
// um exame, EPI, formação ou avaliação. Peça partilhada pelos 4 formulários — sem lógica de negócio.
'use client';

import { Briefcase, ShieldAlert } from 'lucide-react';
import { FormField } from '@/components/ui/FormField';
import { MultiCombobox } from '@/components/ui/MultiCombobox';
import { usePositionOptions } from '@/components/onboarding/planData';
import { RISK_CATEGORY } from './constants';
import type { HsRiskCategory } from './types';

export interface RuleValue {
  positionIds: number[];
  riskCategories: HsRiskCategory[];
}

export const EMPTY_RULE: RuleValue = { positionIds: [], riskCategories: [] };

const CATEGORY_ITEMS = Object.entries(RISK_CATEGORY).map(([value, label]) => ({
  value,
  label,
}));

export function RuleFields({
  value,
  onChange,
  withRisk = true,
  hint,
}: {
  value: RuleValue;
  onChange: (next: RuleValue) => void;
  /** A avaliação de risco só liga cargos (as categorias vêm dos perigos). */
  withRisk?: boolean;
  hint?: string;
}) {
  const { options, loading } = usePositionOptions();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField
        label="Cargos abrangidos"
        htmlFor="rule-positions"
        hint={hint ?? 'Vazio = não depende do cargo.'}
      >
        <MultiCombobox
          label={
            loading
              ? 'A carregar cargos…'
              : value.positionIds.length
                ? `${value.positionIds.length} cargo(s)`
                : 'Escolher cargos'
          }
          icon={Briefcase}
          items={options}
          value={value.positionIds.map(String)}
          onValueChange={(ids) =>
            onChange({ ...value, positionIds: ids.map(Number) })
          }
          searchPlaceholder="Pesquisar cargo…"
        />
      </FormField>
      {withRisk && (
        <FormField
          label="Categorias de risco"
          htmlFor="rule-risks"
          hint="Quem estiver exposto a estas categorias fica obrigado."
        >
          <MultiCombobox
            label={
              value.riskCategories.length
                ? `${value.riskCategories.length} categoria(s)`
                : 'Escolher categorias'
            }
            icon={ShieldAlert}
            items={CATEGORY_ITEMS}
            value={value.riskCategories}
            onValueChange={(cats) =>
              onChange({
                ...value,
                riskCategories: cats as HsRiskCategory[],
              })
            }
            searchPlaceholder="Pesquisar categoria…"
          />
        </FormField>
      )}
    </div>
  );
}
