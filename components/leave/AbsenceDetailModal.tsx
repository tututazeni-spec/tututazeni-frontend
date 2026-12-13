// components/leave/AbsenceDetailModal.tsx
// Detalhe de uma ocorrência de ausência (docs/Modulo_Leave.md §5): dados,
// estado de justificação, comprovativos, histórico de alterações e as acções
// permitidas ao perfil (`actions` vem do backend, que também as impõe):
// submeter justificação, validar/recusar, anexar comprovativo, corrigir com
// auditoria, encaminhar ao gestor, enviar ao RH e consultar o histórico do
// colaborador. Dados de saúde chegam ocultos a quem não é o titular nem o RH.

'use client';

import { useState } from 'react';
import { useApiMutation } from '@/hooks/useApiQuery';
import { useAbsenceDetail, useAbsenceHistory } from '@/hooks/useLeave';
import { apiClient } from '@/lib/apiClient';
import { formatDate, formatDateTime } from '@/lib/format';
import { queryKeys } from '@/lib/queryKeys';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import {
  DetailDivider,
  DetailHeader,
  DetailInfoRow,
  DetailSectionRow,
} from '@/components/ui/DetailCardParts';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { actionPillClass } from '@/components/ui/Pills';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Textarea } from '@/components/ui/Textarea';
import {
  ABSENCE_SOURCE_LABELS,
  ABSENCE_TYPE_LABELS,
  ATTENDANCE_STATUS_LABELS,
  JUSTIFICATION_CFG,
  JUSTIFICATION_SOLID,
  TIMED_ABSENCE_TYPES,
  absenceTypeLabel,
} from './constants';
import { LeaveFileLink } from './LeaveFileLink';
import { DOC_ACCEPT, useDocUpload } from './useDocUpload';
import type { AbsenceDetail, AbsenceOccurrenceType } from './types';
import { EmptyState } from '@/components/ui/EmptyState';

interface DocDraft {
  name: string;
  fileUrl: string;
  mimeType?: string;
}
const EMPTY_DOC: DocDraft = { name: '', fileUrl: '' };

type Mode = null | 'justify' | 'validate' | 'attach' | 'correct';

const TYPE_ITEMS = (
  Object.entries(ABSENCE_TYPE_LABELS) as Array<[AbsenceOccurrenceType, string]>
).map(([value, label]) => ({ value, label }));

const FIELD_LABELS: Record<string, string> = {
  date: 'Data',
  startTime: 'Hora de início',
  endTime: 'Hora de fim',
  occurrenceType: 'Tipo',
  customCategory: 'Categoria',
  justificationStatus: 'Estado de justificação',
};

function fieldValue(field: string, v: unknown): string {
  if (v === null || v === undefined || v === '') return '—';
  const text = String(v);
  if (field === 'occurrenceType')
    return ABSENCE_TYPE_LABELS[text as AbsenceOccurrenceType] ?? text;
  if (field === 'justificationStatus')
    return (
      JUSTIFICATION_CFG[text as keyof typeof JUSTIFICATION_CFG]?.label ?? text
    );
  return text;
}

export interface AbsenceDetailModalProps {
  absenceId: number;
  onClose: () => void;
}

export function AbsenceDetailModal({
  absenceId,
  onClose,
}: AbsenceDetailModalProps) {
  const { data: a, loading } = useAbsenceDetail(absenceId);
  const [showHistory, setShowHistory] = useState(false);
  const history = useAbsenceHistory(showHistory && a ? a.user.id : null);

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={a ? `Ocorrência #${a.id} — ${a.user.fullName}` : 'Ocorrência'}
        hideHeading
        navyClose
        className="max-w-4xl max-h-[90vh] overflow-y-auto"
      >
        {loading || !a ? (
          <Skeleton
            rows={5}
            wrapperClassName="mt-4 space-y-2"
            itemClassName="h-8 bg-surface-sunken rounded-control"
          />
        ) : (
          <DetailBody
            a={a}
            onClose={onClose}
            showHistory={showHistory}
            onToggleHistory={() => setShowHistory((v) => !v)}
            history={history.data}
            historyLoading={history.loading}
          />
        )}
      </ModalContent>
    </Modal>
  );
}

interface DetailBodyProps {
  a: AbsenceDetail;
  onClose: () => void;
  showHistory: boolean;
  onToggleHistory: () => void;
  history: ReturnType<typeof useAbsenceHistory>['data'];
  historyLoading: boolean;
}

function DetailBody({
  a,
  onClose,
  showHistory,
  onToggleHistory,
  history,
  historyLoading,
}: DetailBodyProps) {
  const notify = useToast();
  const [mode, setMode] = useState<Mode>(null);
  const [error, setError] = useState('');
  const [justification, setJustification] = useState('');
  const [doc, setDoc] = useState<DocDraft>(EMPTY_DOC);
  const [decision, setDecision] = useState<'VALIDATE' | 'REJECT'>('VALIDATE');
  const [notes, setNotes] = useState('');
  const [fix, setFix] = useState({
    reason: '',
    date: a.date.slice(0, 10),
    startTime: a.startTime ?? '',
    endTime: a.endTime ?? '',
    occurrenceType: a.occurrenceType,
    customCategory: a.customCategory ?? '',
  });

  const done = (title: string) => () => {
    notify({ title, intent: 'success' });
    setMode(null);
    setError('');
    setJustification('');
    setDoc(EMPTY_DOC);
    setNotes('');
  };
  const opts = (title: string) => ({
    invalidateKeys: [queryKeys.leave.all],
    onSuccess: done(title),
    onError: (e: Error) => setError(e.message),
  });
  const base = `/leave/absences/${a.id}`;
  const docBody =
    doc.name.trim() && doc.fileUrl.trim()
      ? [
          {
            name: doc.name.trim(),
            fileUrl: doc.fileUrl.trim(),
            mimeType: doc.mimeType,
          },
        ]
      : undefined;

  const justify = useApiMutation(
    () =>
      apiClient.post(`${base}/justification`, {
        justification: justification.trim(),
        attachments: docBody,
      }),
    opts('Justificação submetida'),
  );
  const validate = useApiMutation(
    () =>
      apiClient.patch(`${base}/validate`, {
        decision,
        notes: notes.trim() || undefined,
      }),
    opts(
      decision === 'VALIDATE'
        ? 'Justificação validada'
        : 'Justificação recusada',
    ),
  );
  const attach = useApiMutation(
    () => apiClient.post(`${base}/attachments`, docBody?.[0]),
    opts('Comprovativo anexado'),
  );
  const correct = useApiMutation(() => {
    const body: Record<string, string> = { reason: fix.reason.trim() };
    if (fix.date !== a.date.slice(0, 10)) body.date = fix.date;
    if (fix.startTime !== (a.startTime ?? '') && fix.startTime)
      body.startTime = fix.startTime;
    if (fix.endTime !== (a.endTime ?? '') && fix.endTime)
      body.endTime = fix.endTime;
    if (fix.occurrenceType !== a.occurrenceType)
      body.occurrenceType = fix.occurrenceType;
    if (fix.customCategory.trim() !== (a.customCategory ?? ''))
      body.customCategory = fix.customCategory.trim();
    return apiClient.patch(base, body);
  }, opts('Registo corrigido'));
  const forward = useApiMutation(
    () => apiClient.post(`${base}/forward`, {}),
    opts('Encaminhada para o gestor'),
  );
  const sendToHr = useApiMutation(
    () => apiClient.post(`${base}/send-to-hr`, {}),
    opts('Enviada para validação do RH'),
  );

  const act = a.actions;
  const protectedFiles = a.hasAttachment && a.attachments.length === 0;
  const docIncomplete = !!doc.name.trim() !== !!doc.fileUrl.trim();
  const fixTimed = TIMED_ABSENCE_TYPES.includes(fix.occurrenceType);

  return (
    <div>
      <DetailHeader
        image="/images/faltas.jpeg"
        name={a.user.fullName}
        avatarUrl={a.user.avatarUrl}
        subtitle={
          [
            a.user.employeeNumber && `N.º ${a.user.employeeNumber}`,
            a.user.department?.name,
          ]
            .filter(Boolean)
            .join(' · ') || undefined
        }
      >
        <span className="text-sm font-semibold uppercase tracking-wide text-ink">
          {absenceTypeLabel(a)}
        </span>
        <StatusBadge
          value={a.justificationStatus}
          map={JUSTIFICATION_SOLID}
          variant="pill"
        />
      </DetailHeader>

      <div className="mt-6 space-y-5">
        {error &&
          (error.includes('não tem gestor') ? (
            <AlertCard
              compact
              variant="warning"
              title="Colaborador sem gestor atribuído"
              message="Não foi possível encaminhar a ausência. Atribua um gestor ao colaborador e tente de novo."
            />
          ) : (
            <AlertCard
              compact
              variant="danger"
              title="Não foi possível concluir a acção"
              message="Verifique os dados e tente de novo."
              detail={error}
            />
          ))}

        <div className="grid gap-6 md:grid-cols-[1fr_auto_1fr]">
          <div className="space-y-4">
            <DetailInfoRow label="Data">{formatDate(a.date)}</DetailInfoRow>
            <DetailInfoRow label="Horário / duração">
              {a.startTime && a.endTime ? `${a.startTime}–${a.endTime} · ` : ''}
              {a.durationHours
                ? `${a.durationHours} h`
                : `${a.durationDays} dia(s)`}
            </DetailInfoRow>
            <DetailInfoRow label="Origem">
              {ABSENCE_SOURCE_LABELS[a.source]}
            </DetailInfoRow>
            <DetailInfoRow label="Impacto na assiduidade">
              {a.attendance
                ? `${ATTENDANCE_STATUS_LABELS[a.attendance.status] ?? a.attendance.status} (${formatDate(a.attendance.date)})`
                : 'Sem registo associado'}
            </DetailInfoRow>
            <DetailInfoRow label="Validador">
              {a.validator
                ? `${a.validator.fullName ?? '—'}${a.validatedAt ? ` · ${formatDateTime(a.validatedAt)}` : ''}`
                : '—'}
            </DetailInfoRow>
            <DetailInfoRow label="Encaminhada para">
              {a.forwardedTo?.fullName ?? '—'}
            </DetailInfoRow>
            <DetailInfoRow label="Validação do RH">
              {a.sentToHrAt ? `Enviada · ${formatDateTime(a.sentToHrAt)}` : '—'}
            </DetailInfoRow>
            <DetailInfoRow label="Registada por">
              {a.createdBy.fullName ?? '—'} · {formatDateTime(a.createdAt)}
            </DetailInfoRow>
            {a.payrollReview !== undefined && (
              <DetailInfoRow label="Impacto salarial">
                {a.payrollReview
                  ? 'Requer análise do Payroll'
                  : 'Sem indicação'}
              </DetailInfoRow>
            )}
          </div>

          <DetailDivider />

          <div className="space-y-5">
            <DetailSectionRow label="Justificação">
              <div className="space-y-2">
                {a.occurrenceType === 'HEALTH_ABSENCE' &&
                a.justification === null &&
                protectedFiles ? (
                  <p className="text-sm text-ink-faint">
                    Dados de saúde — acesso restrito ao colaborador e ao RH.
                  </p>
                ) : (
                  <>
                    <p className="text-sm text-ink-muted whitespace-pre-wrap">
                      {a.justification || 'Sem justificação apresentada.'}
                    </p>
                    {a.attachments.length > 0 && (
                      <ul className="space-y-0.5">
                        {a.attachments.map((f) => (
                          <li key={f.id}>
                            <LeaveFileLink
                              fileUrl={f.fileUrl}
                              className="text-sm text-primary hover:underline"
                            >
                              {f.name}
                            </LeaveFileLink>
                          </li>
                        ))}
                      </ul>
                    )}
                    {a.validationNotes && (
                      <p className="text-sm text-ink-muted">
                        <span className="text-ink-faint">
                          Parecer do validador:{' '}
                        </span>
                        {a.validationNotes}
                      </p>
                    )}
                  </>
                )}
              </div>
            </DetailSectionRow>
            <DetailSectionRow label="Histórico de alterações">
              {a.revisions.length === 0 ? (
                <EmptyState
                  variant="inline"
                  title="Sem alterações registadas"
                />
              ) : (
                <ol className="space-y-2">
                  {a.revisions.map((r) => (
                    <li
                      key={r.id}
                      className="text-sm border-l-2 border-border pl-3"
                    >
                      <p className="text-ink">
                        {r.reason}{' '}
                        <span className="text-ink-faint">
                          · {r.changedBy.fullName ?? '—'} ·{' '}
                          {formatDateTime(r.createdAt)}
                        </span>
                      </p>
                      {Object.entries(r.changes).map(([field, pair]) => (
                        <p key={field} className="text-xs text-ink-muted">
                          {FIELD_LABELS[field] ?? field}:{' '}
                          {fieldValue(field, pair[0])} →{' '}
                          {fieldValue(field, pair[1])}
                        </p>
                      ))}
                    </li>
                  ))}
                </ol>
              )}
            </DetailSectionRow>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {act.submitJustification && (
            <button
              type="button"
              className={actionPillClass}
              onClick={() => setMode('justify')}
            >
              Submeter justificação
            </button>
          )}
          {act.validate && (
            <button
              type="button"
              className={actionPillClass}
              onClick={() => setMode('validate')}
            >
              Validar / recusar
            </button>
          )}
          {act.attach && (
            <button
              type="button"
              className={actionPillClass}
              onClick={() => setMode('attach')}
            >
              Anexar comprovativo
            </button>
          )}
          {act.correct && (
            <button
              type="button"
              className={actionPillClass}
              onClick={() => setMode('correct')}
            >
              Corrigir registo
            </button>
          )}
          {act.forward && (
            <button
              type="button"
              className={actionPillClass}
              disabled={forward.isPending}
              onClick={() => forward.mutate(undefined)}
            >
              Encaminhar para o gestor
            </button>
          )}
          {act.sendToHr && (
            <button
              type="button"
              className={actionPillClass}
              disabled={sendToHr.isPending}
              onClick={() => sendToHr.mutate(undefined)}
            >
              Enviar para validação do RH
            </button>
          )}
          <button
            type="button"
            className={actionPillClass}
            onClick={onToggleHistory}
          >
            {showHistory ? 'Ocultar histórico' : 'Histórico do colaborador'}
          </button>
        </div>

        {mode === 'justify' && (
          <div className="space-y-3 rounded-card border border-border p-3">
            <FormField label="Justificação *" htmlFor="abd-just">
              <Textarea
                id="abd-just"
                rows={3}
                value={justification}
                onChange={(e) => setJustification(e.target.value)}
                className="w-full resize-none"
              />
            </FormField>
            <DocFields doc={doc} onChange={setDoc} />
            <FormActions
              onCancel={() => setMode(null)}
              submitLabel="Submeter"
              loading={justify.isPending}
              disabled={!justification.trim() || docIncomplete}
              onSubmit={() => {
                setError('');
                justify.mutate(undefined);
              }}
            />
          </div>
        )}

        {mode === 'validate' && (
          <div className="space-y-3 rounded-card border border-border p-3">
            <div className="flex gap-2">
              <Button
                size="sm"
                intent={decision === 'VALIDATE' ? 'primary' : 'ghost'}
                onClick={() => setDecision('VALIDATE')}
              >
                Validar
              </Button>
              <Button
                size="sm"
                intent={decision === 'REJECT' ? 'danger' : 'ghost'}
                onClick={() => setDecision('REJECT')}
              >
                Recusar
              </Button>
            </div>
            <FormField
              label={
                decision === 'REJECT'
                  ? 'Justificação da recusa *'
                  : 'Comentário'
              }
              htmlFor="abd-notes"
            >
              <Textarea
                id="abd-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full resize-none"
              />
            </FormField>
            <FormActions
              onCancel={() => setMode(null)}
              submitLabel="Confirmar"
              loading={validate.isPending}
              disabled={decision === 'REJECT' && !notes.trim()}
              onSubmit={() => {
                setError('');
                validate.mutate(undefined);
              }}
            />
          </div>
        )}

        {mode === 'attach' && (
          <div className="space-y-3 rounded-card border border-border p-3">
            <DocFields doc={doc} onChange={setDoc} />
            <FormActions
              onCancel={() => setMode(null)}
              submitLabel="Anexar"
              loading={attach.isPending}
              disabled={!docBody}
              onSubmit={() => {
                setError('');
                attach.mutate(undefined);
              }}
            />
          </div>
        )}

        {mode === 'correct' && (
          <div className="space-y-3 rounded-card border border-border p-3">
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Data" htmlFor="abd-fdate">
                <Input
                  id="abd-fdate"
                  type="date"
                  value={fix.date}
                  onChange={(e) =>
                    setFix((f) => ({ ...f, date: e.target.value }))
                  }
                  className="w-full"
                />
              </FormField>
              <FormField label="Tipo" htmlFor="abd-ftype">
                <Select
                  className="w-full"
                  value={fix.occurrenceType}
                  onValueChange={(v) =>
                    setFix((f) => ({
                      ...f,
                      occurrenceType: v as AbsenceOccurrenceType,
                    }))
                  }
                  items={TYPE_ITEMS}
                />
              </FormField>
              <FormField
                label={`Hora de início${fixTimed ? ' *' : ''}`}
                htmlFor="abd-fs"
              >
                <Input
                  id="abd-fs"
                  type="time"
                  value={fix.startTime}
                  onChange={(e) =>
                    setFix((f) => ({ ...f, startTime: e.target.value }))
                  }
                  className="w-full"
                />
              </FormField>
              <FormField
                label={`Hora de fim${fixTimed ? ' *' : ''}`}
                htmlFor="abd-fe"
              >
                <Input
                  id="abd-fe"
                  type="time"
                  value={fix.endTime}
                  onChange={(e) =>
                    setFix((f) => ({ ...f, endTime: e.target.value }))
                  }
                  className="w-full"
                />
              </FormField>
            </div>
            {fix.occurrenceType === 'OTHER' && (
              <FormField label="Categoria" htmlFor="abd-fc">
                <Input
                  id="abd-fc"
                  value={fix.customCategory}
                  maxLength={100}
                  onChange={(e) =>
                    setFix((f) => ({ ...f, customCategory: e.target.value }))
                  }
                  className="w-full"
                />
              </FormField>
            )}
            <FormField
              label="Motivo da correcção *"
              htmlFor="abd-freason"
              hint="Fica registado na auditoria com os valores anteriores"
            >
              <Textarea
                id="abd-freason"
                rows={2}
                value={fix.reason}
                onChange={(e) =>
                  setFix((f) => ({ ...f, reason: e.target.value }))
                }
                className="w-full resize-none"
              />
            </FormField>
            <FormActions
              onCancel={() => setMode(null)}
              submitLabel="Guardar correcção"
              loading={correct.isPending}
              disabled={!fix.reason.trim()}
              onSubmit={() => {
                setError('');
                correct.mutate(undefined);
              }}
            />
          </div>
        )}

        {showHistory && (
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-ink">
              Histórico de ausências de {a.user.fullName}
            </h3>
            {historyLoading || !history ? (
              <Skeleton
                rows={3}
                wrapperClassName="space-y-2"
                itemClassName="h-6 bg-surface-sunken rounded-control"
              />
            ) : (
              <>
                <p className="text-sm text-ink-muted">
                  {history.summary.total} ocorrência(s) ·{' '}
                  {history.summary.totalDays} dia(s) ·{' '}
                  {history.summary.byType
                    .map(
                      (t) =>
                        `${ABSENCE_TYPE_LABELS[t.occurrenceType]}: ${t.count}`,
                    )
                    .join(' · ') || '—'}
                </p>
                <ul className="space-y-1 text-sm">
                  {history.records.slice(0, 20).map((h) => (
                    <li key={h.id} className="flex items-center gap-2">
                      <span className="w-24 text-ink-muted">
                        {formatDate(h.date)}
                      </span>
                      <span className="flex-1 text-ink">
                        {absenceTypeLabel(h)}
                      </span>
                      <StatusBadge
                        value={h.justificationStatus}
                        map={JUSTIFICATION_SOLID}
                        variant="pill"
                      />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}

        <div className="flex gap-3 border-t border-border pt-4">
          <Button
            intent="secondary"
            className="flex-1 justify-center"
            onClick={onClose}
          >
            Fechar
          </Button>
        </div>
      </div>
    </div>
  );
}

function DocFields({
  doc,
  onChange,
}: {
  doc: DocDraft;
  onChange: (d: DocDraft) => void;
}) {
  const upload = useDocUpload((_, f) =>
    onChange({
      name: f.fileName.slice(0, 200),
      fileUrl: f.fileUrl,
      mimeType: f.mimeType,
    }),
  );
  return (
    <div className="space-y-2">
      <input
        ref={upload.inputRef}
        type="file"
        accept={DOC_ACCEPT}
        hidden
        onChange={upload.onChange}
      />
      <div className="flex items-center gap-2">
        <Button size="sm" intent="secondary" onClick={() => upload.pick(0)}>
          {doc.fileUrl ? 'Trocar ficheiro' : 'Carregar ficheiro'}
        </Button>
        {doc.fileUrl && (
          <>
            <span className="min-w-0 flex-1 truncate text-sm text-ink">
              {doc.name}
            </span>
            <Button
              size="sm"
              intent="ghost"
              onClick={() => onChange(EMPTY_DOC)}
            >
              Remover
            </Button>
          </>
        )}
      </div>
      <p className="text-xs text-ink-faint">
        PDF, PNG, JPG ou WebP, máx. 4 MB.
      </p>
    </div>
  );
}

interface FormActionsProps {
  onCancel: () => void;
  onSubmit: () => void;
  submitLabel: string;
  loading: boolean;
  disabled: boolean;
}

function FormActions({
  onCancel,
  onSubmit,
  submitLabel,
  loading,
  disabled,
}: FormActionsProps) {
  return (
    <div className="flex justify-end gap-2">
      <Button size="sm" intent="ghost" onClick={onCancel}>
        Cancelar
      </Button>
      <Button
        size="sm"
        loading={loading}
        disabled={disabled}
        onClick={onSubmit}
      >
        {submitLabel}
      </Button>
    </div>
  );
}
