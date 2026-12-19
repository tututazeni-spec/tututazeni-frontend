// components/labour-relations/DisciplinaryActions.tsx
// Ações do fluxo disciplinar a partir da instrução (11.2): nota de culpa, entrega, defesa,
// relatório final, decisão, comunicação, recurso, encerramento, arquivo e anulação.
// Aqui só se mostram os botões que fazem sentido para o estado e o papel; quem decide é o backend.
'use client';

import { useState, type ReactNode } from 'react';
import { FormModal } from '@/components/compliance/shared';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import {
  useAcknowledgeLrCharge,
  useArchiveLrDisciplinary,
  useCloseLrDisciplinary,
  useCommunicateLrDecision,
  useDecideLrDisciplinary,
  useDeliverLrCharge,
  useFileLrAppeal,
  useIssueLrCharge,
  useLrFinalReport,
  useLrSanctions,
  useResolveLrAppeal,
  useSubmitLrResponse,
  useVoidLrDisciplinary,
} from '@/hooks/useLabourRelations';
import { useToast } from '@/providers/ToastProvider';
import { APPEAL_STATUS, CHARGE_DELIVERY, DECISION_OUTCOME } from './constants';
import { EvidenceModal } from './DisciplinaryInstruction';
import type {
  LrChargeDeliveryMethod,
  LrDecisionOutcome,
  LrDisciplinaryDetail,
  LrDisciplinaryStatus,
  ResolveAppealBody,
} from './types';

type ActionId =
  | 'charge'
  | 'deliver'
  | 'response'
  | 'evidence'
  | 'report'
  | 'decide'
  | 'appeal'
  | 'resolve-appeal'
  | 'archive'
  | 'void';

const FINISHED: readonly LrDisciplinaryStatus[] = [
  'CLOSED',
  'ARCHIVED',
  'VOIDED',
];

export function DisciplinaryActions({
  c,
  canManage,
  internal,
}: {
  c: LrDisciplinaryDetail;
  canManage: boolean;
  internal: boolean;
}) {
  const notify = useToast();
  const me = useCurrentUser().data?.id;
  const [action, setAction] = useState<ActionId | null>(null);
  const ack = useAcknowledgeLrCharge(c.id);
  const communicate = useCommunicateLrDecision(c.id);
  const close = useCloseLrDisciplinary(c.id);

  const isInstructor = me !== undefined && c.instructorId === me;
  const isDecisionMaker = me !== undefined && c.decisionMakerId === me;
  // Colaborador visado: não tem a vista interna, mas recebe a nota de culpa (chave `charge`).
  const isParty = !internal && me === c.employeeId && 'charge' in c;
  const finished = FINISHED.includes(c.status);
  const communicated = !!c.decision?.communicatedAt;
  const fail = (e: Error) => notify({ title: e.message, intent: 'danger' });
  const done = (title: string) => () => notify({ title, intent: 'success' });

  const buttons: ReactNode[] = [];
  const add = (key: string, node: ReactNode) =>
    buttons.push(node && <span key={key}>{node}</span>);

  if (internal && (canManage || isInstructor)) {
    if (c.status === 'INSTRUCTION')
      add(
        'charge',
        <Button onClick={() => setAction('charge')}>
          Emitir nota de culpa
        </Button>,
      );
    if (c.status === 'CHARGE_ISSUED')
      add(
        'deliver',
        <Button onClick={() => setAction('deliver')}>
          Registar entrega da nota de culpa
        </Button>,
      );
  }
  if (internal && isInstructor && c.status === 'DEFENSE')
    add(
      'report',
      <Button onClick={() => setAction('report')}>
        Submeter relatório final
      </Button>,
    );
  if (internal && isDecisionMaker && c.status === 'DECISION')
    add('decide', <Button onClick={() => setAction('decide')}>Decidir</Button>);
  if (
    internal &&
    (canManage || isDecisionMaker) &&
    c.status === 'DECIDED' &&
    !communicated
  )
    add(
      'communicate',
      <Button
        loading={communicate.isPending}
        onClick={() =>
          communicate.mutate(undefined, {
            onSuccess: done('Decisão comunicada ao colaborador'),
            onError: fail,
          })
        }
      >
        Comunicar decisão
      </Button>,
    );
  if (internal && (canManage || isDecisionMaker) && c.status === 'APPEAL')
    add(
      'resolve-appeal',
      <Button onClick={() => setAction('resolve-appeal')}>
        Resolver recurso
      </Button>,
    );
  if (internal && canManage && c.status === 'DECIDED' && communicated)
    add(
      'close',
      <Button
        intent="secondary"
        loading={close.isPending}
        onClick={() =>
          close.mutate(undefined, {
            onSuccess: done('Processo encerrado'),
            onError: fail,
          })
        }
      >
        Encerrar processo
      </Button>,
    );

  if (isParty) {
    if (
      (c.status === 'CHARGE_ISSUED' || c.status === 'DEFENSE') &&
      c.charge &&
      !c.charge.acknowledgedAt
    )
      add(
        'ack',
        <Button
          loading={ack.isPending}
          onClick={() =>
            ack.mutate(undefined, {
              onSuccess: done('Receção confirmada'),
              onError: fail,
            })
          }
        >
          Confirmar receção da nota de culpa
        </Button>,
      );
    if (c.status === 'DEFENSE' && !c.response) {
      add(
        'response',
        <Button onClick={() => setAction('response')}>
          Apresentar defesa
        </Button>,
      );
      add(
        'evidence',
        <Button intent="secondary" onClick={() => setAction('evidence')}>
          Juntar prova
        </Button>,
      );
    }
    if (c.status === 'DECIDED' && communicated && !c.appeal)
      add(
        'appeal',
        <Button onClick={() => setAction('appeal')}>Apresentar recurso</Button>,
      );
  }

  if (internal && canManage && !finished && c.status !== 'OPEN') {
    if (c.status !== 'DECIDED' && c.status !== 'APPEAL')
      add(
        'archive',
        <Button intent="ghost" onClick={() => setAction('archive')}>
          Arquivar
        </Button>,
      );
  }
  if (internal && canManage && c.status !== 'VOIDED')
    add(
      'void',
      <Button intent="ghost" onClick={() => setAction('void')}>
        Anular processo
      </Button>,
    );

  const shut = () => setAction(null);

  return (
    <>
      {buttons.length > 0 && (
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          {buttons}
        </div>
      )}
      {action === 'charge' && <ChargeModal id={c.id} onClose={shut} />}
      {action === 'deliver' && <DeliverModal id={c.id} onClose={shut} />}
      {action === 'response' && <ResponseModal id={c.id} onClose={shut} />}
      {action === 'evidence' && <EvidenceModal id={c.id} onClose={shut} />}
      {action === 'report' && <ReportModal id={c.id} onClose={shut} />}
      {action === 'decide' && (
        <DecideModal
          id={c.id}
          proposedOutcome={c.report?.proposedOutcome}
          proposedSanctionTypeId={c.report?.proposedSanctionTypeId ?? undefined}
          onClose={shut}
        />
      )}
      {action === 'appeal' && <AppealModal id={c.id} onClose={shut} />}
      {action === 'resolve-appeal' && (
        <ResolveAppealModal id={c.id} onClose={shut} />
      )}
      {action === 'archive' && (
        <ReasonModal kind="archive" id={c.id} onClose={shut} />
      )}
      {action === 'void' && (
        <ReasonModal kind="void" id={c.id} onClose={shut} />
      )}
    </>
  );
}

/** Modal de texto simples reutilizado pelas ações que só pedem um texto. */
function useMutateAndClose(onClose: () => void, success: string) {
  const notify = useToast();
  const [error, setError] = useState('');
  const options = {
    onSuccess: () => {
      notify({ title: success, intent: 'success' as const });
      onClose();
    },
    onError: (e: Error) => setError(e.message || 'Não foi possível guardar.'),
  };
  return { error, setError, options };
}

function ChargeModal({ id, onClose }: { id: string; onClose: () => void }) {
  const issue = useIssueLrCharge(id);
  const { error, setError, options } = useMutateAndClose(
    onClose,
    'Nota de culpa emitida',
  );
  const [facts, setFacts] = useState('');
  const [rules, setRules] = useState('');
  const submit = () => {
    setError('');
    if (facts.trim().length < 10)
      return setError('Descreva os factos (mínimo 10 caracteres).');
    if (rules.trim().length < 3) return setError('Indique as normas violadas.');
    issue.mutate(
      { factsText: facts.trim(), violatedRules: rules.trim() },
      options,
    );
  };
  return (
    <FormModal
      title="Emitir nota de culpa"
      description="Depois de emitida, é preciso registar a entrega ao colaborador: é a entrega que faz começar o prazo de defesa."
      onClose={onClose}
      onSubmit={submit}
      pending={issue.isPending}
      error={error}
      submitLabel="Emitir"
      wide
    >
      <FormField label="Factos imputados" htmlFor="ch-facts">
        <Textarea
          id="ch-facts"
          rows={5}
          value={facts}
          onChange={(e) => setFacts(e.target.value)}
        />
      </FormField>
      <FormField label="Normas violadas" htmlFor="ch-rules">
        <Textarea
          id="ch-rules"
          rows={3}
          value={rules}
          onChange={(e) => setRules(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

function DeliverModal({ id, onClose }: { id: string; onClose: () => void }) {
  const deliver = useDeliverLrCharge(id);
  const { error, setError, options } = useMutateAndClose(
    onClose,
    'Entrega registada',
  );
  const [method, setMethod] = useState<LrChargeDeliveryMethod>('IN_PERSON');
  const [when, setWhen] = useState('');
  const [proof, setProof] = useState('');
  const submit = () => {
    setError('');
    deliver.mutate(
      {
        method,
        deliveredAt: when ? new Date(when).toISOString() : undefined,
        receiptProof: proof.trim() || undefined,
      },
      options,
    );
  };
  return (
    <FormModal
      title="Registar entrega da nota de culpa"
      description="Começa o prazo de defesa do colaborador. Se não indicar a data, usa-se agora."
      onClose={onClose}
      onSubmit={submit}
      pending={deliver.isPending}
      error={error}
      submitLabel="Registar"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Forma de entrega" htmlFor="dl-method">
          <NativeSelect
            id="dl-method"
            className="w-full"
            value={method}
            onChange={(e) =>
              setMethod(e.target.value as LrChargeDeliveryMethod)
            }
          >
            {Object.entries(CHARGE_DELIVERY).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Entregue em (opcional)" htmlFor="dl-when">
          <Input
            id="dl-when"
            type="datetime-local"
            value={when}
            onChange={(e) => setWhen(e.target.value)}
          />
        </FormField>
      </div>
      <FormField label="Comprovativo de receção (opcional)" htmlFor="dl-proof">
        <Input
          id="dl-proof"
          value={proof}
          onChange={(e) => setProof(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

function ResponseModal({ id, onClose }: { id: string; onClose: () => void }) {
  const respond = useSubmitLrResponse(id);
  const { error, setError, options } = useMutateAndClose(
    onClose,
    'Defesa apresentada',
  );
  const [text, setText] = useState('');
  const [requested, setRequested] = useState('');
  const submit = () => {
    setError('');
    if (text.trim().length < 3) return setError('Escreva a sua defesa.');
    respond.mutate(
      { text: text.trim(), requestedEvidence: requested.trim() || undefined },
      options,
    );
  };
  return (
    <FormModal
      title="Apresentar defesa"
      description="Só pode apresentar a defesa uma vez. Pode juntar provas antes de a submeter."
      onClose={onClose}
      onSubmit={submit}
      pending={respond.isPending}
      error={error}
      submitLabel="Apresentar"
      wide
    >
      <FormField label="Defesa" htmlFor="rs-text">
        <Textarea
          id="rs-text"
          rows={7}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </FormField>
      <FormField label="Provas que pede (opcional)" htmlFor="rs-req">
        <Textarea
          id="rs-req"
          rows={3}
          value={requested}
          onChange={(e) => setRequested(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

function SanctionFields({
  outcome,
  sanctionId,
  setSanctionId,
}: {
  outcome: LrDecisionOutcome;
  sanctionId: string;
  setSanctionId: (v: string) => void;
}) {
  const sanctions = useLrSanctions();
  if (outcome !== 'SANCTION') return null;
  return (
    <FormField label="Sanção" htmlFor="sc-sanction">
      <NativeSelect
        id="sc-sanction"
        className="w-full"
        value={sanctionId}
        onChange={(e) => setSanctionId(e.target.value)}
      >
        <option value="">Selecione…</option>
        {(sanctions.data ?? [])
          .filter((s) => s.isActive)
          .map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
      </NativeSelect>
    </FormField>
  );
}

function ReportModal({ id, onClose }: { id: string; onClose: () => void }) {
  const report = useLrFinalReport(id);
  const { error, setError, options } = useMutateAndClose(
    onClose,
    'Relatório final submetido',
  );
  const [findings, setFindings] = useState('');
  const [outcome, setOutcome] = useState<LrDecisionOutcome>('SANCTION');
  const [sanctionId, setSanctionId] = useState('');
  const submit = () => {
    setError('');
    if (findings.trim().length < 10)
      return setError('Descreva as conclusões (mínimo 10 caracteres).');
    if (outcome === 'SANCTION' && !sanctionId)
      return setError('Indique a sanção proposta.');
    report.mutate(
      {
        findings: findings.trim(),
        proposedOutcome: outcome,
        proposedSanctionTypeId: outcome === 'SANCTION' ? sanctionId : undefined,
      },
      options,
    );
  };
  return (
    <FormModal
      title="Relatório final do instrutor"
      description="Passa o processo ao decisor. A proposta não vincula a decisão."
      onClose={onClose}
      onSubmit={submit}
      pending={report.isPending}
      error={error}
      submitLabel="Submeter"
      wide
    >
      <FormField label="Conclusões da instrução" htmlFor="rp-findings">
        <Textarea
          id="rp-findings"
          rows={6}
          value={findings}
          onChange={(e) => setFindings(e.target.value)}
        />
      </FormField>
      <FormField label="Proposta" htmlFor="rp-outcome">
        <NativeSelect
          id="rp-outcome"
          className="w-full"
          value={outcome}
          onChange={(e) => setOutcome(e.target.value as LrDecisionOutcome)}
        >
          {Object.entries(DECISION_OUTCOME).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <SanctionFields
        outcome={outcome}
        sanctionId={sanctionId}
        setSanctionId={setSanctionId}
      />
    </FormModal>
  );
}

function DecideModal({
  id,
  proposedOutcome,
  proposedSanctionTypeId,
  onClose,
}: {
  id: string;
  proposedOutcome?: LrDecisionOutcome;
  proposedSanctionTypeId?: string;
  onClose: () => void;
}) {
  const decide = useDecideLrDisciplinary(id);
  const { error, setError, options } = useMutateAndClose(
    onClose,
    'Decisão registada',
  );
  const [outcome, setOutcome] = useState<LrDecisionOutcome>(
    proposedOutcome ?? 'SANCTION',
  );
  const [sanctionId, setSanctionId] = useState(proposedSanctionTypeId ?? '');
  const [days, setDays] = useState('');
  const [justification, setJustification] = useState('');
  const submit = () => {
    setError('');
    if (outcome === 'SANCTION' && !sanctionId)
      return setError('Indique a sanção aplicável.');
    if (justification.trim().length < 10)
      return setError('Fundamente a decisão (mínimo 10 caracteres).');
    decide.mutate(
      {
        outcome,
        sanctionTypeId: outcome === 'SANCTION' ? sanctionId : undefined,
        durationDays: outcome === 'SANCTION' && days ? Number(days) : undefined,
        justification: justification.trim(),
      },
      options,
    );
  };
  return (
    <FormModal
      title="Decisão"
      description="Decisão humana e fundamentada. Uma sanção gera apenas propostas para Payroll/Assiduidade, que exigem confirmação."
      onClose={onClose}
      onSubmit={submit}
      pending={decide.isPending}
      error={error}
      submitLabel="Decidir"
      wide
    >
      <FormField label="Decisão" htmlFor="dc-outcome">
        <NativeSelect
          id="dc-outcome"
          className="w-full"
          value={outcome}
          onChange={(e) => setOutcome(e.target.value as LrDecisionOutcome)}
        >
          {Object.entries(DECISION_OUTCOME).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <SanctionFields
        outcome={outcome}
        sanctionId={sanctionId}
        setSanctionId={setSanctionId}
      />
      {outcome === 'SANCTION' && (
        <FormField label="Duração em dias (suspensões)" htmlFor="dc-days">
          <Input
            id="dc-days"
            type="number"
            min={1}
            value={days}
            onChange={(e) => setDays(e.target.value)}
          />
        </FormField>
      )}
      <FormField label="Fundamentação" htmlFor="dc-just">
        <Textarea
          id="dc-just"
          rows={6}
          value={justification}
          onChange={(e) => setJustification(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

function AppealModal({ id, onClose }: { id: string; onClose: () => void }) {
  const appeal = useFileLrAppeal(id);
  const { error, setError, options } = useMutateAndClose(
    onClose,
    'Recurso apresentado',
  );
  const [grounds, setGrounds] = useState('');
  const submit = () => {
    setError('');
    if (grounds.trim().length < 10)
      return setError('Indique os fundamentos (mínimo 10 caracteres).');
    appeal.mutate({ grounds: grounds.trim() }, options);
  };
  return (
    <FormModal
      title="Apresentar recurso"
      description="Só é possível dentro do prazo de recurso."
      onClose={onClose}
      onSubmit={submit}
      pending={appeal.isPending}
      error={error}
      submitLabel="Apresentar"
    >
      <FormField label="Fundamentos" htmlFor="ap-grounds">
        <Textarea
          id="ap-grounds"
          rows={6}
          value={grounds}
          onChange={(e) => setGrounds(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

function ResolveAppealModal({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const resolve = useResolveLrAppeal(id);
  const { error, setError, options } = useMutateAndClose(
    onClose,
    'Recurso resolvido',
  );
  const [status, setStatus] = useState<ResolveAppealBody['status']>('UPHELD');
  const [resolution, setResolution] = useState('');
  const submit = () => {
    setError('');
    if (resolution.trim().length < 10)
      return setError('Fundamente a resolução (mínimo 10 caracteres).');
    resolve.mutate({ status, resolution: resolution.trim() }, options);
  };
  return (
    <FormModal
      title="Resolver recurso"
      description="Resolver o recurso encerra o processo."
      onClose={onClose}
      onSubmit={submit}
      pending={resolve.isPending}
      error={error}
    >
      <FormField label="Resultado" htmlFor="ra-status">
        <NativeSelect
          id="ra-status"
          className="w-full"
          value={status}
          onChange={(e) =>
            setStatus(e.target.value as ResolveAppealBody['status'])
          }
        >
          {(['UPHELD', 'REVERSED', 'WITHDRAWN'] as const).map((s) => (
            <option key={s} value={s}>
              {APPEAL_STATUS[s]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Fundamentação" htmlFor="ra-res">
        <Textarea
          id="ra-res"
          rows={5}
          value={resolution}
          onChange={(e) => setResolution(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

function ReasonModal({
  kind,
  id,
  onClose,
}: {
  kind: 'archive' | 'void';
  id: string;
  onClose: () => void;
}) {
  const archive = useArchiveLrDisciplinary(id);
  const voidOne = useVoidLrDisciplinary(id);
  const isArchive = kind === 'archive';
  const { error, setError, options } = useMutateAndClose(
    onClose,
    isArchive ? 'Processo arquivado' : 'Processo anulado',
  );
  const [reason, setReason] = useState('');
  const submit = () => {
    setError('');
    if (reason.trim().length < 10)
      return setError('Indique o motivo (mínimo 10 caracteres).');
    (isArchive ? archive : voidOne).mutate({ reason: reason.trim() }, options);
  };
  return (
    <FormModal
      title={isArchive ? 'Arquivar processo' : 'Anular processo'}
      description="O registo não é apagado: fica no histórico, com o motivo."
      onClose={onClose}
      onSubmit={submit}
      pending={archive.isPending || voidOne.isPending}
      error={error}
    >
      <FormField label="Motivo" htmlFor="rs-reason">
        <Textarea
          id="rs-reason"
          rows={4}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}
