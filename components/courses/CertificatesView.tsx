// components/courses/CertificatesView.tsx
// "Os meus certificados": resumo pessoal (pendentes, a expirar, obrigatórias em
// falta), verificação por código, filtros e cartões com download e partilha.
// Só se oferecem as acções que funcionam: PDF (válido/expirado), ligação pública,
// LinkedIn (URL oficial "Add to profile") e e-mail (só com SMTP configurado).

'use client';

import { useMemo, useState } from 'react';
import {
  ChevronRight,
  Download,
  GraduationCap,
  MoreVertical,
} from 'lucide-react';
import { usePdfDownload } from '@/hooks/usePdfDownload';
import { Badge } from '@/components/ui/Badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { formatDate as fmtDate } from '@/lib/format';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { MySummaryPanel } from '@/components/certificates/MySummaryPanel';
import { MyLearningPathsPanel } from '@/components/certificates/MyLearningPathsPanel';
import type {
  LearningPathProgress,
  MySummary,
} from '@/components/certificates/types';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { BannerCard } from '@/components/certificates/BannerCard';
import { Skeleton } from './shared';
import type { Certificate, CertificateVerifyResult } from './types';

const STATUS_BADGE: Record<
  Certificate['status'],
  { label: string; intent: 'success' | 'warning' | 'danger' | 'neutral' }
> = {
  ACTIVE: { label: 'Válido', intent: 'success' },
  EXPIRED: { label: 'Expirado', intent: 'warning' },
  REVOKED: { label: 'Revogado', intent: 'danger' },
  PENDING: { label: 'Pendente', intent: 'neutral' },
  PENDING_APPROVAL: { label: 'Aguarda aprovação', intent: 'neutral' },
};

export function CertificatesView({
  onlyOwnVerify = false,
}: {
  /** Colaborador: "Verificar certificado" só aceita códigos dos seus certificados. */
  onlyOwnVerify?: boolean;
} = {}) {
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyResult, setVerifyResult] =
    useState<CertificateVerifyResult | null>(null);

  const { data = [], isLoading: loading } = useApiQuery<Certificate[]>(
    queryKeys.courses.myCertificates(),
    '/certificates/my',
    // Um certificado novo (curso acabado de concluir) tem de aparecer logo.
    { staleTime: STALE_TIME.DYNAMIC },
  );
  const { data: summary } = useApiQuery<MySummary>(
    queryKeys.certificates.mySummary(),
    '/certificates/my/summary',
    { staleTime: STALE_TIME.DYNAMIC },
  );

  const { data: learningPaths = [] } = useApiQuery<LearningPathProgress[]>(
    queryKeys.certificates.myLearningPaths(),
    '/certificates/my/learning-paths',
    { staleTime: STALE_TIME.DYNAMIC },
  );

  // Verificação on-demand de um código → mutação (acção pontual, não cacheada).
  const verifyMut = useApiMutation(
    (code: string) =>
      apiClient.get<CertificateVerifyResult>(`/certificates/verify/${code}`),
    {
      onSuccess: (r) => setVerifyResult(r),
      onError: (e) => setVerifyResult({ error: e.message }),
      // Já mostra o erro inline (verifyResult.error) — evita duplicar num toast global.
      meta: { silent: true },
    },
  );
  const verify = () => {
    const code = verifyCode.trim();
    if (!code) return;
    if (
      onlyOwnVerify &&
      !data.some((c) => c.validationCode.toLowerCase() === code.toLowerCase())
    ) {
      setVerifyResult({
        error: 'Só pode verificar os seus próprios certificados.',
      });
      return;
    }
    verifyMut.mutate(code);
  };

  // Todos, do mais recente para o mais antigo.
  const sorted = useMemo(
    () =>
      [...data].sort(
        (x, y) =>
          new Date(y.issuedAt).getTime() - new Date(x.issuedAt).getTime(),
      ),
    [data],
  );

  if (loading) return <Skeleton rows={3} />;

  return (
    <div className="space-y-6">
      {summary && <MySummaryPanel summary={summary} />}
      <MyLearningPathsPanel paths={learningPaths} />

      {data.length === 0 ? (
        <EmptyState
          title="Sem certificados ainda"
          description="Conclua um curso para obter o seu primeiro certificado."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {sorted.map((cert) => (
              <CertificateCard
                key={cert.id}
                cert={cert}
                emailEnabled={!!summary?.emailEnabled}
              />
            ))}
          </div>
        </>
      )}

      {/* Verificar certificado */}
      <Card className="p-4">
        <div className="text-xs font-medium text-black uppercase tracking-wide mb-3">
          Verificar certificado
        </div>
        <div className="flex gap-3">
          <Input
            type="text"
            placeholder="Código do certificado (ex: CERT-1-42-1234567890)"
            value={verifyCode}
            onChange={(e) => setVerifyCode(e.target.value)}
            className="flex-1 text-black placeholder:text-black"
          />
          <Button onClick={verify}>Verificar</Button>
        </div>
        {verifyResult && (
          <div
            className={`mt-3 p-3 rounded-control text-sm ${verifyResult.error ? 'bg-danger-subtle text-ink' : verifyResult.valid ? 'bg-success-subtle text-ink' : 'bg-warning-subtle text-ink'}`}
          >
            {verifyResult.error
              ? `${verifyResult.error}`
              : verifyResult.valid
                ? `Certificado válido — ${verifyResult.holderName} — ${verifyResult.title}`
                : verifyResult.status === 'REVOKED'
                  ? 'Certificado revogado'
                  : 'Certificado expirado'}
          </div>
        )}
      </Card>
    </div>
  );
}

function CertificateCard({
  cert,
  emailEnabled,
}: {
  cert: Certificate;
  emailEnabled: boolean;
}) {
  const confirm = useConfirm();
  const toast = useToast();
  const { download, loading, error } = usePdfDownload(
    'certificate',
    String(cert.id),
  );
  const badge = STATUS_BADGE[cert.status];
  const downloadable = cert.status === 'ACTIVE' || cert.status === 'EXPIRED';
  const shareable =
    cert.status !== 'PENDING_APPROVAL' && cert.status !== 'PENDING';

  const emailMe = useApiMutation(
    () => apiClient.post(`/certificates/${cert.id}/email-me`),
    {
      onSuccess: () =>
        toast({
          title: 'Certificado enviado para o seu e-mail.',
          intent: 'success',
        }),
      onError: (e) => toast({ title: e.message, intent: 'danger' }),
    },
  );

  // "Remover da lista" só oculta da lista do titular: o certificado fica nos relatórios e na auditoria.
  const hide = useApiMutation(
    () => apiClient.delete(`/certificates/my/${cert.id}`),
    {
      invalidateKeys: [
        queryKeys.courses.myCertificates(),
        queryKeys.certificates.mySummary(),
      ],
      onSuccess: () =>
        toast({
          title: 'Certificado removido da sua lista.',
          intent: 'success',
        }),
      onError: (e) => toast({ title: e.message, intent: 'danger' }),
    },
  );

  async function onDelete() {
    const ok = await confirm({
      title: 'Remover este certificado revogado da sua lista?',
      message:
        'Deixa de aparecer em "Os meus certificados". O registo mantém-se nos relatórios e na auditoria.',
      confirmLabel: 'Remover',
      destructive: true,
    });
    if (ok) hide.mutate(undefined);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(cert.verifyUrl);
      toast({ title: 'Ligação de verificação copiada.', intent: 'success' });
    } catch {
      toast({ title: 'Não foi possível copiar a ligação.', intent: 'danger' });
    }
  }

  async function onEmail() {
    const ok = await confirm({
      title: 'Enviar o certificado para o seu e-mail?',
      confirmLabel: 'Enviar',
    });
    if (ok) emailMe.mutate(undefined);
  }

  // Botões em pílula (certificado.jpeg): principal branco, restantes em contorno.
  const PRIMARY =
    'inline-flex items-center gap-[1.8cqh] whitespace-nowrap rounded-full bg-white px-[5cqh] py-[3cqh] text-[5.6cqh] font-semibold text-[#0F1F3D] shadow-md transition-colors hover:bg-white/90 disabled:opacity-60';
  const ICON = 'h-[6.6cqh] w-[6.6cqh] shrink-0';

  return (
    <BannerCard
      src="/images/certificado.jpeg"
      box={[18, 15, 1566, 850]}
      split={0.485}
    >
      {(shareable ||
        cert.status === 'REVOKED' ||
        cert.linkedInUrl ||
        (emailEnabled && cert.status === 'ACTIVE')) && (
        <div className="absolute right-[1.6cqh] top-[1.6cqh] z-10">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Mais opções"
                className="flex h-[10cqh] w-[10cqh] min-h-8 min-w-8 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
              >
                <MoreVertical
                  className="h-[6cqh] w-[6cqh] min-h-5 min-w-5"
                  strokeWidth={2}
                />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {cert.status === 'REVOKED' && (
                <DropdownMenuItem
                  className="text-danger"
                  disabled={hide.isPending}
                  onSelect={() => void onDelete()}
                >
                  Remover da lista
                </DropdownMenuItem>
              )}
              {shareable && (
                <DropdownMenuItem onSelect={() => void copyLink()}>
                  Copiar ligação
                </DropdownMenuItem>
              )}
              {cert.linkedInUrl && (
                <DropdownMenuItem
                  onSelect={() =>
                    window.open(
                      cert.linkedInUrl,
                      '_blank',
                      'noopener,noreferrer',
                    )
                  }
                >
                  Adicionar ao LinkedIn
                </DropdownMenuItem>
              )}
              {emailEnabled && cert.status === 'ACTIVE' && (
                <DropdownMenuItem
                  disabled={emailMe.isPending}
                  onSelect={() => void onEmail()}
                >
                  Enviar por e-mail
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
      <div className="flex h-full flex-col justify-between py-[2.5%] pr-[3%]">
        {/* 1. Identificação: título e código */}
        <div className="min-w-0 pr-[12cqh]">
          {cert.origin === 'EXTERNAL' && (
            <span className="mb-[1.6cqh] inline-flex items-center gap-[1.4cqh] rounded-full bg-[#16A34A] px-[4.2cqh] py-[1.4cqh] text-[4.4cqh] font-semibold">
              <GraduationCap
                className="h-[5.4cqh] w-[5.4cqh]"
                strokeWidth={1.75}
              />
              Certificado externo
            </span>
          )}
          <div className="break-words font-display text-[10.9cqh] font-extrabold leading-[1.02]">
            {cert.displayTitle}
          </div>
          <div className="mt-[1cqh] break-all text-[3.2cqh] uppercase tracking-wide text-white/70">
            {cert.validationCode}
          </div>
        </div>

        {/* 2. Mensagem */}
        <div>
          <div className="mb-[2cqh] h-px w-full bg-white/20">
            <div className="h-px w-1/6 bg-[#16A34A]" />
          </div>
          {cert.status === 'ACTIVE' && (
            <>
              <div className="text-[6.1cqh] font-bold leading-tight">
                Parabéns por concluir o curso!
              </div>
            </>
          )}
        </div>

        {/* 3. Dados: emissão, validade e estado */}
        <dl className="grid grid-cols-3 gap-[3cqh]">
          <div className="min-w-0">
            <dt className="text-[3.2cqh] uppercase tracking-wide text-white/65">
              Emitido
            </dt>
            <dd className="text-[4.4cqh] font-semibold">
              {fmtDate(cert.issuedAt)}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[3.2cqh] uppercase tracking-wide text-white/65">
              Validade
            </dt>
            <dd className="text-[4.4cqh] font-semibold">
              {cert.expiresAt ? fmtDate(cert.expiresAt) : 'Sem validade'}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[3.2cqh] uppercase tracking-wide text-white/65">
              Estado
            </dt>
            <dd className="flex items-center gap-[1.1cqh] text-[4.4cqh] font-semibold">
              <span
                className={`h-[2.8cqh] w-[2.8cqh] shrink-0 rounded-full ${STATUS_DOT[badge.intent]}`}
              />
              {badge.label}
            </dd>
          </div>
        </dl>

        {/* 4. Acção principal */}
        <div>
          {downloadable && (
            <button
              type="button"
              className={PRIMARY}
              onClick={() => void download()}
              disabled={loading}
            >
              <Download className={ICON} strokeWidth={1.75} />
              {loading ? 'A gerar…' : 'Transferir Certificado'}
              <ChevronRight className={ICON} strokeWidth={2} />
            </button>
          )}
          {error && <p className="mt-1 text-xs text-red-300">{error}</p>}
        </div>
      </div>
    </BannerCard>
  );
}

const STATUS_DOT: Record<'success' | 'warning' | 'danger' | 'neutral', string> =
  {
    success: 'bg-emerald-300',
    warning: 'bg-amber-300',
    danger: 'bg-red-400',
    neutral: 'bg-white/60',
  };
