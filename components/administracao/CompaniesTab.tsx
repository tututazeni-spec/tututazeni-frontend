// components/administracao/CompaniesTab.tsx
// 20.1 Gestão de empresas. Super Admin: lista e gere todas (criar, suspender, encerrar);
// admin da empresa: edita só a sua. Não se elimina empresa.
'use client';

import { useMemo, useState } from 'react';
import { Building2, Pencil, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import {
  useCompanies,
  useCreateCompany,
  useSetCompanyStatus,
  useUpdateCompany,
} from '@/hooks/useAdministration';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { ACCOUNT_STATUS_LABEL, ADM_MANAGE_ROLES } from './constants';
import { errMsg, FormGrid, FormModal, SectionTitle } from './shared';
import type { AccountStatus, Company, CompanyPatch } from './types';

import { t } from './i18n';
import { StepPanel, useStepper } from '@/components/ui/Stepper';
const STATUS_INTENT: Record<AccountStatus, 'success' | 'warning' | 'danger'> = {
  ACTIVE: 'success',
  SUSPENDED: 'warning',
  CLOSED: 'danger',
};

const CURRENCY = /^[A-Z]{3}$/;

function EditCompanyModal({
  company,
  superAdmin,
  onClose,
}: {
  company: Company;
  superAdmin: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  const update = useUpdateCompany();
  const [f, setF] = useState<
    Required<Pick<CompanyPatch, 'tenantName'>> & CompanyPatch
  >({
    tenantName: company.tenantName,
    nif: company.nif ?? '',
    sector: company.sector ?? '',
    country: company.country ?? '',
    address: company.address ?? '',
    phone: company.phone ?? '',
    contactEmail: company.contactEmail ?? '',
    website: company.website ?? '',
    defaultTimezone: company.defaultTimezone,
    defaultCurrency: company.defaultCurrency,
    defaultLanguage: company.defaultLanguage,
    parentTenantId: company.parentTenantId ?? '',
  });
  const [error, setError] = useState('');
  const set = <K extends keyof CompanyPatch>(k: K, v: CompanyPatch[K]) =>
    setF((p) => ({ ...p, [k]: v }));

  const submit = () => {
    if (!f.tenantName.trim()) return setError(t('Indique o nome da empresa.'));
    if (f.defaultCurrency && !CURRENCY.test(f.defaultCurrency))
      return setError(t('A moeda usa 3 letras maiúsculas (por exemplo AOA).'));
    const body: CompanyPatch = Object.fromEntries(
      Object.entries(f).filter(
        ([k, v]) => v !== '' && (superAdmin || k !== 'parentTenantId'),
      ),
    );
    update.mutate(
      { id: company.id, body },
      {
        onSuccess: () => {
          toast({ title: t('Empresa atualizada'), intent: 'success' });
          onClose();
        },
        onError: (e) => setError(errMsg(e)),
      },
    );
  };

  const validateStep = (s: number): string => {
    if (s === 0 && !f.tenantName.trim()) return t('Indique o nome da empresa.');
    return '';
  };
  const stepper = useStepper(
    [t('Identificação'), t('Localização'), t('Contactos')],
    validateStep,
  );
  return (
    <FormModal
      stepper={stepper}
      title={t('Empresa — {code}', { code: company.tenantCode })}
      onClose={onClose}
      onSubmit={submit}
      pending={update.isPending}
      error={error}
      wide
    >
      <StepPanel stepper={stepper} index={0}>
        <FormGrid>
          <FormField label={t('Nome')} htmlFor="c-name">
            <Input
              id="c-name"
              value={f.tenantName}
              onChange={(e) => set('tenantName', e.target.value)}
            />
          </FormField>
          <FormField
            label={t('NIF')}
            htmlFor="c-nif"
            hint={t('8 a 20 letras ou números')}
          >
            <Input
              id="c-nif"
              value={f.nif ?? ''}
              onChange={(e) => set('nif', e.target.value)}
            />
          </FormField>
          <FormField label={t('Setor')} htmlFor="c-sector">
            <Input
              id="c-sector"
              value={f.sector ?? ''}
              onChange={(e) => set('sector', e.target.value)}
            />
          </FormField>
        </FormGrid>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormGrid>
          <FormField label={t('País da sede')} htmlFor="c-country">
            <Input
              id="c-country"
              value={f.country ?? ''}
              onChange={(e) => set('country', e.target.value)}
            />
          </FormField>
          <FormField label={t('Fuso horário')} htmlFor="c-tz">
            <Input
              id="c-tz"
              value={f.defaultTimezone ?? ''}
              onChange={(e) => set('defaultTimezone', e.target.value)}
            />
          </FormField>
          <FormField
            label={t('Moeda base')}
            htmlFor="c-cur"
            hint={t('Só muda se ainda não houver recibos emitidos')}
          >
            <Input
              id="c-cur"
              value={f.defaultCurrency ?? ''}
              onChange={(e) =>
                set('defaultCurrency', e.target.value.toUpperCase())
              }
            />
          </FormField>
          <FormField label={t('Idioma padrão')} htmlFor="c-lang">
            <NativeSelect
              id="c-lang"
              className="w-full"
              value={f.defaultLanguage ?? 'pt'}
              onChange={(e) => set('defaultLanguage', e.target.value)}
            >
              <option value="pt">{t('Português')}</option>
              <option value="en">{t('English')}</option>
              <option value="fr">{t('Français')}</option>
            </NativeSelect>
          </FormField>
        </FormGrid>
      </StepPanel>
      <StepPanel stepper={stepper} index={2}>
        <FormGrid>
          <FormField label={t('E-mail de contacto')} htmlFor="c-mail">
            <Input
              id="c-mail"
              type="email"
              value={f.contactEmail ?? ''}
              onChange={(e) => set('contactEmail', e.target.value)}
            />
          </FormField>
          <FormField label={t('Telefone')} htmlFor="c-phone">
            <Input
              id="c-phone"
              value={f.phone ?? ''}
              onChange={(e) => set('phone', e.target.value)}
            />
          </FormField>
          <FormField label={t('Sítio web')} htmlFor="c-web">
            <Input
              id="c-web"
              value={f.website ?? ''}
              onChange={(e) => set('website', e.target.value)}
            />
          </FormField>
        </FormGrid>
        <FormField label={t('Morada')} htmlFor="c-addr">
          <Textarea
            id="c-addr"
            rows={2}
            value={f.address ?? ''}
            onChange={(e) => set('address', e.target.value)}
          />
        </FormField>
        {superAdmin && (
          <FormField
            label={t('Identificador da empresa-mãe')}
            htmlFor="c-parent"
            hint={t('Para grupos de empresas; vazio = independente')}
          >
            <Input
              id="c-parent"
              value={f.parentTenantId ?? ''}
              onChange={(e) => set('parentTenantId', e.target.value)}
            />
          </FormField>
        )}
      </StepPanel>
    </FormModal>
  );
}

function CreateCompanyModal({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const create = useCreateCompany();
  const [f, setF] = useState({
    tenantCode: '',
    tenantName: '',
    nif: '',
    sector: '',
    country: '',
    contactEmail: '',
  });
  const [error, setError] = useState('');
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));
  const submit = () => {
    if (!/^[A-Z0-9_]{3,40}$/.test(f.tenantCode))
      return setError(t('O código usa só maiúsculas, números e _ (3 a 40).'));
    if (!f.tenantName.trim()) return setError(t('Indique o nome da empresa.'));
    const body = Object.fromEntries(
      Object.entries(f).filter(([, v]) => v !== ''),
    ) as typeof f;
    create.mutate(body, {
      onSuccess: () => {
        toast({ title: t('Empresa criada'), intent: 'success' });
        onClose();
      },
      onError: (e) => setError(errMsg(e)),
    });
  };
  const validateStep = (s: number): string => {
    if (s === 0 && !/^[A-Z0-9_]{3,40}$/.test(f.tenantCode)) {
      return t('O código usa só maiúsculas, números e _ (3 a 40).');
    }
    if (s === 0 && !f.tenantName.trim()) return t('Indique o nome da empresa.');
    return '';
  };
  const stepper = useStepper(
    [t('Identificação'), t('Contactos')],
    validateStep,
  );
  return (
    <FormModal
      stepper={stepper}
      title={t('Nova empresa')}
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending}
      error={error}
    >
      <StepPanel stepper={stepper} index={0}>
        <FormGrid>
          <FormField
            label={t('Código')}
            htmlFor="n-code"
            hint={t('Ex.: EMPRESA_XYZ')}
          >
            <Input
              id="n-code"
              value={f.tenantCode}
              onChange={(e) => set('tenantCode', e.target.value.toUpperCase())}
            />
          </FormField>
          <FormField label={t('Nome')} htmlFor="n-name">
            <Input
              id="n-name"
              value={f.tenantName}
              onChange={(e) => set('tenantName', e.target.value)}
            />
          </FormField>
          <FormField label={t('NIF')} htmlFor="n-nif">
            <Input
              id="n-nif"
              value={f.nif}
              onChange={(e) => set('nif', e.target.value)}
            />
          </FormField>
          <FormField label={t('Setor')} htmlFor="n-sec">
            <Input
              id="n-sec"
              value={f.sector}
              onChange={(e) => set('sector', e.target.value)}
            />
          </FormField>
        </FormGrid>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormGrid>
          <FormField label={t('País da sede')} htmlFor="n-cty">
            <Input
              id="n-cty"
              value={f.country}
              onChange={(e) => set('country', e.target.value)}
            />
          </FormField>
          <FormField label={t('E-mail de contacto')} htmlFor="n-mail">
            <Input
              id="n-mail"
              type="email"
              value={f.contactEmail}
              onChange={(e) => set('contactEmail', e.target.value)}
            />
          </FormField>
        </FormGrid>
      </StepPanel>
    </FormModal>
  );
}

function StatusModal({
  company,
  onClose,
}: {
  company: Company;
  onClose: () => void;
}) {
  const toast = useToast();
  const setStatus = useSetCompanyStatus();
  const [status, setS] = useState<AccountStatus>(
    company.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
  );
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    if (!reason.trim()) return setError(t('Indique o motivo.'));
    setStatus.mutate(
      { id: company.id, status, reason },
      {
        onSuccess: () => {
          toast({ title: t('Estado atualizado'), intent: 'success' });
          onClose();
        },
        onError: (e) => setError(errMsg(e)),
      },
    );
  };
  return (
    <FormModal
      title={t('Estado da conta — {name}', { name: company.tenantName })}
      description={t('Não se elimina uma empresa: só se suspende ou encerra.')}
      onClose={onClose}
      onSubmit={submit}
      pending={setStatus.isPending}
      error={error}
    >
      <FormField label={t('Novo estado')} htmlFor="s-st">
        <NativeSelect
          id="s-st"
          className="w-full"
          value={status}
          onChange={(e) => setS(e.target.value as AccountStatus)}
        >
          {(['ACTIVE', 'SUSPENDED', 'CLOSED'] as const)
            .filter((s) => s !== company.accountStatus)
            .map((s) => (
              <option key={s} value={s}>
                {ACCOUNT_STATUS_LABEL[s]}
              </option>
            ))}
        </NativeSelect>
      </FormField>
      <FormField label={t('Motivo')} htmlFor="s-why">
        <Textarea
          id="s-why"
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

export function CompaniesTab() {
  const canManage = useHasRole(ADM_MANAGE_ROLES);
  const me = useCurrentUser();
  const superAdmin = !!me.data?.isSuperAdmin;
  const [search, setSearch] = useState('');
  const q = useCompanies(search || undefined);
  const [edit, setEdit] = useState<Company | null>(null);
  const [status, setStatus] = useState<Company | null>(null);
  const [creating, setCreating] = useState(false);
  const rows = useMemo(() => q.data?.data ?? [], [q.data]);

  return (
    <div className="space-y-4">
      <SectionTitle
        title={t('Empresas')}
        hint={
          superAdmin ? t('Todas as empresas da plataforma') : t('A sua empresa')
        }
        action={
          superAdmin ? (
            <Button onClick={() => setCreating(true)}>
              <Plus size={16} aria-hidden /> {t('Nova empresa')}
            </Button>
          ) : undefined
        }
      />
      {superAdmin && (
        <Input
          placeholder={t('Pesquisar por nome, código ou NIF')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
      )}
      <QueryBoundary query={q}>
        {() =>
          rows.length === 0 ? (
            <EmptyState
              icon={Building2}
              title={t('Nenhuma empresa encontrada')}
            />
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>{t('Empresa')}</TableHeaderCell>
                  <TableHeaderCell>{t('NIF')}</TableHeaderCell>
                  <TableHeaderCell>{t('Plano')}</TableHeaderCell>
                  <TableHeaderCell>{t('Utilizadores')}</TableHeaderCell>
                  <TableHeaderCell>{t('Estado')}</TableHeaderCell>
                  <TableHeaderCell>{t('Ações')}</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <div className="font-semibold text-ink">
                        {c.tenantName}
                      </div>
                      <div className="text-xs text-ink-muted">
                        {c.tenantCode}
                        {c.isOwn ? ` · ${t('a sua empresa')}` : ''}
                      </div>
                    </TableCell>
                    <TableCell>{c.nif ?? '—'}</TableCell>
                    <TableCell>{c.plan}</TableCell>
                    <TableCell>
                      {c.userCount ?? '—'} / {c.maxUsers}
                    </TableCell>
                    <TableCell>
                      <Badge intent={STATUS_INTENT[c.accountStatus]}>
                        {ACCOUNT_STATUS_LABEL[c.accountStatus]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {canManage && (c.isOwn || superAdmin) && (
                          <Button
                            intent="secondary"
                            size="sm"
                            onClick={() => setEdit(c)}
                          >
                            <Pencil size={14} aria-hidden /> {t('Editar')}
                          </Button>
                        )}
                        {superAdmin &&
                          !c.isOwn &&
                          c.accountStatus !== 'CLOSED' && (
                            <Button
                              intent="ghost"
                              size="sm"
                              onClick={() => setStatus(c)}
                            >
                              {t('Estado')}
                            </Button>
                          )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )
        }
      </QueryBoundary>
      {edit && (
        <EditCompanyModal
          company={edit}
          superAdmin={superAdmin}
          onClose={() => setEdit(null)}
        />
      )}
      {status && (
        <StatusModal company={status} onClose={() => setStatus(null)} />
      )}
      {creating && <CreateCompanyModal onClose={() => setCreating(false)} />}
    </div>
  );
}
