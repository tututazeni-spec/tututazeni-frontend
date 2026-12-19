// components/labour-relations/DisciplinaryInstruction.tsx
// Secções de instrução do processo disciplinar (11.2): diligências, provas com cadeia de custódia,
// audiências, pareceres jurídicos e suspensão preventiva. O backend decide quem pode escrever
// em cada fase; aqui só se esconde o que o perfil nunca poderia fazer.
'use client';

import { useState } from 'react';
import { FormModal, StatusPill } from '@/components/compliance/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import {
  useAddLrDiligence,
  useAddLrEvidence,
  useAddLrHearing,
  useAddLrOpinion,
  useEndLrSuspension,
  useProposeLrSuspension,
  useResolveLrSuspension,
  useUpdateLrHearing,
  useUploadLrEvidenceFile,
  useVoidLrEvidence,
} from '@/hooks/useLabourRelations';
import { readFileAsDataUrl } from '@/lib/careersApi';
import { downloadFromApi } from '@/lib/download';
import { formatDate, formatDateTime } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import { DILIGENCE_KIND, HEARING_STATUS, PROPOSAL_STATUS } from './constants';
import { Muted, Section, Text } from './DisciplinaryParts';
import type {
  LrDiligenceKind,
  LrDisciplinaryDetail,
  LrHearingStatus,
} from './types';

interface Props {
  c: LrDisciplinaryDetail;
  /** Pode registar (instrutor/RH na fase de instrução). */
  canWrite: boolean;
  /** Pode decidir/aprovar (Admin/RH). */
  canManage: boolean;
}

/** Janela de data/hora local → ISO. */
const iso = (local: string) => new Date(local).toISOString();

export function DisciplinaryInstruction({ c, canWrite, canManage }: Props) {
  return (
    <div className="space-y-5">
      <Diligences c={c} canWrite={canWrite} />
      <Evidences c={c} canWrite={canWrite} canManage={canManage} />
      <Hearings c={c} canWrite={canWrite} />
      <Opinions c={c} canWrite={canWrite} />
      <Suspensions c={c} canWrite={canWrite} canManage={canManage} />
    </div>
  );
}

// ── Diligências ──
function Diligences({ c, canWrite }: Pick<Props, 'c' | 'canWrite'>) {
  const [open, setOpen] = useState(false);
  const list = c.diligences ?? [];
  return (
    <Section
      title="Diligências"
      action={
        canWrite && (
          <Button intent="ghost" onClick={() => setOpen(true)}>
            Registar diligência
          </Button>
        )
      }
    >
      {list.length === 0 ? (
        <Muted>Ainda sem diligências registadas.</Muted>
      ) : (
        <ul className="divide-y divide-line">
          {list.map((d) => (
            <li key={d.id} className="py-2">
              <p className="font-body text-sm font-semibold text-ink">
                {DILIGENCE_KIND[d.kind]}
                {d.personName ? ` · ${d.personName}` : ''}
              </p>
              <p className="font-body text-xs text-ink-muted">
                {formatDateTime(d.performedAt)}
              </p>
              <Text>{d.description}</Text>
            </li>
          ))}
        </ul>
      )}
      {open && <DiligenceModal id={c.id} onClose={() => setOpen(false)} />}
    </Section>
  );
}

function DiligenceModal({ id, onClose }: { id: string; onClose: () => void }) {
  const notify = useToast();
  const add = useAddLrDiligence(id);
  const [kind, setKind] = useState<LrDiligenceKind>('INTERVIEW');
  const [person, setPerson] = useState('');
  const [when, setWhen] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    setError('');
    if (!when) return setError('Indique quando foi realizada.');
    if (!text.trim()) return setError('Descreva a diligência.');
    add.mutate(
      {
        kind,
        description: text.trim(),
        personName: person.trim() || undefined,
        performedAt: iso(when),
      },
      {
        onSuccess: () => {
          notify({ title: 'Diligência registada', intent: 'success' });
          onClose();
        },
        onError: (e) => setError(e.message || 'Não foi possível registar.'),
      },
    );
  };
  return (
    <FormModal
      title="Registar diligência"
      onClose={onClose}
      onSubmit={submit}
      pending={add.isPending}
      error={error}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Tipo" htmlFor="dil-kind">
          <NativeSelect
            id="dil-kind"
            className="w-full"
            value={kind}
            onChange={(e) => setKind(e.target.value as LrDiligenceKind)}
          >
            {Object.entries(DILIGENCE_KIND).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Realizada em" htmlFor="dil-when">
          <Input
            id="dil-when"
            type="datetime-local"
            value={when}
            onChange={(e) => setWhen(e.target.value)}
          />
        </FormField>
      </div>
      <FormField label="Pessoa ouvida (opcional)" htmlFor="dil-person">
        <Input
          id="dil-person"
          value={person}
          onChange={(e) => setPerson(e.target.value)}
        />
      </FormField>
      <FormField label="Descrição / depoimento" htmlFor="dil-text">
        <Textarea
          id="dil-text"
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

// ── Provas ──
function Evidences({ c, canWrite, canManage }: Props) {
  const notify = useToast();
  const [open, setOpen] = useState(false);
  const [voiding, setVoiding] = useState<string | null>(null);
  const list = c.evidences ?? [];

  const download = (evidenceId: string, name: string) =>
    downloadFromApi(
      `/labour-relations/disciplinary/${c.id}/evidences/${evidenceId}/file`,
      { fallbackName: name },
    ).catch((e: Error) => notify({ title: e.message, intent: 'danger' }));

  return (
    <Section
      title="Provas (cadeia de custódia)"
      action={
        canWrite && (
          <Button intent="ghost" onClick={() => setOpen(true)}>
            Juntar prova
          </Button>
        )
      }
    >
      {list.length === 0 ? (
        <Muted>Ainda sem provas juntas.</Muted>
      ) : (
        <ul className="divide-y divide-line">
          {list.map((e) => (
            <li
              key={e.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2"
            >
              <div className="min-w-0">
                <p className="font-body text-sm font-semibold text-ink">
                  {e.name}
                  {e.voidedAt && (
                    <span className="ml-2 text-xs font-normal text-danger-ink">
                      anulada
                    </span>
                  )}
                </p>
                <p className="font-body text-xs text-ink-muted">
                  {e.source === 'DEFENSE' ? 'Defesa' : 'Instrução'} · juntada em{' '}
                  {formatDate(e.createdAt)}
                  {e.sharedWithParty ? ' · visível ao colaborador' : ''}
                </p>
                {e.sha256 && (
                  <p className="break-all font-mono text-[11px] text-ink-muted">
                    SHA-256 {e.sha256}
                  </p>
                )}
                {e.voidReason && (
                  <p className="font-body text-xs text-danger-ink">
                    Motivo: {e.voidReason}
                  </p>
                )}
              </div>
              <div className="flex gap-1">
                {e.fileId && !e.voidedAt && (
                  <Button intent="ghost" onClick={() => download(e.id, e.name)}>
                    Descarregar
                  </Button>
                )}
                {e.fileUrl && !e.voidedAt && (
                  <Button
                    intent="ghost"
                    onClick={() =>
                      window.open(e.fileUrl ?? '', '_blank', 'noopener')
                    }
                  >
                    Abrir ligação
                  </Button>
                )}
                {canManage && !e.voidedAt && (
                  <Button intent="ghost" onClick={() => setVoiding(e.id)}>
                    Anular
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {open && <EvidenceModal id={c.id} onClose={() => setOpen(false)} />}
      {voiding && (
        <VoidEvidenceModal
          id={c.id}
          evidenceId={voiding}
          onClose={() => setVoiding(null)}
        />
      )}
    </Section>
  );
}

export function EvidenceModal({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const notify = useToast();
  const add = useAddLrEvidence(id);
  const upload = useUploadLrEvidenceFile();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [shared, setShared] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setError('');
    if (!name.trim()) return setError('Dê um nome à prova.');
    if (!file) return setError('Escolha o ficheiro da prova.');
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const stored = await upload.mutateAsync({
        fileName: file.name,
        dataUrl,
      });
      add.mutate(
        {
          name: name.trim(),
          description: description.trim() || undefined,
          fileId: stored.id,
          mimeType: stored.mimeType,
          sha256: stored.sha256,
          sharedWithParty: shared,
        },
        {
          onSuccess: () => {
            notify({ title: 'Prova junta ao processo', intent: 'success' });
            onClose();
          },
          onError: (e) => setError(e.message || 'Não foi possível juntar.'),
        },
      );
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Não foi possível carregar o ficheiro.',
      );
    }
  };

  return (
    <FormModal
      title="Juntar prova"
      description="A prova não pode ser editada nem apagada depois de junta; só anulada, com motivo."
      onClose={onClose}
      onSubmit={() => void submit()}
      pending={add.isPending || upload.isPending}
      error={error}
      submitLabel="Juntar"
    >
      <FormField label="Nome" htmlFor="ev-name">
        <Input
          id="ev-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </FormField>
      <FormField label="Descrição (opcional)" htmlFor="ev-desc">
        <Textarea
          id="ev-desc"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </FormField>
      <FormField label="Ficheiro" htmlFor="ev-file">
        <Input
          id="ev-file"
          type="file"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </FormField>
      <label className="flex items-center gap-2 font-body text-sm text-ink">
        <Checkbox
          checked={shared}
          onChange={(e) => setShared(e.target.checked)}
        />
        Mostrar ao colaborador visado (contraditório)
      </label>
    </FormModal>
  );
}

function VoidEvidenceModal({
  id,
  evidenceId,
  onClose,
}: {
  id: string;
  evidenceId: string;
  onClose: () => void;
}) {
  const notify = useToast();
  const voidIt = useVoidLrEvidence(id);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    setError('');
    if (reason.trim().length < 10)
      return setError('Indique o motivo (mínimo 10 caracteres).');
    voidIt.mutate(
      { evidenceId, reason: reason.trim() },
      {
        onSuccess: () => {
          notify({ title: 'Prova anulada', intent: 'success' });
          onClose();
        },
        onError: (e) => setError(e.message || 'Não foi possível anular.'),
      },
    );
  };
  return (
    <FormModal
      title="Anular prova"
      description="A prova fica no histórico, marcada como anulada, com o motivo."
      onClose={onClose}
      onSubmit={submit}
      pending={voidIt.isPending}
      error={error}
    >
      <FormField label="Motivo" htmlFor="ev-void">
        <Textarea
          id="ev-void"
          rows={4}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

// ── Audiências ──
function Hearings({ c, canWrite }: Pick<Props, 'c' | 'canWrite'>) {
  const [open, setOpen] = useState(false);
  const [minutesFor, setMinutesFor] = useState<string | null>(null);
  const update = useUpdateLrHearing(c.id);
  const notify = useToast();
  const list = c.hearings ?? [];

  const setStatus = (hearingId: string, status: LrHearingStatus) =>
    update.mutate(
      { hearingId, status },
      { onError: (e) => notify({ title: e.message, intent: 'danger' }) },
    );

  return (
    <Section
      title="Audiências"
      action={
        canWrite && (
          <Button intent="ghost" onClick={() => setOpen(true)}>
            Agendar audiência
          </Button>
        )
      }
    >
      {list.length === 0 ? (
        <Muted>Ainda sem audiências.</Muted>
      ) : (
        <ul className="divide-y divide-line">
          {list.map((h) => (
            <li key={h.id} className="space-y-1 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-body text-sm font-semibold text-ink">
                  {formatDateTime(h.scheduledAt)}
                  {h.location ? ` · ${h.location}` : ''}
                </p>
                <Badge>{HEARING_STATUS[h.status]}</Badge>
              </div>
              {h.minutes && <Text>{h.minutes}</Text>}
              {canWrite && h.status === 'SCHEDULED' && (
                <div className="flex gap-1">
                  <Button intent="ghost" onClick={() => setMinutesFor(h.id)}>
                    Registar ata e realizada
                  </Button>
                  <Button
                    intent="ghost"
                    onClick={() => setStatus(h.id, 'CANCELLED')}
                  >
                    Cancelar
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {open && <HearingModal id={c.id} onClose={() => setOpen(false)} />}
      {minutesFor && (
        <MinutesModal
          id={c.id}
          hearingId={minutesFor}
          onClose={() => setMinutesFor(null)}
        />
      )}
    </Section>
  );
}

function HearingModal({ id, onClose }: { id: string; onClose: () => void }) {
  const notify = useToast();
  const add = useAddLrHearing(id);
  const [when, setWhen] = useState('');
  const [location, setLocation] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    setError('');
    if (!when) return setError('Indique a data e hora.');
    add.mutate(
      { scheduledAt: iso(when), location: location.trim() || undefined },
      {
        onSuccess: () => {
          notify({ title: 'Audiência agendada', intent: 'success' });
          onClose();
        },
        onError: (e) => setError(e.message || 'Não foi possível agendar.'),
      },
    );
  };
  return (
    <FormModal
      title="Agendar audiência"
      onClose={onClose}
      onSubmit={submit}
      pending={add.isPending}
      error={error}
      submitLabel="Agendar"
    >
      <FormField label="Data e hora" htmlFor="hr-when">
        <Input
          id="hr-when"
          type="datetime-local"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
        />
      </FormField>
      <FormField label="Local" htmlFor="hr-loc">
        <Input
          id="hr-loc"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

function MinutesModal({
  id,
  hearingId,
  onClose,
}: {
  id: string;
  hearingId: string;
  onClose: () => void;
}) {
  const notify = useToast();
  const update = useUpdateLrHearing(id);
  const [minutes, setMinutes] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    setError('');
    if (minutes.trim().length < 5) return setError('Escreva a ata.');
    update.mutate(
      { hearingId, status: 'HELD', minutes: minutes.trim() },
      {
        onSuccess: () => {
          notify({
            title: 'Audiência registada como realizada',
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
      title="Ata da audiência"
      onClose={onClose}
      onSubmit={submit}
      pending={update.isPending}
      error={error}
    >
      <FormField label="Ata" htmlFor="hr-minutes">
        <Textarea
          id="hr-minutes"
          rows={6}
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

// ── Pareceres jurídicos ──
function Opinions({ c, canWrite }: Pick<Props, 'c' | 'canWrite'>) {
  const [open, setOpen] = useState(false);
  const list = c.opinions ?? [];
  return (
    <Section
      title="Pareceres jurídicos"
      action={
        canWrite && (
          <Button intent="ghost" onClick={() => setOpen(true)}>
            Anexar parecer
          </Button>
        )
      }
    >
      {list.length === 0 ? (
        <Muted>
          Sem pareceres. O sistema não substitui a análise jurídica.
        </Muted>
      ) : (
        <ul className="divide-y divide-line">
          {list.map((o) => (
            <li key={o.id} className="py-2">
              <p className="font-body text-xs text-ink-muted">
                {formatDate(o.createdAt)}
              </p>
              <Text>{o.text}</Text>
            </li>
          ))}
        </ul>
      )}
      {open && <OpinionModal id={c.id} onClose={() => setOpen(false)} />}
    </Section>
  );
}

function OpinionModal({ id, onClose }: { id: string; onClose: () => void }) {
  const notify = useToast();
  const add = useAddLrOpinion(id);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    setError('');
    if (text.trim().length < 5) return setError('Escreva o parecer.');
    add.mutate(
      { text: text.trim() },
      {
        onSuccess: () => {
          notify({ title: 'Parecer anexado', intent: 'success' });
          onClose();
        },
        onError: (e) => setError(e.message || 'Não foi possível anexar.'),
      },
    );
  };
  return (
    <FormModal
      title="Anexar parecer jurídico"
      onClose={onClose}
      onSubmit={submit}
      pending={add.isPending}
      error={error}
    >
      <FormField label="Parecer" htmlFor="op-text">
        <Textarea
          id="op-text"
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

// ── Suspensão preventiva ──
function Suspensions({ c, canWrite, canManage }: Props) {
  const notify = useToast();
  const [open, setOpen] = useState(false);
  const resolve = useResolveLrSuspension(c.id);
  const end = useEndLrSuspension(c.id);
  const list = c.suspensions ?? [];
  const fail = (e: Error) => notify({ title: e.message, intent: 'danger' });

  return (
    <Section
      title="Suspensão preventiva"
      action={
        canManage && (
          <Button intent="ghost" onClick={() => setOpen(true)}>
            Propor suspensão
          </Button>
        )
      }
    >
      {list.length === 0 ? (
        <Muted>Sem suspensão preventiva.</Muted>
      ) : (
        <ul className="divide-y divide-line">
          {list.map((s) => (
            <li key={s.id} className="space-y-1 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-body text-sm font-semibold text-ink">
                  Desde {formatDate(s.startDate)}
                  {s.endDate ? ` até ${formatDate(s.endDate)}` : ''}
                  {s.endedAt ? ` · terminada em ${formatDate(s.endedAt)}` : ''}
                </p>
                <StatusPill map={PROPOSAL_STATUS} value={s.status} />
              </div>
              <Text>{s.reason}</Text>
              {canWrite && s.status === 'PENDING' && (
                <div className="flex gap-1">
                  <Button
                    intent="ghost"
                    loading={resolve.isPending}
                    onClick={() =>
                      resolve.mutate(
                        { suspensionId: s.id, approve: true },
                        { onError: fail },
                      )
                    }
                  >
                    Aprovar
                  </Button>
                  <Button
                    intent="ghost"
                    loading={resolve.isPending}
                    onClick={() =>
                      resolve.mutate(
                        { suspensionId: s.id, approve: false },
                        { onError: fail },
                      )
                    }
                  >
                    Rejeitar
                  </Button>
                </div>
              )}
              {canManage && s.status === 'CONFIRMED' && !s.endedAt && (
                <Button
                  intent="ghost"
                  loading={end.isPending}
                  onClick={() => end.mutate(s.id, { onError: fail })}
                >
                  Terminar suspensão
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {open && <SuspensionModal id={c.id} onClose={() => setOpen(false)} />}
    </Section>
  );
}

function SuspensionModal({ id, onClose }: { id: string; onClose: () => void }) {
  const notify = useToast();
  const propose = useProposeLrSuspension(id);
  const [reason, setReason] = useState('');
  const [start, setStart] = useState('');
  const [endDate, setEndDate] = useState('');
  const [error, setError] = useState('');
  const day = (v: string) => new Date(`${v}T12:00:00`).toISOString();
  const submit = () => {
    setError('');
    if (reason.trim().length < 10)
      return setError('Indique o motivo (mínimo 10 caracteres).');
    if (!start) return setError('Indique a data de início.');
    propose.mutate(
      {
        reason: reason.trim(),
        startDate: day(start),
        endDate: endDate ? day(endDate) : undefined,
      },
      {
        onSuccess: () => {
          notify({
            title: 'Suspensão proposta',
            description: 'Aguarda a aprovação de outra pessoa.',
            intent: 'success',
          });
          onClose();
        },
        onError: (e) => setError(e.message || 'Não foi possível propor.'),
      },
    );
  };
  return (
    <FormModal
      title="Propor suspensão preventiva"
      description="Quem propõe não pode aprovar: a aprovação é feita por outra pessoa."
      onClose={onClose}
      onSubmit={submit}
      pending={propose.isPending}
      error={error}
      submitLabel="Propor"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Início" htmlFor="sus-start">
          <Input
            id="sus-start"
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </FormField>
        <FormField label="Fim previsto (opcional)" htmlFor="sus-end">
          <Input
            id="sus-end"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </FormField>
      </div>
      <FormField label="Motivo" htmlFor="sus-reason">
        <Textarea
          id="sus-reason"
          rows={4}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}
