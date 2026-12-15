// components/users/profile/RecordsViews.tsx
// Documentos, férias/licenças e presenças (apresentação).

import {
  CalendarCheck,
  CalendarDays,
  Clock,
  UserCheck,
  UserX,
} from 'lucide-react';
import { formatDate as fmtDate } from '@/lib/format';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import type { QueryData } from '@/hooks/useUserProfileData';
import { LoadingRows, RateGauge, SectionCard, StatusPill } from './shared';
import { leaveTypeLabel, ptLabel } from './labels';
import { recentAttendance } from './logic';
import {
  type DocumentsResponse,
  type LeaveRequestsResponse,
  type LeaveBalanceEntry,
  type AttendanceResponse,
} from '../types';
import { EmptyState } from '@/components/ui/EmptyState';

export function DocumentsView({
  data,
  isLoading,
}: QueryData<DocumentsResponse>) {
  if (isLoading) return <LoadingRows />;
  if (!data || data.data.length === 0)
    return <EmptyState title="Sem documentos associados" />;

  return (
    <SectionCard title="Documentos">
      <Table>
        <TableHead className="bg-brand-dark [&_th]:text-white">
          <TableRow className="hover:bg-transparent">
            <TableHeaderCell>Documento</TableHeaderCell>
            <TableHeaderCell>Categoria</TableHeaderCell>
            <TableHeaderCell>Sensibilidade</TableHeaderCell>
            <TableHeaderCell>Criado em</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {data.data.map((d) => (
            <TableRow key={d.id} className="hover:bg-transparent">
              <TableCell className="text-sm font-medium font-body text-brand-dark">
                {d.title}
              </TableCell>
              <TableCell className="text-sm font-body text-brand-dark">
                {d.category ?? '—'}
              </TableCell>
              <TableCell>
                <StatusPill
                  status={d.sensitivity}
                  label={ptLabel(d.sensitivity)}
                />
              </TableCell>
              <TableCell className="text-sm font-body text-brand-dark">
                {fmtDate(d.createdAt)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </SectionCard>
  );
}

export function LeaveView({
  requests,
  balance,
  isLoading,
}: {
  requests: LeaveRequestsResponse | undefined;
  balance: LeaveBalanceEntry[] | undefined;
  isLoading: boolean;
}) {
  if (isLoading) return <LoadingRows />;

  return (
    <div className="space-y-4">
      {balance && balance.length > 0 && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {balance.map((b) => (
            <NavyStatCard
              icon={CalendarDays}
              tone="blue"
              key={b.leaveTypeCode}
              label={leaveTypeLabel(b.leaveTypeCode)}
              value={b.balance}
              sub={`${b.used} usados`}
            />
          ))}
        </div>
      )}
      {!requests || requests.data.length === 0 ? (
        <EmptyState title="Sem pedidos de férias/licença" />
      ) : (
        <SectionCard title="Pedidos de férias e licenças">
          <Table>
            <TableHead className="bg-brand-dark [&_th]:text-white">
              <TableRow className="hover:bg-transparent">
                <TableHeaderCell>Tipo</TableHeaderCell>
                <TableHeaderCell>Período</TableHeaderCell>
                <TableHeaderCell>Dias</TableHeaderCell>
                <TableHeaderCell>Estado</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {requests.data.map((r) => (
                <TableRow key={r.id} className="hover:bg-transparent">
                  <TableCell className="text-sm font-body text-brand-dark">
                    {leaveTypeLabel(r.leaveTypeCode)}
                  </TableCell>
                  <TableCell className="text-sm font-body text-brand-dark">
                    {fmtDate(r.startDate)} — {fmtDate(r.endDate)}
                  </TableCell>
                  <TableCell className="text-sm font-body text-brand-dark">
                    {r.workDays}
                  </TableCell>
                  <TableCell>
                    <StatusPill status={r.status} label={ptLabel(r.status)} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </SectionCard>
      )}
    </div>
  );
}

export function AttendanceView({
  data,
  isLoading,
}: QueryData<AttendanceResponse>) {
  if (isLoading) return <LoadingRows />;
  if (!data || data.records.length === 0)
    return <EmptyState title="Sem registos de presença" />;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <RateGauge
          label="Taxa de presença"
          value={data.summary.attendanceRate}
        />
        <NavyStatCard
          icon={UserCheck}
          tone="blue"
          label="Presente"
          value={data.summary.presentDays}
        />
        <NavyStatCard
          icon={Clock}
          tone="orange"
          label="Atrasos"
          value={data.summary.lateDays}
        />
        <NavyStatCard
          icon={UserX}
          tone="red"
          label="Ausências"
          value={data.summary.absentDays}
        />
      </div>
      <Table>
        <TableHead className="bg-brand-dark [&_th]:text-white">
          <TableRow className="hover:bg-transparent">
            <TableHeaderCell>Data</TableHeaderCell>
            <TableHeaderCell>Entrada</TableHeaderCell>
            <TableHeaderCell>Saída</TableHeaderCell>
            <TableHeaderCell>Estado</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {recentAttendance(data.records).map((r) => (
            <TableRow key={r.id} className="hover:bg-transparent">
              <TableCell className="text-sm font-body text-brand-dark">
                {fmtDate(r.date)}
              </TableCell>
              <TableCell className="text-sm font-body text-brand-dark">
                {r.clockIn ?? '—'}
              </TableCell>
              <TableCell className="text-sm font-body text-brand-dark">
                {r.clockOut ?? '—'}
              </TableCell>
              <TableCell>
                <StatusPill status={r.status} label={ptLabel(r.status)} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
