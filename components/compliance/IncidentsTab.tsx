// components/compliance/IncidentsTab.tsx
// Aba 17.10 — Gestão de incidentes. O incidente é o de Auditoria › Segurança (uma só fonte);
// aqui há o quadro por estado, a avaliação de violação de dados pessoais, o prazo de notificação
// à autoridade e a cronologia. Qualquer colaborador reporta em «O meu espaço».

'use client';

import { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import {
  useAssessIncident,
  useIncident,
  useIncidentStatus,
  useIncidents,
} from '@/hooks/useCompliance';
import { formatDate, formatDateTime } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import { INCIDENT_COLUMNS, INCIDENT_STATUS, SEVERITY } from './constants';
import {
  ErrorNote,
  FormModal,
  PlainText,
  SectionTitle,
  StatusPill,
  dayToIso,
  optStr,
} from './shared';
import type {
  ComplianceIncident,
  IncidentAssessment,
  IncidentStatus,
} from './types';

const FILTERS = [
  { value: 'all', label: 'Todos' },
  { value: 'breach', label: 'Violações de dados' },
] as const;

export interface IncidentsTabProps {
  /** compliance.incident.manage: só o DPO avalia e muda o estado. */
  canManage: boolean;
}

export function IncidentsTab({ canManage }: IncidentsTabProps) {
  const [filter, setFilter] = useState<'all' | 'breach'>('all');
  const [openId, setOpenId] = useState<number | null>(null);
  const list = useIncidents({
    page: 1,
    limit: 100,
    personalDataBreach: filter === 'breach' ? true : undefined,
  });

  return (
    <div className="space-y-5">
      <PeriodPills
        label="Tipo de incidente"
        options={FILTERS}
        value={filter}
        onChange={setFilter}
      />
      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar os incidentes"
      >
        {({ data, meta }) =>
          data.length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              title="Sem incidentes"
              description="Os incidentes reportados pelos colaboradores e detetados pelo sistema aparecem aqui."
            />
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {INCIDENT_COLUMNS.map((status) => {
                  const items = data.filter((i) => i.status === status);
                  return (
                    <section
                      key={status}
                      aria-label={INCIDENT_STATUS[status].label}
                      className="space-y-2 rounded-card bg-surface-sunken p-3"
                    >
                      <h3 className="flex items-center justify-between font-display text-sm font-bold text-ink">
                        {INCIDENT_STATUS[status].label}
                        <span className="rounded-pill bg-surface px-2 py-0.5 text-xs text-ink-muted">
                          {items.length}
                        </span>
                      </h3>
                      {items.map((i) => (
                        <IncidentCard
                          key={i.id}
                          i={i}
                          onOpen={() => setOpenId(i.id)}
                        />
                      ))}
                    </section>
                  );
                })}
              </div>
              {meta.total > data.length && (
                <p className="font-body text-xs text-ink-muted">
                  A mostrar os {data.length} mais recentes de {meta.total}.
                </p>
              )}
            </>
          )
        }
      </QueryBoundary>
      {openId !== null && (
        <IncidentModal
          id={openId}
          canManage={canManage}
          onClose={() => setOpenId(null)}
        />
      )}
    </div>
  );
}

function IncidentCard({
  i,
  onOpen,
}: {
  i: ComplianceIncident;
  onOpen: () => void;
}) {
  return (
    <Button
      type="button"
      intent="ghost"
      onClick={onOpen}
      className="h-auto w-full flex-col items-start gap-1.5 rounded-card border border-border bg-surface p-3 text-left"
    >
      <span className="font-body text-xs text-ink-muted">{i.code}</span>
      <span className="font-body text-sm font-semibold text-ink">
        {i.title}
      </span>
      <span className="flex flex-wrap items-center gap-1.5">
        <StatusPill map={SEVERITY} value={i.severity} />
        {i.assessment?.personalDataBreach && (
          <span className="rounded-pill bg-info-subtle px-2 py-0.5 text-xs font-semibold text-info-ink">
            Dados pessoais
          </span>
        )}
      </span>
      {i.authorityDeadline && (
        <span
          className={`font-body text-xs ${i.authorityOverdue ? 'font-semibold text-danger-ink' : 'text-warning-ink'}`}
        >
          Notificar autoridade até {formatDateTime(i.authorityDeadline)}
        </span>
      )}
      <span className="font-body text-xs text-ink-muted">
        {formatDate(i.detectedAt)}
      </span>
    </Button>
  );
}

function IncidentModal({
  id,
  canManage,
  onClose,
}: {
  id: number;
  canManage: boolean;
  onClose: () => void;
}) {
  const query = useIncident(id);
  return (
    <FormModal
      title="Incidente"
      description="Avaliação de conformidade e cronologia."
      onClose={onClose}
      onSubmit={() => undefined}
      readOnly
      wide
    >
      <QueryBoundary
        query={query}
        errorTitle="Não foi possível carregar o incidente"
      >
        {(d) => (
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-lg font-bold text-ink">
                  {d.incident.code} — {d.incident.title}
                </h3>
                <StatusPill map={INCIDENT_STATUS} value={d.incident.status} />
                <StatusPill map={SEVERITY} value={d.incident.severity} />
              </div>
              <p className="font-body text-xs text-ink-muted">
                Detetado em {formatDateTime(d.incident.detectedAt)}
              </p>
              {d.incident.description && (
                <PlainText text={d.incident.description} />
              )}
              {d.incident.resolution && (
                <p className="font-body text-sm text-ink">
                  <strong>Resolução:</strong> {d.incident.resolution}
                </p>
              )}
            </div>

            {canManage && <StatusActions id={id} status={d.incident.status} />}

            <Assessment
              id={id}
              assessment={d.assessment}
              hours={d.breachNotificationHours}
              canManage={canManage}
            />

            <section className="space-y-2">
              <SectionTitle title="Cronologia" />
              {d.timeline.length === 0 ? (
                <p className="font-body text-sm text-ink-muted">
                  Sem eventos registados.
                </p>
              ) : (
                <ol className="space-y-2 border-l-2 border-border pl-4">
                  {d.timeline.map((t) => (
                    <li key={t.id} className="font-body text-sm">
                      <span className="font-semibold text-ink">{t.action}</span>
                      <span className="text-ink-muted">
                        {' '}
                        · {formatDateTime(t.at)}
                        {t.by ? ` · ${t.by}` : ''}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        )}
      </QueryBoundary>
    </FormModal>
  );
}

function StatusActions({ id, status }: { id: number; status: IncidentStatus }) {
  const notify = useToast();
  const change = useIncidentStatus();
  const [resolution, setResolution] = useState('');
  const [error, setError] = useState('');

  const go = (next: IncidentStatus) => {
    setError('');
    if ((next === 'MITIGATED' || next === 'CLOSED') && !resolution.trim()) {
      return setError(
        'Descreva a resolução para conter ou fechar o incidente.',
      );
    }
    change.mutate(
      { id, status: next, resolution: optStr(resolution) },
      {
        onSuccess: () =>
          notify({
            title: 'Estado do incidente atualizado',
            intent: 'success',
          }),
        onError: (e) => setError(e.message),
      },
    );
  };

  return (
    <section className="space-y-3 rounded-card border border-dashed border-border-strong p-3">
      <SectionTitle title="Tratar incidente" />
      <ErrorNote message={error} />
      <FormField
        label="Resolução (obrigatória ao conter ou fechar)"
        htmlFor="inc-res"
      >
        <Textarea
          id="inc-res"
          rows={2}
          maxLength={5000}
          className="w-full"
          value={resolution}
          onChange={(e) => setResolution(e.target.value)}
        />
      </FormField>
      <div className="flex flex-wrap gap-2">
        {INCIDENT_COLUMNS.filter((s) => s !== status).map((s) => (
          <Button
            key={s}
            type="button"
            size="sm"
            intent={s === 'CLOSED' ? 'success' : 'secondary'}
            loading={change.isPending}
            onClick={() => go(s)}
          >
            {s === 'OPEN'
              ? 'Reabrir'
              : `Passar a ${INCIDENT_STATUS[s].label.toLowerCase()}`}
          </Button>
        ))}
      </div>
    </section>
  );
}

function Assessment({
  id,
  assessment: a,
  hours,
  canManage,
}: {
  id: number;
  assessment: IncidentAssessment | null;
  hours: number;
  canManage: boolean;
}) {
  const notify = useToast();
  const assess = useAssessIncident(id);
  const [breach, setBreach] = useState(a?.personalDataBreach ?? false);
  const [required, setRequired] = useState(a?.authorityNotifyRequired ?? false);
  const [notifiedAt, setNotifiedAt] = useState(
    a?.authorityNotifiedAt?.slice(0, 10) ?? '',
  );
  const [reference, setReference] = useState(a?.authorityReference ?? '');
  const [subjectsAt, setSubjectsAt] = useState(
    a?.subjectsNotifiedAt?.slice(0, 10) ?? '',
  );
  const [actions, setActions] = useState(a?.correctiveActions ?? '');
  const [error, setError] = useState('');
  const [warning, setWarning] = useState<string | null>(null);

  const save = () => {
    setError('');
    assess.mutate(
      {
        personalDataBreach: breach,
        authorityNotifyRequired: breach ? required : false,
        authorityNotifiedAt: dayToIso(notifiedAt),
        authorityReference: optStr(reference),
        subjectsNotifiedAt: dayToIso(subjectsAt),
        correctiveActions: optStr(actions),
      },
      {
        onSuccess: (r) => {
          setWarning(r.warning);
          notify({ title: 'Avaliação guardada', intent: 'success' });
        },
        onError: (e) => setError(e.message),
      },
    );
  };

  const showWarning =
    warning ??
    (breach && !a?.authorityNotifiedAt
      ? `Violação de dados pessoais: avalie se tem de notificar a autoridade (prazo configurado: ${hours} h após a deteção — confirme com o jurista).`
      : null);

  return (
    <section className="space-y-3">
      <SectionTitle title="Avaliação de conformidade" />
      {showWarning && (
        <AlertCard
          compact
          variant="warning"
          title="Notificação à autoridade"
          message={showWarning}
        />
      )}
      <ErrorNote message={error} />
      <label className="flex items-center gap-2 font-body text-sm text-ink">
        <Checkbox
          checked={breach}
          disabled={!canManage}
          onChange={(e) => setBreach(e.target.checked)}
        />
        Envolve dados pessoais (violação de dados)
      </label>
      {breach && (
        <>
          <label className="flex items-center gap-2 font-body text-sm text-ink">
            <Checkbox
              checked={required}
              disabled={!canManage}
              onChange={(e) => setRequired(e.target.checked)}
            />
            Há obrigação de notificar a autoridade (APD)
          </label>
          {required && (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Autoridade notificada em" htmlFor="as-notified">
                <Input
                  id="as-notified"
                  type="date"
                  disabled={!canManage}
                  value={notifiedAt}
                  onChange={(e) => setNotifiedAt(e.target.value)}
                />
              </FormField>
              <FormField label="Referência da notificação" htmlFor="as-ref">
                <Input
                  id="as-ref"
                  disabled={!canManage}
                  value={reference}
                  maxLength={200}
                  onChange={(e) => setReference(e.target.value)}
                />
              </FormField>
            </div>
          )}
          <FormField label="Titulares informados em" htmlFor="as-subjects">
            <Input
              id="as-subjects"
              type="date"
              disabled={!canManage}
              value={subjectsAt}
              onChange={(e) => setSubjectsAt(e.target.value)}
            />
          </FormField>
        </>
      )}
      <FormField label="Ações corretivas" htmlFor="as-actions">
        <Textarea
          id="as-actions"
          rows={3}
          maxLength={5000}
          disabled={!canManage}
          className="w-full"
          value={actions}
          onChange={(e) => setActions(e.target.value)}
        />
      </FormField>
      {canManage && (
        <div className="flex justify-end">
          <Button
            type="button"
            size="sm"
            loading={assess.isPending}
            onClick={save}
          >
            Guardar avaliação
          </Button>
        </div>
      )}
    </section>
  );
}
