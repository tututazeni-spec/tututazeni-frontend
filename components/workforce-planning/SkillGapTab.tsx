// components/workforce-planning/SkillGapTab.tsx
// 12.5 Análise de lacunas: oferta atual (módulo Competências) vs. procura planeada (12.4). A visão
// é agregada; o detalhe por colaborador só abre a RH e chefia direta. Formação, PDI e contratação
// aparecem como SUGESTÕES — nunca são criadas automaticamente.
'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Lightbulb,
  Play,
  ShieldCheck,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import { useHasRole } from '@/hooks/useCurrentRole';
import {
  useDecideSuggestion,
  useGapAnalyses,
  useGapAnalysis,
  useGapPeople,
  useRunGapAnalysis,
  useSuggest,
  useSuggestions,
} from '@/hooks/useWorkforcePlanning';
import { useToast } from '@/providers/ToastProvider';
import {
  GAP_STATUS,
  PRIORITY,
  SUGGESTION_KIND,
  WFP_MANAGE_ROLES,
  WFP_PROPOSE_ROLES,
} from './constants';
import { dayLabel, int, money, pct } from './format';
import {
  DepartmentSelect,
  errMsg,
  FormModal,
  MiniBar,
  SectionTitle,
  StatCard,
  StatGrid,
  StatusPill,
} from './shared';
import { ReportActions } from './ReportActions';
import type { GapItem, SuggestionKind } from './types';

const STATE: Record<
  GapItem['state'],
  { label: string; intent: 'danger' | 'success' | 'info' }
> = {
  DEFICIT: { label: 'Défice', intent: 'danger' },
  BALANCED: { label: 'Equilíbrio', intent: 'success' },
  SURPLUS: { label: 'Excesso', intent: 'info' },
};

export function SkillGapTab() {
  const toast = useToast();
  const canRun = useHasRole(WFP_PROPOSE_ROLES);
  const canManage = useHasRole(WFP_MANAGE_ROLES);
  const analyses = useGapAnalyses();
  const [selected, setSelected] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [peopleFor, setPeopleFor] = useState<string | null>(null);

  const id = selected ?? analyses.data?.[0]?.id ?? null;
  const detail = useGapAnalysis(id);
  const suggestions = useSuggestions('PENDING');
  const suggest = useSuggest();
  const decide = useDecideSuggestion();

  const doSuggest = (itemId: string, kind: SuggestionKind) =>
    suggest.mutate(
      { itemId, kind },
      {
        onSuccess: (r) =>
          toast({
            title: r.hiringNeedId
              ? 'Sugestão criada e rascunho de necessidade gerado (aba Necessidades).'
              : 'Sugestão criada para decisão do RH.',
            intent: 'success',
          }),
        onError: (e) => toast({ title: errMsg(e), intent: 'danger' }),
      },
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle
          title="Análise de lacunas"
          hint="Compara quantas pessoas têm o nível necessário com as que vão ser precisas."
        />
        <div className="flex flex-wrap items-center gap-2">
          {(analyses.data?.length ?? 0) > 0 && (
            <NativeSelect
              aria-label="Análise"
              density="sm"
              value={id ?? ''}
              onChange={(e) => setSelected(e.target.value)}
            >
              {analyses.data?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} — {new Date(a.createdAt).toLocaleDateString('pt-PT')}
                </option>
              ))}
            </NativeSelect>
          )}
          {id && <ReportActions kind="gaps" id={id} />}
          {canRun && (
            <Button size="sm" onClick={() => setRunning(true)}>
              <Play size={14} aria-hidden /> Nova análise
            </Button>
          )}
        </div>
      </div>

      <QueryBoundary query={analyses}>
        {(list) =>
          list.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="Ainda não há análises."
              description="Defina primeiro os requisitos de competências (aba Competências) e execute uma análise."
            />
          ) : (
            <QueryBoundary query={detail}>
              {(d) => {
                const maxGap = Math.max(1, ...d.ranking.map((r) => r.gap));
                const deptCols = [
                  ...new Set(
                    d.matrix.flatMap((m) => Object.keys(m.byDepartment)),
                  ),
                ];
                return (
                  <div className="space-y-6">
                    <StatGrid>
                      <StatCard
                        icon={ShieldCheck}
                        label="Cobertura de competências críticas"
                        value={pct(
                          d.analysis.summary?.criticalCoveragePct ?? null,
                        )}
                        tone="green"
                      />
                      <StatCard
                        icon={AlertTriangle}
                        label="Lacunas críticas abertas"
                        value={int(d.analysis.summary?.openCriticalGaps)}
                        tone="red"
                      />
                      <StatCard
                        icon={TrendingDown}
                        label="Itens em défice"
                        value={int(d.analysis.summary?.deficits)}
                        tone="orange"
                        sub={`de ${d.analysis.summary?.items ?? 0} analisados`}
                      />
                      <StatCard
                        icon={Wallet}
                        label="Investimento estimado"
                        value={money(d.investment)}
                      />
                    </StatGrid>

                    <Card>
                      <CardBody className="space-y-3">
                        <SectionTitle title="Maiores lacunas" />
                        {d.ranking.length === 0 ? (
                          <EmptyState
                            variant="inline"
                            title="Sem défices nesta análise."
                          />
                        ) : (
                          <ul className="space-y-2">
                            {d.ranking.map((r) => (
                              <li
                                key={r.id}
                                className="grid grid-cols-[minmax(0,16rem)_1fr_3rem] items-center gap-3"
                              >
                                <span className="truncate font-body text-sm text-ink">
                                  {r.competency} · {r.department}
                                </span>
                                <MiniBar
                                  value={r.gap}
                                  max={maxGap}
                                  tone={
                                    r.severity === 'CRITICAL' ? 'red' : 'orange'
                                  }
                                />
                                <span className="text-right font-body text-sm font-semibold">
                                  {int(r.gap)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </CardBody>
                    </Card>

                    {d.matrix.length > 0 && deptCols.length > 0 && (
                      <Card>
                        <CardBody className="space-y-3">
                          <SectionTitle
                            title="Mapa de calor: competências × unidades"
                            hint="Quanto mais escuro, maior a lacuna."
                          />
                          <div className="overflow-x-auto">
                            <table className="w-full border-collapse font-body text-xs">
                              <thead>
                                <tr>
                                  <th className="p-2 text-left font-semibold text-ink-muted">
                                    Competência
                                  </th>
                                  {deptCols.map((c) => (
                                    <th
                                      key={c}
                                      className="p-2 text-center font-semibold text-ink-muted"
                                    >
                                      {c}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {d.matrix.map((m) => (
                                  <tr key={m.competency}>
                                    <td className="p-2 text-ink">
                                      {m.competency}
                                    </td>
                                    {deptCols.map((c) => {
                                      const v = m.byDepartment[c];
                                      const alpha =
                                        v === undefined
                                          ? 0
                                          : Math.min(1, Math.max(0.08, v / 8));
                                      return (
                                        <td key={c} className="p-1 text-center">
                                          <span
                                            className="inline-block min-w-8 rounded-control px-2 py-1 font-semibold"
                                            style={{
                                              backgroundColor:
                                                v !== undefined && v > 0
                                                  ? `rgba(15,31,61,${alpha})`
                                                  : 'transparent',
                                              color:
                                                v !== undefined &&
                                                v > 0 &&
                                                alpha > 0.45
                                                  ? '#fff'
                                                  : undefined,
                                            }}
                                          >
                                            {v === undefined ? '—' : v}
                                          </span>
                                        </td>
                                      );
                                    })}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </CardBody>
                      </Card>
                    )}

                    <Card>
                      <CardBody className="space-y-3">
                        <SectionTitle
                          title="Plano de fecho de lacunas"
                          hint="Os botões geram sugestões; nada é criado automaticamente."
                        />
                        <Table>
                          <TableHead>
                            <TableRow>
                              <TableHeaderCell>Competência</TableHeaderCell>
                              <TableHeaderCell>Unidade</TableHeaderCell>
                              <TableHeaderCell className="text-right">
                                Necessário
                              </TableHeaderCell>
                              <TableHeaderCell className="text-right">
                                Disponível
                              </TableHeaderCell>
                              <TableHeaderCell>Estado</TableHeaderCell>
                              <TableHeaderCell>Gravidade</TableHeaderCell>
                              <TableHeaderCell>Acompanhamento</TableHeaderCell>
                              <TableHeaderCell>Sugerir</TableHeaderCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {d.items.map((it) => (
                              <TableRow key={it.id}>
                                <TableCell className="font-semibold">
                                  {it.competency}
                                  <p className="text-xs font-normal text-ink-muted">
                                    nível {it.requiredLevel}
                                    {it.position ? ` · ${it.position}` : ''}
                                  </p>
                                </TableCell>
                                <TableCell>{it.department}</TableCell>
                                <TableCell className="text-right">
                                  {int(it.requiredCount)}
                                </TableCell>
                                <TableCell className="text-right">
                                  {int(it.availableCount)}{' '}
                                  <span className="text-xs text-ink-muted">
                                    ({it.coveragePct}%)
                                  </span>
                                </TableCell>
                                <TableCell>
                                  <Badge intent={STATE[it.state].intent}>
                                    {STATE[it.state].label}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <StatusPill
                                    map={PRIORITY}
                                    value={it.severity}
                                  />
                                </TableCell>
                                <TableCell>
                                  <StatusPill
                                    map={GAP_STATUS}
                                    value={it.status}
                                  />
                                  {it.dueDate && (
                                    <p className="text-xs text-ink-muted">
                                      até {dayLabel(it.dueDate)}
                                    </p>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <div className="flex flex-wrap gap-1.5">
                                    {it.gap > 0 &&
                                      canManage &&
                                      (
                                        [
                                          'TRAINING',
                                          'PDI_ACTION',
                                          'HIRING',
                                        ] as SuggestionKind[]
                                      ).map((k) => (
                                        <Button
                                          key={k}
                                          size="xs"
                                          intent="secondary"
                                          disabled={suggest.isPending}
                                          onClick={() => doSuggest(it.id, k)}
                                        >
                                          {SUGGESTION_KIND[k].replace(
                                            'Sugerir ',
                                            '',
                                          )}
                                        </Button>
                                      ))}
                                    {it.gap > 0 && canRun && (
                                      <Button
                                        size="xs"
                                        intent="ghost"
                                        onClick={() => setPeopleFor(it.id)}
                                      >
                                        Ver pessoas
                                      </Button>
                                    )}
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </CardBody>
                    </Card>
                  </div>
                );
              }}
            </QueryBoundary>
          )
        }
      </QueryBoundary>

      {(suggestions.data?.length ?? 0) > 0 && (
        <Card>
          <CardBody className="space-y-3">
            <SectionTitle
              title="Sugestões pendentes"
              hint="Decida se avança. Aceitar regista a decisão; a ação concreta faz-se nos módulos de Formação, PDI ou Recrutamento."
            />
            <ul className="divide-y divide-border">
              {suggestions.data?.map((s) => (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Lightbulb
                      size={16}
                      className="shrink-0 text-warning"
                      aria-hidden
                    />
                    <span className="truncate font-body text-sm text-ink">
                      {s.title}
                    </span>
                  </div>
                  {canManage && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() =>
                          decide.mutate({ id: s.id, accept: true })
                        }
                      >
                        Aceitar
                      </Button>
                      <Button
                        size="sm"
                        intent="secondary"
                        onClick={() =>
                          decide.mutate({ id: s.id, accept: false })
                        }
                      >
                        Dispensar
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      )}

      {running && (
        <RunModal
          onClose={() => setRunning(false)}
          onDone={(newId) => setSelected(newId)}
        />
      )}
      {peopleFor && (
        <PeopleModal itemId={peopleFor} onClose={() => setPeopleFor(null)} />
      )}
    </div>
  );
}

function RunModal({
  onClose,
  onDone,
}: {
  onClose: () => void;
  onDone: (id: string) => void;
}) {
  const toast = useToast();
  const run = useRunGapAnalysis();
  const [name, setName] = useState(
    `Análise ${new Date().toLocaleDateString('pt-PT')}`,
  );
  const [dept, setDept] = useState<number | undefined>();
  const [error, setError] = useState('');
  return (
    <FormModal
      title="Nova análise de lacunas"
      onClose={onClose}
      pending={run.isPending}
      error={error}
      submitLabel="Executar"
      onSubmit={() =>
        run.mutate(
          { name: name.trim(), departmentId: dept },
          {
            onSuccess: (r) => {
              toast({ title: 'Análise concluída.', intent: 'success' });
              onDone(r.id);
              onClose();
            },
            onError: (e) => setError(errMsg(e)),
          },
        )
      }
    >
      <FormField label="Nome" htmlFor="wfp-gap-name">
        <Input
          id="wfp-gap-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </FormField>
      <FormField
        label="Departamento"
        htmlFor="wfp-gap-dept"
        hint="Deixe em branco para toda a organização (só RH/direção)."
      >
        <DepartmentSelect
          id="wfp-gap-dept"
          value={dept}
          onChange={setDept}
          allLabel="Toda a organização"
        />
      </FormField>
    </FormModal>
  );
}

function PeopleModal({
  itemId,
  onClose,
}: {
  itemId: string;
  onClose: () => void;
}) {
  const q = useGapPeople(itemId);
  return (
    <Modal open onOpenChange={(o) => !o && onClose()}>
      <ModalContent
        title="Colaboradores abaixo do nível exigido"
        description="Acesso restrito ao RH e à chefia direta. Não mostra avaliações individuais; a consulta fica registada."
        className="max-w-xl"
      >
        <QueryBoundary query={q}>
          {(d) =>
            d.people.length === 0 ? (
              <EmptyState
                variant="inline"
                title="Ninguém por desenvolver com registo nesta competência."
              />
            ) : (
              <ul className="mt-4 divide-y divide-border">
                {d.people.map((p) => (
                  <li
                    key={p.userId}
                    className="flex items-center justify-between py-2 font-body text-sm"
                  >
                    <span className="text-ink">{p.fullName}</span>
                    <span className="text-ink-muted">
                      nível {p.currentLevel} de {d.requiredLevel}
                    </span>
                  </li>
                ))}
              </ul>
            )
          }
        </QueryBoundary>
      </ModalContent>
    </Modal>
  );
}
