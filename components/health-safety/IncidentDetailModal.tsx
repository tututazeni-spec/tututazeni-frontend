// components/health-safety/IncidentDetailModal.tsx
// Detalhe de uma ocorrência: classificação, fluxo de estados, investigação com causas, ações
// corretivas, comunicações às entidades e linha do tempo. A gestão (Admin/RH/técnico) edita; os
// restantes só veem o que lhes diz respeito (decisão do backend).
'use client';

import { useState } from 'react';
import {
  FormModal,
  StatusPill,
  optNum,
  optStr,
} from '@/components/compliance/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  downloadIncidentPhoto,
  useAddCause,
  useAdvanceIncident,
  useCompleteInvestigation,
  useCreateAction,
  useIncident,
  useIncidentTimeline,
  useUpdateAction,
  useUpdateIncident,
  useUpdateNotification,
  useUpsertInvestigation,
} from '@/hooks/useHealthSafety';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { formatDate, formatDateTime } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import {
  ACTION_STATUS,
  INCIDENT_FLOW,
  INCIDENT_KIND,
  INCIDENT_STATUS,
  RISK_LEVEL,
} from './constants';
import { FileAttach, type AttachedFile } from './FileAttach';
import { errMsg, Field, ListCard, RowItem } from './HsParts';
import type { HsIncidentStatus, IncidentDetail } from './types';

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h3 className="font-display text-sm font-bold text-ink">{title}</h3>
      {children}
    </section>
  );
}

function ActionForm({
  incidentId,
  onClose,
}: {
  incidentId: string;
  onClose: () => void;
}) {
  const notify = useToast();
  const create = useCreateAction();
  const [title, setTitle] = useState('');
  const [resp, setResp] = useState('');
  const [due, setDue] = useState('');
  const [error, setError] = useState('');
  return (
    <FormModal
      title="Nova ação corretiva/preventiva"
      onClose={onClose}
      pending={create.isPending}
      error={error}
      onSubmit={() => {
        const rid = optNum(resp);
        if (!title.trim() || !rid || !due)
          return setError('Indique título, responsável (id) e prazo.');
        create.mutate(
          {
            incidentId,
            title: title.trim(),
            responsibleId: rid,
            dueAt: new Date(due).toISOString(),
          },
          {
            onSuccess: () => {
              notify({ title: 'Ação criada', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível criar.')),
          },
        );
      }}
    >
      <FormField label="Ação" htmlFor="act-title">
        <Input
          id="act-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Responsável (id do colaborador)" htmlFor="act-resp">
          <Input
            id="act-resp"
            type="number"
            value={resp}
            onChange={(e) => setResp(e.target.value)}
          />
        </FormField>
        <FormField label="Prazo" htmlFor="act-due">
          <Input
            id="act-due"
            type="date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
        </FormField>
      </div>
    </FormModal>
  );
}

/** Conclusão (evidência) ou verificação de eficácia de uma ação corretiva. */
function CloseActionForm({
  actionId,
  mode,
  onClose,
}: {
  actionId: string;
  mode: 'DONE' | 'VERIFIED';
  onClose: () => void;
}) {
  const notify = useToast();
  const upd = useUpdateAction();
  const [note, setNote] = useState('');
  const [files, setFiles] = useState<AttachedFile[]>([]);
  const [error, setError] = useState('');
  const done = mode === 'DONE';
  return (
    <FormModal
      title={done ? 'Concluir ação corretiva' : 'Verificar eficácia'}
      description={
        done
          ? 'Descreva o que foi feito e anexe a prova (foto ou PDF).'
          : 'Registe como confirmou que a ação resolveu a causa.'
      }
      onClose={onClose}
      pending={upd.isPending}
      error={error}
      submitLabel={done ? 'Concluir' : 'Verificar'}
      onSubmit={() => {
        if (!note.trim() && !(done && files.length))
          return setError(
            done
              ? 'Indique a evidência (texto) ou anexe um ficheiro.'
              : 'Indique como a eficácia foi verificada.',
          );
        upd.mutate(
          done
            ? {
                id: actionId,
                status: 'DONE',
                evidenceNote: optStr(note),
                evidenceFileId: files[0]?.id,
              }
            : {
                id: actionId,
                status: 'VERIFIED',
                effectivenessNote: note.trim(),
              },
          {
            onSuccess: () => {
              notify({
                title: done ? 'Ação concluída' : 'Eficácia verificada',
                intent: 'success',
              });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível guardar.')),
          },
        );
      }}
    >
      <FormField
        label={done ? 'O que foi feito' : 'Verificação'}
        htmlFor="ca-note"
      >
        <Textarea
          id="ca-note"
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </FormField>
      {done && (
        <FileAttach
          label="Evidência (foto ou PDF)"
          purpose="HS_EVIDENCE"
          value={files}
          onChange={setFiles}
          camera
        />
      )}
    </FormModal>
  );
}

function Body({ d, id }: { d: IncidentDetail; id: string }) {
  const notify = useToast();
  const me = useCurrentUser();
  const advance = useAdvanceIncident();
  const update = useUpdateIncident();
  const upsert = useUpsertInvestigation();
  const addCause = useAddCause();
  const completeInv = useCompleteInvestigation();
  const updAction = useUpdateAction();
  const updNotif = useUpdateNotification();
  const timeline = useIncidentTimeline(id, d.canManage);
  const [injury, setInjury] = useState(d.injuryNature ?? '');
  const [body, setBody] = useState(d.bodyPart ?? '');
  const [lost, setLost] = useState(String(d.lostDays ?? 0));
  const [cost, setCost] = useState(d.cost ?? '');
  const [respId, setRespId] = useState(
    String(d.investigation?.responsibleId ?? me.data?.id ?? ''),
  );
  const [causeText, setCauseText] = useState('');
  const [causeLevel, setCauseLevel] = useState<'IMMEDIATE' | 'ROOT'>('ROOT');
  const [causeFactor, setCauseFactor] = useState<
    'HUMAN' | 'TECHNICAL' | 'ORGANIZATIONAL'
  >('ORGANIZATIONAL');
  const [newAction, setNewAction] = useState(false);
  const [closing, setClosing] = useState<{
    id: string;
    mode: 'DONE' | 'VERIFIED';
  } | null>(null);
  const [proofs, setProofs] = useState<Record<string, AttachedFile[]>>({});
  const fail = (e: unknown) =>
    notify({
      title: errMsg(e, 'Não foi possível concluir.'),
      intent: 'danger',
    });
  const ok = (t: string) => () => notify({ title: t, intent: 'success' });

  const nextStatus = (s: HsIncidentStatus): HsIncidentStatus | null => {
    const i = INCIDENT_FLOW.indexOf(s);
    return i >= 0 && i < INCIDENT_FLOW.length - 1 ? INCIDENT_FLOW[i + 1] : null;
  };
  const next = nextStatus(d.status);

  return (
    <div className="space-y-5">
      <dl className="grid gap-3 sm:grid-cols-3">
        <Field label="Tipo" value={INCIDENT_KIND[d.kind]} />
        <Field
          label="Estado"
          value={<StatusPill map={INCIDENT_STATUS} value={d.status} />}
        />
        <Field
          label="Gravidade"
          value={<StatusPill map={RISK_LEVEL} value={d.severity} />}
        />
        <Field label="Quando" value={formatDateTime(d.occurredAt)} />
        <Field label="Local" value={d.location} />
        <Field label="Dias de baixa" value={d.lostDays ?? 0} />
      </dl>
      {d.description && (
        <Section title="Descrição">
          <p className="whitespace-pre-wrap font-body text-sm text-ink">
            {d.description}
          </p>
          {d.immediateMeasures && (
            <p className="font-body text-xs text-ink-muted">
              Medidas imediatas: {d.immediateMeasures}
            </p>
          )}
        </Section>
      )}
      {(d.photoFileIds?.length ?? 0) > 0 && (
        <Section title="Fotografias">
          <div className="flex flex-wrap gap-2">
            {d.photoFileIds?.map((fid, i) => (
              <Button
                key={fid}
                size="sm"
                intent="secondary"
                type="button"
                onClick={() => void downloadIncidentPhoto(id, fid)}
              >
                Foto {i + 1}
              </Button>
            ))}
          </div>
        </Section>
      )}
      {d.people && d.people.length > 0 && (
        <Section title="Pessoas envolvidas">
          <p className="font-body text-sm text-ink">
            {d.people
              .map(
                (p) =>
                  `${p.externalName ?? `#${p.userId}`} (${p.role === 'INJURED' ? 'sinistrado' : p.role === 'WITNESS' ? 'testemunha' : 'envolvido'})`,
              )
              .join(', ')}
          </p>
        </Section>
      )}

      {d.canManage && (
        <>
          <Section title="Fluxo">
            <div className="flex flex-wrap gap-2">
              {next && (
                <Button
                  size="sm"
                  type="button"
                  loading={advance.isPending}
                  onClick={() =>
                    advance.mutate(
                      { id, status: next },
                      { onSuccess: ok('Estado atualizado'), onError: fail },
                    )
                  }
                >
                  Avançar para «{INCIDENT_STATUS[next].label}»
                </Button>
              )}
              {d.status === 'CLOSED' && (
                <Button
                  size="sm"
                  intent="secondary"
                  type="button"
                  onClick={() =>
                    advance.mutate(
                      { id, status: 'ACTIONS_IN_PROGRESS' },
                      { onSuccess: ok('Reaberta'), onError: fail },
                    )
                  }
                >
                  Reabrir
                </Button>
              )}
            </div>
          </Section>

          <Section title="Classificação e baixa">
            <div className="grid gap-3 sm:grid-cols-4">
              <FormField label="Natureza da lesão" htmlFor="inc-injury">
                <Input
                  id="inc-injury"
                  value={injury}
                  onChange={(e) => setInjury(e.target.value)}
                />
              </FormField>
              <FormField label="Parte do corpo" htmlFor="inc-body">
                <Input
                  id="inc-body"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
              </FormField>
              <FormField label="Dias de baixa" htmlFor="inc-lost">
                <Input
                  id="inc-lost"
                  type="number"
                  min={0}
                  value={lost}
                  onChange={(e) => setLost(e.target.value)}
                />
              </FormField>
              <FormField label="Custo" htmlFor="inc-cost">
                <Input
                  id="inc-cost"
                  inputMode="decimal"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                />
              </FormField>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                intent="secondary"
                type="button"
                loading={update.isPending}
                onClick={() =>
                  update.mutate(
                    {
                      id,
                      injuryNature: optStr(injury),
                      bodyPart: optStr(body),
                      lostDays: optNum(lost),
                      cost: optStr(cost),
                    },
                    { onSuccess: ok('Classificação guardada'), onError: fail },
                  )
                }
              >
                Guardar classificação
              </Button>
              <Button
                size="sm"
                intent="ghost"
                type="button"
                onClick={() =>
                  update.mutate(
                    {
                      id,
                      sickLeave: 'RETURNED',
                      returnedAt: new Date().toISOString(),
                    },
                    {
                      onSuccess: ok(
                        'Regresso registado; avaliação de retorno pedida',
                      ),
                      onError: fail,
                    },
                  )
                }
              >
                Registar regresso ao trabalho
              </Button>
            </div>
          </Section>

          <Section title="Investigação">
            <div className="flex flex-wrap items-end gap-2">
              <FormField label="Responsável (id)" htmlFor="inv-resp">
                <Input
                  id="inv-resp"
                  type="number"
                  value={respId}
                  onChange={(e) => setRespId(e.target.value)}
                />
              </FormField>
              <Button
                size="sm"
                intent="secondary"
                type="button"
                onClick={() => {
                  const rid = optNum(respId);
                  if (!rid)
                    return notify({
                      title: 'Indique o responsável.',
                      intent: 'danger',
                    });
                  upsert.mutate(
                    { id, responsibleId: rid },
                    { onSuccess: ok('Investigação guardada'), onError: fail },
                  );
                }}
              >
                {d.investigation ? 'Atualizar' : 'Abrir investigação'}
              </Button>
            </div>
            {d.investigation && (
              <>
                <ListCard>
                  {d.investigation.causes.map((c) => (
                    <RowItem
                      key={c.id}
                      title={c.description}
                      right={
                        <>
                          <Badge>
                            {c.level === 'ROOT'
                              ? 'Causa de fundo'
                              : 'Causa imediata'}
                          </Badge>
                          <Badge>
                            {c.factor === 'HUMAN'
                              ? 'Humano'
                              : c.factor === 'TECHNICAL'
                                ? 'Técnico'
                                : 'Organizacional'}
                          </Badge>
                        </>
                      }
                    />
                  ))}
                </ListCard>
                <div className="grid gap-2 sm:grid-cols-[1fr_140px_160px_auto] sm:items-end">
                  <FormField label="Nova causa" htmlFor="cause-text">
                    <Input
                      id="cause-text"
                      value={causeText}
                      onChange={(e) => setCauseText(e.target.value)}
                    />
                  </FormField>
                  <FormField label="Nível" htmlFor="cause-level">
                    <NativeSelect
                      id="cause-level"
                      className="w-full"
                      value={causeLevel}
                      onChange={(e) =>
                        setCauseLevel(e.target.value as 'IMMEDIATE' | 'ROOT')
                      }
                    >
                      <option value="ROOT">De fundo</option>
                      <option value="IMMEDIATE">Imediata</option>
                    </NativeSelect>
                  </FormField>
                  <FormField label="Fator" htmlFor="cause-factor">
                    <NativeSelect
                      id="cause-factor"
                      className="w-full"
                      value={causeFactor}
                      onChange={(e) =>
                        setCauseFactor(
                          e.target.value as
                            'HUMAN' | 'TECHNICAL' | 'ORGANIZATIONAL',
                        )
                      }
                    >
                      <option value="HUMAN">Humano</option>
                      <option value="TECHNICAL">Técnico</option>
                      <option value="ORGANIZATIONAL">Organizacional</option>
                    </NativeSelect>
                  </FormField>
                  <Button
                    size="sm"
                    type="button"
                    onClick={() => {
                      if (!causeText.trim()) return;
                      addCause.mutate(
                        {
                          id,
                          level: causeLevel,
                          factor: causeFactor,
                          description: causeText.trim(),
                        },
                        {
                          onSuccess: () => {
                            setCauseText('');
                            ok('Causa adicionada')();
                          },
                          onError: fail,
                        },
                      );
                    }}
                  >
                    Adicionar
                  </Button>
                </div>
                {!d.investigation.completedAt && (
                  <Button
                    size="sm"
                    intent="secondary"
                    type="button"
                    onClick={() =>
                      completeInv.mutate(id, {
                        onSuccess: ok('Investigação concluída'),
                        onError: fail,
                      })
                    }
                  >
                    Concluir investigação
                  </Button>
                )}
              </>
            )}
          </Section>
        </>
      )}

      <Section title="Ações corretivas e preventivas">
        {d.actions.length === 0 ? (
          <p className="font-body text-sm text-ink-muted">Sem ações.</p>
        ) : (
          <ListCard>
            {d.actions.map((a) => (
              <RowItem
                key={a.id}
                title={a.title}
                subtitle={`Prazo ${formatDate(a.dueAt)}`}
                right={
                  <>
                    <StatusPill map={ACTION_STATUS} value={a.status} />
                    {d.canManage && a.status === 'OPEN' && (
                      <Button
                        size="xs"
                        intent="ghost"
                        type="button"
                        onClick={() =>
                          updAction.mutate(
                            { id: a.id, status: 'IN_PROGRESS' },
                            { onError: fail },
                          )
                        }
                      >
                        Iniciar
                      </Button>
                    )}
                    {d.canManage &&
                      (a.status === 'OPEN' || a.status === 'IN_PROGRESS') && (
                        <Button
                          size="xs"
                          intent="ghost"
                          type="button"
                          onClick={() => setClosing({ id: a.id, mode: 'DONE' })}
                        >
                          Concluir
                        </Button>
                      )}
                    {d.canManage && a.status === 'DONE' && (
                      <Button
                        size="xs"
                        intent="ghost"
                        type="button"
                        onClick={() =>
                          setClosing({ id: a.id, mode: 'VERIFIED' })
                        }
                      >
                        Verificar eficácia
                      </Button>
                    )}
                  </>
                }
              />
            ))}
          </ListCard>
        )}
        {d.canManage && (
          <Button
            size="sm"
            intent="secondary"
            type="button"
            onClick={() => setNewAction(true)}
          >
            Nova ação
          </Button>
        )}
      </Section>

      {d.canManage && d.notifications.length > 0 && (
        <Section title="Comunicações a entidades">
          <ListCard>
            {d.notifications.map((n) => (
              <RowItem
                key={n.id}
                title={n.entity.name}
                subtitle={
                  n.dueAt
                    ? `Prazo ${formatDateTime(n.dueAt)}`
                    : 'Prazo por configurar'
                }
                right={
                  <>
                    <Badge
                      intent={n.status === 'PENDING' ? 'warning' : 'success'}
                    >
                      {n.status === 'PENDING'
                        ? 'Por comunicar'
                        : n.status === 'SENT'
                          ? 'Comunicado'
                          : 'Confirmado'}
                    </Badge>
                    {n.status === 'PENDING' && (
                      <FileAttach
                        label=""
                        purpose="HS_EVIDENCE"
                        value={proofs[n.id] ?? []}
                        onChange={(f) => setProofs({ ...proofs, [n.id]: f })}
                      />
                    )}
                    {n.status === 'PENDING' && (
                      <Button
                        size="xs"
                        intent="ghost"
                        type="button"
                        onClick={() =>
                          updNotif.mutate(
                            {
                              incidentId: id,
                              id: n.id,
                              status: 'SENT',
                              proofFileId: proofs[n.id]?.[0]?.id,
                            },
                            {
                              onSuccess: ok('Comunicação registada'),
                              onError: fail,
                            },
                          )
                        }
                      >
                        Marcar como comunicado
                      </Button>
                    )}
                  </>
                }
              />
            ))}
          </ListCard>
        </Section>
      )}

      {d.canManage && (
        <Section title="Linha do tempo">
          <QueryBoundary query={timeline}>
            {(events) => (
              <ul className="space-y-1">
                {events.map((e, i) => (
                  <li
                    key={`${e.at}-${i}`}
                    className="font-body text-xs text-ink-muted"
                  >
                    <span className="font-semibold text-ink">
                      {formatDateTime(e.at)}
                    </span>{' '}
                    · {e.label}
                  </li>
                ))}
              </ul>
            )}
          </QueryBoundary>
        </Section>
      )}
      {newAction && (
        <ActionForm incidentId={id} onClose={() => setNewAction(false)} />
      )}
      {closing && (
        <CloseActionForm
          actionId={closing.id}
          mode={closing.mode}
          onClose={() => setClosing(null)}
        />
      )}
    </div>
  );
}

export function IncidentDetailModal({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const detail = useIncident(id);
  return (
    <FormModal
      title="Ocorrência"
      onClose={onClose}
      onSubmit={onClose}
      readOnly
      wide
    >
      <QueryBoundary
        query={detail}
        errorTitle="Não foi possível carregar a ocorrência"
      >
        {(d) => <Body d={d} id={id} />}
      </QueryBoundary>
    </FormModal>
  );
}
