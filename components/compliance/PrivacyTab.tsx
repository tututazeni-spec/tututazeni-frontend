// components/compliance/PrivacyTab.tsx
// Aba 17.4 — Privacidade. Duas secções: «Registo de tratamentos» (modelo novo) e «Pedidos dos
// titulares» (dados de Definições › Privacidade, com contador de prazo). A empresa cliente é a
// responsável pelo tratamento; a INNOVA trata os dados por conta dela.

'use client';

import { useState } from 'react';
import { Globe2, Lock } from 'lucide-react';
import {
  useDataSubjectRequests,
  useDeletePrivacyActivity,
  useDsrStats,
  useErasureCheck,
  useExecuteDsr,
  usePrivacyActivities,
  useReviewPrivacyActivity,
  useSavePrivacyActivity,
  useUpdateDsr,
} from '@/hooks/useCompliance';
import { formatDate } from '@/lib/format';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { ExportMenu } from '@/components/ui/ExportMenu';
import type { ExportFormat } from '@/lib/tableExport';
import { fetchAllPages, useComplianceExport } from './useComplianceExport';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { KpiCard } from '@/components/ui/KpiCard';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Pagination } from '@/components/ui/Pagination';
import { PeriodPills } from '@/components/ui/Pills';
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
import { DSR_STATUS, DSR_TYPE, LEGAL_BASIS } from './constants';
import { ErrorNote, FormModal, PlainText, StatusPill, optStr } from './shared';
import type { DataSubjectRequest, PrivacyActivity } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

const SECTIONS = [
  { value: 'activities', label: 'Registo de tratamentos' },
  { value: 'requests', label: 'Pedidos dos titulares' },
] as const;

export interface PrivacyTabProps {
  /** compliance.privacy: só o DPO (administrador) escreve; os restantes leem. */
  canManage: boolean;
}

export function PrivacyTab({ canManage }: PrivacyTabProps) {
  const [section, setSection] = useState<'activities' | 'requests'>(
    'activities',
  );
  return (
    <div className="space-y-5">
      <PeriodPills
        label="Secção de privacidade"
        options={SECTIONS}
        value={section}
        onChange={setSection}
      />
      <p className="font-body text-xs text-ink-muted">
        A empresa é a responsável pelo tratamento dos dados pessoais dos seus
        colaboradores; a INNOVA trata-os por conta dela. O alojamento está na
        África do Sul — registe como transferência internacional.
      </p>
      {section === 'activities' ? (
        <Activities canManage={canManage} />
      ) : (
        <Requests canManage={canManage} />
      )}
    </div>
  );
}

// ─── Registo de actividades de tratamento ─────────────────────────────────

function Activities({ canManage }: { canManage: boolean }) {
  const [page, setPage] = useState(1);
  const [onlyTransfers, setOnlyTransfers] = useState(false);
  const [form, setForm] = useState<{ edit?: PrivacyActivity } | null>(null);
  const [shown, setShown] = useState<PrivacyActivity | null>(null);
  const { exporting, run: runExport } =
    useComplianceExport('privacy-activities');
  const exportList = (format: ExportFormat) =>
    runExport(format, async () => {
      const rows = await fetchAllPages<PrivacyActivity>(
        '/compliance/privacy/activities',
        {
          internationalTransfer: onlyTransfers ? 'true' : undefined,
        },
      );
      return {
        title: 'Registo de atividades de tratamento de dados pessoais',
        headers: [
          'Tratamento',
          'Finalidade',
          'Base legal',
          'Categorias de dados',
          'Titulares',
          'Destinatários',
          'Transferência internacional',
          'Conservação',
        ],
        rows: rows.map((a) => [
          a.name,
          a.purpose,
          LEGAL_BASIS[a.legalBasis],
          a.dataCategories.join('; '),
          a.dataSubjects,
          a.recipients.join('; '),
          a.internationalTransfer
            ? `Sim — ${a.destinationCountry ?? ''}`
            : 'Não',
          a.retentionPeriod ?? '',
        ]),
      };
    });

  const list = usePrivacyActivities({
    page,
    limit: 10,
    internationalTransfer: onlyTransfers ? 'true' : undefined,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 font-body text-sm text-ink">
          <Checkbox
            checked={onlyTransfers}
            onChange={(e) => {
              setOnlyTransfers(e.target.checked);
              setPage(1);
            }}
          />
          Só com transferência internacional
        </label>
        <div className="flex items-center gap-3">
          <ExportMenu loading={exporting} onExport={exportList} />
          {canManage && (
            <Button size="sm" onClick={() => setForm({})}>
              + Registar tratamento
            </Button>
          )}
        </div>
      </div>
      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar o registo de tratamentos"
      >
        {({ data, meta }) =>
          data.length === 0 ? (
            <EmptyState
              icon={Lock}
              title="Sem tratamentos registados"
              description="Registe cada actividade que trata dados pessoais: finalidade, base legal, categorias de dados e destinatários."
              action={
                canManage
                  ? { label: 'Registar tratamento', onClick: () => setForm({}) }
                  : undefined
              }
            />
          ) : (
            <>
              <Table aria-label="Registo de actividades de tratamento">
                <TableHead>
                  <tr>
                    <TableHeaderCell>Tratamento</TableHeaderCell>
                    <TableHeaderCell>Base legal</TableHeaderCell>
                    <TableHeaderCell>Titulares</TableHeaderCell>
                    <TableHeaderCell>Transferência</TableHeaderCell>
                    <TableHeaderCell>Última revisão</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {data.map((a) => (
                    <TableRow
                      key={a.id}
                      className="cursor-pointer"
                      tabIndex={0}
                      onClick={() => setShown(a)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') setShown(a);
                      }}
                    >
                      <TableCell className="font-semibold">
                        {a.name}
                        {!a.active && (
                          <span className="ml-2 text-xs font-normal text-ink-muted">
                            (inativo)
                          </span>
                        )}
                      </TableCell>
                      <TableCell>{LEGAL_BASIS[a.legalBasis]}</TableCell>
                      <TableCell>{a.dataSubjects}</TableCell>
                      <TableCell>
                        {a.internationalTransfer ? (
                          <span className="inline-flex items-center gap-1 text-warning-ink">
                            <Globe2 size={14} strokeWidth={1.75} />
                            {a.destinationCountry}
                          </span>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell>
                        {a.lastReviewedAt
                          ? formatDate(a.lastReviewedAt)
                          : 'Nunca'}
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
      {shown && (
        <ActivityDetail
          a={shown}
          canManage={canManage}
          onClose={() => setShown(null)}
          onEdit={(a) => {
            setShown(null);
            setForm({ edit: a });
          }}
        />
      )}
      {form && (
        <ActivityForm activity={form.edit} onClose={() => setForm(null)} />
      )}
    </div>
  );
}

function ActivityDetail({
  a,
  canManage,
  onClose,
  onEdit,
}: {
  a: PrivacyActivity;
  canManage: boolean;
  onClose: () => void;
  onEdit: (a: PrivacyActivity) => void;
}) {
  const notify = useToast();
  const confirm = useConfirm();
  const review = useReviewPrivacyActivity();
  const remove = useDeletePrivacyActivity();
  const [error, setError] = useState('');

  const Row = ({ label, value }: { label: string; value: string }) => (
    <div>
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="font-body text-sm font-medium text-ink">{value || '—'}</dd>
    </div>
  );

  return (
    <FormModal
      title={a.name}
      description={`Base legal: ${LEGAL_BASIS[a.legalBasis]}`}
      onClose={onClose}
      onSubmit={() => undefined}
      readOnly
      error={error}
    >
      <PlainText text={a.purpose} />
      <dl className="grid gap-3 sm:grid-cols-2">
        <Row label="Categorias de dados" value={a.dataCategories.join(', ')} />
        <Row label="Titulares" value={a.dataSubjects} />
        <Row label="Destinatários" value={a.recipients.join(', ')} />
        <Row label="Prazo de conservação" value={a.retentionPeriod ?? ''} />
        <Row
          label="Transferência internacional"
          value={
            a.internationalTransfer ? `Sim — ${a.destinationCountry}` : 'Não'
          }
        />
        <Row
          label="Garantias da transferência"
          value={a.transferSafeguards ?? ''}
        />
        <Row label="Medidas de segurança" value={a.securityMeasures ?? ''} />
        <Row
          label="Última revisão"
          value={a.lastReviewedAt ? formatDate(a.lastReviewedAt) : 'Nunca'}
        />
      </dl>
      {canManage && (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            intent="secondary"
            loading={review.isPending}
            onClick={() =>
              review.mutate(a.id, {
                onSuccess: () => {
                  notify({ title: 'Revisão registada', intent: 'success' });
                  onClose();
                },
                onError: (e) => setError(e.message),
              })
            }
          >
            Marcar como revisto hoje
          </Button>
          <Button
            type="button"
            size="sm"
            intent="ghost"
            onClick={() => onEdit(a)}
          >
            Editar
          </Button>
          <Button
            type="button"
            size="sm"
            intent="ghostDanger"
            onClick={async () => {
              const ok = await confirm({
                title: 'Eliminar tratamento',
                message: 'A acção fica no audit trail.',
                confirmLabel: 'Eliminar',
                destructive: true,
              });
              if (!ok) return;
              remove.mutate(a.id, {
                onSuccess: () => {
                  notify({ title: 'Tratamento eliminado', intent: 'success' });
                  onClose();
                },
                onError: (e) => setError(e.message),
              });
            }}
          >
            Eliminar
          </Button>
        </div>
      )}
    </FormModal>
  );
}

const splitList = (v: string): string[] =>
  v
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);

const ACTIVITY_FORM_STEPS = [
  'Tratamento',
  'Dados e conservação',
  'Transferência e segurança',
] as const;

function ActivityForm({
  activity: a,
  onClose,
}: {
  activity?: PrivacyActivity;
  onClose: () => void;
}) {
  const notify = useToast();
  const [name, setName] = useState(a?.name ?? '');
  const [purpose, setPurpose] = useState(a?.purpose ?? '');
  const [legalBasis, setLegalBasis] = useState<string>(
    a?.legalBasis ?? 'CONTRACT',
  );
  const [categories, setCategories] = useState(
    a?.dataCategories.join(', ') ?? '',
  );
  const [subjects, setSubjects] = useState(a?.dataSubjects ?? 'Colaboradores');
  const [recipients, setRecipients] = useState(a?.recipients.join(', ') ?? '');
  const [intl, setIntl] = useState(a?.internationalTransfer ?? false);
  const [country, setCountry] = useState(a?.destinationCountry ?? '');
  const [safeguards, setSafeguards] = useState(a?.transferSafeguards ?? '');
  const [retention, setRetention] = useState(a?.retentionPeriod ?? '');
  const [security, setSecurity] = useState(a?.securityMeasures ?? '');
  const [active, setActive] = useState(a?.active ?? true);
  const [error, setError] = useState('');
  const save = useSavePrivacyActivity(a?.id);

  const submit = () => {
    setError('');
    const cats = splitList(categories);
    if (
      !name.trim() ||
      !purpose.trim() ||
      !subjects.trim() ||
      cats.length === 0
    ) {
      return setError(
        'Indique o nome, a finalidade, os titulares e pelo menos uma categoria de dados.',
      );
    }
    if (intl && !country.trim()) {
      return setError(
        'Indique o país de destino da transferência internacional.',
      );
    }
    save.mutate(
      {
        name: name.trim(),
        purpose: purpose.trim(),
        legalBasis,
        dataCategories: cats,
        dataSubjects: subjects.trim(),
        recipients: splitList(recipients),
        internationalTransfer: intl,
        destinationCountry: intl ? country.trim() : undefined,
        transferSafeguards: optStr(safeguards),
        retentionPeriod: optStr(retention),
        securityMeasures: optStr(security),
        active,
      },
      {
        onSuccess: () => {
          notify({
            title: a ? 'Tratamento atualizado' : 'Tratamento registado',
            intent: 'success',
          });
          onClose();
        },
        onError: (e) => setError(e.message || 'Não foi possível guardar.'),
      },
    );
  };

  const validateStep = (step: number): string => {
    if (step === 0 && (!name.trim() || !purpose.trim())) {
      return 'Indique o nome e a finalidade.';
    }
    if (
      step === 1 &&
      (!subjects.trim() || splitList(categories).length === 0)
    ) {
      return 'Indique os titulares e pelo menos uma categoria de dados.';
    }
    return '';
  };
  const stepper = useStepper(ACTIVITY_FORM_STEPS, validateStep);
  return (
    <FormModal
      stepper={stepper}
      title={a ? 'Editar tratamento' : 'Registar tratamento'}
      description="Uma linha do registo de actividades de tratamento de dados pessoais."
      onClose={onClose}
      onSubmit={submit}
      pending={save.isPending}
      error={error}
      wide
    >
      <StepPanel stepper={stepper} index={0}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Nome *" htmlFor="pa-name">
            <Input
              id="pa-name"
              value={name}
              maxLength={200}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>
          <FormField
            label="Base legal *"
            htmlFor="pa-basis"
            hint="Consentimento só onde o dado não é necessário ao contrato."
          >
            <NativeSelect
              id="pa-basis"
              className="w-full"
              value={legalBasis}
              onChange={(e) => setLegalBasis(e.target.value)}
            >
              {Object.entries(LEGAL_BASIS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        </div>
        <FormField label="Finalidade *" htmlFor="pa-purpose">
          <Textarea
            id="pa-purpose"
            rows={3}
            maxLength={2000}
            className="w-full"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
          />
        </FormField>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Categorias de dados * (separadas por vírgula)"
            htmlFor="pa-cats"
          >
            <Input
              id="pa-cats"
              value={categories}
              onChange={(e) => setCategories(e.target.value)}
            />
          </FormField>
          <FormField label="Titulares *" htmlFor="pa-subjects">
            <Input
              id="pa-subjects"
              value={subjects}
              maxLength={300}
              onChange={(e) => setSubjects(e.target.value)}
            />
          </FormField>
          <FormField
            label="Destinatários (separados por vírgula)"
            htmlFor="pa-rec"
          >
            <Input
              id="pa-rec"
              value={recipients}
              onChange={(e) => setRecipients(e.target.value)}
            />
          </FormField>
          <FormField label="Prazo de conservação" htmlFor="pa-ret">
            <Input
              id="pa-ret"
              value={retention}
              maxLength={200}
              onChange={(e) => setRetention(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={2}>
        <label className="flex items-center gap-2 font-body text-sm text-ink">
          <Checkbox
            checked={intl}
            onChange={(e) => setIntl(e.target.checked)}
          />
          Há transferência internacional de dados
        </label>
        {intl && (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="País de destino *" htmlFor="pa-country">
              <Input
                id="pa-country"
                value={country}
                maxLength={100}
                onChange={(e) => setCountry(e.target.value)}
              />
            </FormField>
            <FormField label="Garantias" htmlFor="pa-safe">
              <Input
                id="pa-safe"
                value={safeguards}
                maxLength={2000}
                onChange={(e) => setSafeguards(e.target.value)}
              />
            </FormField>
          </div>
        )}
        <FormField label="Medidas de segurança" htmlFor="pa-sec">
          <Textarea
            id="pa-sec"
            rows={2}
            maxLength={2000}
            className="w-full"
            value={security}
            onChange={(e) => setSecurity(e.target.value)}
          />
        </FormField>
        <label className="flex items-center gap-2 font-body text-sm text-ink">
          <Checkbox
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          Tratamento ativo
        </label>
      </StepPanel>
    </FormModal>
  );
}

// ─── Pedidos dos titulares ────────────────────────────────────────────────

function Requests({ canManage }: { canManage: boolean }) {
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<DataSubjectRequest | null>(null);
  const stats = useDsrStats();
  const list = useDataSubjectRequests({ page, limit: 10 });

  return (
    <div className="space-y-4">
      <QueryBoundary
        query={stats}
        errorTitle="Não foi possível carregar os indicadores"
      >
        {(s) => (
          <div className="grid gap-4 sm:grid-cols-3">
            <KpiCard
              icon={Lock}
              label="Pedidos em aberto"
              value={s.open}
              intent="warning"
            />
            <KpiCard
              icon={Lock}
              label="Fora do prazo"
              value={s.overdue}
              intent={s.overdue > 0 ? 'danger' : 'success'}
            />
            <KpiCard
              icon={Lock}
              label="Prazo de resposta"
              value={`${s.responseDays} dias`}
            />
          </div>
        )}
      </QueryBoundary>
      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar os pedidos"
      >
        {({ data, meta }) =>
          data.length === 0 ? (
            <EmptyState
              icon={Lock}
              title="Sem pedidos de titulares"
              description="Os pedidos registados em Definições › Privacidade aparecem aqui com o contador de prazo."
            />
          ) : (
            <>
              <Table aria-label="Pedidos dos titulares">
                <TableHead>
                  <tr>
                    <TableHeaderCell>Titular</TableHeaderCell>
                    <TableHeaderCell>Pedido</TableHeaderCell>
                    <TableHeaderCell>Recebido</TableHeaderCell>
                    <TableHeaderCell>Prazo</TableHeaderCell>
                    <TableHeaderCell>Estado</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {data.map((r) => (
                    <TableRow
                      key={r.id}
                      className="cursor-pointer"
                      tabIndex={0}
                      onClick={() => setOpen(r)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') setOpen(r);
                      }}
                    >
                      <TableCell className="font-semibold">
                        {r.requesterName}
                      </TableCell>
                      <TableCell>{DSR_TYPE[r.type]}</TableCell>
                      <TableCell>{formatDate(r.requestedAt)}</TableCell>
                      <TableCell>
                        {r.daysLeft === null ? (
                          '—'
                        ) : r.overdue ? (
                          <span className="font-semibold text-danger-ink">
                            {Math.abs(r.daysLeft)} d em atraso
                          </span>
                        ) : (
                          `${r.daysLeft} d restantes`
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusPill map={DSR_STATUS} value={r.status} />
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
      {open && (
        <RequestModal
          r={open}
          canManage={canManage}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}

function RequestModal({
  r,
  canManage,
  onClose,
}: {
  r: DataSubjectRequest;
  canManage: boolean;
  onClose: () => void;
}) {
  const notify = useToast();
  const confirm = useConfirm();
  const update = useUpdateDsr();
  const execute = useExecuteDsr();
  const erasure = r.type === 'ERASURE';
  const check = useErasureCheck(erasure && canManage ? r.id : null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const closed = r.status === 'COMPLETED' || r.status === 'REJECTED';
  const blocked = check.data?.blocked ?? false;

  const setStatus = (status: string, done: string) =>
    update.mutate(
      { id: r.id, status, resolutionNote: optStr(note) },
      {
        onSuccess: () => {
          notify({ title: done, intent: 'success' });
          onClose();
        },
        onError: (e) => setError(e.message),
      },
    );

  const run = async () => {
    const ok = await confirm({
      title: erasure ? 'Executar eliminação' : 'Executar pedido',
      message: erasure
        ? 'Os dados pessoais do titular serão anonimizados. Não se pode desfazer.'
        : 'Os dados do titular serão exportados.',
      confirmLabel: 'Executar',
      destructive: erasure,
    });
    if (!ok) return;
    execute.mutate(r.id, {
      onSuccess: () => {
        notify({ title: 'Pedido executado', intent: 'success' });
        onClose();
      },
      onError: (e) => setError(e.message),
    });
  };

  return (
    <FormModal
      title={`${DSR_TYPE[r.type]} — ${r.requesterName}`}
      description={`${r.requesterEmail} · recebido em ${formatDate(r.requestedAt)}`}
      onClose={onClose}
      onSubmit={() => undefined}
      readOnly
    >
      <ErrorNote message={error} />
      <div className="flex flex-wrap items-center gap-2">
        <StatusPill map={DSR_STATUS} value={r.status} />
        {r.daysLeft !== null && (
          <span
            className={`font-body text-sm ${r.overdue ? 'font-semibold text-danger-ink' : 'text-ink-muted'}`}
          >
            {r.overdue
              ? `${Math.abs(r.daysLeft)} dias em atraso`
              : `${r.daysLeft} dias para responder`}
          </span>
        )}
      </div>
      {r.details && <PlainText text={r.details} />}

      {erasure && canManage && !closed && (
        <QueryBoundary
          query={check}
          errorTitle="Não foi possível verificar os bloqueios"
        >
          {(c) =>
            c.blocked ? (
              <AlertCard
                compact
                variant="danger"
                title="Eliminação bloqueada por retenção legal"
                message={`Há ${c.holds.length} legal hold(s) ativo(s). Liberte-os em Retenção antes de executar.`}
                detail={c.holds.map((h) => h.reason).join(' · ')}
              />
            ) : (
              <AlertCard
                compact
                variant="info"
                title="Sem retenção legal a bloquear"
                message="A eliminação anonimiza o titular; recibos, presenças e a cadeia de auditoria mantêm-se por obrigação legal."
              />
            )
          }
        </QueryBoundary>
      )}

      {canManage && !closed && (
        <>
          <FormField label="Nota de resolução" htmlFor="dsr-note">
            <Textarea
              id="dsr-note"
              rows={3}
              maxLength={4000}
              className="w-full"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </FormField>
          <div className="flex flex-wrap gap-2">
            {r.status === 'PENDING' && (
              <Button
                type="button"
                size="sm"
                intent="secondary"
                loading={update.isPending}
                onClick={() => setStatus('IN_PROGRESS', 'Pedido em análise')}
              >
                Iniciar análise
              </Button>
            )}
            {(r.type === 'ACCESS' || r.type === 'PORTABILITY' || erasure) && (
              <Button
                type="button"
                size="sm"
                intent={erasure ? 'danger' : 'primary'}
                loading={execute.isPending}
                disabled={erasure && blocked}
                onClick={() => void run()}
              >
                {erasure ? 'Executar eliminação' : 'Executar e exportar'}
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              intent="success"
              loading={update.isPending}
              onClick={() => setStatus('COMPLETED', 'Pedido concluído')}
            >
              Marcar como concluído
            </Button>
            <Button
              type="button"
              size="sm"
              intent="ghostDanger"
              loading={update.isPending}
              onClick={() => setStatus('REJECTED', 'Pedido recusado')}
            >
              Recusar
            </Button>
          </div>
        </>
      )}
    </FormModal>
  );
}
