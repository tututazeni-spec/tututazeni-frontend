// components/compliance/ConsentsTab.tsx
// Aba 17.5 — Gestão de consentimentos (visão do gestor): finalidades com a taxa de consentimento
// e o histórico com prova (data, versão do texto, canal). Os colaboradores gerem os seus em
// «O meu espaço». Só se aplica onde a base legal é o consentimento — nunca ao contrato.

'use client';

import { useState } from 'react';
import { ScrollText } from 'lucide-react';
import {
  useConsentPurposes,
  useConsentRecords,
  useSavePurpose,
} from '@/hooks/useCompliance';
import { formatDateTime } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { ExportMenu } from '@/components/ui/ExportMenu';
import type { ExportFormat } from '@/lib/tableExport';
import { fetchAllPages, useComplianceExport } from './useComplianceExport';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Pagination';
import { PeriodPills } from '@/components/ui/Pills';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import { FormModal } from './shared';
import type { ConsentPurpose, ConsentRecordRow } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

const SECTIONS = [
  { value: 'purposes', label: 'Finalidades' },
  { value: 'history', label: 'Histórico' },
] as const;

export interface ConsentsTabProps {
  /** compliance.privacy: só o DPO define finalidades. */
  canManage: boolean;
}

export function ConsentsTab({ canManage }: ConsentsTabProps) {
  const [section, setSection] = useState<'purposes' | 'history'>('purposes');
  return (
    <div className="space-y-5">
      <PeriodPills
        label="Secção de consentimentos"
        options={SECTIONS}
        value={section}
        onChange={setSection}
      />
      {section === 'purposes' ? (
        <Purposes canManage={canManage} />
      ) : (
        <History />
      )}
    </div>
  );
}

function Purposes({ canManage }: { canManage: boolean }) {
  const list = useConsentPurposes();
  const [form, setForm] = useState<{ edit?: ConsentPurpose } | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl font-body text-xs text-ink-muted">
          Use consentimento só onde a base legal é o consentimento (ex.:
          biometria, voz ou foto da Isis). Dados necessários ao contrato de
          trabalho não dependem dele. Alterar o texto de uma finalidade pede
          novo consentimento a todos.
        </p>
        {canManage && (
          <Button size="sm" onClick={() => setForm({})}>
            + Nova finalidade
          </Button>
        )}
      </div>
      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar as finalidades"
      >
        {(purposes) =>
          purposes.length === 0 ? (
            <EmptyState
              icon={ScrollText}
              title="Sem finalidades"
              description="Defina as finalidades para as quais pede consentimento aos colaboradores."
              action={
                canManage
                  ? { label: 'Nova finalidade', onClick: () => setForm({}) }
                  : undefined
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {purposes.map((p) => (
                <article
                  key={p.id}
                  className="space-y-3 rounded-card border border-border bg-surface p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-bold text-ink">
                        {p.title}
                      </h3>
                      <p className="font-body text-xs text-ink-muted">
                        {p.code} · texto v{p.textVersion}
                        {p.required
                          ? ' · necessário para a funcionalidade'
                          : ''}
                        {!p.active ? ' · inativa' : ''}
                      </p>
                    </div>
                    {canManage && (
                      <Button
                        size="sm"
                        intent="ghost"
                        onClick={() => setForm({ edit: p })}
                      >
                        Editar
                      </Button>
                    )}
                  </div>
                  <p className="line-clamp-3 font-body text-sm text-ink">
                    {p.description}
                  </p>
                  <div className="space-y-1">
                    <ProgressBar value={p.stats.rate} intent="success" />
                    <p className="font-body text-xs text-ink-muted">
                      {p.stats.granted} de {p.stats.eligible} colaboradores
                      consentiram ({p.stats.rate}%) · {p.stats.revoked}{' '}
                      revogaram
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )
        }
      </QueryBoundary>
      {form && (
        <PurposeForm purpose={form.edit} onClose={() => setForm(null)} />
      )}
    </div>
  );
}

const PURPOSE_FORM_STEPS = ['Finalidade', 'Consentimento'] as const;

function PurposeForm({
  purpose: p,
  onClose,
}: {
  purpose?: ConsentPurpose;
  onClose: () => void;
}) {
  const notify = useToast();
  const [code, setCode] = useState(p?.code ?? '');
  const [title, setTitle] = useState(p?.title ?? '');
  const [description, setDescription] = useState(p?.description ?? '');
  const [required, setRequired] = useState(p?.required ?? false);
  const [active, setActive] = useState(p?.active ?? true);
  const [error, setError] = useState('');
  const save = useSavePurpose(p?.id);

  const submit = () => {
    setError('');
    if (!title.trim() || !description.trim()) {
      return setError('Indique o título e o texto que o colaborador vai ler.');
    }
    if (!p && !/^[A-Z][A-Z0-9_]{2,59}$/.test(code)) {
      return setError(
        'O código usa só maiúsculas, números e «_» (ex.: BIOMETRIA_ISIS).',
      );
    }
    save.mutate(
      {
        ...(p ? {} : { code }),
        title: title.trim(),
        description: description.trim(),
        required,
        ...(p ? { active } : {}),
      },
      {
        onSuccess: () => {
          notify({
            title: p ? 'Finalidade atualizada' : 'Finalidade criada',
            intent: 'success',
          });
          onClose();
        },
        onError: (e) => setError(e.message || 'Não foi possível guardar.'),
      },
    );
  };

  const validateStep = (s: number): string => {
    if (s === 0 && !title.trim()) return 'Indique o título.';
    if (s === 0 && !p && !/^[A-Z][A-Z0-9_]{2,59}$/.test(code)) {
      return 'O código usa maiúsculas, números e «_» (mínimo 3 caracteres).';
    }
    return '';
  };
  const stepper = useStepper(PURPOSE_FORM_STEPS, validateStep);
  return (
    <FormModal
      stepper={stepper}
      title={p ? 'Editar finalidade' : 'Nova finalidade de consentimento'}
      description="O texto fica guardado em cada consentimento como prova do que o colaborador leu."
      onClose={onClose}
      onSubmit={submit}
      pending={save.isPending}
      error={error}
    >
      <StepPanel stepper={stepper} index={0}>
        {!p && (
          <FormField
            label="Código *"
            htmlFor="cp-code"
            hint="Estável e em maiúsculas, ex.: FOTO_PERFIL."
          >
            <Input
              id="cp-code"
              value={code}
              maxLength={60}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
          </FormField>
        )}
        <FormField label="Título *" htmlFor="cp-title">
          <Input
            id="cp-title"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
          />
        </FormField>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField label="Texto do consentimento *" htmlFor="cp-desc">
          <Textarea
            id="cp-desc"
            rows={6}
            maxLength={5000}
            className="w-full"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </FormField>
        <label className="flex items-center gap-2 font-body text-sm text-ink">
          <Checkbox
            checked={required}
            onChange={(e) => setRequired(e.target.checked)}
          />
          Necessário para usar a funcionalidade (não para o contrato de
          trabalho)
        </label>
        {p && (
          <label className="flex items-center gap-2 font-body text-sm text-ink">
            <Checkbox
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
            />
            Finalidade ativa
          </label>
        )}
      </StepPanel>
    </FormModal>
  );
}

function History() {
  const [page, setPage] = useState(1);
  const { exporting, run: runExport } = useComplianceExport('consents');
  const exportList = (format: ExportFormat) =>
    runExport(format, async () => {
      const rows = await fetchAllPages<ConsentRecordRow>(
        '/compliance/consents/records',
      );
      return {
        title: 'Histórico de consentimentos',
        headers: [
          'Quando',
          'Colaborador',
          'Finalidade',
          'Ação',
          'Versão do texto',
          'Canal',
        ],
        rows: rows.map((r) => [
          formatDateTime(r.createdAt),
          r.userName ?? `#${r.userId}`,
          r.purpose.title,
          r.action === 'GRANTED' ? 'Concedeu' : 'Revogou',
          `v${r.textVersion}`,
          r.channel === 'MOBILE' ? 'Telemóvel' : 'Web',
        ]),
      };
    });
  const list = useConsentRecords({ page, limit: 15 });
  return (
    <QueryBoundary
      query={list}
      errorTitle="Não foi possível carregar o histórico"
    >
      {({ data, meta }) =>
        data.length === 0 ? (
          <EmptyState
            icon={ScrollText}
            title="Sem registos"
            description="Quando os colaboradores concederem ou revogarem consentimentos, ficam aqui como prova."
          />
        ) : (
          <>
            <Table aria-label="Histórico de consentimentos">
              <TableHead>
                <tr>
                  <TableHeaderCell>Quando</TableHeaderCell>
                  <TableHeaderCell>Colaborador</TableHeaderCell>
                  <TableHeaderCell>Finalidade</TableHeaderCell>
                  <TableHeaderCell>Ação</TableHeaderCell>
                  <TableHeaderCell>Texto</TableHeaderCell>
                  <TableHeaderCell>Canal</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {data.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{formatDateTime(r.createdAt)}</TableCell>
                    <TableCell className="font-semibold">
                      {r.userName ?? `#${r.userId}`}
                    </TableCell>
                    <TableCell>{r.purpose.title}</TableCell>
                    <TableCell>
                      <span
                        className={`rounded-pill px-2.5 py-0.5 text-xs font-semibold ${r.action === 'GRANTED' ? 'bg-success-subtle text-success-ink' : 'bg-surface-sunken text-ink-muted'}`}
                      >
                        {r.action === 'GRANTED' ? 'Concedeu' : 'Revogou'}
                      </span>
                    </TableCell>
                    <TableCell>v{r.textVersion}</TableCell>
                    <TableCell>
                      {r.channel === 'MOBILE' ? 'Telemóvel' : 'Web'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              onPageChange={setPage}
            />
          </>
        )
      }
    </QueryBoundary>
  );
}
