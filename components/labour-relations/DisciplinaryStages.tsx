// components/labour-relations/DisciplinaryStages.tsx
// Peças formais do processo disciplinar (11.2): nota de culpa, defesa, relatório final, decisão e recurso.
// Só apresentação: o que cada perfil vê já vem filtrado do backend.
'use client';

import { formatDate, formatDateTime } from '@/lib/format';
import { APPEAL_STATUS, CHARGE_DELIVERY, DECISION_OUTCOME } from './constants';
import { Muted, Section, Text } from './DisciplinaryParts';
import type { LrDisciplinaryDetail } from './types';

export function DisciplinaryStages({ c }: { c: LrDisciplinaryDetail }) {
  const { charge, response, report, decision, appeal } = c;
  if (!charge && !response && !report && !decision && !appeal) return null;
  return (
    <div className="space-y-5">
      {charge && (
        <Section title="Nota de culpa">
          <Text>{charge.factsText}</Text>
          <p className="font-body text-xs font-semibold text-ink-muted">
            Normas violadas
          </p>
          <Text>{charge.violatedRules}</Text>
          <p className="font-body text-xs text-ink-muted">
            Emitida em {formatDateTime(charge.issuedAt)}
            {charge.deliveredAt
              ? ` · entregue em ${formatDateTime(charge.deliveredAt)}${charge.deliveryMethod ? ` (${CHARGE_DELIVERY[charge.deliveryMethod]})` : ''}`
              : ' · ainda por entregar'}
            {charge.acknowledgedAt
              ? ` · receção confirmada em ${formatDate(charge.acknowledgedAt)}`
              : ''}
            {charge.responseDueAt
              ? ` · defesa até ${formatDate(charge.responseDueAt)}`
              : ''}
          </p>
          {charge.receiptProof && (
            <p className="font-body text-xs text-ink-muted">
              Comprovativo: {charge.receiptProof}
            </p>
          )}
        </Section>
      )}

      {charge && (
        <Section title="Defesa do colaborador">
          {response ? (
            <>
              <Text>{response.text}</Text>
              {response.requestedEvidence && (
                <>
                  <p className="font-body text-xs font-semibold text-ink-muted">
                    Provas pedidas
                  </p>
                  <Text>{response.requestedEvidence}</Text>
                </>
              )}
              <p className="font-body text-xs text-ink-muted">
                Apresentada em {formatDateTime(response.submittedAt)}
              </p>
            </>
          ) : (
            <Muted>Defesa ainda não apresentada.</Muted>
          )}
        </Section>
      )}

      {report && (
        <Section title="Relatório final do instrutor">
          <Text>{report.findings}</Text>
          <p className="font-body text-xs text-ink-muted">
            Proposta: {DECISION_OUTCOME[report.proposedOutcome]} ·{' '}
            {formatDate(report.submittedAt)}
          </p>
        </Section>
      )}

      {decision && (
        <Section title="Decisão">
          <p className="font-body text-sm font-semibold text-ink">
            {DECISION_OUTCOME[decision.outcome]}
            {decision.sanctionName ? ` — ${decision.sanctionName}` : ''}
            {decision.durationDays ? ` (${decision.durationDays} dias)` : ''}
          </p>
          <Text>{decision.justification}</Text>
          <p className="font-body text-xs text-ink-muted">
            Decidida em {formatDate(decision.decidedAt)}
            {decision.communicatedAt
              ? ` · comunicada em ${formatDate(decision.communicatedAt)}`
              : ' · ainda por comunicar'}
            {decision.appealDueAt
              ? ` · recurso até ${formatDate(decision.appealDueAt)}`
              : ''}
          </p>
        </Section>
      )}

      {appeal && (
        <Section title="Recurso">
          <Text>{appeal.grounds}</Text>
          <p className="font-body text-xs text-ink-muted">
            {APPEAL_STATUS[appeal.status]} · apresentado em{' '}
            {formatDate(appeal.filedAt)}
            {appeal.resolvedAt
              ? ` · resolvido em ${formatDate(appeal.resolvedAt)}`
              : ''}
          </p>
          {appeal.resolution && <Text>{appeal.resolution}</Text>}
        </Section>
      )}
    </div>
  );
}
