// components/users/profile/PersonalViews.tsx
// Dados pessoais, profissionais e organização (apresentação). Linhas: ./logic.ts.

import type { ReactNode } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import type { StatusBadgeMap } from '@/lib/statusBadge';
import type { QueryData } from '@/hooks/useUserProfileData';
import { InfoCard, LoadingRows } from './shared';
import {
  contactRows,
  employmentRows,
  identificationRows,
  overdueClass,
  regimeRows,
  structureRows,
  subordinatesCount,
} from './logic';
import {
  ACCOUNT_STATUS_MAP,
  HR_STATUS_MAP,
  type User,
  type TeamResponse,
} from '../types';

// Estado na tabela da equipa: cor própria de cada estado, letras a branco.
const TEAM_STATUS_MAP: StatusBadgeMap<keyof typeof ACCOUNT_STATUS_MAP> = {
  ACTIVE: { label: 'Activo', cls: 'bg-success text-white' },
  INACTIVE: { label: 'Inactivo', cls: 'bg-ink-muted text-white' },
  SUSPENDED: { label: 'Suspenso', cls: 'bg-warning text-white' },
  BLOCKED: { label: 'Bloqueado', cls: 'bg-danger text-white' },
  PENDING: { label: 'Pendente', cls: 'bg-info text-white' },
};

// Estado de RH: mesmo desenho do Estado da equipa (cor própria, letras brancas).
const HR_SOLID_STATUS_MAP: StatusBadgeMap<keyof typeof HR_STATUS_MAP> = {
  ACTIVE: { label: 'Activo', cls: 'bg-success text-white' },
  ON_LEAVE: { label: 'Em licença', cls: 'bg-warning text-white' },
  TERMINATED: { label: 'Desligado', cls: 'bg-danger text-white' },
};

export function PersonalDataTab({ user }: { user: User }) {
  return (
    <div className="grid grid-cols-2 gap-5">
      <InfoCard title="Identificação" rows={identificationRows(user)} />
      <InfoCard title="Contacto" rows={contactRows(user)} />
    </div>
  );
}

export function ProfessionalDataTab({ user }: { user: User }) {
  return (
    <div className="grid grid-cols-2 gap-5">
      <InfoCard title="Vínculo" rows={employmentRows(user)} />
      <InfoCard
        title="Regime"
        rows={[
          ...regimeRows(user),
          [
            'Estado do colaborador',
            <StatusBadge
              key="hr"
              value={user.hrStatus}
              map={HR_SOLID_STATUS_MAP}
              variant="pill"
            />,
          ],
        ]}
      />
    </div>
  );
}

export function TeamView({
  data,
  isLoading: loading,
}: QueryData<TeamResponse>) {
  if (loading) return <LoadingRows />;
  if (!data || data.team.length === 0) return null;

  return (
    <Card className="overflow-hidden">
      <div className="bg-brand-dark px-4 py-3 text-xs font-medium uppercase tracking-wide text-white">
        Equipa directa
      </div>
      <Table>
        <TableHead className="bg-brand-dark [&_th]:text-white">
          <TableRow className="hover:bg-transparent">
            <TableHeaderCell>Colaborador</TableHeaderCell>
            <TableHeaderCell>Concluídos</TableHeaderCell>
            <TableHeaderCell>Em curso</TableHeaderCell>
            <TableHeaderCell>Atrasos</TableHeaderCell>
            <TableHeaderCell>Estado</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {data.team.map((member) => (
            <TableRow key={member.id} className="hover:bg-transparent">
              <TableCell>
                <div className="flex items-center gap-3">
                  <Avatar
                    name={member.fullName}
                    url={member.avatarUrl ?? undefined}
                    size="sm"
                  />
                  <div>
                    <div className="text-sm font-medium text-ink">
                      {member.fullName}
                    </div>
                    <div className="text-xs text-ink-faint">
                      {member.position?.name ?? '—'}
                    </div>
                  </div>
                </div>
              </TableCell>
              <TableCell className="font-body text-sm text-success">
                {member.learningStats.completed}
              </TableCell>
              <TableCell className="font-body text-sm text-info">
                {member.learningStats.inProgress}
              </TableCell>
              <TableCell
                className={`font-body text-sm ${overdueClass(member.learningStats.overdue)}`}
              >
                {member.learningStats.overdue}
              </TableCell>
              <TableCell>
                <StatusBadge
                  value={member.accountStatus}
                  map={TEAM_STATUS_MAP}
                  variant="pill"
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

export function OrganizationView({
  user,
  team,
}: {
  user: User;
  /** Equipa directa, injectada pelo container (tem o seu próprio hook). */
  team: ReactNode;
}) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-5">
        <InfoCard title="Estrutura" rows={structureRows(user)} />
        <InfoCard
          title="Hierarquia"
          rows={[
            [
              'Gestor directo',
              user.manager ? (
                <span key="mgr" className="inline-flex items-center gap-2">
                  <Avatar
                    name={user.manager.fullName}
                    url={user.manager.avatarUrl ?? undefined}
                    size="sm"
                  />
                  {user.manager.fullName}
                </span>
              ) : null,
            ],
            ['Subordinados directos', subordinatesCount(user)],
          ]}
        />
      </div>
      {team}
    </div>
  );
}
