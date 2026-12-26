// components/administracao/LocationsTab.tsx
// 20.4 Localizações: catálogo geográfico (global; só o Super Admin acrescenta) e instalações da empresa.
'use client';

import { useState } from 'react';
import { MapPin, Pencil, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import {
  useCities,
  useCountries,
  useCreateFacility,
  useCreateGeo,
  useFacilities,
  useProvinces,
  useUpdateFacility,
} from '@/hooks/useAdministration';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { ADM_MANAGE_ROLES, FACILITY_TYPE_LABEL } from './constants';
import { errMsg, FormGrid, FormModal, Panel, SectionTitle } from './shared';
import { LocationSelect } from './LocationSelect';
import type { Facility, FacilityType } from './types';

import { t } from './i18n';
import { StepPanel, useStepper } from '@/components/ui/Stepper';
function FacilityModal({
  facility,
  onClose,
}: {
  facility: Facility | null;
  onClose: () => void;
}) {
  const toast = useToast();
  const create = useCreateFacility();
  const update = useUpdateFacility();
  const [f, setF] = useState({
    name: facility?.name ?? '',
    type: (facility?.type ?? 'OFFICE') as FacilityType,
    address: facility?.address ?? '',
    capacity: facility?.capacity?.toString() ?? '',
    latitude: facility?.latitude?.toString() ?? '',
    longitude: facility?.longitude?.toString() ?? '',
  });
  const [cityId, setCityId] = useState(facility?.cityId ?? '');
  const [error, setError] = useState('');
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));
  const submit = () => {
    if (!f.name.trim()) return setError(t('Indique o nome da instalação.'));
    const lat = f.latitude ? Number(f.latitude.replace(',', '.')) : undefined;
    const lng = f.longitude ? Number(f.longitude.replace(',', '.')) : undefined;
    if (
      (lat !== undefined && (!Number.isFinite(lat) || Math.abs(lat) > 90)) ||
      (lng !== undefined && (!Number.isFinite(lng) || Math.abs(lng) > 180))
    )
      return setError(t('Coordenadas inválidas.'));
    const body = {
      name: f.name,
      type: f.type,
      address: f.address || undefined,
      cityId: cityId || undefined,
      capacity: f.capacity ? Number(f.capacity) : undefined,
      latitude: lat,
      longitude: lng,
    };
    const done = {
      onSuccess: () => {
        toast({ title: t('Instalação guardada'), intent: 'success' });
        onClose();
      },
      onError: (e: Error) => setError(errMsg(e)),
    };
    if (facility) update.mutate({ id: facility.id, body }, done);
    else create.mutate(body, done);
  };
  const validateStep = (s: number): string => {
    if (s === 0 && !f.name.trim()) return t('Indique o nome da instalação.');
    return '';
  };
  const stepper = useStepper([t('Instalação'), t('Localização')], validateStep);
  return (
    <FormModal
      stepper={stepper}
      title={facility ? t('Editar instalação') : t('Nova instalação')}
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending || update.isPending}
      error={error}
      wide
    >
      <StepPanel stepper={stepper} index={0}>
        <FormGrid>
          <FormField label={t('Nome')} htmlFor="f-name">
            <Input
              id="f-name"
              value={f.name}
              onChange={(e) => set('name', e.target.value)}
            />
          </FormField>
          <FormField label={t('Tipo')} htmlFor="f-type">
            <NativeSelect
              id="f-type"
              className="w-full"
              value={f.type}
              onChange={(e) => set('type', e.target.value)}
            >
              {Object.entries(FACILITY_TYPE_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label={t('Capacidade (pessoas)')} htmlFor="f-cap">
            <Input
              id="f-cap"
              type="number"
              min={0}
              value={f.capacity}
              onChange={(e) => set('capacity', e.target.value)}
            />
          </FormField>
        </FormGrid>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormGrid>
          <FormField label={t('Morada')} htmlFor="f-addr">
            <Input
              id="f-addr"
              value={f.address}
              onChange={(e) => set('address', e.target.value)}
            />
          </FormField>
          <FormField label={t('Latitude')} htmlFor="f-lat">
            <Input
              id="f-lat"
              value={f.latitude}
              onChange={(e) => set('latitude', e.target.value)}
            />
          </FormField>
          <FormField label={t('Longitude')} htmlFor="f-lng">
            <Input
              id="f-lng"
              value={f.longitude}
              onChange={(e) => set('longitude', e.target.value)}
            />
          </FormField>
        </FormGrid>
        <LocationSelect idPrefix="f" cityId={cityId} onChange={setCityId} />
        {facility?.cityName && !cityId && (
          <p className="font-body text-xs text-ink-muted">
            {t('Localização atual:')}{' '}
            {[facility.cityName, facility.provinceName, facility.countryName]
              .filter(Boolean)
              .join(', ')}
            . Escolha acima para a alterar.
          </p>
        )}
      </StepPanel>
    </FormModal>
  );
}

function CatalogPanel() {
  const toast = useToast();
  const create = useCreateGeo();
  const countries = useCountries();
  const [countryId, setCountryId] = useState('');
  const [provinceId, setProvinceId] = useState('');
  const provinces = useProvinces(countryId || undefined);
  const cities = useCities(provinceId || undefined);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const add = (kind: 'provinces' | 'cities') => {
    if (!name.trim()) return setError(t('Indique o nome.'));
    const body: Record<string, string> =
      kind === 'provinces' ? { countryId, name } : { provinceId, name };
    create.mutate(
      { kind, body },
      {
        onSuccess: () => {
          toast({ title: t('Adicionado ao catálogo'), intent: 'success' });
          setName('');
          setError('');
        },
        onError: (e) => setError(errMsg(e)),
      },
    );
  };
  return (
    <Panel className="space-y-3">
      <SectionTitle
        title={t('Catálogo geográfico')}
        hint={t(
          'Global para toda a plataforma (Angola e países SADC/CPLP já carregados).',
        )}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField label={t('País')} htmlFor="g-country">
          <NativeSelect
            id="g-country"
            className="w-full"
            value={countryId}
            onChange={(e) => {
              setCountryId(e.target.value);
              setProvinceId('');
            }}
          >
            <option value="">{t('— Escolher —')}</option>
            {(countries.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.bloc ? ` (${c.bloc})` : ''}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label={t('Província')} htmlFor="g-prov">
          <NativeSelect
            id="g-prov"
            className="w-full"
            value={provinceId}
            disabled={!countryId}
            onChange={(e) => setProvinceId(e.target.value)}
          >
            <option value="">{t('— Escolher —')}</option>
            {(provinces.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </div>
      {provinceId && (
        <p className="font-body text-xs text-ink-muted">
          {t('Cidades:')}{' '}
          {(cities.data ?? []).map((c) => c.name).join(', ') || t('nenhuma')}
        </p>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[220px] flex-1">
          <FormField label={t('Novo nome')} htmlFor="g-name" error={error}>
            <Input
              id="g-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>
        </div>
        <Button
          intent="secondary"
          disabled={!countryId}
          loading={create.isPending}
          onClick={() => add('provinces')}
        >
          {t('Adicionar província')}
        </Button>
        <Button
          intent="secondary"
          disabled={!provinceId}
          loading={create.isPending}
          onClick={() => add('cities')}
        >
          {t('Adicionar cidade')}
        </Button>
      </div>
    </Panel>
  );
}

export function LocationsTab() {
  const canManage = useHasRole(ADM_MANAGE_ROLES);
  const me = useCurrentUser();
  const [inactive, setInactive] = useState(false);
  const q = useFacilities(inactive);
  const update = useUpdateFacility();
  const [modal, setModal] = useState<{ facility: Facility | null } | null>(
    null,
  );
  const toast = useToast();
  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <SectionTitle
          title={t('Instalações')}
          hint={t(
            'Escritórios, armazéns, fábricas e salas de formação da empresa.',
          )}
          action={
            canManage ? (
              <Button onClick={() => setModal({ facility: null })}>
                <Plus size={16} aria-hidden /> {t('Nova instalação')}
              </Button>
            ) : undefined
          }
        />
        <label className="flex items-center gap-2 font-body text-sm text-ink">
          <Checkbox
            checked={inactive}
            onChange={(e) => setInactive(e.target.checked)}
          />{' '}
          {t('Mostrar inativas')}
        </label>
        <QueryBoundary query={q}>
          {(d) =>
            d.data.length === 0 ? (
              <EmptyState icon={MapPin} title={t('Ainda não há instalações')} />
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>{t('Nome')}</TableHeaderCell>
                    <TableHeaderCell>{t('Tipo')}</TableHeaderCell>
                    <TableHeaderCell>{t('Local')}</TableHeaderCell>
                    <TableHeaderCell>{t('Capacidade')}</TableHeaderCell>
                    <TableHeaderCell>{t('Estado')}</TableHeaderCell>
                    <TableHeaderCell>{t('Ações')}</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {d.data.map((f) => (
                    <TableRow key={f.id}>
                      <TableCell className="font-semibold">{f.name}</TableCell>
                      <TableCell>{FACILITY_TYPE_LABEL[f.type]}</TableCell>
                      <TableCell>
                        {[f.cityName, f.provinceName]
                          .filter(Boolean)
                          .join(', ') ||
                          f.address ||
                          '—'}
                      </TableCell>
                      <TableCell>{f.capacity ?? '—'}</TableCell>
                      <TableCell>
                        <Badge intent={f.isActive ? 'success' : 'neutral'}>
                          {f.isActive ? t('Ativa') : t('Inativa')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {canManage && (
                          <div className="flex gap-1">
                            <Button
                              intent="ghost"
                              size="sm"
                              onClick={() => setModal({ facility: f })}
                            >
                              <Pencil size={14} aria-hidden /> {t('Editar')}
                            </Button>
                            <Button
                              intent="ghost"
                              size="sm"
                              onClick={() =>
                                update.mutate(
                                  { id: f.id, body: { isActive: !f.isActive } },
                                  {
                                    onError: (e) =>
                                      toast({
                                        title: errMsg(e),
                                        intent: 'danger',
                                      }),
                                  },
                                )
                              }
                            >
                              {f.isActive ? t('Desativar') : t('Reativar')}
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )
          }
        </QueryBoundary>
      </div>
      {me.data?.isSuperAdmin && <CatalogPanel />}
      {modal && (
        <FacilityModal
          facility={modal.facility}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
