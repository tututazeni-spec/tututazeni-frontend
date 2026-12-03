// components/departments/HeadcountCard.tsx
// Headcount previsto vs. actual vs. limite máximo de um departamento.
// Edição reservada a ADMIN/RH (o backend também restringe PUT /departments/:id).

'use client';

import { useState } from 'react';
import { useToast } from '@/providers/ToastProvider';
import { useApiMutation } from '@/hooks/useApiQuery';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { apiClient } from '@/lib/apiClient';
import { Button } from '@/components/ui/Button';
import { ChevronRight, Users } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import type { QueryKey } from '@tanstack/react-query';
import { ADMIN_ROLES } from '@/lib/roles';

interface HeadcountCardProps {
  deptId: number;
  activeUsers: number;
  expected: number | null;
  max: number | null;
  invalidateKeys: QueryKey[];
}

const toNumberOrNull = (v: string) => (v.trim() === '' ? null : Number(v));

export function HeadcountCard({
  deptId,
  activeUsers,
  expected,
  max,
  invalidateKeys,
}: HeadcountCardProps) {
  const notify = useToast();
  const me = useCurrentUser();
  const canEdit = (ADMIN_ROLES as readonly string[]).includes(
    me.data?.role?.code ?? '',
  );
  const [editing, setEditing] = useState(false);
  const [expectedInput, setExpectedInput] = useState('');
  const [maxInput, setMaxInput] = useState('');

  const save = useApiMutation(
    () =>
      apiClient.put(`/departments/${deptId}`, {
        expectedEmployees: toNumberOrNull(expectedInput),
        maxEmployees: toNumberOrNull(maxInput),
      }),
    {
      invalidateKeys,
      onSuccess: () => {
        notify({
          title: 'Número de colaboradores actualizado',
          intent: 'success',
        });
        setEditing(false);
      },
      onError: (e) => notify({ title: e.message, intent: 'danger' }),
    },
  );

  const startEdit = () => {
    setExpectedInput(expected != null ? String(expected) : '');
    setMaxInput(max != null ? String(max) : '');
    setEditing(true);
  };

  const full = max != null && activeUsers >= max;
  const gap = expected != null ? expected - activeUsers : null;

  const pct =
    max != null && max > 0 ? Math.min(100, (activeUsers / max) * 100) : 100;
  const ringStyle = {
    background: `conic-gradient(#22C55E ${pct * 3.6}deg, rgba(255,255,255,0.15) 0deg)`,
  };

  const stat = (label: string, value: number | null, color: string) => (
    <div className="flex flex-col items-center px-5 first:pl-0">
      <span className="text-sm font-semibold text-white">{label}</span>
      <span className={`text-3xl font-extrabold ${color}`}>{value ?? '—'}</span>
    </div>
  );

  return (
    <div className="mb-5 overflow-hidden rounded-[24px] bg-gradient-to-br from-[#0B1A3F] via-[#0F2A6B] to-[#0A1530] p-5 shadow-[0_8px_24px_rgba(15,31,61,0.35)]">
      {editing ? (
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-[160px] flex-1 text-xs font-semibold text-white">
            Previsto
            <Input
              type="number"
              min={0}
              value={expectedInput}
              onChange={(e) => setExpectedInput(e.target.value)}
              placeholder="Sem previsão"
            />
          </label>
          <label className="min-w-[160px] flex-1 text-xs font-semibold text-white">
            Limite máximo
            <Input
              type="number"
              min={0}
              value={maxInput}
              onChange={(e) => setMaxInput(e.target.value)}
              placeholder="Sem limite"
            />
          </label>
          <Button
            onClick={() => save.mutate(undefined)}
            loading={save.isPending}
            disabled={save.isPending}
            className="bg-white text-[#0F1F3D] hover:bg-white/90"
          >
            Guardar
          </Button>
          <Button
            intent="ghost"
            onClick={() => setEditing(false)}
            className="text-white hover:bg-white/10"
          >
            Cancelar
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-5">
          <div
            className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-full"
            style={ringStyle}
          >
            <div className="flex h-[62px] w-[62px] items-center justify-center rounded-full bg-[#0B1A3F] text-white">
              <Users size={30} strokeWidth={1.75} />
            </div>
          </div>
          <div className="flex flex-wrap items-center divide-x divide-white/20">
            {stat('Actual', activeUsers, 'text-[#22C55E]')}
            {stat('Previsto', expected, 'text-[#60A5FA]')}
            {stat('Limite', max, 'text-[#FB923C]')}
          </div>
          {full && (
            <span className="text-xs font-semibold text-[#FCA5A5]">
              Limite atingido
            </span>
          )}
          {gap != null && gap !== 0 && (
            <span className="text-xs text-white/70">
              {gap > 0 ? `Faltam ${gap}` : `${-gap} acima do previsto`}
            </span>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={startEdit}
              className="ml-auto inline-flex min-h-[52px] items-center gap-3 rounded-[18px] bg-white px-5 text-left font-body text-sm font-bold leading-tight text-[#0F1F3D] shadow-md transition hover:brightness-95"
            >
              Definir número de colaboradores
              <ChevronRight size={16} strokeWidth={2} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
