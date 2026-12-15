// components/leave/VacationDetailModal.tsx
// Ficha das férias do colaborador (aba "Férias"), no desenho da ficha de
// licença: cabeçalho com avatar e estado do plano, saldos à esquerda e plano
// à direita. Abre ao clicar na linha ou na seta; usa os dados já carregados.

'use client';

import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { DetailDivider, DetailHeader } from '@/components/ui/DetailCardParts';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDate } from '@/lib/format';
import { PLAN_STATE_SOLID } from './constants';
import type { VacationRow } from './types';

/** Linha sem ícone: rótulo a negrito em azul marinho e o valor por baixo. */
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-sm font-semibold text-brand-ink">{label}</div>
      <div className="break-words text-sm text-ink">{children}</div>
    </div>
  );
}

export interface VacationDetailModalProps {
  row: VacationRow;
  onClose: () => void;
}

export function VacationDetailModal({
  row: r,
  onClose,
}: VacationDetailModalProps) {
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={`Férias — ${r.fullName}`}
        hideHeading
        navyClose
        className="max-w-3xl max-h-[90vh] overflow-y-auto"
      >
        <DetailHeader
          image="/images/ferias.jpeg"
          name={r.fullName}
          avatarUrl={r.avatarUrl}
          subtitle={
            [r.employeeNumber && `N.º ${r.employeeNumber}`, r.department?.name]
              .filter(Boolean)
              .join(' · ') || undefined
          }
        >
          <span className="text-sm font-semibold uppercase tracking-wide text-ink">
            Férias {r.referenceYear}
          </span>
          <StatusBadge
            value={r.planState}
            map={PLAN_STATE_SOLID}
            variant="pill"
          />
        </DetailHeader>

        <div className="mt-6 grid gap-6 md:grid-cols-[1fr_auto_1fr]">
          <div className="space-y-4">
            <Row label="Atribuídos">{r.assignedDays} dia(s)</Row>
            <Row label="Transitados">{r.carriedOverDays} dia(s)</Row>
            <Row label="Reservados">{r.reservedDays} dia(s)</Row>
            <Row label="Gozados">{r.takenDays} dia(s)</Row>
            <Row label="Disponível">{r.availableDays} dia(s)</Row>
          </div>

          <DetailDivider />

          <div className="space-y-4">
            <Row label="Ano de referência">{r.referenceYear}</Row>
            <Row label="Próximo período">
              {r.nextPeriod
                ? `${formatDate(r.nextPeriod.startDate)} → ${formatDate(r.nextPeriod.endDate)} · ${r.nextPeriod.days} dia(s)`
                : '—'}
            </Row>
            <Row label="Unidade">{r.unit?.name ?? '—'}</Row>
            <Row label="Departamento">{r.department?.name ?? '—'}</Row>
          </div>
        </div>

        <div className="mt-6 flex gap-3 border-t border-border pt-4">
          <Button
            intent="secondary"
            className="flex-1 justify-center"
            onClick={onClose}
          >
            Fechar
          </Button>
        </div>
      </ModalContent>
    </Modal>
  );
}
