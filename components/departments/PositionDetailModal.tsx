// components/departments/PositionDetailModal.tsx
// "Ao abrir um cargo" (docs/modulo_departments.md Ponto 6): descrição,
// responsabilidades, requisitos, competências, formação/experiência
// necessárias, colaboradores nesse cargo, estrutura salarial, vagas.

'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { ADMIN_ROLES, isRoleAllowed, type Role } from '@/lib/roles';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { LEVEL_CFG } from './constants';
import type { PosLevel } from './types';
import { Avatar } from '@/components/ui/Avatar';
import { StatusPill } from './StatusPill';
import { Button } from '@/components/ui/Button';
import { DepartmentUserPicker } from './DepartmentUserPicker';
import type { DirectoryUser } from './departmentFormData';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { PositionRequirementsPanel } from './PositionRequirementsPanel';
import type { PositionDetail } from './types';
import { EmptyState } from '@/components/ui/EmptyState';

export interface PositionDetailModalProps {
  positionId: number;
  onClose: () => void;
}

function fmtMoney(value: number | null) {
  return value != null ? `${value.toLocaleString('pt-AO')} AOA` : '—';
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-black">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-black">{children}</dd>
    </div>
  );
}

/** Secção com título e filete, para separar blocos do cartão. */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-brand-line pt-4">
      <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-black">
        {title}
      </h4>
      {children}
    </section>
  );
}

/** Texto multilinha (uma ideia por linha) apresentado como lista. */
function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm text-black marker:text-black">
      {items.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  );
}

function toLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[-•*]\s*/, '').trim())
    .filter(Boolean);
}

export function PositionDetailModal({ positionId, onClose }: PositionDetailModalProps) {
  const { data: me } = useCurrentUser();
  // Escrita do mapeamento de competências é ADMIN/RH (backend); evita 403 a GESTOR.
  const canManage = isRoleAllowed(ADMIN_ROLES, me?.role?.name as Role | undefined);
  const notify = useToast();
  const confirm = useConfirm();
  const [picked, setPicked] = useState<DirectoryUser | null>(null);
  const { data: p, isLoading } = useApiQuery<PositionDetail>(
    queryKeys.departments.positionDetail(positionId),
    `/positions/${positionId}`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

  const invalidateKeys = [queryKeys.departments.all];
  const assign = useApiMutation(
    (userId: number) => apiClient.post(`/positions/${positionId}/assign`, { userId }),
    {
      invalidateKeys,
      onSuccess: () => {
        setPicked(null);
        notify({ title: 'Cargo atribuído', intent: 'success' });
      },
      onError: (e) =>
        notify({ title: 'Não foi possível atribuir o cargo', description: e.message, intent: 'danger' }),
    },
  );
  const unassign = useApiMutation(
    (userId: number) => apiClient.delete(`/positions/${positionId}/users/${userId}`),
    {
      invalidateKeys,
      onSuccess: () => notify({ title: 'Cargo retirado', intent: 'success' }),
      onError: (e) =>
        notify({ title: 'Não foi possível retirar o cargo', description: e.message, intent: 'danger' }),
    },
  );
  const removeUser = async (userId: number, name: string) => {
    const ok = await confirm({
      title: 'Retirar o cargo?',
      message: `«${name}» deixa de ter o cargo «${p?.name ?? ''}».`,
      confirmLabel: 'Retirar',
      destructive: true,
    });
    if (ok) unassign.mutate(userId);
  };

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={p?.name ?? 'Cargo'}
        description={p?.code ?? undefined}
        className="max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        {isLoading || !p ? (
          <Skeleton
            rows={6}
            wrapperClassName="mt-5 space-y-2 animate-pulse"
            itemClassName="h-10 rounded-card bg-surface-sunken"
          />
        ) : (
          <div className="mt-5 space-y-4 text-black">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {p.level && (
                <span className="text-sm font-semibold text-black">
                  {LEVEL_CFG[p.level as PosLevel]?.label ?? p.level}
                </span>
              )}
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold text-white ${
                  p.active ? 'bg-[#22A559]' : 'bg-[#DC2626]'
                }`}
              >
                {p.active ? 'Activo' : 'Inactivo'}
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-card border border-brand-line p-4">
              <Field label="Função">{p.jobFunction ?? '—'}</Field>
              <Field label="Departamento">{p.department?.name ?? '—'}</Field>
              <Field label="Reporta a">{p.reportsTo?.name ?? '—'}</Field>
              <Field label="Criado em">
                {new Date(p.createdAt).toLocaleDateString('pt-AO')}
              </Field>
              <Field label="Posições (planeado / ocupadas / vagas)">
                {p.headcountPlanned ?? 0} / {p.headcountOccupied} / {p.vacancies}
              </Field>
              <Field label="Estrutura salarial">
                {fmtMoney(p.salaryMin)} – {fmtMoney(p.salaryMax)}
              </Field>
            </dl>

            {p.description && (
              <Section title="Descrição da função">
                <p className="whitespace-pre-wrap text-sm text-black">
                  {p.description}
                </p>
              </Section>
            )}
            {p.responsibilities && (
              <Section title="Responsabilidades">
                <BulletList items={toLines(p.responsibilities)} />
              </Section>
            )}
            {p.requirements && (
              <Section title="Requisitos">
                <BulletList items={toLines(p.requirements)} />
              </Section>
            )}
            {(p.requiredTraining || p.requiredExperience) && (
              <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-brand-line pt-4">
                {p.requiredTraining && (
                  <Field label="Formação necessária">{p.requiredTraining}</Field>
                )}
                {p.requiredExperience && (
                  <Field label="Experiência necessária">
                    {p.requiredExperience}
                  </Field>
                )}
              </div>
            )}

            {p.competencies.length > 0 && (
              <Section title="Competências">
                <BulletList items={p.competencies.map((c) => c.competency.name)} />
              </Section>
            )}

            <PositionRequirementsPanel
              positionId={positionId}
              competencies={p.competencies}
              canManage={canManage}
            />

            {p.subordinates.length > 0 && (
              <Section title="Cargos subordinados">
                <BulletList items={p.subordinates.map((s) => s.name)} />
              </Section>
            )}

            <Section title={`Colaboradores neste cargo (${p.users.length})`}>
              {p.users.length === 0 ? (
                <EmptyState variant="inline" title="Sem colaboradores atribuídos" />
              ) : (
                <div className="space-y-2">
                  {p.users.map((u) => (
                    <div key={u.id} className="flex items-center gap-2">
                      <Avatar name={u.fullName} size="sm" />
                      <div className="text-sm text-black">{u.fullName}</div>
                      {!u.active && <StatusPill active={false} />}
                      {canManage && (
                        <button
                          type="button"
                          aria-label={`Retirar o cargo a ${u.fullName}`}
                          title="Retirar o cargo"
                          onClick={() => removeUser(u.id, u.fullName)}
                          className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded-control text-ink-faint hover:bg-surface-sunken hover:text-danger"
                        >
                          <X size={14} strokeWidth={1.75} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {canManage && (
                <div className="mt-3 flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <DepartmentUserPicker
                      label="Atribuir a um colaborador"
                      htmlFor="pos-assign-user"
                      value={picked}
                      onChange={setPicked}
                      excludeId={undefined}
                    />
                  </div>
                  <Button
                    size="sm"
                    disabled={!picked || assign.isPending}
                    loading={assign.isPending}
                    onClick={() => picked && assign.mutate(picked.id)}
                  >
                    Atribuir
                  </Button>
                </div>
              )}
            </Section>

            {p.internalVacancies.length > 0 && (
              <Section title="Vagas associadas">
                <div className="space-y-1.5">
                  {p.internalVacancies.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between rounded-card border border-border p-2 text-sm"
                    >
                      <span className="text-black">{v.title}</span>
                      <span className="text-xs text-black">
                        {v.slots} vaga(s) · {v.status}
                      </span>
                    </div>
                  ))}
                </div>
              </Section>
            )}
          </div>
        )}
      </ModalContent>
    </Modal>
  );
}
