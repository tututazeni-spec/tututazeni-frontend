// components/ui/stepperTestUtils.ts
// Auxiliar de testes para os modais com stepper (regra 18 do CLAUDE.md): o botão
// final só existe na última etapa.

import { fireEvent, screen } from '@testing-library/react';

/** Carrega em «Seguinte →» até à última etapa, ou até a validação travar. */
export function goToLastStep(): void {
  // Nenhum modal tem tantas etapas; o limite evita um ciclo quando a validação trava.
  for (let i = 0; i < 10; i++) {
    const next = screen.queryByRole('button', { name: 'Seguinte →' });
    if (!next) return;
    fireEvent.click(next);
  }
}
