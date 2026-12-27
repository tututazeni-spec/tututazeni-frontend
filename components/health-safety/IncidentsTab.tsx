// components/health-safety/IncidentsTab.tsx
// Aba 10.4 — Acidentes de trabalho: qualquer colaborador reporta (acidente, quase-acidente, perigo);
// a gestão acompanha em lista e kanban. A comissão de SST vê dados anonimizados (backend).
'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  BedDouble,
  CalendarX2,
  Eye,
  ListChecks,
} from 'lucide-react';
import { FormModal, StatusPill, optStr } from '@/components/compliance/shared';
import { AlertCard } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { KpiCard } from '@/components/ui/KpiCard';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  useCreateIncident,
  useHsProfile,
  useIncidentBoard,
  useIncidentKpis,
  useIncidents,
  usePendingNotifications,
} from '@/hooks/useHealthSafety';
import { formatDate, formatDateTime } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import {
  INCIDENT_FLOW,
  INCIDENT_KIND,
  INCIDENT_STATUS,
  RISK_LEVEL,
  localToIso,
} from './constants';
import { FileAttach, type AttachedFile } from './FileAttach';
import { IncidentDetailModal } from './IncidentDetailModal';
import {
  errMsg,
  KpiGrid,
  ListCard,
  PagerFor,
  PrivacyNote,
  RowItem,
  SubTabs,
  UserField,
  type DirectoryUser,
} from './HsParts';
import { PayrollExportForm } from './PayrollExportForm';
import type { HsIncidentKind, HsRiskLevel, IncidentSummary } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

type View = 'LIST' | 'BOARD' | 'MINE';

const REPORT_FORM_STEPS = [
  'Ocorrência',
  'Descrição',
  'Sinistrado e anexos',
] as const;

function ReportForm({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const create = useCreateIncident();
  const [kind, setKind] = useState<HsIncidentKind>('NEAR_MISS');
  const [when, setWhen] = useState('');
  const [location, setLocation] = useState('');
  const [severity, setSeverity] = useState<HsRiskLevel>('LOW');
  const [description, setDescription] = useState('');
  const [measures, setMeasures] = useState('');
  const [injured, setInjured] = useState<DirectoryUser | null>(null);
  const [photos, setPhotos] = useState<AttachedFile[]>([]);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [error, setError] = useState('');

  const locate = () => {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (p) => setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () =>
        notify({
          title: 'Não foi possível obter a localização.',
          intent: 'danger',
        }),
    );
  };

  const submit = () => {
    setError('');
    if (!when) return setError('Indique a data e hora.');
    if (description.trim().length < 10)
      return setError('Descreva o que aconteceu (mínimo 10 caracteres).');
    create.mutate(
      {
        kind,
        occurredAt: localToIso(when) as string,
        location: optStr(location),
        severity,
        description: description.trim(),
        immediateMeasures: optStr(measures),
        people: injured ? [{ role: 'INJURED', userId: injured.id }] : undefined,
        photoFileIds: photos.length ? photos.map((p) => p.id) : undefined,
        latitude: coords?.lat,
        longitude: coords?.lng,
      },
      {
        onSuccess: () => {
          notify({ title: 'Ocorrência registada', intent: 'success' });
          onClose();
        },
        onError: (e) => setError(errMsg(e, 'Não foi possível registar.')),
      },
    );
  };

  const validateStep = (s: number): string => {
    if (s === 0 && !when) return 'Indique a data e hora.';
    if (s === 1 && description.trim().length < 10) {
      return 'Descreva o que aconteceu (mínimo 10 caracteres).';
    }
    return '';
  };
  const stepper = useStepper(REPORT_FORM_STEPS, validateStep);
  return (
    <FormModal
      stepper={stepper}
      title="Reportar ocorrência"
      description="Registe só os factos. Qualquer pessoa pode reportar; a equipa de SST trata do seguimento."
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending}
      error={error}
      submitLabel="Reportar"
      wide
    >
      <StepPanel stepper={stepper} index={0}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Tipo" htmlFor="inc-kind">
            <NativeSelect
              id="inc-kind"
              className="w-full"
              value={kind}
              onChange={(e) => setKind(e.target.value as HsIncidentKind)}
            >
              {Object.entries(INCIDENT_KIND).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Gravidade" htmlFor="inc-sev">
            <NativeSelect
              id="inc-sev"
              className="w-full"
              value={severity}
              onChange={(e) => setSeverity(e.target.value as HsRiskLevel)}
            >
              {Object.entries(RISK_LEVEL).map(([v, b]) => (
                <option key={v} value={v}>
                  {b.label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Data e hora" htmlFor="inc-when">
            <Input
              id="inc-when"
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
            />
          </FormField>
          <FormField label="Local" htmlFor="inc-loc">
            <Input
              id="inc-loc"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField label="O que aconteceu" htmlFor="inc-desc">
          <Textarea
            id="inc-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </FormField>
        <FormField label="Medidas imediatas" htmlFor="inc-meas">
          <Textarea
            id="inc-meas"
            rows={2}
            value={measures}
            onChange={(e) => setMeasures(e.target.value)}
          />
        </FormField>
      </StepPanel>
      <StepPanel stepper={stepper} index={2}>
        <UserField
          label="Colaborador sinistrado (se aplicável)"
          htmlFor="inc-injured"
          value={injured}
          onChange={setInjured}
        />
        <FileAttach
          label="Fotografias (até 5)"
          purpose="HS_EVIDENCE"
          value={photos}
          onChange={setPhotos}
          max={5}
          camera
        />
        <div className="flex items-center gap-3">
          <Button intent="secondary" size="sm" type="button" onClick={locate}>
            Usar a minha localização
          </Button>
          {coords && (
            <span className="font-body text-xs text-ink-muted">
              {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
            </span>
          )}
        </div>
      </StepPanel>
    </FormModal>
  );
}

function IncidentRow({
  i,
  onOpen,
}: {
  i: IncidentSummary;
  onOpen: (id: string) => void;
}) {
  return (
    <RowItem
      onClick={() => onOpen(i.id)}
      title={`SST-${String(i.seq).padStart(5, '0')} · ${INCIDENT_KIND[i.kind]}`}
      subtitle={`${formatDateTime(i.occurredAt)}${i.location ? ` · ${i.location}` : ''}`}
      right={
        <>
          <StatusPill map={RISK_LEVEL} value={i.severity} />
          <StatusPill map={INCIDENT_STATUS} value={i.status} />
        </>
      }
    />
  );
}

export function IncidentsTab() {
  const profile = useHsProfile();
  const p = profile.data;
  const canManage = Boolean(p && (p.isAdmin || p.isTechnician));
  const [view, setView] = useState<View>('LIST');
  const [page, setPage] = useState(1);
  const [reporting, setReporting] = useState(false);
  const [payroll, setPayroll] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const kpis = useIncidentKpis();
  const list = useIncidents({
    mine: view === 'MINE' ? 'true' : undefined,
    page,
  });
  const board = useIncidentBoard(view === 'BOARD');
  const pending = usePendingNotifications(canManage);
  const late = (pending.data ?? []).filter(
    (n) => n.overdue || (n.hoursLeft ?? 99) <= 24,
  );

  const views: { value: View; label: string }[] = [
    { value: 'LIST', label: 'Lista' },
    ...(canManage || p?.isReader || p?.isCommittee
      ? [{ value: 'BOARD' as View, label: 'Kanban' }]
      : []),
    { value: 'MINE', label: 'As minhas' },
  ];

  return (
    <div className="space-y-5">
      {canManage && late.length > 0 && (
        <AlertCard
          variant="danger"
          title="Comunicações com prazo a expirar"
          message={`${late.length} ${late.length === 1 ? 'comunicação a entidades está' : 'comunicações a entidades estão'} em atraso ou a menos de 24 horas do prazo. Abra a ocorrência para as registar.`}
        />
      )}
      {p?.isCommittee && !p.isAdmin && (
        <PrivacyNote>
          Como membro da comissão de SST vê as ocorrências anonimizadas.
        </PrivacyNote>
      )}
      <QueryBoundary
        query={kpis}
        errorTitle="Não foi possível carregar os indicadores"
      >
        {(k) => (
          <KpiGrid>
            <KpiCard
              icon={AlertTriangle}
              label="Ocorrências no mês"
              value={k.month}
            />
            <KpiCard
              icon={BedDouble}
              label="Com baixa"
              value={k.withLeave}
              intent="danger"
            />
            <KpiCard
              icon={CalendarX2}
              label="Dias perdidos"
              value={k.lostDays}
              intent="warning"
            />
            <KpiCard
              icon={Eye}
              label="Quase-acidentes reportados"
              value={k.nearMisses}
              intent="success"
            />
          </KpiGrid>
        )}
      </QueryBoundary>
      {canManage && (
        <QueryBoundary query={kpis}>
          {(k) =>
            k.actionsOverdue > 0 ? (
              <AlertCard
                variant="warning"
                title="Ações corretivas em atraso"
                message={`${k.actionsOverdue} ${k.actionsOverdue === 1 ? 'ação passou' : 'ações passaram'} o prazo. Reveja os responsáveis nas ocorrências.`}
                compact
              />
            ) : (
              <></>
            )
          }
        </QueryBoundary>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SubTabs
          label="Vista"
          options={views}
          value={view}
          onChange={(v) => {
            setView(v);
            setPage(1);
          }}
        />
        <div className="flex gap-2">
          {p?.isAdmin && (
            <Button
              type="button"
              size="sm"
              intent="secondary"
              onClick={() => setPayroll(true)}
            >
              Exportar para Payroll
            </Button>
          )}
          <Button type="button" size="sm" onClick={() => setReporting(true)}>
            Reportar ocorrência
          </Button>
        </div>
      </div>

      {view === 'BOARD' ? (
        <QueryBoundary query={board}>
          {(cols) => (
            <div className="grid gap-3 lg:grid-cols-5">
              {INCIDENT_FLOW.map((s) => {
                const col = cols.find((c) => c.status === s);
                return (
                  <Card key={s}>
                    <CardBody className="space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="font-body text-xs font-semibold text-ink">
                          {INCIDENT_STATUS[s].label}
                        </p>
                        <Badge>{col?.total ?? 0}</Badge>
                      </div>
                      {(col?.items ?? []).map((i) => (
                        <Button
                          key={i.id}
                          intent="ghost"
                          type="button"
                          onClick={() => setOpenId(i.id)}
                          className="h-auto w-full justify-start rounded-control border border-border bg-surface-sunken p-2 text-left font-body text-xs text-ink hover:border-brand"
                        >
                          <span className="font-semibold">
                            SST-{String(i.seq).padStart(5, '0')}
                          </span>
                          <br />
                          {INCIDENT_KIND[i.kind]} · {formatDate(i.occurredAt)}
                        </Button>
                      ))}
                    </CardBody>
                  </Card>
                );
              })}
            </div>
          )}
        </QueryBoundary>
      ) : (
        <QueryBoundary
          query={list}
          errorTitle="Não foi possível carregar as ocorrências"
        >
          {(res) =>
            res.data.length === 0 ? (
              <EmptyState
                icon={ListChecks}
                title="Sem ocorrências"
                description="Quando alguém reportar uma ocorrência, aparece aqui."
              />
            ) : (
              <>
                <ListCard>
                  {res.data.map((i) => (
                    <IncidentRow key={i.id} i={i} onOpen={setOpenId} />
                  ))}
                </ListCard>
                <PagerFor data={res} onPage={setPage} />
              </>
            )
          }
        </QueryBoundary>
      )}
      {reporting && <ReportForm onClose={() => setReporting(false)} />}
      {payroll && <PayrollExportForm onClose={() => setPayroll(false)} />}
      {openId && (
        <IncidentDetailModal id={openId} onClose={() => setOpenId(null)} />
      )}
    </div>
  );
}
