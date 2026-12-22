// components/health-safety/OccupationalTab.tsx
// Aba 10.1 — Saúde ocupacional. Camada ADMINISTRATIVA (aptidão, validade, restrições genéricas) para
// RH, chefias e colaborador; a camada CLÍNICA (consultas) só aparece ao médico designado.
'use client';

import { useState } from 'react';
import {
  CalendarCheck,
  ClipboardList,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react';
import { FormModal, StatusPill, optStr } from '@/components/compliance/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { KpiCard } from '@/components/ui/KpiCard';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { SearchInput } from '@/components/ui/SearchInput';
import { Textarea } from '@/components/ui/Textarea';
import {
  downloadCertificatePdf,
  useConsultations,
  useCreateConsultation,
  useFlagReturnToWork,
  useHsProfile,
  useIssueCertificate,
  useOccDetail,
  useOccKpis,
  useOccList,
  useUpdateRestrictions,
} from '@/hooks/useHealthSafety';
import { formatDate } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import { EXAM_KIND, FITNESS, OCC_STATUS } from './constants';
import {
  errMsg,
  Field,
  KpiGrid,
  ListCard,
  PagerFor,
  PrivacyNote,
  RowItem,
  SubTabs,
} from './HsParts';
import type { HsExamKind, HsFitness, OccView } from './types';

const VIEWS = [
  { value: 'ALL' as OccView, label: 'Todos' },
  { value: 'FIT' as OccView, label: 'Aptos' },
  { value: 'RESTRICTED' as OccView, label: 'Com restrições' },
  { value: 'UNFIT' as OccView, label: 'Inaptos' },
  { value: 'PENDING' as OccView, label: 'Pendentes de avaliação' },
];

function CertificateForm({
  userId,
  onClose,
}: {
  userId: number;
  onClose: () => void;
}) {
  const notify = useToast();
  const issue = useIssueCertificate();
  const [kind, setKind] = useState<HsExamKind>('PERIODIC');
  const [result, setResult] = useState<HsFitness>('FIT');
  const [until, setUntil] = useState('');
  const [restr, setRestr] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    setError('');
    issue.mutate(
      {
        userId,
        kind,
        result,
        validUntil: until ? new Date(until).toISOString() : undefined,
        genericRestrictions: optStr(restr),
      },
      {
        onSuccess: () => {
          notify({ title: 'Ficha de aptidão emitida', intent: 'success' });
          onClose();
        },
        onError: (e) => setError(errMsg(e, 'Não foi possível emitir.')),
      },
    );
  };
  return (
    <FormModal
      title="Emitir ficha de aptidão"
      description="Só o resultado, a validade e restrições genéricas. Diagnósticos ficam na consulta."
      onClose={onClose}
      onSubmit={submit}
      pending={issue.isPending}
      error={error}
      submitLabel="Emitir"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Tipo de avaliação" htmlFor="cert-kind">
          <NativeSelect
            id="cert-kind"
            className="w-full"
            value={kind}
            onChange={(e) => setKind(e.target.value as HsExamKind)}
          >
            {Object.entries(EXAM_KIND).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Resultado" htmlFor="cert-result">
          <NativeSelect
            id="cert-result"
            className="w-full"
            value={result}
            onChange={(e) => setResult(e.target.value as HsFitness)}
          >
            {Object.entries(FITNESS).map(([v, b]) => (
              <option key={v} value={v}>
                {b.label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Válida até" htmlFor="cert-until">
          <Input
            id="cert-until"
            type="date"
            value={until}
            onChange={(e) => setUntil(e.target.value)}
          />
        </FormField>
      </div>
      <FormField label="Restrições funcionais (genéricas)" htmlFor="cert-restr">
        <Textarea
          id="cert-restr"
          rows={3}
          value={restr}
          onChange={(e) => setRestr(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

function ConsultationForm({
  userId,
  onClose,
}: {
  userId: number;
  onClose: () => void;
}) {
  const notify = useToast();
  const create = useCreateConsultation();
  const [when, setWhen] = useState('');
  const [notes, setNotes] = useState('');
  const [referral, setReferral] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    setError('');
    if (!when) return setError('Indique a data da consulta.');
    if (!notes.trim()) return setError('Escreva as notas da consulta.');
    create.mutate(
      {
        userId,
        consultedAt: new Date(when).toISOString(),
        notes: notes.trim(),
        referral: optStr(referral),
      },
      {
        onSuccess: () => {
          notify({ title: 'Consulta registada', intent: 'success' });
          onClose();
        },
        onError: (e) => setError(errMsg(e, 'Não foi possível registar.')),
      },
    );
  };
  return (
    <FormModal
      title="Registar consulta"
      description="Registo clínico: cifrado e visível só ao médico."
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending}
      error={error}
    >
      <FormField label="Data e hora" htmlFor="cons-when">
        <Input
          id="cons-when"
          type="datetime-local"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
        />
      </FormField>
      <FormField label="Notas clínicas" htmlFor="cons-notes">
        <Textarea
          id="cons-notes"
          rows={6}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </FormField>
      <FormField label="Encaminhamento" htmlFor="cons-ref">
        <Input
          id="cons-ref"
          value={referral}
          onChange={(e) => setReferral(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

function DetailModal({
  userId,
  onClose,
}: {
  userId: number;
  onClose: () => void;
}) {
  const notify = useToast();
  const profile = useHsProfile();
  const detail = useOccDetail(userId);
  const isDoctor = profile.data?.isDoctor ?? false;
  const canManage =
    (profile.data?.isAdmin || profile.data?.isTechnician || isDoctor) ?? false;
  const consultations = useConsultations(userId, isDoctor);
  const restrictions = useUpdateRestrictions();
  const rtw = useFlagReturnToWork();
  const [issuing, setIssuing] = useState(false);
  const [consulting, setConsulting] = useState(false);
  const [restr, setRestr] = useState<string | null>(null);

  return (
    <FormModal
      title="Ficha de saúde ocupacional"
      onClose={onClose}
      onSubmit={onClose}
      readOnly
      wide
    >
      <QueryBoundary
        query={detail}
        errorTitle="Não foi possível carregar a ficha"
      >
        {(d) => (
          <div className="space-y-4">
            <dl className="grid gap-3 sm:grid-cols-3">
              <Field label="Colaborador" value={d.user.fullName} />
              <Field label="Departamento" value={d.user.department} />
              <Field label="Função" value={d.user.position} />
              <Field
                label="Aptidão"
                value={
                  d.record?.fitness ? (
                    <StatusPill map={FITNESS} value={d.record.fitness} />
                  ) : (
                    'Sem avaliação'
                  )
                }
              />
              <Field
                label="Última avaliação"
                value={formatDate(d.record?.lastExamAt)}
              />
              <Field
                label="Válida até"
                value={formatDate(d.record?.validUntil)}
              />
            </dl>
            {d.consent === 'MISSING' && (
              <PrivacyNote>
                O colaborador ainda não deu consentimento para o tratamento de
                dados de saúde; o registo clínico fica bloqueado até o fazer.
              </PrivacyNote>
            )}
            <div>
              <p className="font-body text-xs font-semibold text-ink">
                Restrições funcionais (genéricas)
              </p>
              {restr === null ? (
                <p className="font-body text-sm text-ink">
                  {d.record?.genericRestrictions ?? 'Nenhuma.'}
                </p>
              ) : (
                <Textarea
                  rows={2}
                  value={restr}
                  onChange={(e) => setRestr(e.target.value)}
                  aria-label="Restrições funcionais"
                />
              )}
            </div>
            {canManage && (
              <div className="flex flex-wrap gap-2">
                {restr === null ? (
                  <Button
                    intent="secondary"
                    size="sm"
                    type="button"
                    onClick={() =>
                      setRestr(d.record?.genericRestrictions ?? '')
                    }
                  >
                    Editar restrições
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    type="button"
                    loading={restrictions.isPending}
                    onClick={() =>
                      restrictions.mutate(
                        { userId, genericRestrictions: restr },
                        {
                          onSuccess: () => {
                            setRestr(null);
                            notify({
                              title: 'Restrições guardadas',
                              intent: 'success',
                            });
                          },
                          onError: (e) =>
                            notify({
                              title: errMsg(e, 'Falhou'),
                              intent: 'danger',
                            }),
                        },
                      )
                    }
                  >
                    Guardar restrições
                  </Button>
                )}
                <Button
                  intent="secondary"
                  size="sm"
                  type="button"
                  loading={rtw.isPending}
                  onClick={() =>
                    rtw.mutate(userId, {
                      onSuccess: () =>
                        notify({
                          title: 'Avaliação de retorno pedida',
                          intent: 'success',
                        }),
                    })
                  }
                >
                  Pedir avaliação de retorno ao trabalho
                </Button>
                {isDoctor && (
                  <Button
                    size="sm"
                    type="button"
                    onClick={() => setIssuing(true)}
                  >
                    Emitir ficha de aptidão
                  </Button>
                )}
              </div>
            )}

            <div>
              <p className="mb-1 font-body text-xs font-semibold text-ink">
                Fichas de aptidão
              </p>
              {d.certificates.length === 0 ? (
                <p className="font-body text-sm text-ink-muted">Sem fichas.</p>
              ) : (
                <ListCard>
                  {d.certificates.map((c) => (
                    <RowItem
                      key={c.id}
                      title={`FA-${String(c.seq).padStart(5, '0')} · ${EXAM_KIND[c.kind]}`}
                      subtitle={`${formatDate(c.issuedAt)}${c.validUntil ? ` · válida até ${formatDate(c.validUntil)}` : ''}`}
                      right={
                        <>
                          <StatusPill map={FITNESS} value={c.result} />
                          <Button
                            intent="ghost"
                            size="sm"
                            type="button"
                            onClick={() => void downloadCertificatePdf(c.id)}
                          >
                            PDF
                          </Button>
                        </>
                      }
                    />
                  ))}
                </ListCard>
              )}
            </div>

            {isDoctor && (
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <p className="font-body text-xs font-semibold text-ink">
                    Consultas (clínico — restrito)
                  </p>
                  <Button
                    intent="secondary"
                    size="sm"
                    type="button"
                    onClick={() => setConsulting(true)}
                  >
                    Nova consulta
                  </Button>
                </div>
                <QueryBoundary query={consultations}>
                  {(rows) =>
                    rows.length === 0 ? (
                      <p className="font-body text-sm text-ink-muted">
                        Sem consultas.
                      </p>
                    ) : (
                      <ListCard>
                        {rows.map((c) => (
                          <RowItem
                            key={c.id}
                            title={formatDate(c.consultedAt)}
                            subtitle={c.notes ?? ''}
                            right={
                              c.referral ? (
                                <Badge>{c.referral}</Badge>
                              ) : undefined
                            }
                          />
                        ))}
                      </ListCard>
                    )
                  }
                </QueryBoundary>
              </div>
            )}
          </div>
        )}
      </QueryBoundary>
      {issuing && (
        <CertificateForm userId={userId} onClose={() => setIssuing(false)} />
      )}
      {consulting && (
        <ConsultationForm
          userId={userId}
          onClose={() => setConsulting(false)}
        />
      )}
    </FormModal>
  );
}

export function OccupationalTab() {
  const [view, setView] = useState<OccView>('ALL');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<number | null>(null);
  const kpis = useOccKpis();
  const list = useOccList({ view, q: q || undefined, page });

  return (
    <div className="space-y-5">
      <PrivacyNote>
        Aqui só se vê a aptidão (apto, com restrições, inapto) e a validade.
        Diagnósticos e notas de consulta são visíveis apenas ao médico do
        trabalho.
      </PrivacyNote>
      <QueryBoundary
        query={kpis}
        errorTitle="Não foi possível carregar os indicadores"
      >
        {(k) => (
          <KpiGrid>
            <KpiCard
              icon={Stethoscope}
              label="Aptos"
              value={k.fit}
              intent="success"
            />
            <KpiCard
              icon={ShieldAlert}
              label="Com restrições"
              value={k.restricted}
              intent="warning"
            />
            <KpiCard
              icon={ClipboardList}
              label="Avaliação em atraso"
              value={k.pending}
              intent="danger"
            />
            <KpiCard
              icon={CalendarCheck}
              label="Avaliações no mês"
              value={k.evaluationsMonth}
            />
          </KpiGrid>
        )}
      </QueryBoundary>

      <div className="flex flex-col gap-3">
        <SubTabs
          label="Vista"
          options={VIEWS}
          value={view}
          onChange={(v) => {
            setView(v);
            setPage(1);
          }}
        />
        <SearchInput
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Procurar colaborador…"
        />
      </div>

      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar as fichas"
      >
        {(res) =>
          res.data.length === 0 ? (
            <EmptyState
              icon={Stethoscope}
              title="Sem colaboradores nesta vista"
              description="Altere o filtro para ver outros colaboradores."
            />
          ) : (
            <>
              <ListCard>
                {res.data.map((r) => (
                  <RowItem
                    key={r.userId}
                    onClick={() => setOpenId(r.userId)}
                    title={r.fullName}
                    subtitle={[r.department, r.position]
                      .filter(Boolean)
                      .join(' · ')}
                    right={
                      <>
                        {r.fitness ? (
                          <StatusPill map={FITNESS} value={r.fitness} />
                        ) : null}
                        <StatusPill map={OCC_STATUS} value={r.status} />
                        {r.validUntil && (
                          <span className="font-body text-xs text-ink-muted">
                            até {formatDate(r.validUntil)}
                          </span>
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
      {openId !== null && (
        <DetailModal userId={openId} onClose={() => setOpenId(null)} />
      )}
    </div>
  );
}
