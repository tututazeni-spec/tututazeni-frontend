// components/trainings/manage/SessionsTab.tsx
// Gestão de sessões de uma formação — criar/editar/eliminar. Espelha
// CreateTrainingSessionDto/UpdateTrainingSessionDto (trainings.dto.ts).

'use client';

import { useState } from 'react';
import {
  CalendarClock,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { useApiMutation } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { INVERT_ON_HOVER } from '../buttonStyles';
import { fmtDate } from '../utils';
import { RowCard, RowCardIconButton, RowPill } from './RowCard';
import type { Session, Training } from '../types';
import { Checkbox } from '@/components/ui/Checkbox';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

const MODALITY_ITEMS = [
  { value: 'PRESENTIAL', label: 'Presencial' },
  { value: 'ONLINE', label: 'Online' },
  { value: 'HYBRID', label: 'Híbrida' },
];

const MODALITY_LABEL: Record<string, string> = Object.fromEntries(
  MODALITY_ITEMS.map((m) => [m.value, m.label]),
);

interface SessionsTabProps {
  training: Training;
}

interface SessionFormState {
  title: string;
  sessionDate: string;
  durationMinutes: string;
  modality: string;
  location: string;
  meetingUrl: string;
  maxParticipants: string;
  waitlistEnabled: boolean;
  notes: string;
}

const PLATFORM_ITEMS = [
  { value: 'ZOOM', label: 'Zoom' },
  { value: 'TEAMS', label: 'Teams' },
  { value: 'JITSI', label: 'Jitsi' },
];

const PLATFORM_HINT: Record<string, string> = {
  ZOOM: 'https://zoom.us/j/...',
  TEAMS: 'https://teams.microsoft.com/l/meetup-join/...',
  JITSI: 'https://meet.jit.si/...',
};

/** Deduz a plataforma a partir do link guardado (não há campo próprio no backend). */
function platformFromUrl(url: string): string {
  const u = url.toLowerCase();
  if (u.includes('zoom.')) return 'ZOOM';
  if (u.includes('teams.')) return 'TEAMS';
  if (u.includes('jit.si') || u.includes('jitsi')) return 'JITSI';
  return '';
}

const EMPTY: SessionFormState = {
  title: '',
  sessionDate: '',
  durationMinutes: '90',
  modality: 'PRESENTIAL',
  location: '',
  meetingUrl: '',
  maxParticipants: '0',
  waitlistEnabled: true,
  notes: '',
};

const SESSIONS_TAB_STEPS = ['Sessão', 'Local e capacidade'] as const;

export function SessionsTab({ training }: SessionsTabProps) {
  const confirm = useConfirm();
  const toast = useToast();
  const [editing, setEditing] = useState<Session | 'new' | null>(null);
  const [form, setForm] = useState<SessionFormState>(EMPTY);
  const [platform, setPlatform] = useState('');

  const isRemote = form.modality === 'ONLINE' || form.modality === 'HYBRID';

  const invalidateKeys = [queryKeys.trainings.detail(training.id)];

  const openNew = () => {
    stepper.reset();
    setForm(EMPTY);
    setPlatform('');
    setEditing('new');
  };
  const openEdit = (s: Session) => {
    stepper.reset();
    setForm({
      title: s.title ?? '',
      sessionDate: s.sessionDate.slice(0, 16),
      durationMinutes: String(s.durationMinutes),
      modality: s.modality,
      location: s.location ?? '',
      meetingUrl: s.meetingUrl ?? '',
      maxParticipants: String(s.maxParticipants),
      waitlistEnabled: s.waitlistEnabled,
      notes: '',
    });
    setPlatform(platformFromUrl(s.meetingUrl ?? ''));
    setEditing(s);
  };

  const save = useApiMutation(
    () => {
      const payload = {
        trainingId: training.id,
        title: form.title.trim() || undefined,
        sessionDate: new Date(form.sessionDate).toISOString(),
        durationMinutes: Number(form.durationMinutes) || 60,
        modality: form.modality,
        location: form.location || undefined,
        meetingUrl: isRemote ? form.meetingUrl || undefined : undefined,
        maxParticipants: Number(form.maxParticipants) || 0,
        waitlistEnabled: form.waitlistEnabled,
        notes: form.notes || undefined,
      };
      return editing !== 'new' && editing
        ? apiClient.put(`/trainings/sessions/${editing.id}`, payload)
        : apiClient.post('/trainings/sessions', payload);
    },
    {
      invalidateKeys,
      onSuccess: () => {
        toast({ title: 'Sessão guardada.', intent: 'success' });
        setEditing(null);
      },
      onError: (e) => toast({ title: e.message, intent: 'danger' }),
    },
  );

  const publish = useApiMutation(
    (id: number) => apiClient.patch(`/trainings/sessions/${id}/publish`),
    {
      invalidateKeys,
      onSuccess: () => toast({ title: 'Sessão publicada.', intent: 'success' }),
      onError: (e) => toast({ title: e.message, intent: 'danger' }),
    },
  );

  const remove = useApiMutation(
    (id: number) => apiClient.delete(`/trainings/sessions/${id}`),
    {
      invalidateKeys,
      onSuccess: () => toast({ title: 'Sessão eliminada.', intent: 'success' }),
      onError: (e) => toast({ title: e.message, intent: 'danger' }),
    },
  );

  async function onDelete(s: Session) {
    const ok = await confirm({
      title: `Eliminar sessão de ${fmtDate(s.sessionDate)}?`,
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (ok) remove.mutate(s.id);
  }

  const sessions = training.sessions ?? [];

  const stepper = useStepper(SESSIONS_TAB_STEPS);
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" className={INVERT_ON_HOVER} onClick={openNew}>
          <Plus size={14} strokeWidth={1.75} />
          Nova sessão
        </Button>
      </div>

      {sessions.length === 0 ? (
        <EmptyState
          title="Sem sessões"
          description="Cria a primeira sessão desta formação."
        />
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => {
            const busy = remove.isPending && remove.variables === s.id;
            return (
              <RowCard
                key={s.id}
                variant="bar"
                icon={CalendarClock}
                title={
                  s.title
                    ? `${s.title} · ${fmtDate(s.sessionDate)}`
                    : fmtDate(s.sessionDate)
                }
                badges={
                  <>
                    <RowPill color="#0E9AA7">
                      {MODALITY_LABEL[s.modality] ?? s.modality}
                    </RowPill>
                    {s.published === false && (
                      <RowPill color="#F28C28">Rascunho</RowPill>
                    )}
                    {s.waitlistEnabled && (
                      <RowPill color="#64748B">Lista de espera</RowPill>
                    )}
                  </>
                }
                meta={[
                  {
                    icon: Clock,
                    value: `${s.durationMinutes} min`,
                    label: 'Duração',
                  },
                  { icon: MapPin, value: s.location ?? '—', label: 'Local' },
                  {
                    icon: Users,
                    value:
                      s.maxParticipants > 0
                        ? `${s._count.participants}/${s.maxParticipants}`
                        : s._count.participants,
                    label: 'inscritos',
                  },
                ]}
                actions={
                  <>
                    {s.published === false && (
                      <button
                        type="button"
                        className="inline-flex h-11 items-center justify-center rounded-full bg-white px-5 text-sm font-bold text-[#0F1F3D] transition hover:bg-white/90 disabled:opacity-50"
                        disabled={
                          publish.isPending && publish.variables === s.id
                        }
                        onClick={() => publish.mutate(s.id)}
                      >
                        Publicar
                      </button>
                    )}
                    <RowCardIconButton
                      icon={Pencil}
                      label={`Editar sessão de ${fmtDate(s.sessionDate)}`}
                      onClick={() => openEdit(s)}
                    />
                    <RowCardIconButton
                      icon={Trash2}
                      label={`Eliminar sessão de ${fmtDate(s.sessionDate)}`}
                      danger
                      disabled={busy}
                      onClick={() => onDelete(s)}
                    />
                  </>
                }
              />
            );
          })}
        </div>
      )}

      {editing && (
        <Modal open onOpenChange={(open) => !open && setEditing(null)}>
          <ModalContent
            title={editing === 'new' ? 'Nova sessão' : 'Editar sessão'}
          >
            <ModalSteps stepper={stepper} />
            <div className="mt-4 space-y-4">
              <StepPanel stepper={stepper} index={0}>
                <FormField label="Título da sessão" htmlFor="st-title">
                  <Input
                    id="st-title"
                    value={form.title}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, title: e.target.value }))
                    }
                    maxLength={200}
                    className="w-full"
                  />
                </FormField>
                <FormField label="Data e hora" htmlFor="st-date">
                  <Input
                    id="st-date"
                    type="datetime-local"
                    value={form.sessionDate}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, sessionDate: e.target.value }))
                    }
                    className="w-full"
                  />
                </FormField>
                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Duração (min)" htmlFor="st-duration">
                    <Input
                      id="st-duration"
                      type="number"
                      min={15}
                      value={form.durationMinutes}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          durationMinutes: e.target.value,
                        }))
                      }
                      className="w-full"
                    />
                  </FormField>
                  <FormField label="Modalidade" htmlFor="st-modality">
                    <Select
                      items={MODALITY_ITEMS}
                      value={form.modality}
                      onValueChange={(v) =>
                        setForm((f) => ({ ...f, modality: v }))
                      }
                      className="w-full"
                    />
                  </FormField>
                </div>
              </StepPanel>
              <StepPanel stepper={stepper} index={1}>
                <FormField label="Local/sala" htmlFor="st-location">
                  <Input
                    id="st-location"
                    value={form.location}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, location: e.target.value }))
                    }
                    className="w-full"
                  />
                </FormField>
                {isRemote && (
                  <>
                    <FormField
                      label="Plataforma da reunião"
                      htmlFor="st-platform"
                    >
                      <Select
                        items={PLATFORM_ITEMS}
                        value={platform || undefined}
                        onValueChange={setPlatform}
                        className="w-full"
                        placeholder="Selecionar"
                      />
                    </FormField>
                    <FormField
                      label="Link da reunião (online/híbrida)"
                      htmlFor="st-meetingUrl"
                    >
                      <Input
                        id="st-meetingUrl"
                        placeholder={PLATFORM_HINT[platform]}
                        value={form.meetingUrl}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, meetingUrl: e.target.value }))
                        }
                        className="w-full"
                      />
                    </FormField>
                  </>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    label="Capacidade (0 = ilimitado)"
                    htmlFor="st-max"
                  >
                    <Input
                      id="st-max"
                      type="number"
                      min={0}
                      value={form.maxParticipants}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          maxParticipants: e.target.value,
                        }))
                      }
                      className="w-full"
                    />
                  </FormField>
                  <FormField label=" " htmlFor="st-waitlist">
                    <label className="flex items-center gap-2 pt-2 text-sm text-ink">
                      <Checkbox
                        id="st-waitlist"

                        checked={form.waitlistEnabled}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            waitlistEnabled: e.target.checked,
                          }))
                        }
                      />
                      Lista de espera
                    </label>
                  </FormField>
                </div>
                <FormField label="Notas" htmlFor="st-notes">
                  <Textarea
                    id="st-notes"
                    value={form.notes}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, notes: e.target.value }))
                    }
                    rows={2}
                    className="w-full resize-none"
                  />
                </FormField>
              </StepPanel>
            </div>
            <StepFooter stepper={stepper} onCancel={() => setEditing(null)}>
              <Button
                className="flex-1 justify-center"
                onClick={() => save.mutate(undefined)}
                loading={save.isPending}
                disabled={!form.sessionDate}
              >
                Guardar
              </Button>
            </StepFooter>
          </ModalContent>
        </Modal>
      )}
    </div>
  );
}
