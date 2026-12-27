// components/health-safety/PpeTab.tsx
// Aba 10.6 — Equipamentos de proteção individual: «os meus EPI» (todos), e para a gestão: entregas,
// stock, catálogo e quem está sem EPI obrigatório. Custos em Decimal (texto).
'use client';

import { useState } from 'react';
import { AlertCircle, Boxes, HardHat, Percent, Wallet } from 'lucide-react';
import {
  FormModal,
  StatusPill,
  optNum,
  optStr,
} from '@/components/compliance/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { KpiCard } from '@/components/ui/KpiCard';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  useAssignPpe,
  useCreatePpeType,
  useHsProfile,
  useMovePpeStock,
  useMyPpe,
  usePpeAssignmentAction,
  usePpeAssignments,
  usePpeKpis,
  usePpeMissing,
  usePpeStock,
  usePpeTypes,
  useReturnPpe,
} from '@/hooks/useHealthSafety';
import { formatDate } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import { PPE_ASSIGNMENT_STATUS, PPE_CATEGORY } from './constants';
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
import { PpeInspectForm } from './PpeInspectForm';
import { EMPTY_RULE, RuleFields, type RuleValue } from './RuleFields';
import type { HsPpeCategory } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

type View = 'MINE' | 'ASSIGNED' | 'MISSING' | 'STOCK' | 'CATALOG';

const ASSIGN_FORM_STEPS = ['Colaborador', 'Equipamento'] as const;

function AssignForm({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const types = usePpeTypes();
  const assign = useAssignPpe();
  const [user, setUser] = useState<DirectoryUser | null>(null);
  const [typeId, setTypeId] = useState('');
  const [size, setSize] = useState('');
  const [qty, setQty] = useState('1');
  const [location, setLocation] = useState('');
  const [error, setError] = useState('');
  const stepper = useStepper(ASSIGN_FORM_STEPS);
  return (
    <FormModal
      stepper={stepper}
      title="Entregar EPI"
      description="O colaborador aceita depois o termo de responsabilidade."
      onClose={onClose}
      pending={assign.isPending}
      error={error}
      submitLabel="Entregar"
      onSubmit={() => {
        if (!user) return setError('Escolha o colaborador.');
        if (!typeId) return setError('Escolha o EPI.');
        assign.mutate(
          {
            userId: user.id,
            typeId,
            size: optStr(size),
            quantity: optNum(qty),
            stockLocation: optStr(location),
          },
          {
            onSuccess: () => {
              notify({ title: 'EPI entregue', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível entregar.')),
          },
        );
      }}
    >
      <StepPanel stepper={stepper} index={0}>
        <UserField
          label="Colaborador"
          htmlFor="pa-user"
          value={user}
          onChange={setUser}
        />
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="EPI" htmlFor="pa-type">
            <NativeSelect
              id="pa-type"
              className="w-full"
              value={typeId}
              onChange={(e) => setTypeId(e.target.value)}
            >
              <option value="">Selecione…</option>
              {(types.data ?? [])
                .filter((t) => t.isActive)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
            </NativeSelect>
          </FormField>
          <FormField label="Tamanho" htmlFor="pa-size">
            <Input
              id="pa-size"
              value={size}
              onChange={(e) => setSize(e.target.value)}
            />
          </FormField>
          <FormField label="Quantidade" htmlFor="pa-qty">
            <Input
              id="pa-qty"
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
          </FormField>
          <FormField
            label="Dar baixa no stock de"
            htmlFor="pa-loc"
            hint="Local de stock (opcional)."
          >
            <Input
              id="pa-loc"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
    </FormModal>
  );
}

const TYPE_FORM_STEPS = ['Equipamento', 'Aplicabilidade'] as const;

function TypeForm({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const create = useCreatePpeType();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<HsPpeCategory>('HEAD');
  const [life, setLife] = useState('');
  const [cost, setCost] = useState('');
  const [rule, setRule] = useState<RuleValue>(EMPTY_RULE);
  const [error, setError] = useState('');
  const stepper = useStepper(TYPE_FORM_STEPS);
  return (
    <FormModal
      stepper={stepper}
      title="Novo EPI"
      onClose={onClose}
      pending={create.isPending}
      error={error}
      onSubmit={() => {
        if (!/^[A-Z0-9_]{2,40}$/.test(code))
          return setError('Código: letras maiúsculas, números e _.');
        if (!name.trim()) return setError('Indique o nome.');
        if (cost && !/^\d{1,12}(\.\d{1,2})?$/.test(cost))
          return setError('Custo inválido (ex.: 12.50).');
        create.mutate(
          {
            code,
            name: name.trim(),
            category,
            lifeMonths: optNum(life),
            unitCost: optStr(cost),
            positionIds: rule.positionIds,
            riskCategories: rule.riskCategories,
          },
          {
            onSuccess: () => {
              notify({ title: 'EPI criado', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível criar.')),
          },
        );
      }}
    >
      <StepPanel stepper={stepper} index={0}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Código" htmlFor="pt-code">
            <Input
              id="pt-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
          </FormField>
          <FormField label="Nome" htmlFor="pt-name">
            <Input
              id="pt-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>
          <FormField label="Categoria" htmlFor="pt-cat">
            <NativeSelect
              id="pt-cat"
              className="w-full"
              value={category}
              onChange={(e) => setCategory(e.target.value as HsPpeCategory)}
            >
              {Object.entries(PPE_CATEGORY).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Vida útil (meses)" htmlFor="pt-life">
            <Input
              id="pt-life"
              type="number"
              min={1}
              value={life}
              onChange={(e) => setLife(e.target.value)}
            />
          </FormField>
          <FormField label="Custo unitário" htmlFor="pt-cost">
            <Input
              id="pt-cost"
              inputMode="decimal"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <RuleFields
          value={rule}
          onChange={setRule}
          hint="Os cargos e riscos que exigem este EPI (alimenta «EPI em falta»)."
        />
      </StepPanel>
    </FormModal>
  );
}

const STOCK_FORM_STEPS = ['Stock', 'Motivo'] as const;

function StockForm({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const types = usePpeTypes();
  const move = useMovePpeStock();
  const [typeId, setTypeId] = useState('');
  const [location, setLocation] = useState('');
  const [delta, setDelta] = useState('');
  const [reason, setReason] = useState('Entrada de stock');
  const [min, setMin] = useState('');
  const [error, setError] = useState('');
  const stepper = useStepper(STOCK_FORM_STEPS);
  return (
    <FormModal
      stepper={stepper}
      title="Movimento de stock"
      description="Positivo = entrada; negativo = saída."
      onClose={onClose}
      pending={move.isPending}
      error={error}
      onSubmit={() => {
        const d = Number(delta);
        if (!typeId || !location.trim())
          return setError('Indique o EPI e o local.');
        if (!Number.isInteger(d) || d === 0)
          return setError('Quantidade inválida.');
        move.mutate(
          {
            typeId,
            location: location.trim(),
            delta: d,
            reason: reason.trim() || 'Movimento',
            minQuantity: optNum(min),
          },
          {
            onSuccess: () => {
              notify({ title: 'Stock atualizado', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível atualizar.')),
          },
        );
      }}
    >
      <StepPanel stepper={stepper} index={0}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="EPI" htmlFor="sk-type">
            <NativeSelect
              id="sk-type"
              className="w-full"
              value={typeId}
              onChange={(e) => setTypeId(e.target.value)}
            >
              <option value="">Selecione…</option>
              {(types.data ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Local / armazém" htmlFor="sk-loc">
            <Input
              id="sk-loc"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </FormField>
          <FormField label="Quantidade" htmlFor="sk-delta">
            <Input
              id="sk-delta"
              type="number"
              value={delta}
              onChange={(e) => setDelta(e.target.value)}
            />
          </FormField>
          <FormField label="Stock mínimo" htmlFor="sk-min">
            <Input
              id="sk-min"
              type="number"
              min={0}
              value={min}
              onChange={(e) => setMin(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField label="Motivo" htmlFor="sk-reason">
          <Input
            id="sk-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </FormField>
      </StepPanel>
    </FormModal>
  );
}

function MyPpe() {
  const notify = useToast();
  const mine = useMyPpe();
  const ack = usePpeAssignmentAction();
  return (
    <QueryBoundary query={mine}>
      {(m) => (
        <div className="space-y-4">
          {m.required.length > 0 && (
            <ListCard>
              {m.required.map((r) => (
                <RowItem
                  key={r.typeId}
                  title={r.name}
                  subtitle={`Obrigatório · ${PPE_CATEGORY[r.category]}`}
                  right={
                    <Badge intent={r.held ? 'success' : 'danger'}>
                      {r.held ? 'Em dia' : 'Em falta'}
                    </Badge>
                  }
                />
              ))}
            </ListCard>
          )}
          {m.assignments.length === 0 ? (
            <EmptyState icon={HardHat} title="Ainda não recebeu EPI" />
          ) : (
            <ListCard>
              {m.assignments.map((a) => (
                <RowItem
                  key={a.id}
                  title={`${a.typeName}${a.size ? ` · ${a.size}` : ''}`}
                  subtitle={`Entregue em ${formatDate(a.assignedAt)}${a.expiresAt ? ` · renovar até ${formatDate(a.expiresAt)}` : ''}`}
                  right={
                    <>
                      <StatusPill
                        map={PPE_ASSIGNMENT_STATUS}
                        value={a.status}
                      />
                      {a.status === 'ACTIVE' && !a.acknowledgedAt && (
                        <Button
                          size="sm"
                          type="button"
                          loading={ack.isPending}
                          onClick={() =>
                            ack.mutate(
                              { id: a.id, action: 'acknowledge' },
                              {
                                onSuccess: () =>
                                  notify({
                                    title: 'Termo aceite',
                                    intent: 'success',
                                  }),
                              },
                            )
                          }
                        >
                          Aceitar termo de responsabilidade
                        </Button>
                      )}
                    </>
                  }
                />
              ))}
            </ListCard>
          )}
        </div>
      )}
    </QueryBoundary>
  );
}

export function PpeTab() {
  const profile = useHsProfile();
  const p = profile.data;
  const canManage = Boolean(p && (p.isAdmin || p.isTechnician));
  const canSee = Boolean(
    p && (p.isAdmin || p.isReader || p.isTechnician || p.isManager),
  );
  const [view, setView] = useState<View>('MINE');
  const [page, setPage] = useState(1);
  const [expiring, setExpiring] = useState(false);
  const [inspecting, setInspecting] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [dlg, setDlg] = useState<'assign' | 'type' | 'stock' | null>(null);
  const notify = useToast();
  const kpis = usePpeKpis(canSee);
  const list = usePpeAssignments({
    expiring: expiring ? 'true' : undefined,
    page,
  });
  const stock = usePpeStock(canSee && view === 'STOCK');
  const types = usePpeTypes();
  const missing = usePpeMissing(canSee && view === 'MISSING');
  const ret = useReturnPpe();

  const views: { value: View; label: string }[] = [
    { value: 'MINE', label: 'Os meus EPI' },
    ...(canSee
      ? [
          { value: 'ASSIGNED' as View, label: 'Entregas' },
          { value: 'MISSING' as View, label: 'Em falta' },
          { value: 'STOCK' as View, label: 'Stock' },
          { value: 'CATALOG' as View, label: 'Catálogo' },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      {canSee && (
        <QueryBoundary
          query={kpis}
          errorTitle="Não foi possível carregar os indicadores"
        >
          {(k) => (
            <KpiGrid>
              <KpiCard
                icon={Percent}
                label="Conformidade de EPI"
                value={k.compliancePct === null ? '—' : `${k.compliancePct}%`}
                intent="success"
              />
              <KpiCard
                icon={HardHat}
                label="A renovar"
                value={k.toRenew}
                intent="warning"
              />
              <KpiCard
                icon={Boxes}
                label="Abaixo do stock mínimo"
                value={k.belowMinStock}
                intent="danger"
              />
              <KpiCard icon={Wallet} label="Custo do mês" value={k.monthCost} />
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
          <div className="flex gap-2">
            <Button
              size="sm"
              intent="secondary"
              type="button"
              onClick={() => setDlg('stock')}
            >
              Movimento de stock
            </Button>
            <Button
              size="sm"
              intent="secondary"
              type="button"
              onClick={() => setDlg('type')}
            >
              Novo EPI
            </Button>
            <Button size="sm" type="button" onClick={() => setDlg('assign')}>
              Entregar EPI
            </Button>
          </div>
        )}
      </div>

      {view === 'MINE' && <MyPpe />}

      {view === 'ASSIGNED' && (
        <>
          <label className="flex items-center gap-2 font-body text-sm text-ink">
            <Checkbox
              checked={expiring}
              onChange={(e) => {
                setExpiring(e.target.checked);
                setPage(1);
              }}
            />
            Só os que expiram em breve
          </label>
          <QueryBoundary query={list}>
            {(res) =>
              res.data.length === 0 ? (
                <EmptyState icon={HardHat} title="Sem entregas" />
              ) : (
                <>
                  <ListCard>
                    {res.data.map((a) => (
                      <RowItem
                        key={a.id}
                        title={`${a.fullName} · ${a.typeName}`}
                        subtitle={`${formatDate(a.assignedAt)} · qtd ${a.quantity}${a.expiresAt ? ` · expira ${formatDate(a.expiresAt)}` : ''}`}
                        right={
                          <>
                            {a.expired && (
                              <Badge intent="danger">Expirado</Badge>
                            )}
                            <StatusPill
                              map={PPE_ASSIGNMENT_STATUS}
                              value={a.status}
                            />
                            {canManage && a.status === 'ACTIVE' && (
                              <Button
                                size="sm"
                                intent="ghost"
                                type="button"
                                onClick={() =>
                                  setInspecting({
                                    id: a.id,
                                    label: `${a.fullName} · ${a.typeName}`,
                                  })
                                }
                              >
                                Inspecionar
                              </Button>
                            )}
                            {canManage && a.status === 'ACTIVE' && (
                              <Button
                                size="sm"
                                intent="ghost"
                                type="button"
                                onClick={() =>
                                  ret.mutate(
                                    {
                                      id: a.id,
                                      status: 'RETURNED',
                                      reason: 'Devolução',
                                    },
                                    {
                                      onSuccess: () =>
                                        notify({
                                          title: 'Devolução registada',
                                          intent: 'success',
                                        }),
                                    },
                                  )
                                }
                              >
                                Devolver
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
        </>
      )}

      {view === 'MISSING' && (
        <QueryBoundary query={missing}>
          {(res) =>
            res.data.length === 0 ? (
              <EmptyState
                icon={HardHat}
                title="Todos têm o EPI obrigatório em dia"
              />
            ) : (
              <ListCard>
                {res.data.map((m) => (
                  <RowItem
                    key={m.userId}
                    title={m.fullName}
                    subtitle={`Falta: ${m.missing.map((x) => x.name).join(', ')}`}
                    right={
                      <Badge intent="danger">
                        {m.held}/{m.required}
                      </Badge>
                    }
                  />
                ))}
              </ListCard>
            )
          }
        </QueryBoundary>
      )}

      {view === 'STOCK' && (
        <QueryBoundary query={stock}>
          {(rows) =>
            rows.length === 0 ? (
              <EmptyState icon={Boxes} title="Sem stock registado" />
            ) : (
              <ListCard>
                {rows.map((s) => (
                  <RowItem
                    key={s.id}
                    title={`${s.type.name} · ${s.location}`}
                    subtitle={`Mínimo ${s.minQuantity}`}
                    right={
                      <Badge intent={s.belowMin ? 'danger' : 'success'}>
                        {s.quantity} un.
                      </Badge>
                    }
                  />
                ))}
              </ListCard>
            )
          }
        </QueryBoundary>
      )}

      {view === 'CATALOG' && (
        <QueryBoundary query={types}>
          {(rows) => (
            <ListCard>
              {rows.map((t) => (
                <RowItem
                  key={t.id}
                  title={`${t.name} (${t.code})`}
                  subtitle={`${PPE_CATEGORY[t.category]}${t.lifeMonths ? ` · vida útil ${t.lifeMonths} meses` : ''}`}
                  right={
                    <Badge intent={t.isActive ? 'success' : 'neutral'}>
                      {t.isActive ? 'Ativo' : 'Inativo'}
                    </Badge>
                  }
                />
              ))}
            </ListCard>
          )}
        </QueryBoundary>
      )}

      {!canSee && view !== 'MINE' && (
        <EmptyState icon={AlertCircle} title="Sem acesso a esta vista" />
      )}
      {dlg === 'assign' && <AssignForm onClose={() => setDlg(null)} />}
      {dlg === 'type' && <TypeForm onClose={() => setDlg(null)} />}
      {inspecting && (
        <PpeInspectForm
          assignmentId={inspecting.id}
          label={inspecting.label}
          onClose={() => setInspecting(null)}
        />
      )}
      {dlg === 'stock' && <StockForm onClose={() => setDlg(null)} />}
    </div>
  );
}
