// components/compliance/MySpaceTab.tsx
// «O meu espaço» — o que qualquer colaborador pode fazer (documento §3): ler e aceitar as políticas
// que lhe foram atribuídas, gerir os seus consentimentos e reportar um incidente (também anónimo).

'use client';

import { useState } from 'react';
import { BookOpenCheck, ScrollText, ShieldAlert } from 'lucide-react';
import {
  useAcceptPolicy,
  useMyConsents,
  useMyComplianceSummary,
  useMyPolicies,
  useMyPolicy,
  useReportIncident,
  useSetConsent,
} from '@/hooks/useCompliance';
import { formatDate } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import { POLICY_CATEGORY, REPORT_TYPE } from './constants';
import { FormModal, PlainText, SectionTitle } from './shared';
import type { MyConsent, MyPolicy } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

export function MySpaceTab() {
  const [reporting, setReporting] = useState(false);
  const summary = useMyComplianceSummary();
  const pending = summary.data;

  return (
    <div className="space-y-6">
      {pending && pending.policiesPending > 0 && (
        <AlertCard
          variant="warning"
          title="Tem políticas por aceitar"
          message={`Leia e aceite ${pending.policiesPending === 1 ? 'a política' : `as ${pending.policiesPending} políticas`} em baixo para ficar em conformidade.`}
        />
      )}
      {pending && pending.consentsPending > 0 && (
        <AlertCard
          variant="info"
          title="Há consentimentos a rever"
          message="Algumas finalidades precisam da sua decisão ou mudaram de texto desde a última vez."
        />
      )}

      <section className="space-y-3">
        <SectionTitle
          title="As minhas políticas"
          hint="Leia o texto e aceite a versão em vigor."
        />
        <MyPolicies />
      </section>

      <section className="space-y-3">
        <SectionTitle
          title="Os meus consentimentos"
          hint="Pode revogar quando quiser, tão facilmente como concedeu."
        />
        <MyConsents />
      </section>

      <section className="space-y-3">
        <SectionTitle
          title="Reportar um incidente"
          hint="Violação de dados, incumprimento de uma política ou fraude. Pode fazê-lo de forma anónima."
          action={
            <Button
              size="sm"
              intent="secondary"
              onClick={() => setReporting(true)}
            >
              <ShieldAlert size={16} strokeWidth={1.75} />
              Reportar
            </Button>
          }
        />
      </section>

      {reporting && <ReportModal onClose={() => setReporting(false)} />}
    </div>
  );
}

// ─── Políticas ────────────────────────────────────────────────────────────

function MyPolicies() {
  const list = useMyPolicies();
  return (
    <QueryBoundary
      query={list}
      errorTitle="Não foi possível carregar as suas políticas"
    >
      {(policies) =>
        policies.length === 0 ? (
          <EmptyState
            icon={BookOpenCheck}
            title="Sem políticas atribuídas"
            description="Quando a empresa publicar uma política dirigida a si, aparece aqui."
            variant="inline"
          />
        ) : (
          <ul className="divide-y divide-border rounded-card border border-border bg-surface">
            {policies.map((p) => (
              <PolicyRow key={p.id} p={p} />
            ))}
          </ul>
        )
      }
    </QueryBoundary>
  );
}

function PolicyRow({ p }: { p: MyPolicy }) {
  const [open, setOpen] = useState(false);
  const accepted = !!p.acceptedAt;
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="font-body text-sm font-semibold text-ink">{p.title}</p>
        <p className="font-body text-xs text-ink-muted">
          {POLICY_CATEGORY[p.category]} · v{p.version}
          {p.publishedAt ? ` · publicada em ${formatDate(p.publishedAt)}` : ''}
        </p>
      </div>
      <div className="flex items-center gap-3">
        {p.requiresAcceptance &&
          (accepted ? (
            <span className="font-body text-xs font-semibold text-success-ink">
              Aceite em {formatDate(p.acceptedAt)}
            </span>
          ) : (
            <span className="font-body text-xs font-semibold text-warning-ink">
              Por aceitar
            </span>
          ))}
        <Button
          size="sm"
          intent={p.requiresAcceptance && !accepted ? 'primary' : 'secondary'}
          onClick={() => setOpen(true)}
        >
          {p.requiresAcceptance && !accepted ? 'Ler e aceitar' : 'Ler'}
        </Button>
      </div>
      {open && <PolicyReader id={p.id} onClose={() => setOpen(false)} />}
    </li>
  );
}

function PolicyReader({ id, onClose }: { id: string; onClose: () => void }) {
  const notify = useToast();
  const query = useMyPolicy(id);
  const accept = useAcceptPolicy();
  const [read, setRead] = useState(false);
  const [error, setError] = useState('');

  return (
    <FormModal
      title={query.data?.title ?? 'Política'}
      description={
        query.data
          ? `Versão ${query.data.version} · ${POLICY_CATEGORY[query.data.category]}`
          : undefined
      }
      onClose={onClose}
      onSubmit={() =>
        accept.mutate(id, {
          onSuccess: () => {
            notify({ title: 'Política aceite', intent: 'success' });
            onClose();
          },
          onError: (e) => setError(e.message),
        })
      }
      pending={accept.isPending}
      error={error}
      submitLabel="Aceitar política"
      submitDisabled={!read}
      readOnly={
        !query.data || !query.data.requiresAcceptance || !!query.data.acceptedAt
      }
      wide
    >
      <QueryBoundary
        query={query}
        errorTitle="Não foi possível carregar a política"
      >
        {(p) => (
          <>
            <div className="max-h-96 overflow-y-auto rounded-control bg-surface-sunken p-4">
              <PlainText text={p.content} />
            </div>
            {p.requiresAcceptance && !p.acceptedAt && (
              <label className="flex items-center gap-2 font-body text-sm text-ink">
                <Checkbox
                  checked={read}
                  onChange={(e) => setRead(e.target.checked)}
                />
                Li e compreendi esta política
              </label>
            )}
            {p.acceptedAt && (
              <p className="font-body text-sm text-success-ink">
                Aceitou esta versão em {formatDate(p.acceptedAt)}.
              </p>
            )}
          </>
        )}
      </QueryBoundary>
      {/* O botão «Aceitar» só aparece depois de marcar a leitura. */}
      {!read &&
        query.data &&
        query.data.requiresAcceptance &&
        !query.data.acceptedAt && (
          <p className="font-body text-xs text-ink-muted">
            Marque «Li e compreendi» para poder aceitar.
          </p>
        )}
    </FormModal>
  );
}

// ─── Consentimentos ───────────────────────────────────────────────────────

function MyConsents() {
  const list = useMyConsents();
  return (
    <QueryBoundary
      query={list}
      errorTitle="Não foi possível carregar os seus consentimentos"
    >
      {(consents) =>
        consents.length === 0 ? (
          <EmptyState
            icon={ScrollText}
            title="Sem consentimentos pedidos"
            description="A empresa não pede, de momento, nenhum consentimento."
            variant="inline"
          />
        ) : (
          <ul className="space-y-3">
            {consents.map((c) => (
              <ConsentRow key={c.id} c={c} />
            ))}
          </ul>
        )
      }
    </QueryBoundary>
  );
}

function ConsentRow({ c }: { c: MyConsent }) {
  const notify = useToast();
  const set = useSetConsent();
  const toggle = (grant: boolean) =>
    set.mutate(
      { id: c.id, grant },
      {
        onSuccess: () =>
          notify({
            title: grant ? 'Consentimento concedido' : 'Consentimento revogado',
            intent: 'success',
          }),
      },
    );
  return (
    <li className="space-y-2 rounded-card border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-body text-sm font-semibold text-ink">{c.title}</p>
          <p className="font-body text-xs text-ink-muted">
            {c.granted
              ? `Concedido${c.lastChangeAt ? ` em ${formatDate(c.lastChangeAt)}` : ''}`
              : c.outdated
                ? 'O texto mudou: precisa de voltar a consentir'
                : 'Não concedido'}
          </p>
        </div>
        {c.granted ? (
          <Button
            size="sm"
            intent="secondary"
            loading={set.isPending}
            onClick={() => toggle(false)}
          >
            Revogar
          </Button>
        ) : (
          <Button
            size="sm"
            loading={set.isPending}
            onClick={() => toggle(true)}
          >
            Dar consentimento
          </Button>
        )}
      </div>
      <p className="font-body text-sm text-ink">{c.description}</p>
      {c.required && (
        <p className="font-body text-xs text-ink-muted">
          Necessário para usar esta funcionalidade; não afeta o seu contrato de
          trabalho.
        </p>
      )}
    </li>
  );
}

// ─── Reporte de incidente ─────────────────────────────────────────────────

const REPORT_MODAL_STEPS = ['Classificação', 'Descrição'] as const;

function ReportModal({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const report = useReportIncident();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('POLICY_BREACH');
  const [severity, setSeverity] = useState('MEDIUM');
  const [anonymous, setAnonymous] = useState(false);
  const [error, setError] = useState('');

  const submit = () => {
    setError('');
    if (!title.trim() || !description.trim()) {
      return setError('Indique um título e descreva o que aconteceu.');
    }
    report.mutate(
      {
        title: title.trim(),
        description: description.trim(),
        type,
        severity,
        anonymous,
      },
      {
        onSuccess: (r) => {
          notify({
            title: 'Incidente reportado',
            description: `Referência ${r.code}. A equipa de conformidade foi avisada.`,
            intent: 'success',
          });
          onClose();
        },
        onError: (e) =>
          setError(e.message || 'Não foi possível enviar o reporte.'),
      },
    );
  };

  const validateStep = (s: number): string => {
    if (s === 0 && !title.trim()) return 'Indique um título.';
    return '';
  };
  const stepper = useStepper(REPORT_MODAL_STEPS, validateStep);
  return (
    <FormModal
      stepper={stepper}
      title="Reportar um incidente"
      description="A equipa de conformidade recebe o seu reporte e trata-o com confidencialidade."
      onClose={onClose}
      onSubmit={submit}
      pending={report.isPending}
      error={error}
      submitLabel="Enviar reporte"
    >
      <StepPanel stepper={stepper} index={0}>
        <FormField label="Título *" htmlFor="rp-title">
          <Input
            id="rp-title"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Tipo *" htmlFor="rp-type">
            <NativeSelect
              id="rp-type"
              className="w-full"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              {Object.entries(REPORT_TYPE).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Gravidade (a sua perceção)" htmlFor="rp-sev">
            <NativeSelect
              id="rp-sev"
              className="w-full"
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
            >
              <option value="LOW">Baixa</option>
              <option value="MEDIUM">Média</option>
              <option value="HIGH">Alta</option>
            </NativeSelect>
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField label="O que aconteceu *" htmlFor="rp-desc">
          <Textarea
            id="rp-desc"
            rows={6}
            maxLength={5000}
            className="w-full"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </FormField>
        <label className="flex items-start gap-2 font-body text-sm text-ink">
          <Checkbox
            className="mt-0.5"
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
          />
          <span>
            Reportar de forma anónima
            <span className="block text-xs text-ink-muted">
              Não guardamos o seu nome, o seu utilizador nem o seu IP neste
              reporte. Sem identificação, não poderemos pedir-lhe mais
              informação.
            </span>
          </span>
        </label>
      </StepPanel>
    </FormModal>
  );
}
