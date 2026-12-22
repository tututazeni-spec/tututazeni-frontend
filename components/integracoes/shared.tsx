// components/integracoes/shared.tsx
// Peças partilhadas das abas do módulo 19: re-exporta o que já existe (StatCard, FormModal, Panel…)
// e acrescenta o estado «sem integração configurada», o selo de estado e a descarga de ficheiros.
// Sem lógica de negócio.
'use client';

import type { ReactNode } from 'react';
import { Plug, type LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import type { BadgeMap } from './constants';
import { t } from './i18n';

export {
  ErrorNote,
  FormModal,
  SectionTitle,
} from '@/components/compliance/shared';
export {
  StatCard,
  StatGrid,
  errMsg,
} from '@/components/workforce-planning/shared';
export { dayLabel } from '@/components/workforce-planning/format';
export { FormGrid, Panel } from '@/components/administracao/shared';

/** Selo de estado: o rótulo PT do mapa passa por t(). */
export function StateBadge({ map, value }: { map: BadgeMap; value: string }) {
  const b = map[value] ?? { label: value, intent: 'neutral' as const };
  return <Badge intent={b.intent}>{t(b.label)}</Badge>;
}

/** Estado vazio «sem integração configurada» com botão «Configurar» (§8.2.3). */
export function NotConfigured({
  title,
  description,
  onConfigure,
  icon = Plug,
}: {
  title: string;
  description: string;
  onConfigure?: () => void;
  icon?: LucideIcon;
}) {
  return (
    <EmptyState
      icon={icon}
      title={title}
      description={description}
      action={
        onConfigure
          ? { label: t('Configurar'), onClick: onConfigure }
          : undefined
      }
    />
  );
}

export function PagerBar({
  page,
  totalPages,
  onPage,
}: {
  page: number;
  totalPages: number;
  onPage: (p: number) => void;
}): ReactNode {
  if (totalPages <= 1) return null;
  return (
    <Pagination page={page} totalPages={totalPages} onPageChange={onPage} />
  );
}

/** Descarrega texto como ficheiro. O URL só é revogado depois do clique (revogar já deixava 0 bytes). */
export function downloadText(
  filename: string,
  content: string,
  mime = 'text/csv;charset=utf-8',
): void {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function timeLabel(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' });
}
