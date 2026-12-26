// components/recruitment/ScheduleInterviewModal.tsx
// Agendar entrevista (spec 2.7): candidatura, tipo, modalidade, data/hora, duração, local ou
// ligação, entrevistadores e prazo da ficha. O backend recusa conflitos de agenda (409) e
// envia convites aos entrevistadores e ao candidato.

'use client';

import { useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import {
  useApplications,
  useScheduleInterview,
  type InterviewInput,
} from '@/hooks/useRecruitment';
import { useToast } from '@/providers/ToastProvider';
import { Button, IconButton } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import { EmployeePicker } from './EmployeePicker';
import { INTERVIEW_MODE_LABEL, INTERVIEW_TYPE_LABEL } from './constants';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

export interface ScheduleInterviewModalProps {
  /** Candidatura já escolhida (ex.: aberta a partir do detalhe da candidatura). */
  applicationId?: string;
  onClose: () => void;
}

interface Picked {
  id: number;
  name: string;
}

const str = (v: string): string | undefined => v.trim() || undefined;
/** `datetime-local` (hora do utilizador) → ISO. */
const iso = (v: string): string => new Date(v).toISOString();

const STEPS = [
  'Candidatura e formato',
  'Data e local',
  'Entrevistadores e notas',
] as const;

export function ScheduleInterviewModal({
  applicationId: presetApp,
  onClose,
}: ScheduleInterviewModalProps) {
  const notify = useToast();
  const schedule = useScheduleInterview();
  const apps = useApplications({ page: 1, limit: 100, status: 'ACTIVE' });
  const [applicationId, setApplicationId] = useState(presetApp ?? '');
  const [type, setType] = useState('HR');
  const [mode, setMode] = useState('ONSITE');
  const [when, setWhen] = useState('');
  const [duration, setDuration] = useState('60');
  const [location, setLocation] = useState('');
  const [link, setLink] = useState('');
  const [due, setDue] = useState('');
  const [notes, setNotes] = useState('');
  const [people, setPeople] = useState<Picked[]>([]);
  const [pickerKey, setPickerKey] = useState(0);
  const [error, setError] = useState('');

  const validateStep = (s: number): string => {
    if (s === 0) {
      if (!applicationId) return 'Escolha a candidatura.';
      const mins = Number(duration);
      if (!Number.isInteger(mins) || mins < 10 || mins > 480) {
        return 'A duração deve ser entre 10 e 480 minutos.';
      }
    }
    if (s === 1) {
      if (!when) return 'Indique a data e hora.';
      if (new Date(when).getTime() < Date.now())
        return 'A data tem de ser futura.';
      if (link.trim() && !/^https?:\/\//i.test(link.trim())) {
        return 'A ligação deve começar por http:// ou https://.';
      }
    }
    if (s === 2 && people.length === 0) {
      return 'Adicione pelo menos um entrevistador.';
    }
    return '';
  };

  const stepper = useStepper(STEPS, validateStep);

  const submit = () => {
    setError('');
    const problem = stepper.steps.map((_, s) => validateStep(s)).find(Boolean);
    if (problem) return setError(problem);
    const mins = Number(duration);
    const body: InterviewInput = {
      applicationId,
      type,
      mode,
      scheduledAt: iso(when),
      durationMinutes: mins,
      location: str(location),
      meetingUrl: str(link),
      participantIds: people.map((p) => p.id),
      scorecardDueAt: due ? iso(due) : undefined,
      notes: str(notes),
    };
    schedule.mutate(body, {
      onSuccess: () => {
        notify({
          title: 'Entrevista agendada e convites enviados',
          intent: 'success',
        });
        onClose();
      },
      onError: (e) =>
        setError(e.message || 'Não foi possível agendar a entrevista.'),
    });
  };

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title="Agendar entrevista"
        description="Os entrevistadores e o candidato recebem o convite automaticamente."
        className="max-h-[90vh] max-w-2xl overflow-y-auto"
      >
        <ModalSteps stepper={stepper} />
        <div className="mt-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink"
            >
              <AlertCircle size={16} strokeWidth={1.75} />
              {error}
            </div>
          )}

          <StepPanel stepper={stepper} index={0}>
            <FormField label="Candidatura *" htmlFor="si-app">
              <NativeSelect
                variant="underline"
                id="si-app"
                className="w-full"
                value={applicationId}
                disabled={Boolean(presetApp)}
                onChange={(e) => setApplicationId(e.target.value)}
              >
                <option value="">— Escolher —</option>
                {(apps.data?.data ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.candidate.fullName}
                    {a.vacancy ? ` · ${a.vacancy.code}` : ''}
                  </option>
                ))}
              </NativeSelect>
            </FormField>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="Tipo *" htmlFor="si-type">
                <NativeSelect
                  variant="underline"
                  id="si-type"
                  className="w-full"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  {Object.entries(INTERVIEW_TYPE_LABEL).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField label="Modalidade" htmlFor="si-mode">
                <NativeSelect
                  variant="underline"
                  id="si-mode"
                  className="w-full"
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                >
                  {Object.entries(INTERVIEW_MODE_LABEL).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField label="Duração (min)" htmlFor="si-dur">
                <Input
                  variant="underline"
                  id="si-dur"
                  type="number"
                  min={10}
                  max={480}
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                />
              </FormField>
            </div>
          </StepPanel>

          <StepPanel stepper={stepper} index={1}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Data e hora *" htmlFor="si-when">
                <Input
                  variant="underline"
                  id="si-when"
                  type="datetime-local"
                  value={when}
                  onChange={(e) => setWhen(e.target.value)}
                />
              </FormField>
              <FormField label="Prazo da ficha de avaliação" htmlFor="si-due">
                <Input
                  variant="underline"
                  id="si-due"
                  type="datetime-local"
                  value={due}
                  onChange={(e) => setDue(e.target.value)}
                />
              </FormField>
              <FormField label="Local" htmlFor="si-loc">
                <Input
                  variant="underline"
                  id="si-loc"
                  value={location}
                  maxLength={300}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </FormField>
              <FormField label="Ligação (Zoom/Teams)" htmlFor="si-link">
                <Input
                  variant="underline"
                  id="si-link"
                  type="url"
                  placeholder="https://"
                  value={link}
                  maxLength={500}
                  onChange={(e) => setLink(e.target.value)}
                />
              </FormField>
            </div>
          </StepPanel>

          <StepPanel stepper={stepper} index={2}>
            <FormField
              label="Entrevistadores *"
              htmlFor="si-people"
              hint="O primeiro adicionado é o líder."
            >
              <div className="space-y-2">
                {people.length > 0 && (
                  <ul className="flex flex-wrap gap-2">
                    {people.map((p) => (
                      <li
                        key={p.id}
                        className="flex items-center gap-1 rounded-pill bg-info py-0.5 pl-3 pr-1 text-sm font-semibold text-white"
                      >
                        {p.name}
                        <IconButton
                          icon={X}
                          label={`Remover ${p.name}`}
                          intent="ghost"
                          size="compact"
                          type="button"
                          onClick={() =>
                            setPeople((l) => l.filter((x) => x.id !== p.id))
                          }
                        />
                      </li>
                    ))}
                  </ul>
                )}
                <EmployeePickerAdd
                  key={pickerKey}
                  onPick={(u) => {
                    if (!people.some((p) => p.id === u.id))
                      setPeople((l) => [...l, u]);
                    setPickerKey((k) => k + 1);
                  }}
                />
              </div>
            </FormField>

            <FormField label="Notas" htmlFor="si-notes">
              <Textarea
                variant="underline"
                id="si-notes"
                rows={2}
                className="w-full"
                maxLength={2000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </FormField>
          </StepPanel>

          <StepFooter stepper={stepper} onCancel={onClose}>
            <Button
              type="button"
              disabled={schedule.isPending}
              onClick={submit}
            >
              {schedule.isPending ? 'A agendar…' : 'Agendar'}
            </Button>
          </StepFooter>
        </div>
      </ModalContent>
    </Modal>
  );
}

/** Picker de uma pessoa que, ao escolher, entrega {id, nome} à lista gerida pelo modal. */
function EmployeePickerAdd({ onPick }: { onPick: (u: Picked) => void }) {
  return (
    <EmployeePicker
      variant="underline"
      id="si-people"
      value={undefined}
      onChange={() => undefined}
      onPick={(u) => onPick({ id: u.id, name: u.fullName })}
      placeholder="Escreva o nome para adicionar…"
    />
  );
}
