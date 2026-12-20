// components/ai-hr/risk/RiskDetectionTab.tsx
// 16.12 AI Risk Detection: sinais de risco sobre situações e processos (nunca perfis de pessoas),
// com explicação, severidade e acção sugerida, fila de revisão humana (Novo → Em análise →
// Confirmado / Falso positivo / Resolvido), precisão e configuração por tipo. Sem acções automáticas.

'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Gauge,
  RefreshCw,
  ShieldAlert,
  Timer,
} from 'lucide-react';
import {
  useRiskConfig,
  useRiskConfigUpdate,
  useRiskOverview,
  useRiskPrecision,
  useRiskReview,
  useRiskScan,
  useRiskSignal,
  useRiskSignals,
} from '@/hooks/useAiHr';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { KpiCard } from '@/components/ui/KpiCard';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { AiBadge } from '../core/AiBadge';
import { BLOCK_LABELS } from '../constants';
import type {
  RiskCategory,
  RiskOverview,
  RiskSensitivity,
  RiskSeverity,
  RiskSignal,
  RiskStatus,
} from '../types';

type PaneId = 'panel' | 'signals' | 'precision' | 'config';

const STATUS_LABEL: Readonly<Record<RiskStatus, string>> = {
  NEW: 'Novo',
  IN_REVIEW: 'Em análise',
  CONFIRMED: 'Confirmado',
  FALSE_POSITIVE: 'Falso positivo',
  RESOLVED: 'Resolvido',
};

const SEVERITY_LABEL: Readonly<Record<RiskSeverity, string>> = {
  LOW: 'Baixa',
  MEDIUM: 'Média',
  HIGH: 'Alta',
  CRITICAL: 'Crítica',
};

const SEVERITY_INTENT: Readonly<
  Record<RiskSeverity, 'neutral' | 'info' | 'warning' | 'danger'>
> = { LOW: 'neutral', MEDIUM: 'info', HIGH: 'warning', CRITICAL: 'danger' };

const CATEGORY_LABEL: Readonly<Record<RiskCategory, string>> = {
  CONFORMIDADE: 'Conformidade',
  PESSOAS: 'Pessoas (agregado)',
  PROCESSOS: 'Processos',
  DADOS: 'Dados',
};

const SENSITIVITY_LABEL: Readonly<Record<RiskSensitivity, string>> = {
  LOW: 'Baixa',
  NORMAL: 'Normal',
  HIGH: 'Alta',
};

const ALL = 'ALL';

export function RiskDetectionTab() {
  const overview = useRiskOverview();
  return (
    <QueryBoundary
      query={overview}
      errorTitle="Não foi possível carregar o painel de riscos"
    >
      {(o) => (
        <div className="space-y-5">
          <AlertCard
            variant="info"
            title="Sinais sobre situações, não sobre pessoas"
            message={o.disclaimer}
          />
          {o.killSwitch ? (
            <AlertCard
              variant="danger"
              title="IA desactivada pelo administrador"
              message="A detecção de riscos volta quando o administrador desligar o interruptor de emergência."
            />
          ) : !o.enabled ? (
            <AlertCard
              variant="info"
              title="Detecção de riscos ainda não activa"
              message="Peça ao administrador ou ao RH para activar esta funcionalidade."
            />
          ) : (
            <Active overview={o} />
          )}
        </div>
      )}
    </QueryBoundary>
  );
}

function Active({ overview }: { overview: RiskOverview }) {
  const toast = useToast();
  const scan = useRiskScan();
  const [pane, setPane] = useState<PaneId>('panel');
  const [openId, setOpenId] = useState<string | null>(null);
  const k = overview.kpis;

  const runScan = () =>
    scan.mutate(undefined, {
      onSuccess: (r) =>
        r.ok
          ? toast({
              title: `Detecção concluída: ${r.created} novos, ${r.updated} actualizados`,
              intent: 'success',
            })
          : toast({
              title: BLOCK_LABELS[r.status] ?? r.message,
              intent: 'danger',
            }),
    });

  return (
    <div className="space-y-5">
      {k && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard
            icon={ShieldAlert}
            label="Em aberto"
            value={k.open}
            intent={k.open ? 'warning' : 'success'}
            sub={`${k.generated} gerados no total`}
          />
          <KpiCard
            icon={CheckCircle2}
            label="Confirmados / falsos"
            value={`${k.confirmed} / ${k.falsePositive}`}
            sub={
              k.precision === null
                ? 'Sem decisões ainda'
                : `Precisão ${k.precision}%`
            }
          />
          <KpiCard
            icon={Timer}
            label="Tempo até revisão"
            value={
              k.avgHoursToReview === null ? '—' : `${k.avgHoursToReview} h`
            }
            sub="Média da 1.ª análise"
          />
          <KpiCard
            icon={Gauge}
            label="Riscos mitigados"
            value={k.mitigated}
            intent="success"
            sub="Resolvidos"
          />
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <PeriodPills
          label="Secção"
          options={[
            { value: 'panel', label: 'Painel' },
            { value: 'signals', label: 'Sinais' },
            { value: 'precision', label: 'Precisão' },
            { value: 'config', label: 'Configuração' },
          ]}
          value={pane}
          onChange={setPane}
        />
        {overview.canManage && (
          <Button onClick={runScan} disabled={scan.isPending}>
            <RefreshCw className="mr-2 h-4 w-4" aria-hidden />
            {scan.isPending ? 'A analisar…' : 'Executar detecção'}
          </Button>
        )}
      </div>

      {pane === 'panel' && <PanelPane overview={overview} onOpen={setOpenId} />}
      {pane === 'signals' && <SignalsPane onOpen={setOpenId} />}
      {pane === 'precision' && <PrecisionPane />}
      {pane === 'config' && <ConfigPane />}

      <SignalModal
        id={openId}
        canManage={overview.canManage}
        onClose={() => setOpenId(null)}
      />
    </div>
  );
}

function SeverityBadge({ s }: { s: RiskSeverity }) {
  return <Badge intent={SEVERITY_INTENT[s]}>{SEVERITY_LABEL[s]}</Badge>;
}

// ── Painel ─────────────────────────────────────────────────────────────────

function PanelPane({
  overview,
  onOpen,
}: {
  overview: RiskOverview;
  onOpen: (id: string) => void;
}) {
  const max = Math.max(1, ...overview.trend.map((t) => t.generated));
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {overview.byCategory.map((c) => (
          <Card key={c.category}>
            <CardBody className="space-y-1">
              <p className="text-xs font-semibold uppercase text-ink-muted">
                {CATEGORY_LABEL[c.category]}
              </p>
              <p className="text-2xl font-semibold text-ink">{c.open}</p>
              <p className="text-xs text-ink-muted">
                {c.critical
                  ? `${c.critical} com severidade alta ou crítica`
                  : 'Sem itens críticos'}
              </p>
            </CardBody>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader className="flex items-center gap-2">
          <h3 className="text-base font-semibold text-ink">Itens críticos</h3>
          <AiBadge />
        </CardHeader>
        <CardBody>
          {overview.critical.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="Sem itens críticos em aberto"
              description="Quando houver sinais de severidade alta ou crítica, aparecem aqui."
            />
          ) : (
            <ul className="divide-y divide-line">
              {overview.critical.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <Button
                    intent="ghost"
                    size="sm"
                    className="h-auto justify-start whitespace-normal text-left text-sm font-medium text-ink"
                    onClick={() => onOpen(c.id)}
                  >
                    {c.title}
                  </Button>
                  <span className="flex shrink-0 items-center gap-2">
                    <SeverityBadge s={c.severity} />
                    <Badge intent="neutral">{STATUS_LABEL[c.status]}</Badge>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
      <Card>
        <CardHeader>
          <h3 className="text-base font-semibold text-ink">
            Sinais gerados por semana
          </h3>
        </CardHeader>
        <CardBody>
          <div
            className="flex h-24 items-end gap-2"
            role="img"
            aria-label="Sinais gerados por semana"
          >
            {overview.trend.map((t) => (
              <div
                key={t.weekStart}
                className="flex flex-1 flex-col items-center gap-1"
              >
                <div
                  className="w-full rounded-t bg-brand"
                  style={{
                    height: `${Math.max(4, (t.generated / max) * 100)}%`,
                  }}
                  title={`${t.weekStart}: ${t.generated}`}
                />
                <span className="text-micro text-ink-muted">
                  {t.weekStart.slice(5)}
                </span>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

// ── Lista de sinais ────────────────────────────────────────────────────────

function SignalsPane({ onOpen }: { onOpen: (id: string) => void }) {
  const [status, setStatus] = useState<string>(ALL);
  const [category, setCategory] = useState<string>(ALL);
  const [severity, setSeverity] = useState<string>(ALL);
  const [page, setPage] = useState(1);
  const list = useRiskSignals(
    {
      status: status === ALL ? undefined : (status as RiskStatus),
      category: category === ALL ? undefined : (category as RiskCategory),
      severity: severity === ALL ? undefined : (severity as RiskSeverity),
      page,
    },
    true,
  );
  const reset =
    <T extends string>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };
  const items = (map: Readonly<Record<string, string>>) => [
    { value: ALL, label: 'Todos' },
    ...Object.entries(map).map(([value, label]) => ({ value, label })),
  ];
  return (
    <Card>
      <CardHeader>
        <h3 className="text-base font-semibold text-ink">Sinais de risco</h3>
      </CardHeader>
      <CardBody className="space-y-4">
        <div className="flex flex-wrap gap-4">
          <div className="w-48">
            <Select
              variant="underline"
              items={items(STATUS_LABEL)}
              value={status}
              onValueChange={reset(setStatus)}
              placeholder="Estado"
            />
          </div>
          <div className="w-48">
            <Select
              variant="underline"
              items={items(CATEGORY_LABEL)}
              value={category}
              onValueChange={reset(setCategory)}
              placeholder="Área"
            />
          </div>
          <div className="w-48">
            <Select
              variant="underline"
              items={items(SEVERITY_LABEL)}
              value={severity}
              onValueChange={reset(setSeverity)}
              placeholder="Severidade"
            />
          </div>
        </div>
        {list.isLoading ? (
          <Skeleton
            rows={4}
            itemClassName="h-12 w-full rounded-card bg-surface-sunken"
            wrapperClassName="space-y-2"
          />
        ) : list.isError ? (
          <AlertCard
            variant="danger"
            title="Não foi possível carregar os sinais"
            message="Tente de novo dentro de instantes."
          />
        ) : (list.data?.items.length ?? 0) === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title="Sem sinais para estes filtros"
            description="Execute a detecção ou altere os filtros."
          />
        ) : (
          <>
            <ul className="divide-y divide-line">
              {list.data?.items.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <Button
                    intent="ghost"
                    size="sm"
                    className="h-auto flex-col items-start gap-0 whitespace-normal text-left"
                    onClick={() => onOpen(s.id)}
                  >
                    <span className="block text-sm font-medium text-ink hover:underline">
                      {s.title}
                    </span>
                    <span className="text-xs text-ink-muted">
                      {CATEGORY_LABEL[s.category]}
                    </span>
                  </Button>
                  <span className="flex shrink-0 items-center gap-2">
                    <SeverityBadge s={s.severity} />
                    <Badge intent="neutral">{STATUS_LABEL[s.status]}</Badge>
                  </span>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between text-sm text-ink-muted">
              <span>{list.data?.total} sinais</span>
              <span className="flex gap-2">
                <Button
                  intent="secondary"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  Anterior
                </Button>
                <Button
                  intent="secondary"
                  disabled={
                    (list.data?.page ?? 1) * (list.data?.pageSize ?? 25) >=
                    (list.data?.total ?? 0)
                  }
                  onClick={() => setPage(page + 1)}
                >
                  Seguinte
                </Button>
              </span>
            </div>
          </>
        )}
      </CardBody>
    </Card>
  );
}

// ── Detalhe e revisão ──────────────────────────────────────────────────────

function SignalModal({
  id,
  canManage,
  onClose,
}: {
  id: string | null;
  canManage: boolean;
  onClose: () => void;
}) {
  const detail = useRiskSignal(id);
  const review = useRiskReview();
  const toast = useToast();
  const [comment, setComment] = useState('');
  const [evidence, setEvidence] = useState('');
  const s: RiskSignal | undefined = detail.data?.signal;

  const act = (toStatus: RiskStatus) => {
    if (!id) return;
    review.mutate(
      {
        id,
        toStatus,
        comment: comment.trim() || undefined,
        evidence: evidence.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast({
            title: `Sinal marcado como «${STATUS_LABEL[toStatus]}»`,
            intent: 'success',
          });
          setComment('');
          setEvidence('');
        },
        onError: () =>
          toast({
            title: 'Não foi possível guardar a decisão',
            description:
              'Indique um comentário (sem dados clínicos ou disciplinares) e tente de novo.',
            intent: 'danger',
          }),
      },
    );
  };

  const next: RiskStatus[] =
    s?.status === 'NEW'
      ? ['IN_REVIEW']
      : s?.status === 'IN_REVIEW'
        ? ['CONFIRMED', 'FALSE_POSITIVE', 'RESOLVED']
        : s?.status === 'CONFIRMED'
          ? ['RESOLVED']
          : [];

  return (
    <Modal open={Boolean(id)} onOpenChange={(o) => !o && onClose()}>
      <ModalContent
        title={s?.title ?? 'Sinal de risco'}
        description="Revisão humana: nada é decidido automaticamente."
      >
        {detail.isLoading || !s ? (
          <Skeleton
            rows={3}
            itemClassName="h-10 w-full rounded-card bg-surface-sunken"
            wrapperClassName="space-y-2"
          />
        ) : (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <SeverityBadge s={s.severity} />
              <Badge intent="neutral">{STATUS_LABEL[s.status]}</Badge>
              <Badge intent="info">{CATEGORY_LABEL[s.category]}</Badge>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-ink-muted">
                O que foi detectado e porquê
              </p>
              <p className="text-ink">{s.explanation}</p>
            </div>
            {s.data && (
              <div>
                <p className="text-xs font-semibold uppercase text-ink-muted">
                  Dados envolvidos (agregados)
                </p>
                <ul className="list-disc pl-5 text-ink-muted">
                  {Object.entries(s.data).map(([k, v]) => (
                    <li key={k}>
                      {k}: {String(v)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {s.suggestedAction && (
              <div>
                <p className="text-xs font-semibold uppercase text-ink-muted">
                  Acção sugerida
                </p>
                <p className="text-ink">{s.suggestedAction}</p>
              </div>
            )}
            {(s.reviews?.length ?? 0) > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase text-ink-muted">
                  Histórico
                </p>
                <ul className="space-y-1">
                  {s.reviews?.map((r) => (
                    <li key={r.id} className="text-ink-muted">
                      {new Date(r.createdAt).toLocaleString('pt-PT')}:{' '}
                      {STATUS_LABEL[r.fromStatus]} → {STATUS_LABEL[r.toStatus]}
                      {r.comment ? ` — ${r.comment}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {canManage && next.length > 0 && (
              <div className="space-y-2 border-t border-line pt-3">
                <Textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Comentário (obrigatório para decidir)"
                  maxLength={1000}
                  className="w-full"
                />
                <Textarea
                  value={evidence}
                  onChange={(e) => setEvidence(e.target.value)}
                  placeholder="Evidência (opcional)"
                  maxLength={1000}
                  className="w-full"
                />
                <div className="flex flex-wrap gap-2">
                  {next.map((t) => (
                    <Button
                      key={t}
                      intent={t === 'FALSE_POSITIVE' ? 'secondary' : 'primary'}
                      disabled={review.isPending}
                      onClick={() => act(t)}
                    >
                      {t === 'IN_REVIEW' ? 'Iniciar análise' : STATUS_LABEL[t]}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </ModalContent>
    </Modal>
  );
}

// ── Precisão ───────────────────────────────────────────────────────────────

function PrecisionPane() {
  const q = useRiskPrecision(true);
  return (
    <Card>
      <CardHeader>
        <h3 className="text-base font-semibold text-ink">
          Precisão por tipo de risco
        </h3>
      </CardHeader>
      <CardBody>
        {q.isLoading ? (
          <Skeleton
            rows={4}
            itemClassName="h-8 w-full rounded-card bg-surface-sunken"
            wrapperClassName="space-y-2"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-ink-muted">
                <tr>
                  <th className="py-1 pr-3">Tipo</th>
                  <th className="py-1 pr-3">Gerados</th>
                  <th className="py-1 pr-3">Confirmados</th>
                  <th className="py-1 pr-3">Falsos</th>
                  <th className="py-1 pr-3">Resolvidos</th>
                  <th className="py-1 pr-3">Precisão</th>
                  <th className="py-1">Ajuste aprendido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {q.data?.items.map((r) => (
                  <tr key={r.type}>
                    <td className="py-1 pr-3">{r.label}</td>
                    <td className="py-1 pr-3">{r.generated}</td>
                    <td className="py-1 pr-3">{r.confirmed}</td>
                    <td className="py-1 pr-3">{r.falsePositive}</td>
                    <td className="py-1 pr-3">{r.resolved}</td>
                    <td className="py-1 pr-3">
                      {r.precision === null ? '—' : `${r.precision}%`}
                    </td>
                    <td className="py-1 text-ink-muted">
                      {r.learningFactor > 1
                        ? `Limiar +${Math.round((r.learningFactor - 1) * 100)}%`
                        : 'Nenhum'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

// ── Configuração ───────────────────────────────────────────────────────────

function ConfigPane() {
  const cfg = useRiskConfig(true);
  const update = useRiskConfigUpdate();
  const toast = useToast();
  const c = cfg.data;
  if (cfg.isLoading || !c) {
    return (
      <Skeleton
        rows={4}
        itemClassName="h-8 w-full rounded-card bg-surface-sunken"
        wrapperClassName="space-y-2"
      />
    );
  }
  const save = (body: {
    sensitivity?: Record<string, string>;
    disabled?: string[];
  }) =>
    update.mutate(body, {
      onSuccess: () =>
        toast({ title: 'Configuração guardada', intent: 'success' }),
    });
  return (
    <Card>
      <CardHeader>
        <h3 className="text-base font-semibold text-ink">
          Sensibilidade por tipo de risco
        </h3>
      </CardHeader>
      <CardBody className="space-y-3">
        {!c.canManage && (
          <AlertCard
            variant="info"
            title="Só leitura"
            message="Apenas RH e Administração alteram a configuração."
          />
        )}
        <ul className="divide-y divide-line">
          {c.types.map((t) => {
            const off = c.config.disabled.includes(t.type);
            return (
              <li
                key={t.type}
                className="flex flex-wrap items-center justify-between gap-3 py-2"
              >
                <span>
                  <span className="block text-sm font-medium text-ink">
                    {t.label}
                  </span>
                  <span className="text-xs text-ink-muted">
                    {CATEGORY_LABEL[t.category]}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <div className="w-32">
                    <Select
                      variant="underline"
                      disabled={!c.canManage || off}
                      items={(
                        Object.keys(SENSITIVITY_LABEL) as RiskSensitivity[]
                      ).map((v) => ({
                        value: v,
                        label: SENSITIVITY_LABEL[v],
                      }))}
                      value={c.config.sensitivity[t.type] ?? 'NORMAL'}
                      onValueChange={(v) =>
                        save({
                          sensitivity: { ...c.config.sensitivity, [t.type]: v },
                        })
                      }
                    />
                  </div>
                  <Button
                    intent="secondary"
                    disabled={!c.canManage}
                    onClick={() =>
                      save({
                        disabled: off
                          ? c.config.disabled.filter((x) => x !== t.type)
                          : [...c.config.disabled, t.type],
                      })
                    }
                  >
                    {off ? 'Activar' : 'Desactivar'}
                  </Button>
                </span>
              </li>
            );
          })}
        </ul>
      </CardBody>
    </Card>
  );
}
