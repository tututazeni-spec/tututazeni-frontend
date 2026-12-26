// components/health-safety/EmergencyPlanPanel.tsx
// Plano de emergência (política do tipo «Plano de emergência»): brigada, pontos de encontro,
// contactos e simulacros. Cada simulacro cria um Evento (inscrições e presenças ficam em Eventos).
// Todos leem o plano publicado; só Admin/RH e técnico de SST alteram.
'use client';

import { useState } from 'react';
import {
  FormModal,
  StatusPill,
  optNum,
  optStr,
} from '@/components/compliance/shared';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  useAddBrigadeMember,
  useCancelDrill,
  useCompleteDrill,
  useCreateAssemblyPoint,
  useCreateEmergencyContact,
  useEmergencyPlan,
  useRemoveBrigadeMember,
  useRemoveEmergencyContact,
  useScheduleDrill,
} from '@/hooks/useHealthSafety';
import { formatDate, formatDateTime } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import { BRIGADE_ROLE, DRILL_STATUS } from './constants';
import {
  errMsg,
  ListCard,
  RowItem,
  UserField,
  type DirectoryUser,
} from './HsParts';
import type { EmergencyDrill, HsBrigadeRole } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

type Dlg = 'member' | 'point' | 'contact' | 'drill' | null;

function SectionHead({
  title,
  action,
}: {
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h4 className="font-display text-sm font-bold text-ink">{title}</h4>
      {action}
    </div>
  );
}

function MemberForm({
  planId,
  onClose,
}: {
  planId: string;
  onClose: () => void;
}) {
  const notify = useToast();
  const add = useAddBrigadeMember();
  const [user, setUser] = useState<DirectoryUser | null>(null);
  const [role, setRole] = useState<HsBrigadeRole>('EVACUATION');
  const [deputy, setDeputy] = useState(false);
  const [error, setError] = useState('');
  return (
    <FormModal
      title="Adicionar à brigada"
      onClose={onClose}
      pending={add.isPending}
      error={error}
      onSubmit={() => {
        if (!user) return setError('Escolha o colaborador.');
        add.mutate(
          { planId, userId: user.id, role, isDeputy: deputy },
          {
            onSuccess: () => {
              notify({ title: 'Elemento adicionado', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível adicionar.')),
          },
        );
      }}
    >
      <UserField
        label="Colaborador"
        htmlFor="br-user"
        value={user}
        onChange={setUser}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Função" htmlFor="br-role">
          <NativeSelect
            id="br-role"
            className="w-full"
            value={role}
            onChange={(e) => setRole(e.target.value as HsBrigadeRole)}
          >
            {Object.entries(BRIGADE_ROLE).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Titular ou suplente" htmlFor="br-deputy">
          <NativeSelect
            id="br-deputy"
            className="w-full"
            value={deputy ? 'S' : 'T'}
            onChange={(e) => setDeputy(e.target.value === 'S')}
          >
            <option value="T">Titular</option>
            <option value="S">Suplente</option>
          </NativeSelect>
        </FormField>
      </div>
    </FormModal>
  );
}

function PointForm({
  planId,
  onClose,
}: {
  planId: string;
  onClose: () => void;
}) {
  const notify = useToast();
  const create = useCreateAssemblyPoint();
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [capacity, setCapacity] = useState('');
  const [error, setError] = useState('');
  return (
    <FormModal
      title="Novo ponto de encontro"
      onClose={onClose}
      pending={create.isPending}
      error={error}
      onSubmit={() => {
        if (!name.trim() || !location.trim())
          return setError('Indique o nome e o local.');
        create.mutate(
          {
            planId,
            name: name.trim(),
            location: location.trim(),
            capacity: optNum(capacity),
          },
          {
            onSuccess: () => {
              notify({ title: 'Ponto de encontro criado', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível criar.')),
          },
        );
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Nome" htmlFor="ap-name">
          <Input
            id="ap-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </FormField>
        <FormField label="Capacidade (pessoas)" htmlFor="ap-cap">
          <Input
            id="ap-cap"
            type="number"
            min={1}
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
          />
        </FormField>
      </div>
      <FormField label="Local" htmlFor="ap-loc">
        <Input
          id="ap-loc"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

function ContactForm({
  planId,
  onClose,
}: {
  planId: string;
  onClose: () => void;
}) {
  const notify = useToast();
  const create = useCreateEmergencyContact();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [kind, setKind] = useState('');
  const [error, setError] = useState('');
  return (
    <FormModal
      title="Novo contacto de emergência"
      onClose={onClose}
      pending={create.isPending}
      error={error}
      onSubmit={() => {
        if (!name.trim() || !phone.trim())
          return setError('Indique o nome e o telefone.');
        create.mutate(
          {
            planId,
            name: name.trim(),
            phone: phone.trim(),
            kind: optStr(kind),
          },
          {
            onSuccess: () => {
              notify({ title: 'Contacto criado', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível criar.')),
          },
        );
      }}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField label="Nome" htmlFor="ec-name">
          <Input
            id="ec-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </FormField>
        <FormField label="Telefone" htmlFor="ec-phone">
          <Input
            id="ec-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </FormField>
        <FormField label="Tipo" htmlFor="ec-kind">
          <Input
            id="ec-kind"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          />
        </FormField>
      </div>
    </FormModal>
  );
}

const DRILL_FORM_STEPS = ['Simulacro', 'Cenário'] as const;

function DrillForm({
  planId,
  onClose,
}: {
  planId: string;
  onClose: () => void;
}) {
  const notify = useToast();
  const schedule = useScheduleDrill();
  const [title, setTitle] = useState('');
  const [scenario, setScenario] = useState('');
  const [location, setLocation] = useState('');
  const [when, setWhen] = useState('');
  const [duration, setDuration] = useState('60');
  const [error, setError] = useState('');
  const stepper = useStepper(DRILL_FORM_STEPS);
  return (
    <FormModal
      stepper={stepper}
      title="Agendar simulacro"
      description="Cria um evento para registar as presenças; a brigada fica inscrita."
      onClose={onClose}
      pending={schedule.isPending}
      error={error}
      submitLabel="Agendar"
      onSubmit={() => {
        if (!title.trim()) return setError('Indique o título.');
        if (!when) return setError('Indique a data e hora.');
        schedule.mutate(
          {
            planId,
            title: title.trim(),
            scenario: optStr(scenario),
            location: optStr(location),
            plannedAt: new Date(when).toISOString(),
            durationMin: optNum(duration),
          },
          {
            onSuccess: () => {
              notify({ title: 'Simulacro agendado', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível agendar.')),
          },
        );
      }}
    >
      <StepPanel stepper={stepper} index={0}>
        <FormField label="Título" htmlFor="dr-title">
          <Input
            id="dr-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Data e hora" htmlFor="dr-when">
            <Input
              id="dr-when"
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
            />
          </FormField>
          <FormField label="Duração (min)" htmlFor="dr-dur">
            <Input
              id="dr-dur"
              type="number"
              min={5}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </FormField>
          <FormField label="Local" htmlFor="dr-loc">
            <Input
              id="dr-loc"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField label="Cenário" htmlFor="dr-scn">
          <Textarea
            id="dr-scn"
            rows={3}
            value={scenario}
            onChange={(e) => setScenario(e.target.value)}
          />
        </FormField>
      </StepPanel>
    </FormModal>
  );
}

function CompleteDrillForm({
  drill,
  onClose,
}: {
  drill: EmergencyDrill;
  onClose: () => void;
}) {
  const notify = useToast();
  const done = useCompleteDrill();
  const [seconds, setSeconds] = useState('');
  const [present, setPresent] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  return (
    <FormModal
      title="Registar resultado do simulacro"
      description={drill.title}
      onClose={onClose}
      pending={done.isPending}
      error={error}
      submitLabel="Encerrar simulacro"
      onSubmit={() =>
        done.mutate(
          {
            id: drill.id,
            evacuationSeconds: optNum(seconds),
            presentCount: optNum(present),
            observations: optStr(notes),
          },
          {
            onSuccess: () => {
              notify({ title: 'Simulacro encerrado', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível encerrar.')),
          },
        )
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Tempo de evacuação (segundos)" htmlFor="cd-sec">
          <Input
            id="cd-sec"
            type="number"
            min={1}
            value={seconds}
            onChange={(e) => setSeconds(e.target.value)}
          />
        </FormField>
        <FormField
          label="Presentes"
          htmlFor="cd-present"
          hint="Vazio = as presenças registadas no evento."
        >
          <Input
            id="cd-present"
            type="number"
            min={0}
            value={present}
            onChange={(e) => setPresent(e.target.value)}
          />
        </FormField>
      </div>
      <FormField label="Observações" htmlFor="cd-notes">
        <Textarea
          id="cd-notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

export function EmergencyPlanPanel({ planId }: { planId: string }) {
  const notify = useToast();
  const plan = useEmergencyPlan(planId);
  const removeMember = useRemoveBrigadeMember();
  const removeContact = useRemoveEmergencyContact();
  const cancel = useCancelDrill();
  const [dlg, setDlg] = useState<Dlg>(null);
  const [completing, setCompleting] = useState<EmergencyDrill | null>(null);
  const fail = (e: unknown) =>
    notify({
      title: errMsg(e, 'Não foi possível concluir.'),
      intent: 'danger',
    });

  return (
    <QueryBoundary
      query={plan}
      errorTitle="Não foi possível carregar o plano de emergência"
    >
      {(d) => (
        <div className="space-y-5 border-t border-border pt-4">
          {d.canManage && d.missingRoles.length > 0 && (
            <AlertCard
              variant="warning"
              compact
              title="Brigada incompleta"
              message="Falta designar um titular para cada função da brigada."
              detail={d.missingRoles.map((r) => BRIGADE_ROLE[r]).join(' · ')}
            />
          )}

          <section className="space-y-2">
            <SectionHead
              title="Brigada de emergência"
              action={
                d.canManage && (
                  <Button
                    size="xs"
                    type="button"
                    onClick={() => setDlg('member')}
                  >
                    Adicionar
                  </Button>
                )
              }
            />
            {d.brigade.length === 0 ? (
              <EmptyState title="Ainda não há brigada designada" />
            ) : (
              <ListCard>
                {d.brigade.map((m) => (
                  <RowItem
                    key={m.id}
                    title={m.fullName}
                    subtitle={`${BRIGADE_ROLE[m.role]}${m.isDeputy ? ' · suplente' : ''}`}
                    right={
                      d.canManage && (
                        <Button
                          size="xs"
                          intent="ghostDanger"
                          type="button"
                          onClick={() =>
                            removeMember.mutate(m.id, { onError: fail })
                          }
                        >
                          Remover
                        </Button>
                      )
                    }
                  />
                ))}
              </ListCard>
            )}
          </section>

          <section className="space-y-2">
            <SectionHead
              title="Pontos de encontro"
              action={
                d.canManage && (
                  <Button
                    size="xs"
                    type="button"
                    onClick={() => setDlg('point')}
                  >
                    Adicionar
                  </Button>
                )
              }
            />
            {d.points.length === 0 ? (
              <EmptyState title="Sem pontos de encontro definidos" />
            ) : (
              <ListCard>
                {d.points.map((p) => (
                  <RowItem
                    key={p.id}
                    title={p.name}
                    subtitle={`${p.location}${p.capacity ? ` · até ${p.capacity} pessoas` : ''}`}
                  />
                ))}
              </ListCard>
            )}
          </section>

          <section className="space-y-2">
            <SectionHead
              title="Contactos de emergência"
              action={
                d.canManage && (
                  <Button
                    size="xs"
                    type="button"
                    onClick={() => setDlg('contact')}
                  >
                    Adicionar
                  </Button>
                )
              }
            />
            {d.contacts.length === 0 ? (
              <EmptyState title="Sem contactos de emergência" />
            ) : (
              <ListCard>
                {d.contacts.map((c) => (
                  <RowItem
                    key={c.id}
                    title={`${c.name} · ${c.phone}`}
                    subtitle={c.kind ?? undefined}
                    right={
                      d.canManage && (
                        <Button
                          size="xs"
                          intent="ghostDanger"
                          type="button"
                          onClick={() =>
                            removeContact.mutate(c.id, { onError: fail })
                          }
                        >
                          Remover
                        </Button>
                      )
                    }
                  />
                ))}
              </ListCard>
            )}
          </section>

          <section className="space-y-2">
            <SectionHead
              title="Simulacros"
              action={
                d.canManage && (
                  <Button
                    size="xs"
                    type="button"
                    onClick={() => setDlg('drill')}
                  >
                    Agendar simulacro
                  </Button>
                )
              }
            />
            {d.drills.length === 0 ? (
              <EmptyState title="Ainda não há simulacros" />
            ) : (
              <ListCard>
                {d.drills.map((s) => (
                  <RowItem
                    key={s.id}
                    title={s.title}
                    subtitle={
                      s.status === 'DONE'
                        ? `${formatDate(s.performedAt)} · ${s.presentCount ?? '—'} de ${s.expectedCount ?? '—'} presentes${s.evacuationSeconds ? ` · evacuação em ${Math.round(s.evacuationSeconds / 60)} min` : ''}`
                        : formatDateTime(s.plannedAt)
                    }
                    right={
                      <>
                        <StatusPill map={DRILL_STATUS} value={s.status} />
                        {d.canManage && s.status === 'PLANNED' && (
                          <>
                            <Button
                              size="xs"
                              intent="ghost"
                              type="button"
                              onClick={() => setCompleting(s)}
                            >
                              Registar resultado
                            </Button>
                            <Button
                              size="xs"
                              intent="ghostDanger"
                              type="button"
                              onClick={() =>
                                cancel.mutate(s.id, {
                                  onSuccess: () =>
                                    notify({
                                      title: 'Simulacro cancelado',
                                      intent: 'success',
                                    }),
                                  onError: fail,
                                })
                              }
                            >
                              Cancelar
                            </Button>
                          </>
                        )}
                      </>
                    }
                  />
                ))}
              </ListCard>
            )}
          </section>

          {dlg === 'member' && (
            <MemberForm planId={planId} onClose={() => setDlg(null)} />
          )}
          {dlg === 'point' && (
            <PointForm planId={planId} onClose={() => setDlg(null)} />
          )}
          {dlg === 'contact' && (
            <ContactForm planId={planId} onClose={() => setDlg(null)} />
          )}
          {dlg === 'drill' && (
            <DrillForm planId={planId} onClose={() => setDlg(null)} />
          )}
          {completing && (
            <CompleteDrillForm
              drill={completing}
              onClose={() => setCompleting(null)}
            />
          )}
        </div>
      )}
    </QueryBoundary>
  );
}
