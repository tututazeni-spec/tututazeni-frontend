// components/labour-relations/DisciplinaryDetailModal.tsx
// Detalhe de um processo disciplinar (11.2). Mostra só o que o backend devolve para o perfil
// do utilizador no caso: interno, colaborador visado ou requerente.
// Abrange todo o fluxo: abertura, análise preliminar, nomeações, instrução, nota de culpa, defesa,
// decisão, recurso, propostas para Payroll/Assiduidade, documentos, prazos e reincidência.
'use client';

import { useState } from 'react';
import { FormModal, StatusPill } from '@/components/compliance/shared';
import { DepartmentUserPicker } from '@/components/departments/DepartmentUserPicker';
import type { DirectoryUser } from '@/components/departments/departmentFormData';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  useAssignLrDecisionMaker,
  useAssignLrInstructor,
  useLrDisciplinaryCase,
  useLrDisciplinaryRecidivism,
  useLrDisciplinaryTimeline,
  useLrInfractions,
  usePreliminaryLrDisciplinary,
  useStartLrAnalysis,
} from '@/hooks/useLabourRelations';
import { formatDate, formatDateTime } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import {
  DISCIPLINARY_ORIGIN,
  DISCIPLINARY_STATUS,
  SEVERITY,
} from './constants';
import { DisciplinaryActions } from './DisciplinaryActions';
import { DisciplinaryDeadlines } from './DisciplinaryDeadlines';
import { DisciplinaryDocuments } from './DisciplinaryDocuments';
import { DisciplinaryInstruction } from './DisciplinaryInstruction';
import { Muted, Section, Text } from './DisciplinaryParts';
import { DisciplinaryProposals } from './DisciplinaryProposals';
import { DisciplinaryStages } from './DisciplinaryStages';
import type {
  LrDisciplinaryDetail,
  LrDisciplinaryStatus,
  LrPreliminaryOutcome,
  LrSeverity,
} from './types';

/** Estados em que o processo já terminou: sem ações de instrução. */
const FINISHED: readonly LrDisciplinaryStatus[] = [
  'CLOSED',
  'ARCHIVED',
  'VOIDED',
];

export function DisciplinaryDetailModal({
  id,
  canManage,
  onClose,
}: {
  id: string;
  canManage: boolean;
  onClose: () => void;
}) {
  const query = useLrDisciplinaryCase(id);
  return (
    <FormModal
      title="Processo disciplinar"
      onClose={onClose}
      onSubmit={onClose}
      readOnly
      wide
    >
      <QueryBoundary
        query={query}
        errorTitle="Não foi possível abrir o processo"
      >
        {(c) => <Body c={c} canManage={canManage} />}
      </QueryBoundary>
    </FormModal>
  );
}

function Body({
  c,
  canManage,
}: {
  c: LrDisciplinaryDetail;
  canManage: boolean;
}) {
  const [action, setAction] = useState<'preliminary' | null>(null);
  const notify = useToast();
  const start = useStartLrAnalysis(c.id);

  // A vista interna é a única que recebe as diligências; o colaborador e o requerente não.
  const internal = c.diligences !== undefined && c.suspensions !== undefined;
  const finished = FINISHED.includes(c.status);
  // Instrução só faz sentido depois de aberta; em OPEN/PRELIMINARY ainda não há nada a registar.
  const instructing =
    internal && c.status !== 'OPEN' && c.status !== 'PRELIMINARY';
  const canWrite = instructing && !finished;
  // O requerente (vista de observador) não tem acesso ao histórico: nem se pede ao backend.
  const canSeeTimeline = internal || 'charge' in c;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-heading text-sm font-semibold text-ink">
          {c.reference}
        </span>
        <StatusPill map={DISCIPLINARY_STATUS} value={c.status} />
        <Badge>{SEVERITY[c.severity]}</Badge>
        <span className="font-body text-sm text-ink-muted">
          {c.employeeName ?? 'Colaborador'}
        </span>
      </div>
      <p className="font-body text-xs text-ink-muted">
        {DISCIPLINARY_ORIGIN[c.origin]} · pedido registado em{' '}
        {formatDate(c.createdAt)}
        {c.knowledgeAt
          ? ` · conhecimento dos factos em ${formatDate(c.knowledgeAt)}`
          : ''}
        {c.prescriptionDate
          ? ` · prescreve em ${formatDate(c.prescriptionDate)}`
          : ''}
      </p>

      {c.factsSummary && (
        <Section title="Factos">
          <Text>{c.factsSummary}</Text>
        </Section>
      )}

      {c.preliminaryNotes && (
        <Section title="Análise preliminar">
          <Text>
            {c.preliminaryOutcome === 'ARCHIVE'
              ? 'Arquivar — '
              : 'Abrir instrução — '}
            {c.preliminaryNotes}
          </Text>
        </Section>
      )}
      {c.archiveReason && (
        <Section title="Motivo do arquivamento">
          <Text>{c.archiveReason}</Text>
        </Section>
      )}
      {c.voidReason && (
        <Section title="Motivo da anulação">
          <Text>{c.voidReason}</Text>
        </Section>
      )}

      {internal && !finished && c.status !== 'OPEN' && (
        <Assignments c={c} canManage={canManage} />
      )}

      {instructing && (
        <DisciplinaryInstruction
          c={c}
          canWrite={canWrite}
          canManage={canManage}
        />
      )}

      <DisciplinaryStages c={c} />

      {internal && c.decision?.outcome === 'SANCTION' && (
        <DisciplinaryProposals id={c.id} canManage={canManage} />
      )}

      {(internal || c.charge) && c.status !== 'OPEN' && (
        <DisciplinaryDocuments c={c} canGenerate={internal && canManage} />
      )}

      {c.status !== 'OPEN' && (
        <DisciplinaryDeadlines id={c.id} canManage={canManage && !finished} />
      )}

      {internal && canManage && <Recidivism id={c.id} />}

      {canSeeTimeline && <Timeline id={c.id} />}

      {canManage && (c.status === 'OPEN' || c.status === 'PRELIMINARY') && (
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          {c.status === 'OPEN' && (
            <Button
              loading={start.isPending}
              onClick={() =>
                start.mutate(undefined, {
                  onSuccess: () =>
                    notify({
                      title: 'Pedido tomado',
                      description: 'A análise preliminar ficou a seu cargo.',
                      intent: 'success',
                    }),
                  onError: (e) =>
                    notify({ title: e.message, intent: 'danger' }),
                })
              }
            >
              Tomar e iniciar análise
            </Button>
          )}
          {c.status === 'PRELIMINARY' && (
            <Button onClick={() => setAction('preliminary')}>
              Decidir análise preliminar
            </Button>
          )}
        </div>
      )}
      <DisciplinaryActions c={c} canManage={canManage} internal={internal} />
      {action === 'preliminary' && (
        <PreliminaryModal c={c} onClose={() => setAction(null)} />
      )}
    </div>
  );
}

function Assignments({
  c,
  canManage,
}: {
  c: LrDisciplinaryDetail;
  canManage: boolean;
}) {
  const [which, setWhich] = useState<'instructor' | 'decision-maker' | null>(
    null,
  );
  return (
    <Section title="Responsáveis">
      <ul className="space-y-1 font-body text-sm text-ink">
        <li className="flex items-center justify-between gap-2">
          <span>Instrutor: {c.instructorId ? 'nomeado' : 'por nomear'}</span>
          {canManage && (
            <Button intent="ghost" onClick={() => setWhich('instructor')}>
              {c.instructorId ? 'Substituir' : 'Nomear'}
            </Button>
          )}
        </li>
        <li className="flex items-center justify-between gap-2">
          <span>Decisor: {c.decisionMakerId ? 'nomeado' : 'por nomear'}</span>
          {canManage && (
            <Button intent="ghost" onClick={() => setWhich('decision-maker')}>
              {c.decisionMakerId ? 'Substituir' : 'Nomear'}
            </Button>
          )}
        </li>
      </ul>
      {which && (
        <AssignModal c={c} which={which} onClose={() => setWhich(null)} />
      )}
    </Section>
  );
}

function AssignModal({
  c,
  which,
  onClose,
}: {
  c: LrDisciplinaryDetail;
  which: 'instructor' | 'decision-maker';
  onClose: () => void;
}) {
  const notify = useToast();
  const instructor = useAssignLrInstructor(c.id);
  const decisionMaker = useAssignLrDecisionMaker(c.id);
  const [user, setUser] = useState<DirectoryUser | null>(null);
  const [error, setError] = useState('');
  const label = which === 'instructor' ? 'instrutor' : 'decisor';
  const submit = () => {
    setError('');
    if (!user) return setError(`Escolha o ${label}.`);
    const opts = {
      onSuccess: () => {
        notify({
          title: `Nomeação do ${label} registada`,
          intent: 'success' as const,
        });
        onClose();
      },
      onError: (e: Error) => setError(e.message || 'Não foi possível nomear.'),
    };
    const body = { userId: user.id };
    if (which === 'instructor') instructor.mutate(body, opts);
    else decisionMaker.mutate(body, opts);
  };
  return (
    <FormModal
      title={`Nomear ${label}`}
      description="A pessoa nomeada passa a ter acesso a este caso. O colaborador visado e quem pediu a abertura não podem ser nomeados."
      onClose={onClose}
      onSubmit={submit}
      pending={instructor.isPending || decisionMaker.isPending}
      error={error}
      submitLabel="Nomear"
    >
      <DepartmentUserPicker
        label={`Novo ${label}`}
        htmlFor="dis-assign"
        value={user}
        onChange={setUser}
      />
    </FormModal>
  );
}

function PreliminaryModal({
  c,
  onClose,
}: {
  c: LrDisciplinaryDetail;
  onClose: () => void;
}) {
  const notify = useToast();
  const decide = usePreliminaryLrDisciplinary(c.id);
  const infractions = useLrInfractions();
  const [outcome, setOutcome] = useState<LrPreliminaryOutcome>('INSTRUCT');
  const [infractionTypeId, setInfractionTypeId] = useState(
    c.infractionTypeId ?? '',
  );
  const [severity, setSeverity] = useState<LrSeverity>(c.severity);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const options = (infractions.data ?? []).filter((i) => i.isActive);
  const submit = () => {
    setError('');
    if (notes.trim().length < 10)
      return setError('Fundamente a decisão (mínimo 10 caracteres).');
    decide.mutate(
      {
        outcome,
        notes: notes.trim(),
        infractionTypeId: infractionTypeId || undefined,
        severity,
      },
      {
        onSuccess: () => {
          notify({
            title:
              outcome === 'INSTRUCT'
                ? 'Processo aberto para instrução'
                : 'Processo arquivado',
            intent: 'success',
          });
          onClose();
        },
        onError: (e) => setError(e.message || 'Não foi possível guardar.'),
      },
    );
  };
  return (
    <FormModal
      title="Análise preliminar"
      description="A decisão é humana, fundamentada e fica auditada."
      onClose={onClose}
      onSubmit={submit}
      pending={decide.isPending}
      error={error}
    >
      <FormField label="Decisão" htmlFor="pre-outcome">
        <NativeSelect
          id="pre-outcome"
          className="w-full"
          value={outcome}
          onChange={(e) => setOutcome(e.target.value as LrPreliminaryOutcome)}
        >
          <option value="INSTRUCT">Abrir processo (instrução)</option>
          <option value="ARCHIVE">Arquivar</option>
        </NativeSelect>
      </FormField>
      {outcome === 'INSTRUCT' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Tipo de infração" htmlFor="pre-infraction">
            <NativeSelect
              id="pre-infraction"
              className="w-full"
              value={infractionTypeId}
              onChange={(e) => setInfractionTypeId(e.target.value)}
            >
              <option value="">Sem alteração</option>
              {options.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Gravidade" htmlFor="pre-severity">
            <NativeSelect
              id="pre-severity"
              className="w-full"
              value={severity}
              onChange={(e) => setSeverity(e.target.value as LrSeverity)}
            >
              {Object.entries(SEVERITY).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        </div>
      )}
      <FormField label="Fundamentação" htmlFor="pre-notes">
        <Textarea
          id="pre-notes"
          rows={5}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

function Recidivism({ id }: { id: string }) {
  // O backend só responde a instrutor, decisor, jurídico e dono; para os restantes o erro é
  // esperado e a secção simplesmente não aparece.
  const q = useLrDisciplinaryRecidivism(id, true);
  if (q.isError || !q.data) return null;
  const r = q.data;
  return (
    <Section title="Reincidência">
      {!r.windowConfigured && (
        <Muted>
          A janela de relevância ainda não está configurada; todas as sanções
          anteriores são mostradas.
        </Muted>
      )}
      {r.previous.length === 0 ? (
        <Muted>Sem sanções anteriores deste colaborador.</Muted>
      ) : (
        <ul className="divide-y divide-line">
          {r.previous.map((p) => (
            <li
              key={p.reference}
              className="flex flex-wrap items-center justify-between gap-2 py-2 font-body text-sm text-ink"
            >
              <span>
                {p.reference} · {p.sanction?.name ?? 'Sanção'} ·{' '}
                {formatDate(p.decidedAt)}
              </span>
              <Badge>
                {p.withinRelevance === null
                  ? 'Relevância não configurada'
                  : p.withinRelevance
                    ? 'Dentro do prazo de relevância'
                    : 'Fora do prazo de relevância'}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function Timeline({ id }: { id: string }) {
  const q = useLrDisciplinaryTimeline(id);
  // Para o requerente o backend nega o histórico; nesse caso não se mostra a secção.
  if (q.isError) return null;
  return (
    <Section title="Linha do tempo">
      <QueryBoundary
        query={q}
        errorTitle="Não foi possível carregar a linha do tempo"
      >
        {(events) => (
          <ol className="space-y-1">
            {events.map((e, i) => (
              <li key={i} className="font-body text-sm text-ink">
                <span className="text-xs text-ink-muted">
                  {formatDateTime(e.at)}
                </span>{' '}
                · {e.label}
              </li>
            ))}
          </ol>
        )}
      </QueryBoundary>
    </Section>
  );
}
