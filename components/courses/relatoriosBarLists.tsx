// components/courses/relatoriosBarLists.tsx
// Cards de ranking/distribuição da aba "Relatórios" com o mesmo design dos
// cards "Cursos mais populares" / "Últimas inscrições" do dashboard de cursos
// (InfoPanel azul-marinho com medalhão): etiqueta, valor sempre visível em
// texto e barra de progresso clara proporcional ao máximo.

'use client';

import type { ComponentProps } from 'react';
import { InfoPanel } from '@/components/ui/InfoPanel';
import { NavyBarList } from '@/components/ui/NavyBars';

type PanelIcon = ComponentProps<typeof InfoPanel>['icon'];

const MAX_ROWS = 6;

/** Distribuição por categoria (departamento, unidade, …) — contagem por etiqueta. */
export function DistributionList({
  title,
  icon,
  items,
}: {
  title: string;
  icon?: PanelIcon;
  items: Array<{ label: string; count: number }>;
}) {
  return (
    <InfoPanel title={title} icon={icon} compact>
      <NavyBarList
        rows={items.slice(0, MAX_ROWS).map((item, i) => ({
          key: i,
          label: item.label,
          value: item.count,
          display: item.count,
        }))}
      />
    </InfoPanel>
  );
}

export interface CourseProgressListProps {
  title: string;
  icon?: PanelIcon;
  items: Array<{ id: number; title: string; value: number }>;
  onSelect: (id: number) => void;
}

/**
 * Ranking de taxas (0-100%) como barras de progresso: nome do curso e
 * percentagem numa linha, barra de largura total por baixo. Cada barra tem
 * uma cor diferente (paleta rotativa). Cada linha abre o curso.
 */
export function CourseProgressList({
  title,
  icon,
  items,
  onSelect,
}: CourseProgressListProps) {
  return (
    <InfoPanel title={title} icon={icon} compact>
      <NavyBarList
        max={100}
        rows={items.slice(0, MAX_ROWS).map((c) => ({
          key: c.id,
          label: c.title,
          value: c.value,
          display: `${c.value}%`,
          onClick: () => onSelect(c.id),
        }))}
      />
    </InfoPanel>
  );
}

export interface CourseBarListProps {
  title: string;
  icon?: PanelIcon;
  items: Array<{ id: number; title: string; value: number }>;
  suffix: string;
  percent?: boolean;
  onSelect: (id: number) => void;
}

/**
 * Ranking de cursos no mesmo design. `percent` fixa a escala em 0-100 (taxas);
 * sem ele a escala é o máximo da lista (contagens). Cada linha abre o curso.
 */
export function CourseBarList({
  title,
  icon,
  items,
  suffix,
  percent = false,
  onSelect,
}: CourseBarListProps) {
  return (
    <InfoPanel title={title} icon={icon} compact>
      <NavyBarList
        max={percent ? 100 : undefined}
        rows={items.slice(0, MAX_ROWS).map((c) => ({
          key: c.id,
          label: c.title,
          value: c.value,
          display: `${c.value}${suffix}`,
          onClick: () => onSelect(c.id),
        }))}
      />
    </InfoPanel>
  );
}
