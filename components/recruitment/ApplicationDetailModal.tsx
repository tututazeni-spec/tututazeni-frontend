// components/recruitment/ApplicationDetailModal.tsx
// Detalhe da candidatura: candidato, pontuação, histórico de etapas, notas e ações.
// Decisões (mover, reprovar, pontuar…) são do RH/ADMIN; gestores com acesso só adicionam
// notas. A triagem por IA, quando existir, é apenas apoio e nunca decide.

'use client';

import { useState } from 'react';
import { AlertCircle, AlertTriangle } from 'lucide-react';
import {
  useApplication,
  useApplicationAction,
  useApplicationBoard,
} from '@/hooks/useRecruitment';
import type { ApplicationAction } from '@/hooks/useRecruitment';
import { useCurrentRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { formatDate } from '@/lib/format';
import { resolveBadge } from '@/lib/statusBadge';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import { ApplicationTestsSection } from './ApplicationTestsSection';
import { ReferencesSection } from './ReferencesSection';
import { OfferFormModal } from './OfferFormModal';
import { useConfirm } from '@/providers/ConfirmProvider';
import { ScheduleInterviewModal } from './ScheduleInterviewModal';
import { ScreeningSection } from './ScreeningSection';
import {
  CARD,
  FICHA_CLASS,
  Field,
  Group,
  Panel,
  Stat,
  TextBlock,
  fichaStyle,
} from './ficha';
import { APPLICATION_STATUS, RECRUITMENT_ADMIN_ROLES } from './constants';
import type { ApplicationDetail } from './types';

export interface ApplicationDetailModalProps {
  id: string;
  onClose: () => void;
}

function Body({ a, onClose }: { a: ApplicationDetail; onClose: () => void }) {
  const notify = useToast();
  const role = useCurrentRole();
  const isAdmin = !!role && RECRUITMENT_ADMIN_ROLES.includes(role);
  const act = useApplicationAction(a.id);
  // Etapas da vaga (seletor de mover e nomes no histórico).
  const stages = useApplicationBoard(a.vacancyId ?? '').data?.stages ?? [];
  const [error, setError] = useState('');
  const [stageId, setStageId] = useState('');
  const [score, setScore] = useState(
    a.score ? String(Math.round(Number(a.score))) : '',
  );
  const [note, setNote] = useState('');
  const [notePrivate, setNotePrivate] = useState(true);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [notify_, setNotify] = useState(true);
  const [scheduling, setScheduling] = useState(false);
  const [offering, setOffering] = useState(false);

  const st = resolveBadge(APPLICATION_STATUS, a.status);
  const stageName = (id: string | null) =>
    stages.find((s) => s.id === id)?.name ?? (id ? 'Etapa removida' : '—');

  const run = (v: ApplicationAction, success: string, after?: () => void) => {
    setError('');
    act.mutate(v, {
      onSuccess: () => {
        notify({ title: success, intent: 'success' });
        after?.();
      },
      onError: (e) =>
        setError(e.message || 'Não foi possível concluir a ação.'),
    });
  };

  // Pergunta "Sim ou Não" antes de mudar o rumo da candidatura.
  const confirm = useConfirm();
  const ask = async (title: string, onYes: () => void, destructive = false) => {
    const yes = await confirm({
      title,
      message: a.candidate.fullName,
      confirmLabel: 'Sim',
      cancelLabel: 'Não',
      destructive,
    });
    if (yes) onYes();
  };

  // Fora do processo (banco de talentos, reprovada, desistência): pode voltar a uma etapa.
  const closed = ['REJECTED', 'WITHDRAWN', 'TALENT_POOL'].includes(a.status);

  // O backend só move candidaturas em curso: se estiver fora, reativa primeiro.
  const moveToStage = async () => {
    setError('');
    try {
      if (closed) await act.mutateAsync({ action: 'reactivate' });
      if (stageId !== a.stageId) {
        await act.mutateAsync({ action: 'move', stageId });
      }
      notify({ title: 'Candidatura movida', intent: 'success' });
      setStageId('');
    } catch (e) {
      setError(
        e instanceof Error && e.message
          ? e.message
          : 'Não foi possível concluir a ação.',
      );
    }
  };

  return (
    <>
      {offering && (
        <OfferFormModal
          applicationId={a.id}
          onClose={() => setOffering(false)}
        />
      )}
      {scheduling && (
        <ScheduleInterviewModal
          applicationId={a.id}
          onClose={() => setScheduling(false)}
        />
      )}

      <header className="px-5 pb-6 pt-14 md:px-8 md:pt-9">
        <div className="flex flex-wrap items-center gap-2 md:pr-10">
          {a.vacancy && (
            <span className="rounded-pill border border-[#0F1F3D]/20 bg-white/70 px-2.5 py-0.5 font-body text-xs font-semibold tracking-wide text-[#0F1F3D]">
              {a.vacancy.code}
            </span>
          )}
          <span
            className={`rounded-full px-3 py-0.5 font-body text-xs font-medium ${st.cls}`}
          >
            {st.label}
          </span>
          {a.stalled && (
            <span className="inline-flex items-center gap-1 rounded-pill bg-warning px-2.5 py-0.5 text-xs font-semibold text-white">
              <AlertTriangle size={12} aria-hidden /> Parada além do SLA
            </span>
          )}
          {a.knockoutPassed === false && (
            <span className="rounded-pill bg-danger px-2.5 py-0.5 text-xs font-semibold text-white">
              Falhou pergunta eliminatória
            </span>
          )}
        </div>
        <h2 className="mt-3 break-words font-display text-[28px] font-extrabold leading-tight text-[#0F1F3D] md:pr-10 md:text-[34px]">
          {a.candidate.fullName}
        </h2>
        {a.vacancy && (
          <p className="mt-2 max-w-3xl font-body text-[15px] leading-relaxed text-[#374151]">
            {a.vacancy.title}
          </p>
        )}
        <dl className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Etapa atual" value={a.stage?.name ?? '—'} small />
          <Stat
            label="Pontuação"
            value={a.score ? Math.round(Number(a.score)) : '—'}
          />
          <Stat
            label="Candidatou-se em"
            value={formatDate(a.appliedAt)}
            small
          />
          <Stat label="Notas" value={a.notes.length} />
        </dl>
      </header>

      <div className="space-y-7 border-t border-[#0F1F3D]/10 px-5 py-6 md:px-8">
        <Group title="Identificação">
          <Panel>
            <Field label="Candidato" value={a.candidate.fullName} />
            <Field label="E-mail" value={a.candidate.email} />
            <Field label="Estado" value={st.label} />
          </Panel>
          {a.rejectionReason && (
            <TextBlock
              title="Motivo da reprovação"
              text={`${a.rejectionReason}${a.rejectionNote ? ` — ${a.rejectionNote}` : ''}`}
            />
          )}
        </Group>

        <Group title="Avaliação">
          <div className="empty:hidden [&>section]:border-[#0F1F3D]/10 [&>section]:bg-white/60 [&>section]:p-4">
            <ScreeningSection
              applicationId={a.id}
              screening={a.screening}
              hasVacancy={Boolean(a.vacancyId)}
              canManage={isAdmin}
            />
          </div>
          <div className={`${CARD} empty:hidden`}>
            <ApplicationTestsSection applicationId={a.id} canManage={isAdmin} />
          </div>
          {isAdmin && (
            <div className={`${CARD} empty:hidden`}>
              <ReferencesSection applicationId={a.id} />
            </div>
          )}
        </Group>

        <Group title="Histórico">
          <ol className={`${CARD} !space-y-1.5`}>
            {a.history.map((h) => (
              <li key={h.id} className="font-body text-sm text-ink">
                <span className="text-xs text-ink-muted">
                  {formatDate(h.createdAt)} ·{' '}
                </span>
                {h.toStageId
                  ? `→ ${stageName(h.toStageId)}`
                  : (h.reason ?? 'Atualização')}
                {h.toStageId && h.reason ? ` (${h.reason})` : ''}
              </li>
            ))}
          </ol>
        </Group>

        <Group title="Notas">
          <div className={CARD}>
            {a.notes.length === 0 ? (
              <p className="mt-1 font-body text-sm text-ink-muted">
                Sem notas.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {a.notes.map((n) => (
                  <li
                    key={n.id}
                    className="rounded-card border border-[#0F1F3D]/10 bg-white/70 p-3"
                  >
                    <p className="whitespace-pre-wrap font-body text-sm text-ink">
                      {n.body}
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      {formatDate(n.createdAt)} ·{' '}
                      {n.isPrivate ? 'privada' : 'visível à equipa'}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 space-y-2">
              <Textarea
                variant="underline"
                aria-label="Nova nota"
                rows={2}
                className="w-full"
                maxLength={5000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Escreva uma nota sobre este candidato…"
              />
              <div className="flex items-center justify-between gap-3">
                <label className="flex items-center gap-2 font-body text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={notePrivate}
                    onChange={(e) => setNotePrivate(e.target.checked)}
                  />
                  Nota privada
                </label>
                <Button
                  size="sm"
                  intent="secondary"
                  type="button"
                  disabled={act.isPending || !note.trim()}
                  onClick={() =>
                    run(
                      {
                        action: 'notes',
                        body: note.trim(),
                        isPrivate: notePrivate,
                      },
                      'Nota adicionada',
                      () => setNote(''),
                    )
                  }
                >
                  Adicionar nota
                </Button>
              </div>
            </div>
          </div>
        </Group>

        {isAdmin && (a.status === 'ACTIVE' || closed) && (
          <Group title="Decisão">
            {closed && (
              <p className="font-body text-sm text-[#0F1F3D]/70">
                Ao mover para uma etapa, a candidatura volta a ficar em curso.
              </p>
            )}
            <div className="grid gap-4 rounded-card border border-[#0F1F3D]/10 bg-white/60 p-4 sm:grid-cols-2">
              <FormField label="Mover para etapa" htmlFor="ap-stage">
                <div className="flex gap-2">
                  <NativeSelect
                    variant="underline"
                    id="ap-stage"
                    className="min-w-0 flex-1"
                    value={stageId}
                    onChange={(e) => setStageId(e.target.value)}
                  >
                    <option value="">— Escolher —</option>
                    {stages
                      .filter(
                        (s) =>
                          s.kind !== 'HIRED' && (closed || s.id !== a.stageId),
                      )
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                  </NativeSelect>
                  <Button
                    intent="secondary"
                    type="button"
                    disabled={act.isPending || !stageId}
                    onClick={() => void moveToStage()}
                  >
                    Mover
                  </Button>
                </div>
              </FormField>
              <FormField label="Pontuação (0–100)" htmlFor="ap-score">
                <div className="flex gap-2">
                  <Input
                    variant="underline"
                    id="ap-score"
                    type="number"
                    min={0}
                    max={100}
                    value={score}
                    onChange={(e) => setScore(e.target.value)}
                  />
                  <Button
                    intent="secondary"
                    type="button"
                    disabled={act.isPending || score.trim() === ''}
                    onClick={() => {
                      const n = Number(score);
                      if (!Number.isInteger(n) || n < 0 || n > 100) {
                        return setError(
                          'A pontuação deve ser um inteiro entre 0 e 100.',
                        );
                      }
                      run({ action: 'score', score: n }, 'Pontuação guardada');
                    }}
                  >
                    Guardar
                  </Button>
                </div>
              </FormField>
            </div>
          </Group>
        )}
      </div>

      <footer className="sticky bottom-0 z-10 space-y-2 border-t border-[#0F1F3D]/10 bg-white/85 px-5 py-3 backdrop-blur md:px-8">
        {isAdmin && a.status === 'ACTIVE' && rejecting && (
          <div className="space-y-2">
            <label
              htmlFor="ap-reason"
              className="font-body text-sm font-semibold text-ink"
            >
              Motivo da reprovação *
            </label>
            <Textarea
              variant="underline"
              id="ap-reason"
              rows={2}
              className="w-full"
              maxLength={300}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <label className="flex items-center gap-2 font-body text-sm text-ink">
              <input
                type="checkbox"
                checked={notify_}
                onChange={(e) => setNotify(e.target.checked)}
              />
              Enviar e-mail ao candidato
            </label>
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink"
          >
            <AlertCircle size={16} strokeWidth={1.75} />
            {error}
          </div>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button size="sm" intent="ghost" type="button" onClick={onClose}>
            Fechar
          </Button>
          {isAdmin && (
            <>
              {a.status === 'ACTIVE' && (
                <>
                  <Button
                    size="sm"
                    intent="secondary"
                    type="button"
                    onClick={() => setOffering(true)}
                  >
                    Criar proposta
                  </Button>
                  <Button
                    size="sm"
                    intent="ghost"
                    type="button"
                    disabled={act.isPending}
                    onClick={() =>
                      void ask('Mover para o banco de talentos?', () =>
                        run(
                          { action: 'talent-pool' },
                          'Movida para o banco de talentos',
                        ),
                      )
                    }
                  >
                    Banco de talentos
                  </Button>
                  <Button
                    size="sm"
                    intent="ghost"
                    type="button"
                    disabled={act.isPending}
                    onClick={() =>
                      void ask(
                        'Registar a desistência?',
                        () =>
                          run({ action: 'withdraw' }, 'Desistência registada'),
                        true,
                      )
                    }
                  >
                    Desistiu
                  </Button>
                  {!rejecting ? (
                    <Button
                      size="sm"
                      intent="ghostDanger"
                      type="button"
                      onClick={() => setRejecting(true)}
                    >
                      Reprovar
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      intent="danger"
                      type="button"
                      disabled={act.isPending}
                      onClick={() => {
                        if (!reason.trim())
                          return setError('Indique o motivo da reprovação.');
                        void ask(
                          'Reprovar a candidatura?',
                          () =>
                            run(
                              {
                                action: 'reject',
                                reason: reason.trim(),
                                notifyCandidate: notify_,
                              },
                              'Candidatura reprovada',
                              () => setRejecting(false),
                            ),
                          true,
                        );
                      }}
                    >
                      Confirmar reprovação
                    </Button>
                  )}
                  <Button
                    size="sm"
                    type="button"
                    onClick={() =>
                      void ask('Agendar uma entrevista?', () =>
                        setScheduling(true),
                      )
                    }
                  >
                    Agendar entrevista
                  </Button>
                </>
              )}
              {(a.status === 'REJECTED' ||
                a.status === 'WITHDRAWN' ||
                a.status === 'TALENT_POOL') && (
                <Button
                  size="sm"
                  type="button"
                  disabled={act.isPending}
                  onClick={() =>
                    run({ action: 'reactivate' }, 'Candidatura reativada')
                  }
                >
                  Reativar
                </Button>
              )}
            </>
          )}
        </div>
      </footer>
    </>
  );
}

export function ApplicationDetailModal({
  id,
  onClose,
}: ApplicationDetailModalProps) {
  const query = useApplication(id);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={query.data ? query.data.candidate.fullName : 'Candidatura'}
        hideHeading
        navyClose
        className={FICHA_CLASS}
        style={fichaStyle()}
      >
        <QueryBoundary
          query={query}
          errorTitle="Não foi possível carregar a candidatura"
        >
          {(a) => <Body a={a} onClose={onClose} />}
        </QueryBoundary>
      </ModalContent>
    </Modal>
  );
}
