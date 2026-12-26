// components/administracao/DepartmentsTab.tsx
// 20.2 Gestão de departamentos — REUTILIZA o módulo Departamentos existente (CRUD completo,
// hierarquia sem ciclos, desativação com destino). Aqui só se vê um resumo em árvore (GET
// /departments) com contagens e um atalho para o módulo; nada é duplicado.
'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { ExternalLink, Network } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Panel, SectionTitle } from './shared';

import { t } from './i18n';
interface DeptRow {
  id: number;
  code: string;
  name: string;
  active: boolean;
  parentId: number | null;
  costCenter: string | null;
  head: { fullName: string } | null;
  _count: { users: number; children: number };
}
interface DeptPage {
  data: DeptRow[];
  meta: { total: number };
}

function Branch({
  node,
  byParent,
  depth,
}: {
  node: DeptRow;
  byParent: Map<number | null, DeptRow[]>;
  depth: number;
}) {
  const kids = byParent.get(node.id) ?? [];
  return (
    <li>
      <div
        className="flex flex-wrap items-center gap-2 py-1.5"
        style={{ paddingLeft: depth * 20 }}
      >
        <span className="font-body text-sm font-semibold text-ink">
          {node.name}
        </span>
        <span className="font-body text-xs text-ink-muted">{node.code}</span>
        {!node.active && <Badge intent="neutral">{t('Inativo')}</Badge>}
        <span className="ml-auto font-body text-xs text-ink-muted">
          {t('{n} colaborador(es)', { n: node._count.users })}
          {node.head ? ` · ${node.head.fullName}` : ''}
          {node.costCenter ? ` · ${node.costCenter}` : ''}
        </span>
      </div>
      {kids.length > 0 && (
        <ul>
          {kids.map((k) => (
            <Branch key={k.id} node={k} byParent={byParent} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function DepartmentsTab() {
  const q = useApiQuery<DeptPage>(
    queryKeys.administration.area('departments'),
    '/departments',
    {
      params: { limit: 100 },
      staleTime: STALE_TIME.SEMI_STATIC,
    },
  );
  const { roots, byParent } = useMemo(() => {
    const rows = q.data?.data ?? [];
    const ids = new Set(rows.map((r) => r.id));
    const map = new Map<number | null, DeptRow[]>();
    for (const r of rows) {
      const p = r.parentId !== null && ids.has(r.parentId) ? r.parentId : null;
      map.set(p, [...(map.get(p) ?? []), r]);
    }
    return { roots: map.get(null) ?? [], byParent: map };
  }, [q.data]);

  return (
    <div className="space-y-4">
      <SectionTitle
        title={t('Departamentos')}
        hint={t(
          'Hierarquia, responsável e centro de custo. A gestão completa faz-se no módulo Departamentos.',
        )}
        action={
          <Link href="/departments">
            <Button>
              <ExternalLink size={16} aria-hidden /> {t('Abrir Departamentos')}
            </Button>
          </Link>
        }
      />
      <QueryBoundary query={q}>
        {() =>
          roots.length === 0 ? (
            <EmptyState
              icon={Network}
              title={t('Ainda não há departamentos')}
              description={t('Crie o primeiro no módulo Departamentos.')}
            />
          ) : (
            <Panel>
              <ul>
                {roots.map((r) => (
                  <Branch key={r.id} node={r} byParent={byParent} depth={0} />
                ))}
              </ul>
            </Panel>
          )
        }
      </QueryBoundary>
    </div>
  );
}
