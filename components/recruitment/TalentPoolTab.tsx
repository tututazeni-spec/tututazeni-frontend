// components/recruitment/TalentPoolTab.tsx
// Aba 2.9 — Banco de talentos (ADMIN/RH): pools, pesquisa de membros, campanhas de
// reengajamento, alerta de retenção/consentimento (renovar ou anonimizar) e ligação à
// mobilidade interna (módulo Carreira).

'use client';

import { useState } from 'react';
import { AlertCircle, CalendarDays, Info, Send } from 'lucide-react';
import {
  useInternalMobility,
  usePoolAction,
  usePoolMembers,
  usePools,
  usePoolSkills,
  useRetention,
  type PoolAction,
} from '@/hooks/useRecruitment';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/providers/ToastProvider';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/cn';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Combobox } from '@/components/ui/Combobox';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Pagination } from '@/components/ui/Pagination';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { SearchInput } from '@/components/ui/SearchInput';
import { Textarea } from '@/components/ui/Textarea';
import { POOL_KIND_LABEL, REFERRAL_STATUS_LABEL } from './constants';
import type { TalentPool } from './types';

const PAGE_SIZE = 10;

function Members({ poolId }: { poolId: string }) {
  const [search, setSearch] = useState('');
  const [skills, setSkills] = useState('');
  const [location, setLocation] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounce(search);
  const loc = useDebounce(location);
  const skillOptions = usePoolSkills(poolId);
  const members = usePoolMembers(poolId, {
    page,
    limit: PAGE_SIZE,
    q: q.trim() || undefined,
    skills: skills || undefined,
    location: loc.trim() || undefined,
  });

  return (
    <div className="flex flex-col gap-3 lg:contents">
      <div className="flex flex-wrap gap-3 lg:col-start-2 lg:row-start-1">
        <SearchInput
          variant="underline"
          aria-label="Pesquisar membros"
          placeholder="Nome"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <Combobox
          variant="underline"
          className="w-64"
          label="Competências"
          placeholder="Competências"
          emptyText={
            skillOptions.isError
              ? 'Não foi possível carregar as competências'
              : 'Sem competências'
          }
          items={
            skillOptions.data?.length
              ? [
                  { value: '', label: 'Todas as competências' },
                  ...skillOptions.data.map((s) => ({ value: s, label: s })),
                ]
              : []
          }
          value={skills}
          onValueChange={(v) => {
            setSkills(v);
            setPage(1);
          }}
        />
        <SearchInput
          variant="underline"
          aria-label="Local"
          placeholder="Local"
          value={location}
          onChange={(e) => {
            setLocation(e.target.value);
            setPage(1);
          }}
        />
      </div>
      <div className="space-y-3 lg:col-start-2 lg:row-start-2">
        <QueryBoundary
          query={members}
          errorTitle="Não foi possível carregar os membros"
        >
          {({ data, meta }) =>
            data.length === 0 ? (
              <p data-no-members className="font-body text-sm text-ink-muted">
                Sem membros neste banco.
              </p>
            ) : (
              <>
                <ul className="space-y-2">
                  {data.map((m) => (
                    <li
                      key={m.id}
                      className="flex flex-wrap items-center gap-5 rounded-card border border-brand-line bg-surface px-6 py-4 font-body text-ink-label shadow-sm"
                    >
                      <Avatar
                        name={m.candidate.fullName}
                        url={m.candidate.photoUrl ?? undefined}
                        size="lg"
                        className="h-24 w-24 shrink-0 text-2xl"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-lg font-bold">
                          {m.candidate.fullName}
                        </p>
                        <p className="break-all text-sm">{m.candidate.email}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {m.candidate.skills.slice(0, 6).map((s) => (
                            <span
                              key={s}
                              className="rounded-pill bg-brand px-3 py-1 text-xs font-bold text-white"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                        {m.referralStatus && (
                          <p className="mt-2 text-xs text-ink-muted">
                            {REFERRAL_STATUS_LABEL[m.referralStatus]}
                          </p>
                        )}
                      </div>
                      {m.retentionUntil && (
                        <div className="flex items-center gap-3 self-stretch border-l border-brand-line pl-8 pr-2">
                          <CalendarDays
                            size={36}
                            strokeWidth={1.75}
                            aria-hidden
                          />
                          <p className="font-bold leading-tight">
                            até
                            <br />
                            {formatDate(m.retentionUntil)}
                          </p>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
                <Pagination
                  page={meta.page}
                  totalPages={meta.totalPages}
                  onPageChange={setPage}
                />
              </>
            )
          }
        </QueryBoundary>
      </div>
    </div>
  );
}

// Cartão dos bancos (design de public/images/banco.jpeg).
function PoolList({
  pools,
  selected,
  onSelect,
  className,
}: {
  pools: TalentPool[];
  selected: string;
  onSelect: (id: string) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'relative isolate overflow-hidden rounded-panel bg-gradient-to-br from-brand-deep via-brand-dark to-brand-mid py-3 shadow-elevated',
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/banco-cidade.jpg"
        alt=""
        aria-hidden
        className="pointer-events-none absolute bottom-0 right-0 -z-10 h-full w-[38%] object-cover object-bottom opacity-50 mix-blend-luminosity [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_45%),linear-gradient(to_bottom,transparent,black_35%)]"
      />
      <ul aria-label="Lista de bancos" className="px-2">
        {pools.map((p, i) => {
          const active = selected === p.id;
          return (
            <li key={p.id}>
              {i > 0 && (
                <span
                  aria-hidden
                  className="my-1 ml-1 block h-px w-[92%] bg-gradient-to-r from-white/60 via-white/50 to-transparent"
                />
              )}
              <button
                type="button"
                onClick={() => onSelect(p.id)}
                aria-pressed={active}
                className={`flex items-center gap-2 rounded-control px-2 py-2 text-left font-body text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  active
                    ? 'w-fit min-w-[88%] max-w-full bg-white text-brand-deep shadow-elevated'
                    : 'w-full text-white hover:bg-white/10'
                }`}
              >
                <span className="flex min-w-0 flex-col">
                  <span>{p.name}</span>
                  <span className="whitespace-nowrap text-[0.6em] leading-tight">
                    {POOL_KIND_LABEL[p.kind]} - {p._count.members}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function TalentPoolTab() {
  const notify = useToast();
  const pools = usePools();
  const retention = useRetention();
  const mobility = useInternalMobility();
  const act = usePoolAction();
  const [selected, setSelected] = useState('');
  const [name, setName] = useState('');
  const [kind, setKind] = useState('AREA');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState('');

  const run = (v: PoolAction, ok: string, after?: () => void) => {
    setError('');
    act.mutate(v, {
      onSuccess: (r) => {
        notify({
          title: typeof ok === 'string' ? ok : 'Concluído',
          intent: 'success',
        });
        after?.();
        void r;
      },
      onError: (e) =>
        setError(e.message || 'Não foi possível concluir a ação.'),
    });
  };

  return (
    <div className="space-y-8">
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink"
        >
          <AlertCircle size={16} strokeWidth={1.75} />
          {error}
        </div>
      )}

      <section className="space-y-4" aria-label="Bancos de talentos">
        <div className="grid gap-3 sm:grid-cols-[1fr_10rem_auto] sm:items-end">
          <FormField label="Novo banco" htmlFor="tp-name">
            <Input
              id="tp-name"
              value={name}
              maxLength={120}
              placeholder="Ex.: Engenharia — Luanda"
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>
          <FormField label="Tipo" htmlFor="tp-kind">
            <NativeSelect
              id="tp-kind"
              variant="underline"
              className="w-full"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              {Object.entries(POOL_KIND_LABEL).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <Button
            type="button"
            intent="secondary"
            disabled={act.isPending || !name.trim()}
            onClick={() =>
              run(
                { kind: 'create', name: name.trim(), poolKind: kind },
                'Banco criado',
                () => setName(''),
              )
            }
          >
            Criar
          </Button>
        </div>

        <QueryBoundary
          query={pools}
          errorTitle="Não foi possível carregar os bancos"
        >
          {(list) =>
            list.length === 0 ? (
              <EmptyState
                title="Sem bancos de talentos"
                description="Os candidatos espontâneos e os movidos para o banco entram no «Banco geral de talentos»."
              />
            ) : (
              <div className="group/pools grid items-start gap-x-4 gap-y-3 lg:grid-cols-[16rem_1fr]">
                <PoolList
                  pools={list}
                  selected={selected}
                  onSelect={setSelected}
                  className={
                    selected
                      ? 'lg:col-start-1 lg:row-span-2 lg:row-start-2 lg:group-has-[[data-no-members]]/pools:row-start-3'
                      : undefined
                  }
                />
                <div className="flex flex-col gap-4 lg:contents">
                  {selected ? (
                    <>
                      <Members key={selected} poolId={selected} />
                      <div className="flex flex-col gap-4 lg:col-start-2 lg:row-start-3">
                        <div className="space-y-3 rounded-card border border-brand-line bg-surface px-6 py-4 font-body text-ink-label shadow-sm">
                          <h4 className="flex items-center gap-3 text-base font-bold">
                            <Send size={22} aria-hidden />
                            Campanha de reengajamento
                          </h4>
                          <div className="grid gap-2 sm:grid-cols-[9rem_1fr] sm:items-start">
                            <label
                              htmlFor="tp-subject"
                              className="pt-2 text-sm font-bold"
                            >
                              Assunto
                            </label>
                            <Input
                              id="tp-subject"
                              value={subject}
                              maxLength={200}
                              onChange={(e) => setSubject(e.target.value)}
                            />
                            <label
                              htmlFor="tp-body"
                              className="pt-2 text-sm font-bold"
                            >
                              Mensagem
                            </label>
                            <Textarea
                              id="tp-body"
                              rows={3}
                              className="w-full"
                              maxLength={5000}
                              placeholder="Olá {{nome}}, temos novas oportunidades…"
                              value={body}
                              onChange={(e) => setBody(e.target.value)}
                            />
                          </div>
                        </div>
                        <p className="flex items-center gap-2 font-body text-xs text-ink-label">
                          <Info
                            size={18}
                            aria-hidden
                            className="shrink-0 fill-brand text-white"
                          />
                          Só recebem candidatos com consentimento válido (máx.
                          200 por envio).
                        </p>
                        <div className="flex flex-wrap justify-end gap-3">
                          <Button
                            intent="ghost"
                            type="button"
                            className="bg-brand-soft text-brand hover:bg-danger-subtle hover:text-danger-ink"
                            onClick={() =>
                              run(
                                { kind: 'delete', id: selected },
                                'Banco eliminado',
                                () => setSelected(''),
                              )
                            }
                          >
                            Eliminar banco
                          </Button>
                          <Button
                            type="button"
                            disabled={
                              act.isPending || !subject.trim() || !body.trim()
                            }
                            onClick={() =>
                              run(
                                {
                                  kind: 'campaign',
                                  poolId: selected,
                                  subject: subject.trim(),
                                  body: body.trim(),
                                },
                                'Campanha enviada',
                                () => {
                                  setSubject('');
                                  setBody('');
                                },
                              )
                            }
                          >
                            <Send size={16} aria-hidden />
                            Enviar campanha
                          </Button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <p className="font-body text-sm text-ink-muted">
                      Escolha um banco para ver os membros.
                    </p>
                  )}
                </div>
              </div>
            )
          }
        </QueryBoundary>
      </section>

      <section aria-label="Consentimento e retenção" className="space-y-3">
        <h3 className="font-display text-lg font-bold text-ink">
          Consentimento e retenção
        </h3>
        <QueryBoundary
          query={retention}
          errorTitle="Não foi possível carregar os alertas de retenção"
        >
          {(items) =>
            items.length === 0 ? (
              <p className="font-body text-sm text-ink-muted">
                Nenhum consentimento a expirar nos próximos 30 dias.
              </p>
            ) : (
              <>
                <ul className="space-y-2">
                  {items.map((r) => (
                    <li
                      key={r.candidateId}
                      className="flex flex-wrap items-center gap-3 rounded-card border border-border bg-surface p-3 font-body text-sm text-ink"
                    >
                      <div className="min-w-0 flex-1">
                        <strong>{r.fullName}</strong>
                        <span className="ml-2 text-xs text-ink-muted">
                          {r.revoked
                            ? 'revogado'
                            : r.expired
                              ? 'expirado'
                              : `expira em ${r.retentionUntil ? formatDate(r.retentionUntil) : '—'}`}
                          {r.activeApplications > 0
                            ? ` · ${r.activeApplications} candidatura(s) activa(s)`
                            : ''}
                        </span>
                      </div>
                      <Button
                        size="xs"
                        intent="secondary"
                        type="button"
                        disabled={act.isPending}
                        onClick={() =>
                          run(
                            { kind: 'ask-renewal', candidateId: r.candidateId },
                            'Pedido de renovação enviado',
                          )
                        }
                      >
                        Pedir renovação
                      </Button>
                    </li>
                  ))}
                </ul>
                {items.some((r) => r.expired && r.activeApplications === 0) && (
                  <Button
                    intent="ghostDanger"
                    type="button"
                    disabled={act.isPending}
                    onClick={() =>
                      run(
                        {
                          kind: 'purge',
                          candidateIds: items
                            .filter(
                              (r) => r.expired && r.activeApplications === 0,
                            )
                            .map((r) => r.candidateId),
                        },
                        'Dados dos candidatos expirados anonimizados',
                      )
                    }
                  >
                    Anonimizar expirados (irreversível)
                  </Button>
                )}
              </>
            )
          }
        </QueryBoundary>
      </section>

      <section aria-label="Mobilidade interna" className="space-y-3">
        <h3 className="font-display text-lg font-bold text-ink">
          Mobilidade interna (Carreira)
        </h3>
        <QueryBoundary
          query={mobility}
          errorTitle="Não foi possível carregar as vagas internas"
        >
          {(items) =>
            items.length === 0 ? (
              <p className="font-body text-sm text-ink-muted">
                Sem vagas internas abertas.
              </p>
            ) : (
              <ul className="space-y-1">
                {items.map((v) => (
                  <li key={v.id} className="font-body text-sm text-ink">
                    {v.title} ·{' '}
                    <span className="text-ink-muted">
                      {v._count.applications} interessado(s)
                    </span>
                  </li>
                ))}
              </ul>
            )
          }
        </QueryBoundary>
      </section>
    </div>
  );
}
