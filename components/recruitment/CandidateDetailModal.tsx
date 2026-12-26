// components/recruitment/CandidateDetailModal.tsx
// Perfil do candidato: dados, consentimentos (revogar/renovar), candidaturas, duplicados
// (fusão), exportação e anonimização. Ações de gestão só para ADMIN/RH — o backend decide.
// Desenho igual à ficha do Formador (trainings/TrainerDetailModal.tsx).

'use client';

import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import {
  AlertCircle,
  Contact,
  Download,
  Mail,
  Phone,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react';
import {
  useCandidate,
  useCandidateAction,
  useCandidateDuplicates,
} from '@/hooks/useRecruitment';
import { useCurrentRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { downloadFromApi } from '@/lib/download';
import { formatDate, formatMoney } from '@/lib/format';
import { MAX_UPLOAD_BYTES, resizePortraitToDataUrl } from '@/lib/image';
import { resolveBadge } from '@/lib/statusBadge';
import { Button } from '@/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  APPLICATION_STATUS,
  consentPurposeLabel,
  RECRUITMENT_ADMIN_ROLES,
  SOURCE_LABEL,
} from './constants';
import {
  CANDIDATE_DOC_TYPES,
  EXPERIENCE_LEVEL_LABEL,
} from './candidateOptions';
import { downloadCandidatePdf } from './candidateExport';
import type { CandidateDetail } from './types';

export interface CandidateDetailModalProps {
  id: string;
  onClose: () => void;
}

const GREEN = '#16A34A';
const PANEL =
  'rounded-2xl border border-white/15 bg-white/5 p-4 backdrop-blur-sm';
const SMALL_BTN =
  'rounded-full border border-white/70 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-white hover:text-[#0F1F3D] disabled:opacity-50';
const ROW =
  'flex flex-wrap items-center gap-3 rounded-xl border border-white/15 bg-white/5 p-3';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

/** Linha de contacto: ícone + rótulo + valor, sobre fundo azul-marinho. */
function InfoRow({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon
        size={22}
        strokeWidth={1.5}
        className="mt-0.5 flex-shrink-0 text-white"
        aria-hidden
      />
      <div className="min-w-0">
        <div className="text-base font-semibold leading-tight">{label}</div>
        <div className="break-words text-sm text-white/90">{children}</div>
      </div>
    </div>
  );
}

/** Painel translúcido com título + conteúdo. */
function InfoPanel({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className={PANEL}>
      <h3 className="mb-2 font-display text-base font-bold">{label}</h3>
      <div className="break-words text-sm text-white/90">{children}</div>
    </div>
  );
}

function Bullets({ items }: { items: string[] }) {
  if (items.length === 0) return <>—</>;
  return (
    <ul className="space-y-0.5">
      {items.map((i) => (
        <li key={i}>• {i}</li>
      ))}
    </ul>
  );
}

const asList = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((v): v is string => typeof v === 'string' && !!v.trim())
    : [];

/** Só aceita ligações web — nunca outros esquemas vindos de dados externos. */
function WebLink({ url, label }: { url: string; label: string }) {
  if (!/^https?:\/\//i.test(url)) return <span>{url}</span>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="break-all underline"
    >
      {label}
    </a>
  );
}

function Documents({ items }: { items: CandidateDetail['documents'] }) {
  if (items.length === 0) return <>—</>;
  return (
    <ul className="space-y-1">
      {items.map((d) => {
        const type = CANDIDATE_DOC_TYPES.find((t) => t.value === d.type);
        const label = d.type === 'CV' ? 'CV' : type?.label;
        return (
          <li key={d.id} className="break-all">
            •{' '}
            {d.fileUrl.startsWith('data:') ? (
              // Os browsers bloqueiam abrir data URLs num separador: descarrega.
              <a href={d.fileUrl} download={d.fileName} className="underline">
                {d.fileName}
              </a>
            ) : (
              <WebLink url={d.fileUrl} label={d.fileName} />
            )}
            {label && <span className="text-white/70"> · {label}</span>}
          </li>
        );
      })}
    </ul>
  );
}

function Body({ c, onClose }: { c: CandidateDetail; onClose: () => void }) {
  const notify = useToast();
  const role = useCurrentRole();
  const isAdmin = !!role && RECRUITMENT_ADMIN_ROLES.includes(role);
  const act = useCandidateAction(c.id);
  const dups = useCandidateDuplicates(c.id, isAdmin && !c.anonymizedAt);
  const [error, setError] = useState('');
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const [processingPhoto, setProcessingPhoto] = useState(false);

  const photoError = (title: string) => notify({ title, intent: 'danger' });

  const changePhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // permite voltar a escolher o mesmo ficheiro
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      return photoError('A fotografia não pode exceder 8 MB.');
    }
    setProcessingPhoto(true);
    try {
      const photoUrl = await resizePortraitToDataUrl(file);
      act.mutate(
        { action: 'photo', photoUrl },
        {
          onSuccess: () =>
            notify({ title: 'Fotografia atualizada', intent: 'success' }),
          onError: (err) =>
            photoError(err.message || 'Não foi possível guardar a fotografia.'),
        },
      );
    } catch {
      photoError('Não foi possível processar a fotografia.');
    } finally {
      setProcessingPhoto(false);
    }
  };

  const activeConsent = c.consents.some(
    (k) =>
      !k.revokedAt &&
      (!k.retentionUntil || new Date(k.retentionUntil) > new Date()),
  );

  const run = (
    v: Parameters<typeof act.mutate>[0],
    success: string,
    after?: () => void,
  ) => {
    setError('');
    act.mutate(v, {
      onSuccess: () => {
        notify({ title: success, intent: 'success' });
        after?.();
      },
      onError: (e) =>
        setError(e.message || 'Não foi possível concluir a ação.'),
    });
  };

  return (
    <>
      {/* Topo: fotografia com curva verde + dados principais */}
      <div className="flex min-h-[340px] flex-col md:flex-row">
        <div className="relative min-h-[260px] md:w-[42%] md:shrink-0">
          <div
            aria-hidden
            className="absolute inset-y-0 left-0 w-[106%]"
            style={{
              background: GREEN,
              clipPath: 'ellipse(100% 125% at 0% 0%)',
            }}
          />
          <div
            className="absolute inset-y-0 left-0 w-[103%] bg-[#1B3566]"
            style={{ clipPath: 'ellipse(100% 125% at 0% 0%)' }}
          >
            {c.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={c.photoUrl}
                alt={c.fullName}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-6xl font-bold text-white/80">
                {initials(c.fullName)}
              </div>
            )}
          </div>
          {isAdmin && !c.anonymizedAt && (
            <>
              {/* eslint-disable-next-line react/forbid-elements */}
              <input
                ref={photoInput}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                aria-label="Fotografia do candidato"
                hidden
                onChange={changePhoto}
              />
              <Button
                type="button"
                size="sm"
                intent="secondary"
                className="absolute bottom-3 left-3 z-10"
                loading={processingPhoto || act.isPending}
                onClick={() => photoInput.current?.click()}
              >
                {c.photoUrl ? 'Mudar fotografia' : 'Adicionar fotografia'}
              </Button>
            </>
          )}
        </div>

        <div className="relative flex min-w-0 flex-1 flex-col gap-3 py-6 pl-8 pr-14">
          <span
            className="inline-flex w-fit items-center gap-1.5 rounded-full px-4 py-1.5 text-base font-semibold text-white"
            style={{ background: GREEN }}
          >
            Candidato
          </span>
          <h2 className="break-words font-display text-4xl font-extrabold leading-tight">
            {c.fullName}
          </h2>
          {c.headline && (
            <p className="break-words text-sm text-white/90">{c.headline}</p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-white/15 px-4 py-1.5 text-sm font-semibold text-white">
              {c.applications.length === 1
                ? '1 candidatura'
                : `${c.applications.length} candidaturas`}
            </span>
            <span className="inline-flex items-center gap-1.5 px-1 py-1.5 text-sm font-semibold text-white">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  activeConsent ? 'bg-emerald-300' : 'bg-white/60'
                }`}
              />
              {activeConsent ? 'Consentimento válido' : 'Sem consentimento'}
            </span>
          </div>
          <div className="my-1 h-px w-full bg-white/20">
            <div className="h-px w-1/6" style={{ background: GREEN }} />
          </div>
          <div className="space-y-3">
            <InfoRow icon={Mail} label="E-mail">
              {c.email || '—'}
            </InfoRow>
            <InfoRow icon={Phone} label="Telefone">
              {c.phone || '—'}
            </InfoRow>
            <InfoRow icon={Contact} label="BI / Passaporte">
              {isAdmin ? c.documentNumber || '—' : 'Restrito ao RH'}
            </InfoRow>
          </div>
        </div>
      </div>

      {c.anonymizedAt && (
        <div className="mx-6 mt-3 flex items-center gap-2 rounded-card bg-warning-subtle p-3 text-sm text-warning-ink">
          <ShieldAlert size={16} strokeWidth={1.75} /> Perfil anonimizado em{' '}
          {formatDate(c.anonymizedAt)}. Os dados pessoais foram removidos.
        </div>
      )}

      {/* Painéis — grelha de 3 colunas */}
      <div className="grid gap-3 px-6 pt-2 md:grid-cols-3 [&>div]:min-h-[120px]">
        <InfoPanel label="Residência">{c.residence || '—'}</InfoPanel>
        <InfoPanel label="País">{c.country || '—'}</InfoPanel>
        <InfoPanel label="Nacionalidade">{c.nationality || '—'}</InfoPanel>
        <InfoPanel label="Nascimento">
          {c.birthDate ? formatDate(c.birthDate) : '—'}
        </InfoPanel>
        <InfoPanel label="Empresa atual">{c.currentCompany || '—'}</InfoPanel>
        <InfoPanel label="Área profissional">
          {c.professionalArea || '—'}
        </InfoPanel>
        <InfoPanel label="Nível de experiência">
          {(c.experienceLevel && EXPERIENCE_LEVEL_LABEL[c.experienceLevel]) ||
            '—'}
        </InfoPanel>
        <InfoPanel label="Anos de experiência">
          {c.yearsOfExperience ?? '—'}
        </InfoPanel>
        <InfoPanel label="Habilitações">{c.academicLevel || '—'}</InfoPanel>
        <InfoPanel label="Formação académica">
          {c.academicBackground || '—'}
        </InfoPanel>
        <InfoPanel label="Pretensão salarial">
          {c.expectedSalary
            ? formatMoney(Number(c.expectedSalary), c.currency)
            : '—'}
        </InfoPanel>
        <InfoPanel label="Disponibilidade">{c.availability || '—'}</InfoPanel>
        <InfoPanel label="Mobilidade">{c.mobility || '—'}</InfoPanel>
        <InfoPanel label="Origem">
          {SOURCE_LABEL[c.source]}
          {c.sourceDetail && ` · ${c.sourceDetail}`}
        </InfoPanel>
        <InfoPanel label="Classificação inicial">
          {c.initialRating ? `${c.initialRating} de 5` : '—'}
        </InfoPanel>
        <InfoPanel label="Competências">
          <Bullets items={c.skills} />
        </InfoPanel>
        <InfoPanel label="Idiomas">
          <Bullets items={asList(c.languages)} />
        </InfoPanel>
        <InfoPanel label="Etiquetas">
          <Bullets items={c.tags} />
        </InfoPanel>
        <InfoPanel label="Resumo">
          <span className="whitespace-pre-wrap">{c.summary || '—'}</span>
        </InfoPanel>
        <InfoPanel label="Ligações">
          {c.linkedinUrl || c.portfolioUrl ? (
            <div className="flex flex-col gap-1">
              {c.linkedinUrl && (
                <WebLink url={c.linkedinUrl} label="LinkedIn" />
              )}
              {c.portfolioUrl && (
                <WebLink url={c.portfolioUrl} label="Portefólio" />
              )}
            </div>
          ) : (
            '—'
          )}
        </InfoPanel>
        <InfoPanel label="Documentação">
          <Documents items={c.documents} />
        </InfoPanel>
        {asList(c.experience).length > 0 && (
          <InfoPanel label="Experiência profissional (do CV)">
            <Bullets items={asList(c.experience)} />
          </InfoPanel>
        )}
        {asList(c.education).length > 0 && (
          <InfoPanel label="Formação (do CV)">
            <Bullets items={asList(c.education)} />
          </InfoPanel>
        )}
      </div>

      <div className="space-y-3 px-6 pt-3">
        <div className={PANEL}>
          <h3 className="font-display text-base font-bold">Consentimento</h3>
          {!c.anonymizedAt && !activeConsent && (
            <p className="mt-1 font-body text-sm text-red-300">
              Sem consentimento válido — não é possível inscrever o candidato em
              vagas.
            </p>
          )}
          <ul className="mt-2 space-y-2">
            {c.consents.map((k) => (
              <li key={k.id} className={ROW}>
                <div className="min-w-0 flex-1 font-body text-sm text-white">
                  {consentPurposeLabel(k.purpose)}
                  <span className="ml-2 text-xs text-white/70">
                    desde {formatDate(k.grantedAt)}
                    {k.retentionUntil
                      ? ` · retenção até ${formatDate(k.retentionUntil)}`
                      : ''}
                    {k.revokedAt
                      ? ` · revogado em ${formatDate(k.revokedAt)}`
                      : ''}
                  </span>
                </div>
                {isAdmin && !k.revokedAt && !c.anonymizedAt && (
                  <button
                    className={SMALL_BTN}
                    type="button"
                    disabled={act.isPending}
                    onClick={() =>
                      run(
                        { action: 'revoke-consent', consentId: k.id },
                        'Consentimento revogado',
                      )
                    }
                  >
                    Revogar
                  </button>
                )}
              </li>
            ))}
          </ul>
          {isAdmin && !c.anonymizedAt && (
            <button
              className={`mt-2 ${SMALL_BTN}`}
              type="button"
              disabled={act.isPending}
              onClick={() =>
                run(
                  { action: 'renew-consent', purpose: 'RECRUITMENT_PROCESS' },
                  'Consentimento renovado',
                )
              }
            >
              Registar novo consentimento
            </button>
          )}
        </div>

        <div className={PANEL}>
          <h3 className="font-display text-base font-bold">Candidaturas</h3>
          {c.applications.length === 0 ? (
            <p className="mt-1 font-body text-sm text-white/70">
              Sem candidaturas.
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {c.applications.map((a) => {
                const st = resolveBadge(APPLICATION_STATUS, a.status);
                return (
                  <li key={a.id} className={ROW}>
                    <span className="min-w-0 flex-1 font-body text-sm text-white">
                      {a.vacancy
                        ? `${a.vacancy.code} · ${a.vacancy.title}`
                        : 'Candidatura espontânea'}
                      {a.stage && (
                        <span className="ml-2 text-xs text-white/70">
                          {a.stage.name}
                        </span>
                      )}
                    </span>
                    <span
                      className={`rounded-pill px-2 py-0.5 text-xs font-semibold ${st.cls}`}
                    >
                      {st.label}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {isAdmin && dups.data && dups.data.length > 0 && (
          <div className="rounded-card border border-warning bg-warning-subtle p-3">
            <h4 className="font-body text-sm font-semibold text-warning-ink">
              Possíveis duplicados
            </h4>
            <ul className="mt-2 space-y-2">
              {dups.data.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-3">
                  <span className="min-w-0 flex-1 font-body text-sm text-ink">
                    {d.fullName} · {d.email}
                  </span>
                  <Button
                    size="xs"
                    intent="secondary"
                    type="button"
                    disabled={act.isPending}
                    onClick={() =>
                      run(
                        { action: 'merge', sourceId: d.id },
                        'Perfis fundidos',
                      )
                    }
                  >
                    Fundir neste perfil
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink"
          >
            <AlertCircle size={16} strokeWidth={1.75} />
            {error}
          </div>
        )}
      </div>

      <div className="space-y-3 p-6">
        {isAdmin && !c.anonymizedAt && confirming && (
          <div className="space-y-2">
            <label
              htmlFor="cd-anon"
              className="font-body text-sm font-semibold text-white"
            >
              Motivo da anonimização (irreversível)
            </label>
            <Textarea
              variant="underline"
              id="cd-anon"
              rows={2}
              className="w-full text-ink"
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ex.: pedido de eliminação do titular."
            />
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full border border-white/70 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
          >
            Fechar
          </button>
          {isAdmin && !c.anonymizedAt && (
            <>
              {!confirming ? (
                <button
                  type="button"
                  onClick={() => setConfirming(true)}
                  className="flex-1 rounded-full border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/10"
                >
                  Anonimizar / eliminar dados
                </button>
              ) : (
                <button
                  type="button"
                  disabled={act.isPending}
                  onClick={() => {
                    if (!reason.trim())
                      return setError('Indique o motivo da anonimização.');
                    run(
                      { action: 'anonymize', reason: reason.trim() },
                      'Perfil anonimizado',
                      onClose,
                    );
                  }}
                  className="flex-1 rounded-full bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
                >
                  Confirmar anonimização
                </button>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#0F1F3D] transition-colors hover:bg-white/90"
                  >
                    <Download size={14} strokeWidth={1.75} aria-hidden />{' '}
                    Exportar dados
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onSelect={() =>
                      void downloadCandidatePdf(c.id).catch((e: Error) =>
                        setError(e.message),
                      )
                    }
                  >
                    Exportar PDF
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() =>
                      void downloadFromApi(
                        `/recruitment/candidates/${c.id}/export`,
                        { filename: `candidato-${c.id}.json` },
                      ).catch((e: Error) => setError(e.message))
                    }
                  >
                    Exportar JSON
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </div>
      </div>
    </>
  );
}

export function CandidateDetailModal({
  id,
  onClose,
}: CandidateDetailModalProps) {
  const query = useCandidate(id);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={query.data ? query.data.fullName : 'Candidato'}
        description={query.data?.headline ?? undefined}
        hideHeading
        navyClose
        className={`max-h-[90vh] max-w-4xl overflow-y-auto !border-0 !bg-[#0F1F3D] text-white ${
          query.data ? '!p-0' : ''
        }`}
      >
        <QueryBoundary
          query={query}
          errorTitle="Não foi possível carregar o candidato"
        >
          {(c) => <Body c={c} onClose={onClose} />}
        </QueryBoundary>
      </ModalContent>
    </Modal>
  );
}
