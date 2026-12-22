// components/administracao/MonitoringTab.tsx
// 20.12 Monitorização da plataforma — só Super Admin. Mostra o estado dos serviços (reutiliza a
// Monitorização existente), a utilização por empresa e a versão/manutenção. O detalhe completo
// (alertas, incidentes, filas) está no módulo Monitorização.
'use client';

import Link from 'next/link';
import { Activity, ExternalLink, RefreshCw } from 'lucide-react';
import { AlertCard } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import { useAdmMonitoring } from '@/hooks/useAdministration';
import { ACCOUNT_STATUS_LABEL, SERVICE_STATUS_INTENT } from './constants';
import { dayLabel, Panel, SectionTitle, StatCard, StatGrid } from './shared';

export function MonitoringTab() {
  const q = useAdmMonitoring();
  return (
    <div className="space-y-4">
      <SectionTitle
        title="Monitorização da plataforma"
        hint="Estado dos serviços e utilização por empresa (atualiza a cada 30 s)."
        action={
          <div className="flex gap-2">
            <Button intent="secondary" onClick={() => q.refetch()}>
              <RefreshCw size={16} aria-hidden /> Atualizar
            </Button>
            <Link href="/monitoring">
              <Button intent="ghost">
                <ExternalLink size={16} aria-hidden /> Monitorização completa
              </Button>
            </Link>
          </div>
        }
      />
      <QueryBoundary query={q}>
        {(d) => (
          <div className="space-y-4">
            {d.overall.reasons.length > 0 && (
              <AlertCard
                variant="warning"
                title={`Estado geral: ${d.overall.statusLabel}`}
                message={d.overall.reasons.slice(0, 3).join(' · ')}
              />
            )}
            <StatGrid>
              <StatCard
                icon={Activity}
                label="Estado geral"
                value={d.overall.statusLabel}
                tone={
                  SERVICE_STATUS_INTENT[d.overall.status] === 'success'
                    ? 'green'
                    : 'orange'
                }
              />
              <StatCard
                icon={Activity}
                label="Versão atual"
                value={d.release.latest ?? '—'}
                sub={
                  d.release.minAppVersion
                    ? `App mínima ${d.release.minAppVersion}`
                    : undefined
                }
              />
            </StatGrid>
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Serviço</TableHeaderCell>
                  <TableHeaderCell>Estado</TableHeaderCell>
                  <TableHeaderCell>Latência</TableHeaderCell>
                  <TableHeaderCell>Disponibilidade 24 h</TableHeaderCell>
                  <TableHeaderCell>Detalhe</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {d.services.map((s) => (
                  <TableRow key={s.key}>
                    <TableCell className="font-semibold">{s.label}</TableCell>
                    <TableCell>
                      <Badge
                        intent={SERVICE_STATUS_INTENT[s.status] ?? 'neutral'}
                      >
                        {s.statusLabel}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {s.latencyMs !== null ? `${s.latencyMs} ms` : '—'}
                    </TableCell>
                    <TableCell>
                      {s.uptimePercent24h !== null
                        ? `${s.uptimePercent24h}%`
                        : '—'}
                    </TableCell>
                    <TableCell className="text-xs text-ink-muted">
                      {s.detail}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Panel>
              <h3 className="mb-2 font-display text-sm font-bold text-ink">
                Utilização por empresa
              </h3>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>Empresa</TableHeaderCell>
                    <TableHeaderCell>Estado</TableHeaderCell>
                    <TableHeaderCell>Plano</TableHeaderCell>
                    <TableHeaderCell>Utilizadores ativos</TableHeaderCell>
                    <TableHeaderCell>Limite</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {d.usage.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-semibold">{u.name}</TableCell>
                      <TableCell>{ACCOUNT_STATUS_LABEL[u.status]}</TableCell>
                      <TableCell>{u.plan}</TableCell>
                      <TableCell>{u.activeUsers ?? '—'}</TableCell>
                      <TableCell>{u.maxUsers}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Panel>
            {d.release.maintenance && (
              <p className="font-body text-xs text-ink-muted">
                Manutenção: {dayLabel(d.release.maintenance.start)} →{' '}
                {dayLabel(d.release.maintenance.end)}
              </p>
            )}
            <p className="font-body text-xs text-ink-faint">{d.note}</p>
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}
