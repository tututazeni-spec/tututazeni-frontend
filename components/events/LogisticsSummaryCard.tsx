// components/events/LogisticsSummaryCard.tsx
//
// Resumo (só leitura) dos equipamentos e recursos guardados na aba "Locais &
// Logística", mostrado no detalhe do evento. O GET /events/:id/logistics é
// restrito a ADMIN/RH/GESTOR — para os restantes papéis o cartão não é pedido
// nem renderizado. Sem registo de logística, também não aparece.

import { Boxes, ClipboardList, type LucideIcon } from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useHasRole } from '@/hooks/useCurrentRole';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { ADMIN_RH_GESTOR_ROLES, Role } from '@/lib/roles';
import { EventBadge } from './EventBadges';
import { Card, CardBody } from '@/components/ui/Card';
import { EQUIPMENT_CFG, LOGISTICS_STATUS_CFG } from './constants';
import type { EventLogistics } from './types';

const STATUS_COLOR: Record<string, string> = {
  PLANNED: '#5B6B82',
  IN_PROGRESS: '#D97706',
  CONFIRMED: '#1267B8',
  COMPLETED: '#16A765',
  CANCELLED: '#C23A52',
};

const VIEW_ROLES: readonly Role[] = ADMIN_RH_GESTOR_ROLES;

function ItemList({
  icon: Icon,
  title,
  items,
  empty,
}: {
  icon: LucideIcon;
  title: string;
  items: string[];
  empty: string;
}) {
  return (
    <section className="rounded-[14px] border border-brand-line p-4">
      <h3 className="mb-3 flex items-center gap-2 border-b border-brand-line pb-2 font-body text-sm font-semibold text-brand">
        <Icon size={18} strokeWidth={1.75} aria-hidden />
        {title} ({items.length})
      </h3>
      {items.length === 0 ? (
        <p className="font-body text-sm text-brand">{empty}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-x-6 gap-y-1.5 font-body text-sm text-brand sm:grid-cols-2">
          {items.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span
                aria-hidden
                className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brand"
              />
              <span className="min-w-0 break-words">{item}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function LogisticsSummaryCard({ eventId }: { eventId: number }) {
  const allowed = useHasRole(VIEW_ROLES);

  const { data: logistics } = useApiQuery<EventLogistics | null>(
    queryKeys.events.logistics(eventId),
    `/events/${eventId}/logistics`,
    { enabled: allowed, staleTime: STALE_TIME.DYNAMIC },
  );

  if (!allowed || !logistics) return null;

  const equipment = [
    ...logistics.equipment.map((e) => EQUIPMENT_CFG[e]?.label ?? e),
    ...(logistics.customEquipment ?? []),
  ];
  const resources = (logistics.resourcesNeeded ?? '')
    .split('\n')
    .map((r) => r.trim())
    .filter(Boolean);

  return (
    <Card className="mt-4 rounded-[24px] border-brand-line bg-surface shadow-[0_8px_24px_rgba(21,47,89,0.10)]">
      <CardBody>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-body text-base font-semibold text-brand">
            Equipamentos e recursos
          </h2>
          <EventBadge color={STATUS_COLOR[logistics.status] ?? '#5B6B82'}>
            {LOGISTICS_STATUS_CFG[logistics.status]?.label ?? logistics.status}
          </EventBadge>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ItemList
            icon={Boxes}
            title="Equipamentos"
            items={equipment}
            empty="Nenhum equipamento guardado"
          />
          <ItemList
            icon={ClipboardList}
            title="Recursos necessários"
            items={resources}
            empty="Nenhum recurso guardado"
          />
        </div>
      </CardBody>
    </Card>
  );
}
