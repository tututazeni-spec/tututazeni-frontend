// components/compliance/LaborLawTab.tsx
// Aba 17.3 — Legislação laboral: catálogo global + normas da empresa, pesquisa por tema/artigo,
// ficha com resumo e «Gerar obrigação» (cria o item em 17.1 ligado à norma).

'use client';

import { useState } from 'react';
import { Scale } from 'lucide-react';
import {
  useDeleteLawItem,
  useGenerateObligation,
  useLawItems,
  useSaveLawItem,
} from '@/hooks/useCompliance';
import { useDebounce } from '@/hooks/useDebounce';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { formatDate } from '@/lib/format';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Pagination } from '@/components/ui/Pagination';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { SearchInput } from '@/components/ui/SearchInput';
import { Textarea } from '@/components/ui/Textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import { LAW_STATUS, LAW_TOPIC, LINKED_MODULES } from './constants';
import { FormModal, PlainText, StatusPill, dayToIso, optStr } from './shared';
import type { LawItem } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

const PAGE_SIZE = 10;

export interface LaborLawTabProps {
  canManage: boolean;
}

export function LaborLawTab({ canManage }: LaborLawTabProps) {
  const [topic, setTopic] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [shown, setShown] = useState<LawItem | null>(null);
  const [form, setForm] = useState<{ edit?: LawItem } | null>(null);
  const q = useDebounce(search);

  const list = useLawItems({
    page,
    limit: PAGE_SIZE,
    topic: topic || undefined,
    q: q.trim() || undefined,
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <NativeSelect
            aria-label="Filtrar por tema"
            density="sm"
            value={topic}
            onChange={(e) => {
              setTopic(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Todos os temas</option>
            {Object.entries(LAW_TOPIC).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </NativeSelect>
          <SearchInput
            aria-label="Pesquisar normas"
            placeholder="Pesquisar por tema, artigo ou resumo"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        {canManage && (
          <Button size="sm" onClick={() => setForm({})}>
            + Acrescentar norma
          </Button>
        )}
      </div>

      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar o catálogo de normas"
      >
        {({ data, meta }) =>
          data.length === 0 ? (
            <EmptyState
              icon={Scale}
              title="Sem normas"
              description={
                !topic && !q.trim()
                  ? 'O catálogo ainda está vazio. Acrescente as normas que se aplicam à sua empresa e gere delas as obrigações.'
                  : 'Nenhuma norma corresponde aos filtros.'
              }
              action={
                canManage
                  ? { label: 'Acrescentar norma', onClick: () => setForm({}) }
                  : undefined
              }
            />
          ) : (
            <>
              <Table aria-label="Legislação laboral">
                <TableHead>
                  <tr>
                    <TableHeaderCell>Norma</TableHeaderCell>
                    <TableHeaderCell>Artigo</TableHeaderCell>
                    <TableHeaderCell>Tema</TableHeaderCell>
                    <TableHeaderCell>Origem</TableHeaderCell>
                    <TableHeaderCell>Obrigações</TableHeaderCell>
                    <TableHeaderCell>Estado</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {data.map((l) => (
                    <TableRow
                      key={l.id}
                      className="cursor-pointer"
                      tabIndex={0}
                      onClick={() => setShown(l)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') setShown(l);
                      }}
                    >
                      <TableCell className="font-semibold">{l.title}</TableCell>
                      <TableCell>{l.reference}</TableCell>
                      <TableCell>{LAW_TOPIC[l.topic]}</TableCell>
                      <TableCell>
                        {l.scope === 'GLOBAL'
                          ? 'Catálogo INNOVA'
                          : 'Da empresa'}
                      </TableCell>
                      <TableCell>{l._count?.obligations ?? 0}</TableCell>
                      <TableCell>
                        <StatusPill map={LAW_STATUS} value={l.status} />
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
        <LawDetailModal
          item={shown}
          canManage={canManage}
          onClose={() => setShown(null)}
          onEdit={(l) => {
            setShown(null);
            setForm({ edit: l });
          }}
        />
      )}
      {form && <LawFormModal item={form.edit} onClose={() => setForm(null)} />}
    </div>
  );
}

function LawDetailModal({
  item: l,
  canManage,
  onEdit,
  onClose,
}: {
  item: LawItem;
  canManage: boolean;
  onEdit: (l: LawItem) => void;
  onClose: () => void;
}) {
  const notify = useToast();
  const confirm = useConfirm();
  const { data: me } = useCurrentUser();
  const generate = useGenerateObligation();
  const remove = useDeleteLawItem();
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState('');
  // O catálogo global só o super administrador edita (o backend recusa os restantes).
  const canEdit = canManage && (l.scope === 'TENANT' || !!me?.isSuperAdmin);

  const doGenerate = () =>
    generate.mutate(
      { id: l.id, dueDate: dayToIso(dueDate) },
      {
        onSuccess: () => {
          notify({
            title: 'Obrigação criada',
            description: 'Encontra-a na aba Obrigações.',
            intent: 'success',
          });
          onClose();
        },
        onError: (e) => setError(e.message),
      },
    );

  const doDelete = async () => {
    const ok = await confirm({
      title: 'Eliminar norma',
      message: 'As obrigações já geradas mantêm-se, sem a ligação à norma.',
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (!ok) return;
    remove.mutate(l.id, {
      onSuccess: () => {
        notify({ title: 'Norma eliminada', intent: 'success' });
        onClose();
      },
      onError: (e) => setError(e.message),
    });
  };

  return (
    <FormModal
      title={l.title}
      description={`${l.reference} · ${LAW_TOPIC[l.topic]}`}
      onClose={onClose}
      onSubmit={() => undefined}
      readOnly
      error={error}
    >
      <div className="space-y-3">
        <StatusPill map={LAW_STATUS} value={l.status} />
        <PlainText text={l.summary} />
        <dl className="grid gap-2 font-body text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-ink-muted">Em vigor desde</dt>
            <dd className="font-medium text-ink">
              {l.effectiveFrom ? formatDate(l.effectiveFrom) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Módulo de RH afetado</dt>
            <dd className="font-medium text-ink">
              {LINKED_MODULES.find((m) => m.value === l.linkedModule)?.label ??
                '—'}
            </dd>
          </div>
        </dl>
        {l.sourceUrl && (
          <a
            href={l.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-body text-sm text-info-ink underline"
          >
            Abrir texto da norma
          </a>
        )}
      </div>

      {canManage && (
        <div className="space-y-3 rounded-card border border-dashed border-border-strong p-3">
          <p className="font-body text-sm font-semibold text-ink">
            Gerar obrigação
          </p>
          <p className="font-body text-xs text-ink-muted">
            Cria uma obrigação em «Obrigações», ligada a esta norma, com o prazo
            que indicar.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <FormField label="Prazo (opcional)" htmlFor="law-due">
              <Input
                id="law-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </FormField>
            <Button
              type="button"
              size="sm"
              loading={generate.isPending}
              onClick={doGenerate}
            >
              Gerar obrigação
            </Button>
          </div>
        </div>
      )}

      {canEdit && (
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            intent="ghost"
            onClick={() => onEdit(l)}
          >
            Editar norma
          </Button>
          <Button
            type="button"
            size="sm"
            intent="ghostDanger"
            onClick={doDelete}
          >
            Eliminar
          </Button>
        </div>
      )}
    </FormModal>
  );
}

const LAW_FORM_MODAL_STEPS = ['Identificação', 'Conteúdo'] as const;

function LawFormModal({
  item: l,
  onClose,
}: {
  item?: LawItem;
  onClose: () => void;
}) {
  const notify = useToast();
  const { data: me } = useCurrentUser();
  const [title, setTitle] = useState(l?.title ?? '');
  const [reference, setReference] = useState(l?.reference ?? '');
  const [summary, setSummary] = useState(l?.summary ?? '');
  const [topic, setTopic] = useState<string>(l?.topic ?? 'OTHER');
  const [status, setStatus] = useState<string>(l?.status ?? 'IN_FORCE');
  const [effectiveFrom, setEffectiveFrom] = useState(
    l?.effectiveFrom?.slice(0, 10) ?? '',
  );
  const [linkedModule, setLinkedModule] = useState(l?.linkedModule ?? '');
  const [sourceUrl, setSourceUrl] = useState(l?.sourceUrl ?? '');
  const [global, setGlobal] = useState(false);
  const [error, setError] = useState('');
  const save = useSaveLawItem(l?.id);

  const submit = () => {
    setError('');
    if (!title.trim() || !reference.trim() || !summary.trim()) {
      return setError('Indique o título, o artigo e o resumo da norma.');
    }
    save.mutate(
      {
        title: title.trim(),
        reference: reference.trim(),
        summary: summary.trim(),
        topic,
        status,
        effectiveFrom: dayToIso(effectiveFrom),
        linkedModule: optStr(linkedModule),
        sourceUrl: optStr(sourceUrl),
        ...(l ? {} : { global }),
      },
      {
        onSuccess: () => {
          notify({
            title: l ? 'Norma atualizada' : 'Norma acrescentada',
            intent: 'success',
          });
          onClose();
        },
        onError: (e) =>
          setError(e.message || 'Não foi possível guardar a norma.'),
      },
    );
  };

  const validateStep = (s: number): string => {
    if (s === 0 && (!title.trim() || !reference.trim())) {
      return 'Indique o título e o artigo da norma.';
    }
    return '';
  };
  const stepper = useStepper(LAW_FORM_MODAL_STEPS, validateStep);
  return (
    <FormModal
      stepper={stepper}
      title={l ? 'Editar norma' : 'Acrescentar norma'}
      description="Resuma a norma por palavras suas e indique onde ler o texto oficial. Os textos legais devem ser revistos por um jurista."
      onClose={onClose}
      onSubmit={submit}
      pending={save.isPending}
      error={error}
    >
      <StepPanel stepper={stepper} index={0}>
        <FormField label="Título *" htmlFor="law-title">
          <Input
            id="law-title"
            value={title}
            maxLength={250}
            onChange={(e) => setTitle(e.target.value)}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Artigo / referência *" htmlFor="law-ref">
            <Input
              id="law-ref"
              value={reference}
              maxLength={200}
              onChange={(e) => setReference(e.target.value)}
            />
          </FormField>
          <FormField label="Tema" htmlFor="law-topic">
            <NativeSelect
              id="law-topic"
              className="w-full"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            >
              {Object.entries(LAW_TOPIC).map(([v, lab]) => (
                <option key={v} value={v}>
                  {lab}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Estado" htmlFor="law-status">
            <NativeSelect
              id="law-status"
              className="w-full"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="IN_FORCE">Em vigor</option>
              <option value="AMENDING">Em alteração</option>
              <option value="REVOKED">Revogada</option>
            </NativeSelect>
          </FormField>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Em vigor desde" htmlFor="law-from">
            <Input
              id="law-from"
              type="date"
              value={effectiveFrom}
              onChange={(e) => setEffectiveFrom(e.target.value)}
            />
          </FormField>
          <FormField label="Módulo de RH afetado" htmlFor="law-mod">
            <NativeSelect
              id="law-mod"
              className="w-full"
              value={linkedModule}
              onChange={(e) => setLinkedModule(e.target.value)}
            >
              <option value="">— Nenhum —</option>
              {LINKED_MODULES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField label="Resumo *" htmlFor="law-summary">
          <Textarea
            id="law-summary"
            rows={6}
            maxLength={8000}
            className="w-full"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
        </FormField>
        <FormField label="Ligação ao texto oficial (https)" htmlFor="law-url">
          <Input
            id="law-url"
            value={sourceUrl}
            maxLength={500}
            placeholder="https://…"
            onChange={(e) => setSourceUrl(e.target.value)}
          />
        </FormField>
        {!l && me?.isSuperAdmin && (
          <label className="flex items-center gap-2 font-body text-sm text-ink">
            <Checkbox
              checked={global}
              onChange={(e) => setGlobal(e.target.checked)}
            />
            Acrescentar ao catálogo global (visível a todas as empresas)
          </label>
        )}
      </StepPanel>
    </FormModal>
  );
}
