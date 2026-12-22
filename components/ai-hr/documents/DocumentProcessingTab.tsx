// components/ai-hr/documents/DocumentProcessingTab.tsx
// 16.9 AI Document Processing: carregar documentos, ver o que foi lido (tipo, campos com grau de
// confiança, avisos) e confirmar ou corrigir ANTES de qualquer uso. Documentos sensíveis são lidos
// só no servidor; números de identificação aparecem mascarados e só o RH os revela. Não há OCR:
// imagens e PDFs digitalizados ficam marcados como ilegíveis para revisão manual. Confirmar
// guarda o resultado na própria extracção — nenhum registo oficial é alterado automaticamente.

'use client';

import { useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  FileSearch,
  FileText,
  PenLine,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  useConfirmDocument,
  useDocumentDetail,
  useDocumentExtractions,
  useDocumentFile,
  useDocumentsOverview,
  useExtractDocument,
  useExtractDocumentBatch,
  useRejectDocument,
  useRevealDocumentField,
} from '@/hooks/useAiHr';
import { readFileAsDataUrl } from '@/lib/careersApi';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { EmployeePicker } from '@/components/recruitment/EmployeePicker';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { KpiCard } from '@/components/ui/KpiCard';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { AiBadge } from '../core/AiBadge';
import { DOCUMENT_STATUS_LABELS, DOCUMENT_WARNING_LABELS } from '../constants';
import type {
  DocumentBatchResult,
  DocumentDetail,
  DocumentField,
  DocumentKpis,
  DocumentStatus,
  DocumentTypeInfo,
} from '../types';

const ACCEPT = '.pdf,.docx,.txt,.csv';
type Filter = 'PENDING_REVIEW' | 'CONFIRMED' | 'REJECTED' | 'ALL';

const STATUS_INTENT: Record<DocumentStatus, 'warning' | 'success' | 'neutral'> =
  {
    PENDING_REVIEW: 'warning',
    CONFIRMED: 'success',
    REJECTED: 'neutral',
  };

function confidenceIntent(c: number): 'success' | 'warning' | 'danger' {
  return c >= 0.8 ? 'success' : c >= 0.5 ? 'warning' : 'danger';
}

export function DocumentProcessingTab() {
  const overview = useDocumentsOverview();
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <QueryBoundary
      query={overview}
      errorTitle="Não foi possível carregar o processamento de documentos"
    >
      {(o) => (
        <div className="space-y-5">
          <AlertCard
            variant="info"
            title="Revisão humana obrigatória"
            message={o.disclaimer}
          />
          {o.killSwitch ? (
            <AlertCard
              variant="danger"
              title="IA desactivada pelo administrador"
              message="O processamento de documentos volta quando o administrador desligar o interruptor de emergência."
            />
          ) : !o.enabled ? (
            <AlertCard
              variant="info"
              title="Processamento de documentos ainda não activo"
              message="Peça ao administrador ou ao RH para activar esta funcionalidade."
            />
          ) : openId ? (
            <Review
              id={openId}
              onBack={() => setOpenId(null)}
              canReveal={o.canReveal}
              types={o.types}
            />
          ) : (
            <>
              <Kpis k={o.kpis} />
              <Uploader
                canChooseSubject={o.canChooseSubject}
                canBatch={o.canBatch}
                batchMax={o.batchMax}
                onOpen={setOpenId}
              />
              <List onOpen={setOpenId} />
            </>
          )}
        </div>
      )}
    </QueryBoundary>
  );
}

function Kpis({ k }: { k: DocumentKpis }) {
  const scope = k.scope === 'organization' ? 'toda a organização' : 'os seus';
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <KpiCard
        icon={FileSearch}
        label="Documentos processados"
        value={k.processed}
        sub={`Últimos ${k.windowDays} dias · ${scope}`}
      />
      <KpiCard
        icon={Clock}
        label="Por rever"
        value={k.pending}
        sub={`${k.confirmed} confirmados · ${k.rejected} rejeitados`}
      />
      <KpiCard
        icon={ShieldCheck}
        label="Tipo bem classificado"
        value={
          k.classifiedCorrectPct === null ? '—' : `${k.classifiedCorrectPct}%`
        }
        sub={`${k.fieldsCorrected} campos corrigidos`}
      />
      <KpiCard
        icon={CheckCircle2}
        label="Tempo poupado"
        value={`${k.estimatedMinutesSaved} min`}
        sub="Estimativa por documento confirmado"
      />
    </div>
  );
}

// ─── Carregar ────────────────────────────────────────────────────────────

async function readAll(files: File[]) {
  return Promise.all(
    files.map(async (f) => ({
      fileName: f.name,
      dataUrl: await readFileAsDataUrl(f),
    })),
  );
}

function Uploader({
  canChooseSubject,
  canBatch,
  batchMax,
  onOpen,
}: {
  canChooseSubject: boolean;
  canBatch: boolean;
  batchMax: number;
  onOpen: (id: string) => void;
}) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const single = useExtractDocument();
  const batch = useExtractDocumentBatch();
  const [report, setReport] = useState<DocumentBatchResult | null>(null);
  // Colaborador a quem os documentos dizem respeito (só RH); vazio = o próprio.
  const [subjectUserId, setSubjectUserId] = useState<number | undefined>();
  const busy = single.isPending || batch.isPending;

  const onFiles = async (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (input.current) input.current.value = '';
    if (files.length === 0) return;
    setReport(null);
    if (files.length > 1 && !canBatch) {
      toast({
        title: 'Um documento de cada vez',
        description: 'O carregamento em lote é reservado ao RH.',
        intent: 'info',
      });
      return;
    }
    if (files.length > batchMax) {
      toast({
        title: `No máximo ${batchMax} ficheiros de cada vez`,
        intent: 'info',
      });
      return;
    }
    const data = await readAll(files);
    if (data.length === 1) {
      single.mutate(
        { ...data[0], subjectUserId },
        {
          onSuccess: (d) => {
            toast({
              title: 'Documento lido — reveja os campos',
              intent: 'success',
            });
            onOpen(d.id);
          },
        },
      );
    } else {
      batch.mutate(
        { files: data, subjectUserId },
        {
          onSuccess: (r) => {
            setReport(r);
            toast({
              title: `${r.processed} processados, ${r.failed} com erro`,
              intent: r.failed ? 'danger' : 'success',
            });
          },
        },
      );
    }
  };

  return (
    <Card>
      <CardBody className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-ink">
              Carregar documentos
            </h2>
            <p className="text-sm text-ink-muted">
              PDF com texto, Word ou texto simples. Imagens e PDFs digitalizados
              não são lidos (sem OCR) e ficam para revisão manual.
              {canBatch &&
                ` Pode escolher até ${batchMax} ficheiros de uma vez.`}
            </p>
          </div>
          <div>
            <Input
              ref={input}
              type="file"
              accept={ACCEPT}
              multiple={canBatch}
              className="sr-only"
              aria-label="Escolher documentos"
              onChange={(e) => void onFiles(e.target.files)}
            />
            <Button disabled={busy} onClick={() => input.current?.click()}>
              <Upload className="h-4 w-4" aria-hidden />
              {busy ? 'A processar…' : 'Escolher ficheiros'}
            </Button>
          </div>
        </div>
        {canChooseSubject && (
          <FormField
            label="Documentos de que colaborador?"
            htmlFor="doc-subject"
            hint="Por omissão, os documentos ficam no seu nome. Escolha um colaborador para carregar em nome dele."
          >
            <EmployeePicker
              id="doc-subject"
              value={subjectUserId}
              onChange={setSubjectUserId}
              placeholder="O próprio (ou procurar colaborador)"
            />
          </FormField>
        )}
        {report && <BatchReport r={report} onOpen={onOpen} />}
      </CardBody>
    </Card>
  );
}

function BatchReport({
  r,
  onOpen,
}: {
  r: DocumentBatchResult;
  onOpen: (id: string) => void;
}) {
  return (
    <div className="rounded-card border border-border p-3 text-sm">
      <p className="mb-2 font-semibold text-ink">
        Relatório do lote: {r.processed} processados, {r.failed} com erro
      </p>
      <ul className="space-y-1">
        {r.items.map((i, n) => (
          <li
            key={`${i.fileId}-${n}`}
            className="flex items-center justify-between gap-2"
          >
            {i.ok && i.extractionId ? (
              <>
                <span className="text-ink-muted">Processado</span>
                <Button
                  size="sm"
                  intent="secondary"
                  onClick={() => onOpen(i.extractionId as string)}
                >
                  Rever
                </Button>
              </>
            ) : (
              <>
                <span className="text-danger-ink">{i.error ?? 'Erro'}</span>
                <span className="text-xs text-ink-muted">{i.fileId}</span>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ─── Lista ───────────────────────────────────────────────────────────────

function List({ onOpen }: { onOpen: (id: string) => void }) {
  const [filter, setFilter] = useState<Filter>('PENDING_REVIEW');
  const query = useDocumentExtractions(filter === 'ALL' ? undefined : filter);
  return (
    <section className="space-y-3" aria-label="Documentos processados">
      <PeriodPills<Filter>
        label="Estado"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'PENDING_REVIEW', label: 'Por rever' },
          { value: 'CONFIRMED', label: 'Confirmados' },
          { value: 'REJECTED', label: 'Rejeitados' },
          { value: 'ALL', label: 'Todos' },
        ]}
      />
      <QueryBoundary
        query={query}
        errorTitle="Não foi possível carregar os documentos"
      >
        {(d) =>
          d.items.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="Nenhum documento aqui"
              description="Carregue um documento para o ver classificado, com os campos lidos para rever."
            />
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {d.items.map((i) => (
                <Card
                  key={i.id}
                  interactive
                  onClick={() => onOpen(i.id)}
                  aria-label={`Rever ${i.fileName}`}
                >
                  <CardBody className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">
                          {i.fileName}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {i.docTypeLabel}
                          {i.subjectName ? ` · ${i.subjectName}` : ''} ·{' '}
                          {new Date(i.createdAt).toLocaleDateString('pt-PT')}
                        </p>
                      </div>
                      <Badge intent={STATUS_INTENT[i.status]} dot={false}>
                        {DOCUMENT_STATUS_LABELS[i.status]}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {i.sensitive && (
                        <Badge intent="info" dot={false}>
                          Sensível · só local
                        </Badge>
                      )}
                      {i.warnings.map((w) => (
                        <Badge key={w} intent="warning" dot={false}>
                          {DOCUMENT_WARNING_LABELS[w] ?? w}
                        </Badge>
                      ))}
                    </div>
                  </CardBody>
                </Card>
              ))}
            </div>
          )
        }
      </QueryBoundary>
    </section>
  );
}

// ─── Revisão lado a lado ─────────────────────────────────────────────────

function Review({
  id,
  onBack,
  canReveal,
  types,
}: {
  id: string;
  onBack: () => void;
  canReveal: boolean;
  types: DocumentTypeInfo[];
}) {
  const detail = useDocumentDetail(id);
  return (
    <div className="space-y-4">
      <Button intent="ghost" size="sm" onClick={onBack}>
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Voltar à lista
      </Button>
      <QueryBoundary
        query={detail}
        errorTitle="Não foi possível abrir este documento"
      >
        {(d) => (
          <ReviewBody
            key={d.id + d.status}
            d={d}
            canReveal={canReveal}
            types={types}
            onDone={onBack}
          />
        )}
      </QueryBoundary>
    </div>
  );
}

function ReviewBody({
  d,
  canReveal,
  types,
  onDone,
}: {
  d: DocumentDetail;
  canReveal: boolean;
  types: DocumentTypeInfo[];
  onDone: () => void;
}) {
  const toast = useToast();
  const confirm = useConfirmDocument();
  const reject = useRejectDocument();
  const reveal = useRevealDocumentField();
  const editable = d.status === 'PENDING_REVIEW';
  const [type, setType] = useState(d.docType);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState<Record<string, string | null>>({});
  const [askReject, setAskReject] = useState(false);
  const [reason, setReason] = useState('');

  const shown = (f: DocumentField): string =>
    edits[f.id] ??
    (f.id in revealed ? (revealed[f.id] ?? '') : (f.value ?? ''));

  const corrections = d.fields
    .filter((f) => f.id in edits && edits[f.id].trim() !== '')
    .map((f) => ({ fieldId: f.id, value: edits[f.id].trim() }));

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <OriginalPane id={d.id} fileName={d.fileName} />

      <div className="space-y-4">
        <Card>
          <CardBody className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-semibold text-ink">
                {d.fileName}
              </h2>
              <Badge intent={STATUS_INTENT[d.status]} dot={false}>
                {DOCUMENT_STATUS_LABELS[d.status]}
              </Badge>
              {d.usedAi && <AiBadge label="Campos completados por IA" />}
              {d.sensitive && (
                <Badge intent="info" dot={false}>
                  Sensível · lido só no servidor
                </Badge>
              )}
            </div>
            {d.subject && (
              <p className="text-sm text-ink-muted">
                Colaborador:{' '}
                <strong className="text-ink">{d.subject.fullName}</strong>
              </p>
            )}

            {d.warnings.map((w) => (
              <AlertCard
                key={w.code}
                compact
                variant={w.code === 'DUPLICATE' ? 'info' : 'warning'}
                title={DOCUMENT_WARNING_LABELS[w.code] ?? w.code}
                message={w.label}
              />
            ))}

            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Tipo de documento · confiança{' '}
                {Math.round(d.docTypeConfidence * 100)}%
              </p>
              {editable ? (
                <Select
                  label="Tipo de documento"
                  items={types.map((t) => ({ value: t.code, label: t.label }))}
                  value={type}
                  onValueChange={setType}
                />
              ) : (
                <p className="text-sm text-ink">
                  {types.find((t) => t.code === d.docType)?.label ??
                    d.docTypeLabel}
                </p>
              )}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <PenLine className="h-4 w-4 text-brand" aria-hidden />
              Campos lidos
            </h3>
            {d.fields.length === 0 ? (
              <p className="text-sm text-ink-muted">
                Não foi possível ler campos neste documento. Reveja o original e
                rejeite ou confirme conforme o caso.
              </p>
            ) : (
              <ul className="space-y-3">
                {d.fields.map((f) => (
                  <li key={f.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`doc-${f.id}`}
                        className="text-xs font-semibold text-ink-muted"
                      >
                        {f.label}
                      </label>
                      <span className="flex items-center gap-1.5">
                        {f.source === 'AI' && <AiBadge label="IA" />}
                        {f.missing ? (
                          <Badge intent="danger" dot={false}>
                            Não encontrado
                          </Badge>
                        ) : (
                          <Badge
                            intent={confidenceIntent(f.confidence)}
                            dot={false}
                          >
                            {Math.round(f.confidence * 100)}%
                          </Badge>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        id={`doc-${f.id}`}
                        value={shown(f)}
                        disabled={!editable}
                        placeholder={
                          f.missing
                            ? 'Preencha se o documento o indicar'
                            : undefined
                        }
                        onChange={(e) =>
                          setEdits((p) => ({ ...p, [f.id]: e.target.value }))
                        }
                      />
                      {f.masked && canReveal && !(f.id in revealed) && (
                        <Button
                          size="sm"
                          intent="secondary"
                          aria-label={`Mostrar ${f.label}`}
                          disabled={reveal.isPending}
                          onClick={() =>
                            reveal.mutate(f.id, {
                              onSuccess: (r) =>
                                setRevealed((p) => ({ ...p, [f.id]: r.value })),
                            })
                          }
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                      )}
                    </div>
                    {f.masked && !canReveal && (
                      <p className="text-xs text-ink-muted">
                        Mascarado: só o RH vê o valor completo.
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        {editable ? (
          <div className="space-y-3">
            <Textarea
              value={reason}
              maxLength={300}
              aria-label="Motivo da rejeição"
              placeholder="Motivo da rejeição (opcional)"
              onChange={(e) => setReason(e.target.value)}
            />
            <div className="flex flex-wrap gap-3">
              <Button
                disabled={confirm.isPending || reject.isPending}
                onClick={() =>
                  confirm.mutate(
                    {
                      id: d.id,
                      docType: type !== d.docType ? type : undefined,
                      corrections,
                    },
                    {
                      onSuccess: () => {
                        toast({
                          title: 'Documento confirmado',
                          intent: 'success',
                        });
                        onDone();
                      },
                    },
                  )
                }
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden />
                Confirmar
                {corrections.length
                  ? ` com ${corrections.length} correcções`
                  : ''}
              </Button>
              <Button
                intent="secondary"
                disabled={confirm.isPending || reject.isPending}
                onClick={() => setAskReject(true)}
              >
                <XCircle className="h-4 w-4" aria-hidden />
                Rejeitar
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-ink-muted">
            {d.status === 'REJECTED' && d.rejectionReason
              ? `Rejeitado: ${d.rejectionReason}`
              : d.reviewedAt
                ? `Revisto em ${new Date(d.reviewedAt).toLocaleDateString('pt-PT')}.`
                : null}
          </p>
        )}
        <p className="text-xs text-ink-muted">
          Confirmar guarda o resultado só nesta extracção; nenhum registo
          oficial é alterado automaticamente.
        </p>
      </div>

      {askReject && (
        <ConfirmDialog
          title="Rejeitar este documento?"
          message="A extracção fica marcada como rejeitada e deixa de poder ser confirmada."
          confirmLabel="Rejeitar"
          destructive
          onCancel={() => setAskReject(false)}
          onConfirm={() =>
            reject.mutate(
              { id: d.id, reason: reason.trim() || undefined },
              {
                onSuccess: () => {
                  setAskReject(false);
                  toast({ title: 'Documento rejeitado', intent: 'success' });
                  onDone();
                },
              },
            )
          }
        />
      )}
    </div>
  );
}

function OriginalPane({ id, fileName }: { id: string; fileName: string }) {
  const file = useDocumentFile(id);
  return (
    <Card>
      <CardBody className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <FileText className="h-4 w-4 text-brand" aria-hidden />
          Original
        </h3>
        {file.isLoading ? (
          <Skeleton
            rows={1}
            itemClassName="h-96 rounded-card bg-surface-sunken"
          />
        ) : file.isError || !file.data ? (
          <p className="text-sm text-ink-muted">
            Não foi possível abrir o original.
          </p>
        ) : file.data.mimeType === 'application/pdf' ? (
          <iframe
            title={`Original: ${fileName}`}
            src={file.data.dataUrl}
            className="h-[34rem] w-full rounded-card border border-border"
          />
        ) : file.data.mimeType.startsWith('text/') ? (
          <pre className="max-h-[34rem] overflow-auto whitespace-pre-wrap rounded-card border border-border bg-surface-sunken p-3 text-xs text-ink">
            {decodeTextDataUrl(file.data.dataUrl)}
          </pre>
        ) : (
          <p className="text-sm text-ink-muted">
            Pré-visualização indisponível para este formato.
          </p>
        )}
        {file.data && (
          <a
            href={file.data.dataUrl}
            download={file.data.fileName}
            className="text-sm font-semibold text-brand hover:underline"
          >
            Descarregar original
          </a>
        )}
      </CardBody>
    </Card>
  );
}

function decodeTextDataUrl(dataUrl: string): string {
  const b64 = dataUrl.split(',')[1] ?? '';
  try {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return '';
  }
}
