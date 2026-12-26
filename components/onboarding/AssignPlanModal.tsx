// components/onboarding/AssignPlanModal.tsx
// Modal "+ Atribuir plano" do separador "Planos". Inicia um processo de
// integração para um colaborador. Só ADMIN/RH — espelha @Roles(ADMIN, RH)
// em onboarding.controller.ts (POST /onboarding e
// POST /onboarding/auto-assign/:userId).
//
// Segue o padrão de components/enrollments/EnrollUserModal: a page só monta
// o componente quando está aberto (Modal sempre `open`, onOpenChange delega
// em onClose). Picker de colaborador por pesquisa livre em GET
// /users/directory; template por Combobox (useTemplateOptions).
//
// Modo "automático" (toggle): em vez de escolher o template, chama
// POST /onboarding/auto-assign/:userId e o backend escolhe o template
// activo mais adequado ao cargo/departamento do colaborador.
//
// 409 = o colaborador já tem um plano NOT_STARTED/IN_PROGRESS activo.

'use client';

import { useState } from 'react';
import { AlertCircle, Building2, ClipboardList, X } from 'lucide-react';
import { useApiMutation } from '@/hooks/useApiQuery';
import { ApiError, apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { useToast } from '@/providers/ToastProvider';
import { Avatar } from '@/components/ui/Avatar';
import { Button, IconButton } from '@/components/ui/Button';
import { Combobox } from '@/components/ui/Combobox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { cn } from '@/lib/cn';
import {
  useDepartmentOptions,
  useDirectoryUsers,
  useTemplateOptions,
  type DirectoryUser,
} from './planData';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

export interface AssignPlanModalProps {
  onClose: () => void;
}

const ASSIGN_PLAN_MODAL_STEPS = ['Colaboradores', 'Plano e início'] as const;

export function AssignPlanModal({ onClose }: AssignPlanModalProps) {
  const notify = useToast();
  const [userSearch, setUserSearch] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<DirectoryUser[]>([]);
  const [allDept, setAllDept] = useState(false);
  const [departmentId, setDepartmentId] = useState('ALL');
  const [templateId, setTemplateId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [auto, setAuto] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const { options: templateOptions } = useTemplateOptions();
  const { options: departmentOptions } = useDepartmentOptions();
  const deptFilter = departmentId === 'ALL' ? undefined : departmentId;
  // "Todos do departamento" só existe com um departamento escolhido.
  const everyone = allDept && Boolean(deptFilter);
  const listOpen =
    !everyone && (userSearch.trim().length > 0 || Boolean(deptFilter));
  const { users: fetched, loading: usersLoading } = useDirectoryUsers(
    userSearch,
    everyone || listOpen,
    deptFilter,
  );
  const selectedIds = new Set(selectedUsers.map((u) => u.id));
  const users = fetched.filter((u) => !selectedIds.has(u.id));
  const targets = everyone ? fetched : selectedUsers;

  const assignOne = (user: DirectoryUser) => {
    if (auto) {
      return apiClient.post(`/onboarding/auto-assign/${user.id}`, {});
    }
    return apiClient.post('/onboarding', {
      userId: user.id,
      templateId: Number(templateId),
      ...(startDate ? { startDate } : {}),
    });
  };

  const assign = useApiMutation(
    async (list: DirectoryUser[]) => {
      // Um só colaborador: o erro sobe tal e qual (mensagens específicas).
      if (list.length === 1) {
        await assignOne(list[0]);
        return { ok: 1, active: 0, failed: 0 };
      }
      const results = await Promise.allSettled(list.map(assignOne));
      let ok = 0;
      let active = 0;
      let failed = 0;
      for (const r of results) {
        if (r.status === 'fulfilled') ok++;
        else if (r.reason instanceof ApiError && r.reason.status === 409)
          active++;
        else failed++;
      }
      return { ok, active, failed };
    },
    {
      invalidateKeys: [queryKeys.onboarding.all],
      onSuccess: (r) => {
        if (r.ok === 0) {
          setSubmitError(
            r.active > 0 && r.failed === 0
              ? 'Todos estes colaboradores já têm um plano de integração activo.'
              : 'Não foi possível atribuir o plano. Tente novamente.',
          );
          return;
        }
        const skipped = r.active + r.failed;
        const extra =
          skipped > 0
            ? ` (${skipped} sem plano novo: ${r.active} já com plano activo${r.failed ? `, ${r.failed} com erro` : ''})`
            : '';
        notify({
          title:
            r.ok === 1
              ? `Plano de integração atribuído${extra}`
              : `Plano de integração atribuído a ${r.ok} colaboradores${extra}`,
          intent: 'success',
        });
        onClose();
      },
      onError: (e) => {
        if (e instanceof ApiError && e.status === 409) {
          setSubmitError(
            'Este colaborador já tem um plano de integração activo.',
          );
        } else if (e instanceof ApiError && e.status === 404 && auto) {
          setSubmitError(
            'Não há nenhum template activo adequado ao cargo/departamento deste colaborador.',
          );
        } else {
          setSubmitError(
            e.message || 'Erro ao atribuir o plano. Tente novamente.',
          );
        }
      },
    },
  );
  const loading = assign.isPending;

  const canSubmit =
    targets.length > 0 && (auto || Boolean(templateId)) && !loading;

  const handleSubmit = () => {
    if (!canSubmit) return;
    setSubmitError('');
    assign.mutate(targets);
  };

  const stepper = useStepper(ASSIGN_PLAN_MODAL_STEPS);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title="Atribuir plano de integração"
        description="Inicia o onboarding de um colaborador. Ele passa a ver o plano em “O Meu Plano de Integração”."
        className="max-w-lg max-h-[90vh] overflow-y-auto"
      >
        <ModalSteps stepper={stepper} />
        <div className="mt-5 space-y-4">
          {submitError && (
            <div className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink">
              <AlertCircle size={16} strokeWidth={1.75} />
              {submitError}
            </div>
          )}

          <StepPanel stepper={stepper} index={0}>
            <Select
              variant="underline"
              icon={Building2}
              items={[
                { value: 'ALL', label: 'Todos os departamentos' },
                ...departmentOptions,
              ]}
              value={departmentId}
              onValueChange={(v) => {
                setDepartmentId(v);
                if (v === 'ALL') setAllDept(false);
              }}
            />

            <FormField label="Colaboradores *" htmlFor="ap-user">
              {everyone ? (
                <div className="flex items-center gap-2 rounded-control border-[1.5px] border-border-strong bg-surface px-3 py-2">
                  <span className="min-w-0 flex-1 truncate text-sm text-ink">
                    Todos os colaboradores do departamento
                    {usersLoading ? '' : ` (${fetched.length})`}
                  </span>
                  <IconButton
                    icon={X}
                    label="Remover Todos"
                    intent="ghost"
                    size="compact"
                    type="button"
                    onClick={() => setAllDept(false)}
                  />
                </div>
              ) : (
                <div>
                  {selectedUsers.length > 0 && (
                    <ul className="mb-2 space-y-1">
                      {selectedUsers.map((u) => (
                        <li
                          key={u.id}
                          className="flex items-center gap-2 rounded-control border-[1.5px] border-border-strong bg-surface px-2 py-1.5"
                        >
                          <Avatar
                            name={u.fullName}
                            url={u.avatarUrl ?? undefined}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm text-ink">
                              {u.fullName}
                            </div>
                            {u.email && (
                              <div className="truncate text-xs text-ink-faint">
                                {u.email}
                              </div>
                            )}
                          </div>
                          <IconButton
                            icon={X}
                            label="Remover colaborador"
                            intent="ghost"
                            size="compact"
                            type="button"
                            onClick={() =>
                              setSelectedUsers((l) =>
                                l.filter((x) => x.id !== u.id),
                              )
                            }
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="relative">
                    <Input
                      variant="underline"
                      id="ap-user"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="w-full"
                      placeholder="Pesquisar por nome ou email…"
                      autoComplete="off"
                    />
                    {listOpen && (
                      <div className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-card border border-border bg-surface shadow-elevated">
                        {usersLoading && (
                          <div className="px-3 py-2 text-sm text-ink-muted">
                            A pesquisar…
                          </div>
                        )}
                        {!usersLoading && users.length === 0 && (
                          <EmptyState
                            variant="inline"
                            title="Nenhum colaborador encontrado"
                          />
                        )}
                        {!usersLoading && users.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (deptFilter && !userSearch.trim()) {
                                setAllDept(true);
                              } else {
                                setSelectedUsers((l) => [...l, ...users]);
                              }
                              setUserSearch('');
                            }}
                            className="flex w-full items-center gap-2 border-b border-border px-3 py-2 text-left text-sm font-bold text-brand-dark hover:bg-primary-subtle"
                          >
                            Todos
                          </button>
                        )}
                        {users.map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => {
                              setSelectedUsers((l) => [...l, u]);
                              setUserSearch('');
                            }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-primary-subtle"
                          >
                            <Avatar
                              name={u.fullName}
                              url={u.avatarUrl ?? undefined}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="truncate text-sm text-ink">
                                {u.fullName}
                              </div>
                              <div className="truncate text-xs text-ink-faint">
                                {u.department?.name ?? u.email ?? '—'}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </FormField>
          </StepPanel>
          <StepPanel stepper={stepper} index={1}>
            <button
              type="button"
              aria-pressed={auto}
              onClick={() => setAuto((v) => !v)}
              className={cn(
                'rounded-control border px-3 py-1.5 font-body text-xs transition-colors',
                auto
                  ? 'border-primary bg-primary-subtle text-primary'
                  : 'border-border-strong bg-surface text-ink-muted',
              )}
            >
              Escolher template automaticamente pelo cargo/departamento
            </button>

            {!auto && (
              <FormField label="Template *" htmlFor="ap-template">
                <Combobox
                  variant="underline"
                  icon={ClipboardList}
                  items={templateOptions}
                  value={templateId || undefined}
                  onValueChange={setTemplateId}
                  placeholder="Selecionar template"
                  searchPlaceholder="Escreva para filtrar templates…"
                  emptyText="Nenhum template activo encontrado"
                />
              </FormField>
            )}

            <FormField label="Data de início (opcional)" htmlFor="ap-start">
              <Input
                id="ap-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full"
              />
            </FormField>
          </StepPanel>
        </div>

        <StepFooter stepper={stepper} onCancel={onClose}>
          <Button
            className="flex-1 justify-center"
            onClick={handleSubmit}
            disabled={!canSubmit}
            loading={loading}
          >
            {loading ? 'A atribuir…' : 'Atribuir plano'}
          </Button>
        </StepFooter>
      </ModalContent>
    </Modal>
  );
}
