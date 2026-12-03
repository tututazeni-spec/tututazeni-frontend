// components/departments/DetailView.tsx
// Separador "Detalhe do Departamento" — header, transferência de
// colaborador e tabs (membros/sub-deptos/métricas/histórico). Dados
// próprios + apresentação. Extraído de
// app/(platform)/departments/page.tsx.

'use client';

import { useState } from 'react';
import { useToast } from '@/providers/ToastProvider';
import { useConfirm } from '@/providers/ConfirmProvider';
import {
  ArrowLeft,
  AlertTriangle,
  ArrowLeftRight,
  ChevronRight,
  Building2,
  Check,
  Network,
  Plus,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Avatar } from '@/components/ui/Avatar';
import { StatusPill } from './StatusPill';
import { PeriodPills } from '@/components/ui/Pills';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { MemberActionBar, ReasonField } from './MemberActionBar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import { CreateDepartmentModal } from './CreateDepartmentModal';
import { DepartmentUserPicker } from './DepartmentUserPicker';
import type { DirectoryUser } from './departmentFormData';
import { departmentIcon } from './departmentIcon';
import { HeadcountCard } from './HeadcountCard';
import type {
  Department,
  DepartmentNode,
  HeadHistoryEntry,
  Member,
  Metrics,
} from './types';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDateNumeric, formatMoney } from '@/lib/format';

interface DetailViewProps {
  deptId: number;
  onBack: () => void;
}

function Breadcrumb({
  items,
}: {
  items: Array<{ id: number; name: string; code: string }>;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1 text-xs text-ink-faint">
      {items.map((item, i) => (
        <span key={item.id} className="flex items-center gap-1">
          {i > 0 && <span>›</span>}
          <span
            className={i === items.length - 1 ? 'font-medium text-ink' : ''}
          >
            {item.name}
          </span>
        </span>
      ))}
    </div>
  );
}

// Lista plana (com indentação por nível) dos departamentos, sem o actual.
function flattenTree(
  nodes: DepartmentNode[],
  excludeId: number,
  depth = 0,
): Array<{ value: string; label: string }> {
  return nodes.flatMap((n) => [
    ...(n.id === excludeId
      ? []
      : [{ value: String(n.id), label: `${'— '.repeat(depth)}${n.name}` }]),
    ...flattenTree(n.children ?? [], excludeId, depth + 1),
  ]);
}

function HeaderIcon({
  name,
  hasChildren,
}: {
  name: string;
  hasChildren: boolean;
}) {
  const Icon = departmentIcon(name, hasChildren);
  return <Icon size={24} strokeWidth={1.75} />;
}

export function DetailView({ deptId, onBack }: DetailViewProps) {
  const notify = useToast();
  const confirm = useConfirm();
  const [activeTab, setActiveTab] = useState<
    'members' | 'subdepts' | 'history' | 'metrics'
  >('members');
  const [transferUser, setTransferUser] = useState<DirectoryUser | null>(null);
  const [transferTargetId, setTransferTargetId] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const [addUser, setAddUser] = useState<DirectoryUser | null>(null);
  const [addReason, setAddReason] = useState('');
  const [addDeptFilter, setAddDeptFilter] = useState('ALL');
  const [transferDeptFilter, setTransferDeptFilter] = useState('ALL');
  const [createSubOpen, setCreateSubOpen] = useState(false);

  // Colaborador escolhido por pesquisa de nome; departamento destino por lista.
  const treeQ = useApiQuery<DepartmentNode[]>(
    queryKeys.departments.tree(),
    '/departments/tree',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const targetItems = flattenTree(treeQ.data ?? [], deptId);
  const filterItems = [
    { value: 'ALL', label: 'Todos os departamentos' },
    ...flattenTree(treeQ.data ?? [], -1),
  ];

  const deptQ = useApiQuery<
    Department & { users: Member[]; headHistory: HeadHistoryEntry[] }
  >(queryKeys.departments.detail(deptId), `/departments/${deptId}`, {
    enabled: !!deptId,
    staleTime: STALE_TIME.DYNAMIC,
  });
  const metricsQ = useApiQuery<Metrics>(
    queryKeys.departments.metrics(deptId),
    `/departments/${deptId}/metrics`,
    { enabled: !!deptId, staleTime: STALE_TIME.DYNAMIC },
  );
  const dept = deptQ.data ?? null;
  const metrics = metricsQ.data ?? null;
  const loading = deptQ.isLoading;

  const reloadKeys = [
    queryKeys.departments.detail(deptId),
    queryKeys.departments.metrics(deptId),
  ];

  const me = useCurrentUser();
  const isAdmin = me.data?.role?.name === 'ADMIN';
  const pendingDeactivation =
    !!dept?.active && dept?.deactivationRequestedById != null;
  const requestedByMe =
    pendingDeactivation && dept?.deactivationRequestedById === me.data?.id;

  const toggleActive = useApiMutation(
    (action: 'activate' | 'deactivate') =>
      apiClient.patch<{ pendingApproval?: boolean }>(
        `/departments/${deptId}/${action}`,
        {},
      ),
    {
      invalidateKeys: [...reloadKeys, queryKeys.departments.all],
      onSuccess: (res) => {
        if (res?.pendingApproval) {
          notify({
            title:
              'Pedido de desactivação enviado. Aguarda a aprovação de outro administrador.',
            intent: 'success',
          });
        }
      },
      onError: (e) => notify({ title: e.message, intent: 'danger' }),
    },
  );
  const cancelDeactivation = useApiMutation(
    () => apiClient.patch(`/departments/${deptId}/deactivate/cancel`, {}),
    {
      invalidateKeys: [...reloadKeys, queryKeys.departments.all],
      onError: (e) => notify({ title: e.message, intent: 'danger' }),
    },
  );
  const actionLoading = toggleActive.isPending;
  const handleToggleActive = async () => {
    if (!dept) return;
    if (dept.active) {
      const ok = await confirm({
        title: pendingDeactivation
          ? 'Aprovar desactivação'
          : 'Pedir desactivação do departamento',
        message: pendingDeactivation
          ? `Aprovas a desactivação do departamento ${dept.name}?`
          : `A desactivação de ${dept.name} tem de ser aprovada por outro administrador. Queres enviar o pedido?`,
        confirmLabel: pendingDeactivation ? 'Aprovar' : 'Pedir desactivação',
        destructive: true,
      });
      if (!ok) return;
    }
    toggleActive.mutate(dept.active ? 'deactivate' : 'activate');
  };

  const transferMutation = useApiMutation(
    () =>
      apiClient.post('/departments/members/transfer', {
        userId: transferUser?.id,
        targetDepartmentId: Number(transferTargetId),
        reason: transferReason || undefined,
      }),
    {
      invalidateKeys: reloadKeys,
      onSuccess: () => {
        notify({
          title: 'Transferência realizada com sucesso',
          intent: 'success',
        });
        setTransferUser(null);
        setTransferTargetId('');
        setTransferReason('');
      },
      onError: (e) => notify({ title: e.message, intent: 'danger' }),
    },
  );
  const transferLoading = transferMutation.isPending;
  const canTransfer = !!transferUser && transferTargetId !== '';
  const handleTransfer = async () => {
    if (!canTransfer) return;
    const target = targetItems.find((i) => i.value === transferTargetId);
    const ok = await confirm({
      title: 'Transferir colaborador',
      message: `Tens a certeza que queres transferir ${transferUser?.fullName ?? 'este colaborador'} para ${target?.label ?? 'o departamento seleccionado'}?`,
      confirmLabel: 'Transferir',
    });
    if (ok) transferMutation.mutate(undefined);
  };

  // "Adicionar colaborador" reutiliza o endpoint de transferência com o
  // destino fixo neste departamento — o backend não tem rota dedicada e
  // transferir para cá é exactamente o que "adicionar" significa.
  const addMemberMutation = useApiMutation(
    () =>
      apiClient.post('/departments/members/transfer', {
        userId: addUser?.id,
        targetDepartmentId: deptId,
        reason: addReason || undefined,
      }),
    {
      invalidateKeys: reloadKeys,
      onSuccess: () => {
        notify({
          title: 'Colaborador adicionado ao departamento',
          intent: 'success',
        });
        setAddUser(null);
        setAddReason('');
      },
      onError: (e) => notify({ title: e.message, intent: 'danger' }),
    },
  );
  const addMemberLoading = addMemberMutation.isPending;
  const canAddMember = !!addUser;
  const handleAddMember = async () => {
    if (!canAddMember) return;
    const ok = await confirm({
      title: 'Adicionar colaborador',
      message: `Tens a certeza que queres adicionar ${addUser?.fullName ?? 'este colaborador'} a este departamento? Será transferido do departamento actual.`,
      confirmLabel: 'Adicionar',
    });
    if (ok) addMemberMutation.mutate(undefined);
  };

  if (deptQ.isError)
    return (
      <div>
        <Button intent="ghost" size="sm" className="mb-5" onClick={onBack}>
          <ArrowLeft size={14} strokeWidth={1.75} />
          Voltar
        </Button>
        <Card className="p-6 text-center">
          <p className="text-sm text-danger">
            {deptQ.error?.message ||
              'Não foi possível carregar o departamento.'}
          </p>
          <Button
            intent="secondary"
            size="sm"
            className="mt-4"
            disabled={deptQ.isFetching}
            onClick={() => deptQ.refetch()}
          >
            Tentar de novo
          </Button>
        </Card>
      </div>
    );

  if (loading || !dept)
    return (
      <div>
        <Skeleton
          rows={6}
          wrapperClassName="space-y-2"
          itemClassName="h-14 rounded-card bg-surface-sunken"
        />
      </div>
    );

  const tabs: Array<{ id: typeof activeTab; label: string }> = [
    { id: 'members', label: `Membros (${dept._count.users})` },
    { id: 'subdepts', label: `Sub-departamentos (${dept._count.children})` },
    { id: 'metrics', label: 'Métricas' },
    { id: 'history', label: 'Histórico gestores' },
  ];

  return (
    <div>
      <Button intent="ghost" size="sm" className="mb-5" onClick={onBack}>
        <ArrowLeft size={14} strokeWidth={1.75} />
        Voltar
      </Button>

      {/* Breadcrumb */}
      {metrics && (
        <div className="mb-4">
          <Breadcrumb items={metrics.breadcrumb} />
        </div>
      )}

      {/* Header — desenho de public/images/main.jpeg */}
      <div className="mb-5 flex items-stretch overflow-hidden rounded-[24px] border border-white/80 bg-gradient-to-r from-[#EEF3FB] via-[#E3ECF9] to-[#D3E2F6] shadow-[0_8px_24px_rgba(21,47,89,0.12)]">
        <div
          aria-hidden
          className="hidden w-[16%] min-w-[120px] bg-cover bg-center sm:block"
          style={{
            backgroundImage: "url('/images/departamento-edificio.jpg')",
            clipPath: 'polygon(0 0, 100% 0, 72% 100%, 0 100%)',
          }}
        />
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-5 px-6 py-5">
          <span className="flex h-[72px] w-[72px] flex-shrink-0 items-center justify-center rounded-full bg-white text-[#0F1F3D] shadow-md">
            <HeaderIcon
              name={dept.name}
              hasChildren={dept._count.children > 0}
            />
          </span>
          <div className="min-w-0 flex-1">
            <StatusPill
              active={dept.active}
              className="mb-1 text-[11px] uppercase tracking-wide"
            />
            <h2 className="font-body text-2xl font-bold text-[#0F1F3D]">
              {dept.name}
            </h2>
            {dept.description && (
              <p className="mt-1 text-sm text-ink-muted">{dept.description}</p>
            )}
            <div className="mt-2 flex flex-wrap gap-4 text-xs text-ink-faint">
              {dept.parent && (
                <span>
                  Pertence a:{' '}
                  <strong className="text-ink">{dept.parent.name}</strong>
                </span>
              )}
              {dept.costCenter && (
                <span>
                  Centro de custo:{' '}
                  <strong className="text-ink">{dept.costCenter}</strong>
                </span>
              )}
              {dept.trainingBudget && (
                <span>
                  Budget formação:{' '}
                  <strong className="text-ink">
                    {formatMoney(dept.trainingBudget)}
                  </strong>
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            {pendingDeactivation && (
              <span className="max-w-[260px] text-right text-xs font-semibold text-warning-ink">
                {requestedByMe
                  ? 'Pedido de desactivação enviado. Aguarda a aprovação de outro administrador.'
                  : 'Desactivação pedida por outro utilizador. Aguarda a tua aprovação.'}
              </span>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              {pendingDeactivation && (requestedByMe || isAdmin) && (
                <button
                  type="button"
                  onClick={() => cancelDeactivation.mutate(undefined)}
                  disabled={cancelDeactivation.isPending}
                  className="inline-flex min-h-[44px] items-center rounded-full border-[1.5px] border-[#0F1F3D] bg-white px-6 font-body text-sm font-bold text-[#0F1F3D] transition-colors hover:bg-[#0F1F3D] hover:text-white disabled:opacity-60"
                >
                  {requestedByMe ? 'Cancelar pedido' : 'Rejeitar'}
                </button>
              )}
              {!(pendingDeactivation && requestedByMe) &&
                !(pendingDeactivation && !isAdmin) && (
                  <button
                    type="button"
                    onClick={handleToggleActive}
                    disabled={actionLoading}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0F1F3D] px-8 font-body text-sm font-bold text-white shadow-md transition hover:brightness-125 disabled:opacity-60"
                  >
                    {pendingDeactivation
                      ? 'Aprovar desactivação'
                      : dept.active
                        ? 'Desactivar'
                        : 'Reactivar'}
                    <ChevronRight size={16} strokeWidth={2} />
                  </button>
                )}
            </div>
          </div>
        </div>
      </div>

      {!dept.head && (
        <div
          role="alert"
          className="mb-5 flex w-fit max-w-full items-center gap-3 rounded-[16px] bg-warning px-5 py-3 font-body text-white shadow-sm"
        >
          <AlertTriangle size={16} strokeWidth={1.75} className="shrink-0" />
          <span className="text-sm font-bold">Atenção</span>
          <span className="text-xs">Departamento sem gestor definido</span>
        </div>
      )}

      {metrics && (
        <div className="mb-5">
          <HeadcountCard
            deptId={deptId}
            activeUsers={metrics.activeUsers}
            expected={metrics.expectedEmployees}
            max={metrics.maxEmployees}
            invalidateKeys={[...reloadKeys, queryKeys.departments.all]}
          />
        </div>
      )}

      {/* Tabs */}
      <PeriodPills
        label="Secções do departamento"
        className="mb-5"
        options={tabs.map((t) => ({ value: t.id, label: t.label }))}
        value={activeTab}
        onChange={setActiveTab}
      />

      {/* Members tab */}
      {activeTab === 'members' && (
        <div>
          {/* Add member form */}
          <MemberActionBar
            icon={Users}
            title="Adicionar colaborador ao departamento"
            actionLabel="Adicionar"
            actionIcon={Plus}
            onAction={handleAddMember}
            disabled={!canAddMember || addMemberLoading}
            loading={addMemberLoading}
          >
            <div className="min-w-[220px] flex-1">
              <DepartmentUserPicker
                dark
                label="Colaborador"
                htmlFor="dept-add-user"
                value={addUser}
                onChange={setAddUser}
                departmentId={
                  addDeptFilter === 'ALL' ? undefined : Number(addDeptFilter)
                }
              />
            </div>
            <Select
              variant="dark"
              icon={Network}
              items={filterItems}
              value={addDeptFilter}
              onValueChange={setAddDeptFilter}
              placeholder="Departamento"
              className="min-w-[200px] flex-1"
            />
            <ReasonField value={addReason} onChange={setAddReason} />
          </MemberActionBar>

          {/* Transfer form */}
          <MemberActionBar
            icon={ArrowLeftRight}
            title="Transferir colaborador"
            actionLabel="Transferir"
            actionIcon={ArrowLeftRight}
            onAction={handleTransfer}
            disabled={!canTransfer || transferLoading}
            loading={transferLoading}
          >
            <div className="min-w-[220px] flex-1">
              <DepartmentUserPicker
                dark
                label="Colaborador"
                htmlFor="dept-transfer-user"
                value={transferUser}
                onChange={setTransferUser}
                departmentId={
                  transferDeptFilter === 'ALL'
                    ? undefined
                    : Number(transferDeptFilter)
                }
              />
            </div>
            <Select
              variant="dark"
              icon={Network}
              items={filterItems}
              value={transferDeptFilter}
              onValueChange={setTransferDeptFilter}
              placeholder="Departamento do colaborador"
              className="min-w-[200px] flex-1"
            />
            <Select
              variant="dark"
              icon={Building2}
              items={targetItems}
              value={transferTargetId}
              onValueChange={setTransferTargetId}
              placeholder="Departamento destino"
              className="min-w-[200px] flex-1"
            />
            <ReasonField value={transferReason} onChange={setTransferReason} />
          </MemberActionBar>

          {/* Members list */}
          {(dept.users as Member[]).length === 0 ? (
            <div className="rounded-[24px] border border-brand-line bg-surface px-5 py-8 text-center font-body text-sm text-ink-faint shadow-[0_8px_24px_rgba(21,47,89,0.10)]">
              Sem membros neste departamento
            </div>
          ) : (
            <div className="overflow-hidden rounded-[24px] border border-brand-line bg-surface shadow-[0_8px_24px_rgba(21,47,89,0.10)]">
              {(dept.users as Member[]).map((u) => (
                <div
                  key={u.id}
                  className="relative flex w-full flex-wrap items-center gap-3 border-b border-brand-line bg-surface px-5 py-3 last:border-0"
                >
                  <Avatar
                    name={u.fullName}
                    url={u.avatarUrl ?? undefined}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-body text-sm font-semibold text-brand">
                      {u.fullName}
                    </div>
                    <div className="truncate font-body text-xs text-brand-muted">
                      {u.email}
                    </div>
                  </div>
                  <div className="hidden w-48 shrink-0 truncate font-body text-xs text-brand-muted sm:block">
                    {u.position?.name ?? '—'}
                  </div>
                  <StatusPill active={u.active} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Sub-departments tab */}
      {activeTab === 'subdepts' && (
        <div className="space-y-2">
          <div className="mb-3 flex justify-end">
            <Button size="sm" onClick={() => setCreateSubOpen(true)}>
              <Plus size={14} strokeWidth={1.75} />
              Criar sub-departamento
            </Button>
          </div>
          {createSubOpen && (
            <CreateDepartmentModal
              endpoint="/departments"
              defaultParentId={deptId}
              invalidateKeys={[
                ...reloadKeys,
                queryKeys.departments.tree(),
                queryKeys.departments.all,
              ]}
              onClose={() => setCreateSubOpen(false)}
            />
          )}
          {dept.children.length === 0 ? (
            <EmptyState variant="inline" title="Sem sub-departamentos" />
          ) : (
            dept.children.map((child) => (
              <Card key={child.id} className="flex items-center gap-3 p-4">
                <div
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    background: child.color ?? 'var(--color-ink-faint)',
                  }}
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-ink">
                      {child.name}
                    </span>
                    <span className="text-xs text-ink-faint">{child.code}</span>
                    <StatusPill active={child.active} />
                  </div>
                  {child.head && (
                    <div className="mt-0.5 text-xs text-ink-faint">
                      {child.head.fullName}
                    </div>
                  )}
                </div>
                <div className="text-sm text-ink-faint">
                  {child._count.users} membros
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Metrics tab */}
      {activeTab === 'metrics' && metrics && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <NavyStatCard
              icon={Users}
              tone="blue"
              label="Total membros"
              value={metrics.totalUsers}
            />
            <NavyStatCard
              icon={UserCheck}
              tone="green"
              label="Activos"
              value={metrics.activeUsers}
            />
            <NavyStatCard
              icon={UserX}
              tone="orange"
              label="Inactivos"
              value={metrics.inactiveUsers}
            />
            <NavyStatCard
              icon={ArrowLeftRight}
              tone="blue"
              label="Transferências ↑"
              value={metrics.transfers.in}
              sub={`↓ saídas: ${metrics.transfers.out}`}
            />
          </div>
          <Card className="p-4">
            <div className="-mx-4 -mt-4 mb-3 rounded-t-[inherit] bg-brand-dark px-4 py-3 text-xs font-medium uppercase tracking-wide text-white">
              Hierarquia organizacional
            </div>
            <Breadcrumb items={metrics.breadcrumb} />
          </Card>
        </div>
      )}

      {/* Head history tab */}
      {activeTab === 'history' && (
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell className="bg-brand-dark text-white">
                Gestor
              </TableHeaderCell>
              <TableHeaderCell className="bg-brand-dark text-white">
                Início
              </TableHeaderCell>
              <TableHeaderCell className="bg-brand-dark text-white">
                Fim
              </TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {dept.headHistory.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={3}
                  className="py-8 text-center text-ink-faint"
                >
                  Sem histórico de gestores
                </TableCell>
              </TableRow>
            ) : (
              dept.headHistory.map((h) => (
                <TableRow key={h.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Avatar name={h.head.fullName} size="sm" />
                      <span className="text-sm text-ink">
                        {h.head.fullName}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-ink-muted">
                    {formatDateNumeric(h.startedAt)}
                  </TableCell>
                  <TableCell className="text-xs text-ink-muted">
                    {h.endedAt ? (
                      formatDateNumeric(h.endedAt)
                    ) : (
                      <span className="text-success">Actual</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
