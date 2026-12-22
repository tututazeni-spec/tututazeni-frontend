// components/health-safety/SettingsTab.tsx
// Configuração do módulo: todas as regras legais (periodicidades, prazos, escalas, metas e entidades a
// notificar) ficam aqui, por tenant, para validação com a legislação angolana em vigor — nunca no código.
'use client';

import { useState } from 'react';
import {
  FormModal,
  optNum,
  optStr,
  SectionTitle,
} from '@/components/compliance/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  useAddHsStaff,
  useCreateHsEntity,
  useCreateHsProvider,
  useHsEntities,
  useHsProviders,
  useHsSettings,
  useHsStaff,
  useRemoveHsStaff,
  useUpdateHsSettings,
} from '@/hooks/useHealthSafety';
import { useApiQuery } from '@/hooks/useApiQuery';
import { STALE_TIME } from '@/lib/queryClient';
import { queryKeys } from '@/lib/queryKeys';
import { useToast } from '@/providers/ToastProvider';
import { INCIDENT_KIND, INDICATOR_LABEL, STAFF_ROLE } from './constants';
import {
  errMsg,
  ListCard,
  PrivacyNote,
  RowItem,
  UserField,
  type DirectoryUser,
} from './HsParts';
import type { HsIncidentKind, HsSettings, HsStaffRole } from './types';

const TARGET_KEYS = Object.keys(INDICATOR_LABEL);

function RulesForm({ s }: { s: HsSettings }) {
  const notify = useToast();
  const update = useUpdateHsSettings();
  const [alerts, setAlerts] = useState(s.expiryAlertDays.join(', '));
  const [scale, setScale] = useState(String(s.riskScaleSize));
  const [medium, setMedium] = useState(s.riskMediumFrom?.toString() ?? '');
  const [high, setHigh] = useState(s.riskHighFrom?.toString() ?? '');
  const [critical, setCritical] = useState(
    s.riskCriticalFrom?.toString() ?? '',
  );
  const [hours, setHours] = useState(
    s.estimatedHoursPerWorkerMonth?.toString() ?? '',
  );
  const [minGroup, setMinGroup] = useState(String(s.wellbeingMinGroupSize));
  const [block, setBlock] = useState(s.blockUntrainedAssignment);
  const [approvalProcess, setApprovalProcess] = useState(
    s.policyApprovalProcessId?.toString() ?? '',
  );
  const templates = useApiQuery<{
    data: { id: number; title: string; code: string }[];
  }>(
    queryKeys.processes.library({ status: 'ACTIVE', limit: 100, picker: true }),
    '/processes',
    {
      params: { status: 'ACTIVE', limit: 100 },
      staleTime: STALE_TIME.SEMI_STATIC,
    },
  );
  const [consent, setConsent] = useState(s.requireHealthConsent);
  const [targets, setTargets] = useState<Record<string, string>>(
    Object.fromEntries(
      TARGET_KEYS.map((k) => [k, s.kpiTargets?.[k]?.toString() ?? '']),
    ),
  );
  const [error, setError] = useState('');

  const save = () => {
    setError('');
    const days = alerts
      .split(',')
      .map((x) => Number(x.trim()))
      .filter((n) => Number.isInteger(n) && n > 0);
    if (days.length === 0)
      return setError(
        'Indique pelo menos um prazo de alerta (ex.: 30, 15, 7).',
      );
    const kpiTargets = Object.fromEntries(
      Object.entries(targets)
        .filter(([, v]) => v.trim() !== '' && Number.isFinite(Number(v)))
        .map(([k, v]) => [k, Number(v)]),
    );
    update.mutate(
      {
        expiryAlertDays: days,
        riskScaleSize: optNum(scale),
        riskMediumFrom: optNum(medium),
        riskHighFrom: optNum(high),
        riskCriticalFrom: optNum(critical),
        estimatedHoursPerWorkerMonth: optNum(hours),
        wellbeingMinGroupSize: optNum(minGroup),
        blockUntrainedAssignment: block,
        policyApprovalProcessId: approvalProcess
          ? Number(approvalProcess)
          : null,
        requireHealthConsent: consent,
        kpiTargets,
      },
      {
        onSuccess: () =>
          notify({ title: 'Configuração guardada', intent: 'success' }),
        onError: (e) => setError(errMsg(e, 'Não foi possível guardar.')),
      },
    );
  };

  return (
    <Card>
      <CardBody className="space-y-4">
        <SectionTitle
          title="Regras do módulo"
          hint="Valida estes valores com a legislação em vigor antes de os usar."
        />
        {error && (
          <p
            role="alert"
            className="rounded-card bg-danger-subtle p-3 text-sm text-danger-ink"
          >
            {error}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            label="Alertas de validade (dias)"
            htmlFor="cfg-alerts"
            hint="Separados por vírgula: 30, 15, 7"
          >
            <Input
              id="cfg-alerts"
              value={alerts}
              onChange={(e) => setAlerts(e.target.value)}
            />
          </FormField>
          <FormField label="Escala da matriz de risco" htmlFor="cfg-scale">
            <NativeSelect
              id="cfg-scale"
              className="w-full"
              value={scale}
              onChange={(e) => setScale(e.target.value)}
            >
              {[3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  {n} × {n}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            label="Horas/colaborador/mês (estimativa)"
            htmlFor="cfg-hours"
            hint="Usada se a Assiduidade não tiver dados."
          >
            <Input
              id="cfg-hours"
              type="number"
              min={1}
              value={hours}
              onChange={(e) => setHours(e.target.value)}
            />
          </FormField>
          <FormField
            label="Risco médio a partir de"
            htmlFor="cfg-med"
            hint="Pontuação (prob × sev). Vazio: proporcional à escala."
          >
            <Input
              id="cfg-med"
              type="number"
              value={medium}
              onChange={(e) => setMedium(e.target.value)}
            />
          </FormField>
          <FormField label="Risco alto a partir de" htmlFor="cfg-high">
            <Input
              id="cfg-high"
              type="number"
              value={high}
              onChange={(e) => setHigh(e.target.value)}
            />
          </FormField>
          <FormField label="Risco crítico a partir de" htmlFor="cfg-crit">
            <Input
              id="cfg-crit"
              type="number"
              value={critical}
              onChange={(e) => setCritical(e.target.value)}
            />
          </FormField>
          <FormField label="Mínimo de respostas (anonimato)" htmlFor="cfg-min">
            <Input
              id="cfg-min"
              type="number"
              min={3}
              value={minGroup}
              onChange={(e) => setMinGroup(e.target.value)}
            />
          </FormField>
        </div>
        <FormField
          label="Aprovação de políticas"
          htmlFor="cfg-approval"
          hint="Se escolher um modelo, as políticas só se publicam depois de concluído esse processo."
        >
          <NativeSelect
            id="cfg-approval"
            className="w-full"
            value={approvalProcess}
            onChange={(e) => setApprovalProcess(e.target.value)}
          >
            <option value="">Aprovação direta por Admin/RH</option>
            {(templates.data?.data ?? []).map((t) => (
              <option key={t.id} value={t.id}>
                {t.title} ({t.code})
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <label className="flex items-center gap-2 font-body text-sm text-ink">
          <Checkbox
            checked={block}
            onChange={(e) => setBlock(e.target.checked)}
          />
          Bloquear (em vez de só alertar) postos de risco a quem não tem a
          formação válida
        </label>
        <label className="flex items-center gap-2 font-body text-sm text-ink">
          <Checkbox
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          Exigir consentimento (finalidade «HEALTH_DATA») antes de registar
          dados clínicos
        </label>
        <div>
          <p className="mb-2 font-body text-xs font-semibold text-ink">
            Metas dos indicadores (semáforo)
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {TARGET_KEYS.map((k) => (
              <FormField key={k} label={INDICATOR_LABEL[k]} htmlFor={`tg-${k}`}>
                <Input
                  id={`tg-${k}`}
                  type="number"
                  step="any"
                  value={targets[k]}
                  onChange={(e) =>
                    setTargets({ ...targets, [k]: e.target.value })
                  }
                />
              </FormField>
            ))}
          </div>
        </div>
        <div className="flex justify-end">
          <Button type="button" loading={update.isPending} onClick={save}>
            Guardar configuração
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

function StaffForm({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const add = useAddHsStaff();
  const [user, setUser] = useState<DirectoryUser | null>(null);
  const [role, setRole] = useState<HsStaffRole>('SAFETY_TECHNICIAN');
  const [error, setError] = useState('');
  return (
    <FormModal
      title="Atribuir função de SST"
      description="O médico do trabalho é o único perfil com acesso aos dados clínicos."
      onClose={onClose}
      pending={add.isPending}
      error={error}
      onSubmit={() => {
        if (!user) return setError('Escolha o colaborador.');
        add.mutate(
          { userId: user.id, role },
          {
            onSuccess: () => {
              notify({ title: 'Função atribuída', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível atribuir.')),
          },
        );
      }}
    >
      <UserField
        label="Colaborador"
        htmlFor="st-user"
        value={user}
        onChange={setUser}
      />
      <FormField label="Função" htmlFor="st-role">
        <NativeSelect
          id="st-role"
          className="w-full"
          value={role}
          onChange={(e) => setRole(e.target.value as HsStaffRole)}
        >
          {Object.entries(STAFF_ROLE).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </NativeSelect>
      </FormField>
    </FormModal>
  );
}

function ProviderForm({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const create = useCreateHsProvider();
  const [name, setName] = useState('');
  const [kind, setKind] = useState('Clínica');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  return (
    <FormModal
      title="Novo prestador de saúde ocupacional"
      onClose={onClose}
      pending={create.isPending}
      error={error}
      onSubmit={() => {
        if (!name.trim()) return setError('Indique o nome.');
        create.mutate(
          {
            name: name.trim(),
            kind: kind.trim() || 'Clínica',
            phone: optStr(phone),
          },
          {
            onSuccess: () => {
              notify({ title: 'Prestador criado', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível criar.')),
          },
        );
      }}
    >
      <FormField label="Nome" htmlFor="pv-name">
        <Input
          id="pv-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Tipo" htmlFor="pv-kind">
          <Input
            id="pv-kind"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          />
        </FormField>
        <FormField label="Telefone" htmlFor="pv-phone">
          <Input
            id="pv-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </FormField>
      </div>
    </FormModal>
  );
}

function EntityForm({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const create = useCreateHsEntity();
  const [name, setName] = useState('');
  const [kind, setKind] = useState('Seguro');
  const [hours, setHours] = useState('');
  const [kinds, setKinds] = useState<HsIncidentKind[]>(['LOST_TIME_ACCIDENT']);
  const [error, setError] = useState('');
  const toggle = (k: HsIncidentKind) =>
    setKinds((cur) =>
      cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k],
    );
  return (
    <FormModal
      title="Nova entidade a notificar"
      description="O prazo legal de comunicação é configurável; deixe vazio até o validar."
      onClose={onClose}
      pending={create.isPending}
      error={error}
      onSubmit={() => {
        if (!name.trim()) return setError('Indique o nome.');
        create.mutate(
          {
            name: name.trim(),
            kind: kind.trim() || 'Entidade',
            deadlineHours: optNum(hours),
            incidentKinds: kinds,
          },
          {
            onSuccess: () => {
              notify({ title: 'Entidade criada', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível criar.')),
          },
        );
      }}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField label="Nome" htmlFor="en-name">
          <Input
            id="en-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </FormField>
        <FormField label="Tipo" htmlFor="en-kind">
          <Input
            id="en-kind"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          />
        </FormField>
        <FormField label="Prazo (horas)" htmlFor="en-hours">
          <Input
            id="en-hours"
            type="number"
            min={1}
            value={hours}
            onChange={(e) => setHours(e.target.value)}
          />
        </FormField>
      </div>
      <fieldset className="space-y-1">
        <legend className="font-body text-xs font-semibold text-ink">
          Comunicar nestes tipos de ocorrência
        </legend>
        {Object.entries(INCIDENT_KIND).map(([v, l]) => (
          <label
            key={v}
            className="flex items-center gap-2 font-body text-sm text-ink"
          >
            <Checkbox
              checked={kinds.includes(v as HsIncidentKind)}
              onChange={() => toggle(v as HsIncidentKind)}
            />
            {l}
          </label>
        ))}
      </fieldset>
    </FormModal>
  );
}

export function SettingsTab() {
  const settings = useHsSettings();
  const staff = useHsStaff();
  const providers = useHsProviders();
  const entities = useHsEntities();
  const remove = useRemoveHsStaff();
  const [dlg, setDlg] = useState<'staff' | 'provider' | 'entity' | null>(null);

  return (
    <div className="space-y-6">
      <PrivacyNote>
        Periodicidades, prazos, escalas, metas e entidades a notificar ficam
        aqui, por empresa. Nada disto está fixo no código.
      </PrivacyNote>
      <QueryBoundary query={settings}>
        {(s) => <RulesForm s={s} />}
      </QueryBoundary>

      <section className="space-y-2">
        <SectionTitle
          title="Equipa de SST"
          hint="Médico, técnicos e comissão. As funções do sistema não mudam."
          action={
            <Button size="sm" type="button" onClick={() => setDlg('staff')}>
              Atribuir função
            </Button>
          }
        />
        <QueryBoundary query={staff}>
          {(rows) => (
            <ListCard>
              {rows
                .filter((r) => r.isActive)
                .map((r) => (
                  <RowItem
                    key={r.id}
                    title={r.userName}
                    subtitle={STAFF_ROLE[r.role]}
                    right={
                      <Button
                        size="sm"
                        intent="ghostDanger"
                        type="button"
                        onClick={() => remove.mutate(r.id)}
                      >
                        Remover
                      </Button>
                    }
                  />
                ))}
            </ListCard>
          )}
        </QueryBoundary>
      </section>

      <section className="space-y-2">
        <SectionTitle
          title="Prestadores de saúde ocupacional"
          action={
            <Button
              size="sm"
              intent="secondary"
              type="button"
              onClick={() => setDlg('provider')}
            >
              Novo prestador
            </Button>
          }
        />
        <QueryBoundary query={providers}>
          {(rows) => (
            <ListCard>
              {rows.map((r) => (
                <RowItem
                  key={r.id}
                  title={r.name}
                  subtitle={`${r.kind}${r.phone ? ` · ${r.phone}` : ''}`}
                  right={
                    <Badge intent={r.isActive ? 'success' : 'neutral'}>
                      {r.isActive ? 'Ativo' : 'Inativo'}
                    </Badge>
                  }
                />
              ))}
            </ListCard>
          )}
        </QueryBoundary>
      </section>

      <section className="space-y-2">
        <SectionTitle
          title="Entidades a notificar (seguro, INSS, autoridades)"
          action={
            <Button
              size="sm"
              intent="secondary"
              type="button"
              onClick={() => setDlg('entity')}
            >
              Nova entidade
            </Button>
          }
        />
        <QueryBoundary query={entities}>
          {(rows) => (
            <ListCard>
              {rows.map((r) => (
                <RowItem
                  key={r.id}
                  title={r.name}
                  subtitle={`${r.kind} · ${r.deadlineHours ? `${r.deadlineHours} h` : 'prazo por configurar'}`}
                  right={
                    <Badge intent={r.isActive ? 'success' : 'neutral'}>
                      {r.incidentKinds.length} tipo(s)
                    </Badge>
                  }
                />
              ))}
            </ListCard>
          )}
        </QueryBoundary>
      </section>
      {dlg === 'staff' && <StaffForm onClose={() => setDlg(null)} />}
      {dlg === 'provider' && <ProviderForm onClose={() => setDlg(null)} />}
      {dlg === 'entity' && <EntityForm onClose={() => setDlg(null)} />}
    </div>
  );
}
