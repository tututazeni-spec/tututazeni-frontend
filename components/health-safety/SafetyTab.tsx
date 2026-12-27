// components/health-safety/SafetyTab.tsx
// Aba 10.3 — Segurança no trabalho: biblioteca de políticas e procedimentos (versões, aprovação,
// aceitação obrigatória), inspeções com não conformidades, equipamentos de emergência e reuniões.
'use client';

import { useState } from 'react';
import {
  ClipboardCheck,
  FileText,
  ScrollText,
  ShieldCheck,
} from 'lucide-react';
import {
  FormModal,
  PlainText,
  StatusPill,
  optStr,
} from '@/components/compliance/shared';
import { AlertCard } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { KpiCard } from '@/components/ui/KpiCard';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import {
  downloadPolicyFile,
  useCompleteInspection,
  useCreateEquipment,
  useCreateInspection,
  useCreateMeeting,
  useCreatePolicy,
  useEquipment,
  useHsProfile,
  useInspection,
  useInspections,
  useMeetings,
  useNewPolicyVersion,
  usePendingPolicies,
  usePolicies,
  usePolicy,
  usePolicyAcks,
  usePolicyAction,
  useSafetyKpis,
} from '@/hooks/useHealthSafety';
import { formatDate } from '@/lib/format';
import { EmergencyPlanPanel } from './EmergencyPlanPanel';
import { useToast } from '@/providers/ToastProvider';
import { INSPECTION_STATUS, POLICY_KIND, POLICY_STATUS } from './constants';
import { FileAttach, type AttachedFile } from './FileAttach';
import {
  errMsg,
  KpiGrid,
  ListCard,
  PagerFor,
  RowItem,
  SubTabs,
  UserField,
  type DirectoryUser,
} from './HsParts';
import type { HsPolicyKind } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

type View = 'POLICIES' | 'INSPECTIONS' | 'EQUIPMENT' | 'MEETINGS';

const POLICY_FORM_STEPS = ['Identificação', 'Conteúdo e anexo'] as const;

function PolicyForm({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const create = useCreatePolicy();
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<HsPolicyKind>('POLICY');
  const [category, setCategory] = useState('');
  const [content, setContent] = useState('');
  const [files, setFiles] = useState<AttachedFile[]>([]);
  const [error, setError] = useState('');
  const stepper = useStepper(POLICY_FORM_STEPS);
  return (
    <FormModal
      stepper={stepper}
      title="Nova política ou procedimento"
      onClose={onClose}
      pending={create.isPending}
      error={error}
      wide
      onSubmit={() => {
        if (!/^[A-Z0-9_-]{2,40}$/.test(code))
          return setError('Código: letras maiúsculas, números, - e _.');
        if (!title.trim() || !content.trim())
          return setError('Indique o título e o conteúdo.');
        create.mutate(
          {
            code,
            title: title.trim(),
            kind,
            category: optStr(category),
            content: content.trim(),
            fileId: files[0]?.id,
          },
          {
            onSuccess: () => {
              notify({
                title: 'Política criada em rascunho',
                intent: 'success',
              });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível criar.')),
          },
        );
      }}
    >
      <StepPanel stepper={stepper} index={0}>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Código" htmlFor="pol-code">
            <Input
              id="pol-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
          </FormField>
          <FormField label="Tipo" htmlFor="pol-kind">
            <NativeSelect
              id="pol-kind"
              className="w-full"
              value={kind}
              onChange={(e) => setKind(e.target.value as HsPolicyKind)}
            >
              {Object.entries(POLICY_KIND).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Categoria" htmlFor="pol-cat">
            <Input
              id="pol-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </FormField>
        </div>
        <FormField label="Título" htmlFor="pol-title">
          <Input
            id="pol-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </FormField>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField label="Conteúdo" htmlFor="pol-content">
          <Textarea
            id="pol-content"
            rows={8}
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </FormField>
        <FileAttach
          label="Anexo (opcional)"
          purpose="HS_POLICY_ATTACHMENT"
          value={files}
          onChange={setFiles}
        />
      </StepPanel>
    </FormModal>
  );
}

function PolicyDetailModal({
  id,
  canManage,
  isAdmin,
  onClose,
}: {
  id: string;
  canManage: boolean;
  isAdmin: boolean;
  onClose: () => void;
}) {
  const notify = useToast();
  const policy = usePolicy(id);
  const acks = usePolicyAcks(id, canManage);
  const action = usePolicyAction();
  const newVersion = useNewPolicyVersion();
  const [content, setContent] = useState('');
  const run = (
    a: 'review' | 'publish' | 'archive' | 'reopen' | 'acknowledge',
    msg: string,
  ) =>
    action.mutate(
      { id, action: a },
      {
        onSuccess: () => notify({ title: msg, intent: 'success' }),
        onError: (e) =>
          notify({
            title: errMsg(e, 'Não foi possível concluir.'),
            intent: 'danger',
          }),
      },
    );
  return (
    <FormModal
      title="Política"
      onClose={onClose}
      onSubmit={onClose}
      readOnly
      wide
    >
      <QueryBoundary query={policy}>
        {(p) => (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-display text-base font-bold text-ink">
                {p.title}
              </p>
              <Badge>{POLICY_KIND[p.kind]}</Badge>
              <StatusPill map={POLICY_STATUS} value={p.status} />
            </div>
            {p.approval && (
              <AlertCard
                variant={
                  p.approval.status === 'COMPLETED'
                    ? 'success'
                    : p.approval.status === 'CANCELLED'
                      ? 'warning'
                      : 'info'
                }
                compact
                title={`Aprovação ${p.approval.code ?? `#${p.approval.instanceId}`}`}
                message={
                  p.approval.status === 'COMPLETED'
                    ? 'Aprovada no módulo de Processos. Já pode publicar.'
                    : p.approval.status === 'CANCELLED'
                      ? 'A aprovação foi cancelada. Volte a enviar para revisão.'
                      : 'A aprovação está em curso no módulo de Processos. A publicação fica disponível quando terminar.'
                }
                actionUrl="/processes"
                actionLabel="Ver em Processos"
              />
            )}
            {p.versions[0] && <PlainText text={p.versions[0].content} />}
            {p.versions[0]?.fileId && (
              <Button
                size="sm"
                intent="secondary"
                type="button"
                onClick={() =>
                  void downloadPolicyFile(id, p.versions[0].version)
                }
              >
                Descarregar anexo
              </Button>
            )}
            {p.status === 'PUBLISHED' && !canManage && !p.acknowledged && (
              <Button
                type="button"
                loading={action.isPending}
                onClick={() => run('acknowledge', 'Leitura confirmada')}
              >
                Li e compreendi
              </Button>
            )}
            {p.status === 'PUBLISHED' && !canManage && p.acknowledged && (
              <Badge intent="success">
                Já confirmou a leitura desta versão
              </Badge>
            )}
            {canManage && (
              <>
                <div className="flex flex-wrap gap-2">
                  {p.status === 'DRAFT' && (
                    <Button
                      size="sm"
                      type="button"
                      onClick={() => run('review', 'Enviada para revisão')}
                    >
                      Enviar para revisão
                    </Button>
                  )}
                  {p.status === 'IN_REVIEW' && isAdmin && (
                    <Button
                      size="sm"
                      type="button"
                      disabled={
                        p.approval ? p.approval.status !== 'COMPLETED' : false
                      }
                      onClick={() => run('publish', 'Política publicada')}
                    >
                      Aprovar e publicar
                    </Button>
                  )}
                  {p.status !== 'ARCHIVED' && (
                    <Button
                      size="sm"
                      intent="ghostDanger"
                      type="button"
                      onClick={() => run('archive', 'Arquivada')}
                    >
                      Arquivar
                    </Button>
                  )}
                  {p.status === 'ARCHIVED' && (
                    <Button
                      size="sm"
                      intent="secondary"
                      type="button"
                      onClick={() => run('reopen', 'Reaberta como rascunho')}
                    >
                      Reabrir
                    </Button>
                  )}
                </div>
                <FormField
                  label="Nova versão (exige nova aceitação)"
                  htmlFor="pol-newv"
                >
                  <Textarea
                    id="pol-newv"
                    rows={4}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                  />
                </FormField>
                <Button
                  size="sm"
                  intent="secondary"
                  type="button"
                  loading={newVersion.isPending}
                  onClick={() => {
                    if (!content.trim()) return;
                    newVersion.mutate(
                      { id, content: content.trim() },
                      {
                        onSuccess: () => {
                          setContent('');
                          notify({
                            title: 'Nova versão criada',
                            intent: 'success',
                          });
                        },
                      },
                    );
                  }}
                >
                  Guardar nova versão
                </Button>
                <QueryBoundary query={acks}>
                  {(a) => (
                    <p className="font-body text-sm text-ink">
                      Aceitação: <strong>{a.acknowledged}</strong> de{' '}
                      {a.applicable}
                      {a.ratePct !== null ? ` (${a.ratePct}%)` : ''}
                      {a.missing.length > 0 && (
                        <span className="block text-xs text-ink-muted">
                          Falta ler:{' '}
                          {a.missing
                            .slice(0, 15)
                            .map((m) => m.fullName)
                            .join(', ')}
                          {a.missing.length > 15 ? '…' : ''}
                        </span>
                      )}
                    </p>
                  )}
                </QueryBoundary>
                <p className="font-body text-xs text-ink-muted">
                  {p.versions.length} versão(ões) · revisão{' '}
                  {formatDate(p.reviewDate)}
                </p>
              </>
            )}
            {p.kind === 'EMERGENCY_PLAN' && p.status === 'PUBLISHED' && (
              <EmergencyPlanPanel planId={id} />
            )}
            {p.kind === 'EMERGENCY_PLAN' &&
              p.status !== 'PUBLISHED' &&
              canManage && <EmergencyPlanPanel planId={id} />}
          </div>
        )}
      </QueryBoundary>
    </FormModal>
  );
}

const INSPECTION_FORM_STEPS = ['Planeamento', 'Checklist'] as const;

function InspectionForm({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const me = useCurrentUser();
  const create = useCreateInspection();
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [when, setWhen] = useState('');
  const [items, setItems] = useState('');
  const [inspector, setInspector] = useState<DirectoryUser | null>(null);
  const [error, setError] = useState('');
  const stepper = useStepper(INSPECTION_FORM_STEPS);
  return (
    <FormModal
      stepper={stepper}
      title="Planear inspeção"
      description="A checklist é uma linha por item."
      onClose={onClose}
      pending={create.isPending}
      error={error}
      onSubmit={() => {
        const inspectorId = inspector?.id ?? me.data?.id;
        if (!title.trim() || !when || !inspectorId)
          return setError('Indique título, data e inspetor.');
        create.mutate(
          {
            title: title.trim(),
            location: optStr(location),
            plannedAt: new Date(when).toISOString(),
            inspectorId,
            checklist: items
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean)
              .map((item) => ({ item })),
          },
          {
            onSuccess: () => {
              notify({ title: 'Inspeção planeada', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível planear.')),
          },
        );
      }}
    >
      <StepPanel stepper={stepper} index={0}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Título" htmlFor="insp-title">
            <Input
              id="insp-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </FormField>
          <FormField label="Local / área" htmlFor="insp-loc">
            <Input
              id="insp-loc"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </FormField>
          <FormField label="Data planeada" htmlFor="insp-when">
            <Input
              id="insp-when"
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
            />
          </FormField>
          <UserField
            label="Inspetor (omisso: eu)"
            htmlFor="insp-who"
            value={inspector}
            onChange={setInspector}
          />
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField label="Checklist" htmlFor="insp-items">
          <Textarea
            id="insp-items"
            rows={5}
            value={items}
            onChange={(e) => setItems(e.target.value)}
          />
        </FormField>
      </StepPanel>
    </FormModal>
  );
}

function CompleteInspectionForm({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const notify = useToast();
  const detail = useInspection(id);
  const complete = useCompleteInspection();
  const [marks, setMarks] = useState<Record<number, 'OK' | 'NC' | 'NA'>>({});
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [extra, setExtra] = useState('');
  const [error, setError] = useState('');
  const items = detail.data?.checklist ?? [];
  const submit = () => {
    setError('');
    if (items.some((_, i) => marks[i] === undefined)) {
      return setError(
        'Marque todos os itens da checklist (conforme, não conforme ou n/a).',
      );
    }
    const checklist = items.map((c, i) => ({
      item: c.item,
      // n/a fica sem resultado (null não é aceite): guarda ok=true com nota «n/a».
      ok: marks[i] !== 'NC',
      note: marks[i] === 'NA' ? 'n/a' : notes[i]?.trim() || undefined,
    }));
    // Cada item não conforme passa a achado; a descrição livre acrescenta um achado extra.
    const findings = [
      ...items.flatMap((c, i) =>
        marks[i] === 'NC'
          ? [
              {
                description: `${c.item}${notes[i]?.trim() ? `: ${notes[i].trim()}` : ''}`,
              },
            ]
          : [],
      ),
      ...(extra.trim() ? [{ description: extra.trim() }] : []),
    ];
    complete.mutate(
      { id, checklist, findings },
      {
        onSuccess: () => {
          notify({ title: 'Inspeção concluída', intent: 'success' });
          onClose();
        },
        onError: (e) => setError(errMsg(e, 'Não foi possível concluir.')),
      },
    );
  };
  return (
    <FormModal
      title="Concluir inspeção"
      description="Os itens não conformes viram não conformidades para acompanhar."
      onClose={onClose}
      onSubmit={submit}
      pending={complete.isPending}
      error={error}
      submitLabel="Concluir"
      wide
    >
      <QueryBoundary query={detail}>
        {() => (
          <div className="space-y-3">
            {items.length === 0 && (
              <p className="font-body text-sm text-ink-muted">
                Esta inspeção não tem checklist.
              </p>
            )}
            {items.map((c, i) => (
              <div
                key={c.item}
                className="grid gap-2 sm:grid-cols-[1fr_160px_1fr] sm:items-end"
              >
                <p className="font-body text-sm text-ink">{c.item}</p>
                <NativeSelect
                  aria-label={`Resultado: ${c.item}`}
                  value={marks[i] ?? ''}
                  onChange={(e) =>
                    setMarks({
                      ...marks,
                      [i]: e.target.value as 'OK' | 'NC' | 'NA',
                    })
                  }
                >
                  <option value="">—</option>
                  <option value="OK">Conforme</option>
                  <option value="NC">Não conforme</option>
                  <option value="NA">Não aplicável</option>
                </NativeSelect>
                <Input
                  aria-label={`Nota: ${c.item}`}
                  placeholder="Nota (opcional)"
                  value={notes[i] ?? ''}
                  onChange={(e) => setNotes({ ...notes, [i]: e.target.value })}
                />
              </div>
            ))}
            <FormField
              label="Outra não conformidade (opcional)"
              htmlFor="insp-extra"
            >
              <Textarea
                id="insp-extra"
                rows={3}
                value={extra}
                onChange={(e) => setExtra(e.target.value)}
              />
            </FormField>
          </div>
        )}
      </QueryBoundary>
    </FormModal>
  );
}

function SimpleForm({
  title,
  fields,
  onSubmit,
  pending,
  onClose,
}: {
  title: string;
  fields: { id: string; label: string; type?: string; multiline?: boolean }[];
  onSubmit: (v: Record<string, string>) => string | null;
  pending: boolean;
  onClose: () => void;
}) {
  const [v, setV] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  return (
    <FormModal
      title={title}
      onClose={onClose}
      pending={pending}
      error={error}
      onSubmit={() => setError(onSubmit(v) ?? '')}
    >
      {fields.map((f) => (
        <FormField key={f.id} label={f.label} htmlFor={`sf-${f.id}`}>
          {f.multiline ? (
            <Textarea
              id={`sf-${f.id}`}
              rows={4}
              value={v[f.id] ?? ''}
              onChange={(e) => setV({ ...v, [f.id]: e.target.value })}
            />
          ) : (
            <Input
              id={`sf-${f.id}`}
              type={f.type ?? 'text'}
              value={v[f.id] ?? ''}
              onChange={(e) => setV({ ...v, [f.id]: e.target.value })}
            />
          )}
        </FormField>
      ))}
    </FormModal>
  );
}

export function SafetyTab() {
  const notify = useToast();
  const profile = useHsProfile();
  const p = profile.data;
  const staff = Boolean(
    p && (p.isAdmin || p.isTechnician || p.isReader || p.isCommittee),
  );
  const canManage = Boolean(p && (p.isAdmin || p.isTechnician));
  const [view, setView] = useState<View>('POLICIES');
  const [page, setPage] = useState(1);
  const [dlg, setDlg] = useState<
    'policy' | 'inspection' | 'equipment' | 'meeting' | null
  >(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [completing, setCompleting] = useState<string | null>(null);
  const kpis = useSafetyKpis(staff);
  const pending = usePendingPolicies();
  const policies = usePolicies({ page });
  const inspections = useInspections(page);
  const equipment = useEquipment(staff && view === 'EQUIPMENT');
  const meetings = useMeetings(staff && view === 'MEETINGS');
  const createEquipment = useCreateEquipment();
  const createMeeting = useCreateMeeting();

  const views: { value: View; label: string }[] = [
    { value: 'POLICIES', label: 'Políticas e procedimentos' },
    ...(staff
      ? [
          { value: 'INSPECTIONS' as View, label: 'Inspeções' },
          { value: 'EQUIPMENT' as View, label: 'Equipamentos de emergência' },
          { value: 'MEETINGS' as View, label: 'Comissão de segurança' },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      {(pending.data ?? []).length > 0 && (
        <AlertCard
          variant="warning"
          title="Políticas por ler"
          message={`${pending.data?.length} ${(pending.data?.length ?? 0) === 1 ? 'política aguarda' : 'políticas aguardam'} a sua confirmação de leitura. Abra cada uma e confirme.`}
        />
      )}
      {staff && (
        <QueryBoundary
          query={kpis}
          errorTitle="Não foi possível carregar os indicadores"
        >
          {(k) => (
            <KpiGrid>
              <KpiCard
                icon={ScrollText}
                label="Inspeções no mês"
                value={`${k.doneMonth}/${k.plannedMonth}`}
              />
              <KpiCard
                icon={ClipboardCheck}
                label="Não conformidades abertas"
                value={k.openFindings}
                intent="warning"
              />
              <KpiCard
                icon={ShieldCheck}
                label="Ações de achados concluídas"
                value={`${k.findingActionsDone}/${k.findingActionsTotal}`}
                intent="success"
              />
              <KpiCard
                icon={FileText}
                label="Políticas por ler (eu)"
                value={pending.data?.length ?? 0}
              />
            </KpiGrid>
          )}
        </QueryBoundary>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SubTabs
          label="Vista"
          options={views}
          value={view}
          onChange={(v) => {
            setView(v);
            setPage(1);
          }}
        />
        {canManage && (
          <Button
            size="sm"
            type="button"
            onClick={() =>
              setDlg(
                view === 'POLICIES'
                  ? 'policy'
                  : view === 'INSPECTIONS'
                    ? 'inspection'
                    : view === 'EQUIPMENT'
                      ? 'equipment'
                      : 'meeting',
              )
            }
          >
            {view === 'POLICIES'
              ? 'Nova política'
              : view === 'INSPECTIONS'
                ? 'Planear inspeção'
                : view === 'EQUIPMENT'
                  ? 'Novo equipamento'
                  : 'Nova ata'}
          </Button>
        )}
      </div>

      {view === 'POLICIES' && (
        <QueryBoundary
          query={policies}
          errorTitle="Não foi possível carregar as políticas"
        >
          {(res) =>
            res.data.length === 0 ? (
              <EmptyState icon={FileText} title="Sem políticas publicadas" />
            ) : (
              <>
                <ListCard>
                  {res.data.map((r) => (
                    <RowItem
                      key={r.id}
                      onClick={() => setOpenId(r.id)}
                      title={`${r.code} · ${r.title}`}
                      subtitle={`${POLICY_KIND[r.kind]}${r.category ? ` · ${r.category}` : ''}${r.publishedVersion ? ` · versão ${r.publishedVersion}` : ''}`}
                      right={
                        <>
                          {r.status === 'PUBLISHED' && !canManage && (
                            <Badge
                              intent={r.acknowledged ? 'success' : 'warning'}
                            >
                              {r.acknowledged ? 'Lida' : 'Por ler'}
                            </Badge>
                          )}
                          <StatusPill map={POLICY_STATUS} value={r.status} />
                        </>
                      }
                    />
                  ))}
                </ListCard>
                <PagerFor data={res} onPage={setPage} />
              </>
            )
          }
        </QueryBoundary>
      )}

      {view === 'INSPECTIONS' && (
        <QueryBoundary query={inspections}>
          {(res) =>
            res.data.length === 0 ? (
              <EmptyState icon={ClipboardCheck} title="Sem inspeções" />
            ) : (
              <>
                <ListCard>
                  {res.data.map((i) => (
                    <RowItem
                      key={i.id}
                      title={i.title}
                      subtitle={`${formatDate(i.plannedAt)}${i.location ? ` · ${i.location}` : ''} · ${i.findingsOpen} NC aberta(s)`}
                      right={
                        <>
                          <StatusPill
                            map={INSPECTION_STATUS}
                            value={i.status}
                          />
                          {i.status === 'PLANNED' && canManage && (
                            <Button
                              size="sm"
                              intent="secondary"
                              type="button"
                              onClick={() => setCompleting(i.id)}
                            >
                              Concluir
                            </Button>
                          )}
                        </>
                      }
                    />
                  ))}
                </ListCard>
                <PagerFor data={res} onPage={setPage} />
              </>
            )
          }
        </QueryBoundary>
      )}

      {view === 'EQUIPMENT' && (
        <QueryBoundary query={equipment}>
          {(rows) =>
            rows.length === 0 ? (
              <EmptyState
                icon={ShieldCheck}
                title="Sem equipamentos registados"
              />
            ) : (
              <ListCard>
                {rows.map((e) => (
                  <RowItem
                    key={e.id}
                    title={`${e.kind} · ${e.location}`}
                    subtitle={`${e.nextCheckAt ? `Próxima verificação ${formatDate(e.nextCheckAt)}` : ''}${e.expiresAt ? ` · validade ${formatDate(e.expiresAt)}` : ''}`}
                    right={
                      <Badge
                        intent={
                          e.overdue
                            ? 'danger'
                            : e.dueSoon
                              ? 'warning'
                              : 'success'
                        }
                      >
                        {e.overdue
                          ? 'Em atraso'
                          : e.dueSoon
                            ? 'A vencer'
                            : 'Em dia'}
                      </Badge>
                    }
                  />
                ))}
              </ListCard>
            )
          }
        </QueryBoundary>
      )}

      {view === 'MEETINGS' && (
        <QueryBoundary query={meetings}>
          {(rows) =>
            rows.length === 0 ? (
              <EmptyState icon={ScrollText} title="Sem atas registadas" />
            ) : (
              <ListCard>
                {rows.map((m) => (
                  <RowItem
                    key={m.id}
                    title={m.title}
                    subtitle={`${formatDate(m.heldAt)} · ${m.decisions ?? m.minutes.slice(0, 120)}`}
                  />
                ))}
              </ListCard>
            )
          }
        </QueryBoundary>
      )}

      {dlg === 'policy' && <PolicyForm onClose={() => setDlg(null)} />}
      {dlg === 'inspection' && <InspectionForm onClose={() => setDlg(null)} />}
      {dlg === 'equipment' && (
        <SimpleForm
          title="Novo equipamento de emergência"
          pending={createEquipment.isPending}
          onClose={() => setDlg(null)}
          fields={[
            { id: 'kind', label: 'Tipo (ex.: extintor)' },
            { id: 'location', label: 'Local' },
            { id: 'next', label: 'Próxima verificação', type: 'date' },
            { id: 'exp', label: 'Validade', type: 'date' },
          ]}
          onSubmit={(v) => {
            if (!v.kind?.trim() || !v.location?.trim())
              return 'Indique o tipo e o local.';
            createEquipment.mutate(
              {
                kind: v.kind.trim(),
                location: v.location.trim(),
                nextCheckAt: v.next
                  ? new Date(v.next).toISOString()
                  : undefined,
                expiresAt: v.exp ? new Date(v.exp).toISOString() : undefined,
              },
              {
                onSuccess: () => {
                  notify({ title: 'Equipamento registado', intent: 'success' });
                  setDlg(null);
                },
              },
            );
            return null;
          }}
        />
      )}
      {dlg === 'meeting' && (
        <SimpleForm
          title="Nova ata da comissão"
          pending={createMeeting.isPending}
          onClose={() => setDlg(null)}
          fields={[
            { id: 'title', label: 'Título' },
            { id: 'when', label: 'Data e hora', type: 'datetime-local' },
            { id: 'minutes', label: 'Ata', multiline: true },
            { id: 'decisions', label: 'Decisões', multiline: true },
          ]}
          onSubmit={(v) => {
            if (!v.title?.trim() || !v.when || !v.minutes?.trim())
              return 'Indique título, data e ata.';
            createMeeting.mutate(
              {
                title: v.title.trim(),
                heldAt: new Date(v.when).toISOString(),
                minutes: v.minutes.trim(),
                decisions: optStr(v.decisions ?? ''),
              },
              {
                onSuccess: () => {
                  notify({ title: 'Ata registada', intent: 'success' });
                  setDlg(null);
                },
              },
            );
            return null;
          }}
        />
      )}
      {completing && (
        <CompleteInspectionForm
          id={completing}
          onClose={() => setCompleting(null)}
        />
      )}
      {openId && (
        <PolicyDetailModal
          id={openId}
          canManage={canManage}
          isAdmin={Boolean(p?.isAdmin)}
          onClose={() => setOpenId(null)}
        />
      )}
    </div>
  );
}
