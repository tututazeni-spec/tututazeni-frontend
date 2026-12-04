// components/departments/DepartmentUserPicker.tsx
// Picker de colaborador por pesquisa no diretório interno, usado no
// CreateDepartmentModal para "Responsável pelo departamento" e "Gestor
// directo". Mesmo padrão de components/development-plans/PlanFormSteps.tsx
// (UserPicker local) — dropdown num Popover.Portal para escapar ao
// `overflow-y-auto` do ModalContent.

'use client';

import { useState } from 'react';
import { Popover } from 'radix-ui';
import { X } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import {
  useDirectoryUsers,
  useManagerCandidates,
  type DirectoryUser,
} from './departmentFormData';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/Button';
import { VirtualList } from '@/components/ui/VirtualList';

export interface DepartmentUserPickerProps {
  label: string;
  htmlFor: string;
  value: DirectoryUser | null;
  onChange: (u: DirectoryUser | null) => void;
  /** Não mostrar este utilizador nos resultados. */
  excludeId?: number;
  /**
   * Modo "responsável directo": mostra só quem pode sê-lo de um colaborador deste
   * departamento (do mesmo departamento, ou chefe do superior/subdepartamento).
   */
  managerOfDepartmentId?: number;
  /** Restringe a pesquisa a colaboradores deste departamento (filtro). */
  departmentId?: number;
  /** Campo de pesquisa no desenho dos Filtros Underline. */
  underline?: boolean;
  /** Campo em cápsula translúcida para fundos azul-marinho. */
  dark?: boolean;
}

export function DepartmentUserPicker({
  label,
  htmlFor,
  value,
  onChange,
  excludeId,
  managerOfDepartmentId,
  departmentId,
  underline = false,
  dark = false,
}: DepartmentUserPickerProps) {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const candidateMode = managerOfDepartmentId != null;
  const directory = useDirectoryUsers(
    search,
    open &&
      !value &&
      !candidateMode &&
      (search.trim().length > 0 || departmentId != null),
    departmentId,
  );
  const candidates = useManagerCandidates(
    managerOfDepartmentId,
    open && !value && candidateMode,
  );
  const term = search.trim().toLowerCase();
  const users = candidateMode
    ? candidates.users.filter(
        (u) =>
          !term ||
          u.fullName.toLowerCase().includes(term) ||
          (u.email ?? '').toLowerCase().includes(term),
      )
    : directory.users;
  const loading = candidateMode ? candidates.loading : directory.loading;
  const results = users.filter((u) => u.id !== excludeId);

  const select = (u: DirectoryUser) => {
    onChange(u);
    setSearch('');
    setOpen(false);
  };

  return (
    <div className={dark ? '[&_label]:text-white' : undefined}>
    <FormField label={label} htmlFor={htmlFor}>
      {value ? (
        <div
          className={
            dark
              ? 'flex min-h-[44px] items-center gap-2 rounded-full bg-white/10 px-3 py-1.5'
              : 'flex items-center gap-2 rounded-control border-[1.5px] border-border-strong bg-surface px-2 py-1.5'
          }
        >
          <Avatar
            name={value.fullName}
            url={value.avatarUrl ?? undefined}
            size="sm"
          />
          <div className="min-w-0 flex-1">
            <div
              className={`truncate text-sm ${dark ? 'text-white' : 'text-ink'}`}
            >
              {value.fullName}
            </div>
            {(value.position?.name || value.department?.name) && (
              <div
                className={`truncate text-xs ${dark ? 'text-white/70' : 'text-ink-faint'}`}
              >
                {[value.position?.name, value.department?.name]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            )}
          </div>
          <IconButton
            icon={X}
            label={`Remover ${label.toLowerCase()}`}
            intent="ghost"
            size="compact"
            type="button"
            onClick={() => onChange(null)}
          />
        </div>
      ) : (
        <Popover.Root open={open} onOpenChange={setOpen}>
          <Popover.Anchor asChild>
            <Input
              id={htmlFor}
              variant={dark ? 'dark' : underline ? 'underline' : undefined}
              value={search}
              onChange={(e) => {
                const v = e.target.value;
                setSearch(v);
                setOpen(v.trim().length > 0 || departmentId != null);
              }}
              onFocus={() =>
                (search.trim().length > 0 || departmentId != null) &&
                setOpen(true)
              }
              className="w-full"
              placeholder="Pesquisar por nome ou email…"
              autoComplete="off"
            />
          </Popover.Anchor>
          <Popover.Portal>
            <Popover.Content
              align="start"
              sideOffset={4}
              onOpenAutoFocus={(e) => e.preventDefault()}
              onCloseAutoFocus={(e) => e.preventDefault()}
              className="z-[60] w-[--radix-popover-trigger-width] overflow-hidden rounded-card border border-border bg-surface shadow-elevated"
            >
              <VirtualList
                items={results}
                getKey={(u) => u.id}
                estimateSize={52}
                className="max-h-56"
                header={
                  <>
                    {loading && (
                      <div className="px-3 py-2 text-sm text-ink-muted">
                        A pesquisar…
                      </div>
                    )}
                    {!loading && results.length === 0 && (
                      <EmptyState
                        variant="inline"
                        title="Nenhum colaborador encontrado"
                      />
                    )}
                  </>
                }
                renderItem={(u) => (
                  <button
                    type="button"
                    onClick={() => select(u)}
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
                )}
              />
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      )}
    </FormField>
    </div>
  );
}
