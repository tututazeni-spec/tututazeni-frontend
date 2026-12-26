// components/analytics/TeamNineBox.tsx
// Matriz 9 Box da equipa do gestor, com o mesmo desenho do separador dos
// PDIs. A matriz organizacional é reservada a ADMIN/RH no backend, por isso
// aqui os cartões são calculados a partir de GET /analytics/manager.

'use client';

import { useState } from 'react';
import { NineBoxGrid } from '@/components/development-plans/NineBoxGrid';
import { NineBoxPanel } from '@/components/development-plans/NineBoxPanel';
import type {
  NineBoxCardData,
  NineBoxLevel,
} from '@/components/development-plans/types';
import { Avatar } from '@/components/ui/Avatar';
import { Modal, ModalContent } from '@/components/ui/Modal';
import type { ManagerDashboard } from './types';

/** Eixo 1-3 da API → nível do cartão. */
const LEVELS: readonly NineBoxLevel[] = ['LOW', 'MID', 'HIGH'];

export interface TeamNineBoxProps {
  data: ManagerDashboard['nineBox'];
}

export function TeamNineBox({ data }: TeamNineBoxProps) {
  const [drill, setDrill] = useState<NineBoxCardData['box'] | null>(null);

  const members = (box: NineBoxCardData['box']) =>
    data.filter(
      (u) =>
        `${LEVELS[u.performanceAxis - 1]}_${LEVELS[u.potentialAxis - 1]}` ===
        box,
    );

  const cards: NineBoxCardData[] = LEVELS.flatMap((performance) =>
    LEVELS.map((potential) => {
      const box = `${performance}_${potential}` as const;
      const count = members(box).length;
      return {
        box,
        label: '',
        performance,
        potential,
        count,
        percentage: data.length ? Math.round((count / data.length) * 100) : 0,
        delta: null,
      };
    }),
  );

  const drillMembers = drill ? members(drill) : [];

  return (
    <NineBoxPanel>
      <NineBoxGrid cards={cards} onSelect={setDrill} />
      <Modal
        open={drill !== null}
        onOpenChange={(open) => {
          if (!open) setDrill(null);
        }}
      >
        <ModalContent
          navyHeader
          title="Colaboradores"
          className="max-w-xl text-ink"
        >
          {drillMembers.length === 0 ? (
            <p className="m-0 font-body text-sm text-ink-muted">
              Nenhum colaborador nesta categoria.
            </p>
          ) : (
            <ul className="m-0 flex max-h-96 list-none flex-col divide-y divide-border overflow-y-auto p-0">
              {drillMembers.map((u) => (
                <li key={u.userId} className="flex items-center gap-3 py-2.5">
                  <Avatar
                    name={u.fullName}
                    url={u.avatarUrl ?? undefined}
                    size="sm"
                  />
                  <span className="truncate font-body text-sm font-semibold text-ink">
                    {u.fullName}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </ModalContent>
      </Modal>
    </NineBoxPanel>
  );
}
