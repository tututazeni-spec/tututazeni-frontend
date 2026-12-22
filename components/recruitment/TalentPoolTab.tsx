// components/recruitment/TalentPoolTab.tsx
// Aba 2.9 — Banco de talentos (ADMIN/RH): pools, pesquisa de membros, campanhas de
// reengajamento, alerta de retenção/consentimento (renovar ou anonimizar) e ligação à
// mobilidade interna (módulo Carreira).

'use client';

import { useState } from 'react';
import { AlertCircle, Star } from 'lucide-react';
import {
  useInternalMobility,
  usePoolAction,
  usePoolMembers,
  usePools,
  useRetention,
  type PoolAction,
} from '@/hooks/useRecruitment';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/providers/ToastProvider';
import { formatDate } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Pagination } from '@/components/ui/Pagination';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { SearchInput } from '@/components/ui/SearchInput';
import { Textarea } from '@/components/ui/Textarea';
import { POOL_KIND_LABEL, REFERRAL_STATUS_LABEL } from './constants';

const PAGE_SIZE = 10;

function Members({ poolId }: { poolId: string }) {
  const notify = useToast();
  const act = usePoolAction();
  const [search, setSearch] = useState('');
  const [skills, setSkills] = useState('');
  const [location, setLocation] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounce(search);
  const sk = useDebounce(skills);
  const loc = useDebounce(location);
  const members = usePoolMembers(poolId, {
    page,
    limit: PAGE_SIZE,
    q: q.trim() || undefined,
    skills: sk.trim() || undefined,
    location: loc.trim() || undefined,
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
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
        <SearchInput
          variant="underline"
          aria-label="Competências"
          placeholder="Competências (vírgula)"
          value={skills}
          onChange={(e) => {
            setSkills(e.target.value);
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
      <QueryBoundary
        query={members}
        errorTitle="Não foi possível carregar os membros"
      >
        {({ data, meta }) =>
          data.length === 0 ? (
            <p className="font-body text-sm text-ink-muted">
              Sem membros neste banco.
            </p>
          ) : (
            <>
              <ul className="space-y-2">
                {data.map((m) => (
                  <li
                    key={m.id}
                    className="flex flex-wrap items-center gap-3 rounded-card border border-border bg-surface p-3 font-body text-sm text-ink"
                  >
                    <div className="min-w-0 flex-1">
                      <strong>{m.candidate.fullName}</strong>
                      <span className="ml-2 text-xs text-ink-muted">
                        {m.candidate.email}
                      </span>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {m.candidate.skills.slice(0, 6).map((s) => (
                          <span
                            key={s}
                            className="rounded-pill bg-info-subtle px-2 py-0.5 text-xs font-semibold text-info-ink"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                    {m.referralStatus && (
                      <span className="text-xs text-ink-muted">
                        {REFERRAL_STATUS_LABEL[m.referralStatus]}
                      </span>
                    )}
                    {m.retentionUntil && (
                      <span className="text-xs text-ink-muted">
                        até {formatDate(m.retentionUntil)}
                      </span>
                    )}
                    <Button
                      size="xs"
                      intent="ghostDanger"
                      type="button"
                      disabled={act.isPending}
                      onClick={() =>
                        act.mutate(
                          { kind: 'remove-member', poolId, memberId: m.id },
                          {
                            onSuccess: () =>
                              notify({
                                title: 'Membro removido',
                                intent: 'success',
                              }),
                          },
                        )
                      }
                    >
                      Remover
                    </Button>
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
                icon={Star}
                title="Sem bancos de talentos"
                description="Os candidatos espontâneos e os movidos para o banco entram no «Banco geral de talentos»."
              />
            ) : (
              <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
                <ul className="space-y-1" aria-label="Lista de bancos">
                  {list.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => setSelected(p.id)}
                        aria-pressed={selected === p.id}
                        className={`w-full rounded-control border px-3 py-2 text-left font-body text-sm ${
                          selected === p.id
                            ? 'border-brand bg-brand text-white'
                            : 'border-border bg-surface text-ink hover:bg-surface-sunken'
                        }`}
                      >
                        {p.name}
                        <span className="ml-2 text-xs opacity-80">
                          {POOL_KIND_LABEL[p.kind]} · {p._count.members}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="space-y-4">
                  {selected ? (
                    <>
                      <Members poolId={selected} />
                      <div className="space-y-2 rounded-card border border-border bg-surface p-4">
                        <h4 className="font-body text-sm font-bold text-ink">
                          Campanha de reengajamento
                        </h4>
                        <Input
                          aria-label="Assunto"
                          placeholder="Assunto"
                          value={subject}
                          maxLength={200}
                          onChange={(e) => setSubject(e.target.value)}
                        />
                        <Textarea
                          aria-label="Mensagem"
                          rows={4}
                          className="w-full"
                          maxLength={5000}
                          placeholder="Olá {{nome}}, temos novas oportunidades…"
                          value={body}
                          onChange={(e) => setBody(e.target.value)}
                        />
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            intent="ghostDanger"
                            type="button"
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
                            size="sm"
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
                            Enviar campanha
                          </Button>
                        </div>
                        <p className="font-body text-xs text-ink-muted">
                          Só recebem candidatos com consentimento válido (máx.
                          200 por envio).
                        </p>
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
