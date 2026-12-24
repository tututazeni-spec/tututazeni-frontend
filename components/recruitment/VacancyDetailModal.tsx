// components/recruitment/VacancyDetailModal.tsx
// Detalhe da vaga: dados, mudança de estado, pipeline (candidaturas por etapa),
// canais de publicação com custo e duplicação. O backend valida tudo (403/409).

'use client';

import { useState } from 'react';
import type { CSSProperties } from 'react';
import { AlertCircle, Copy, Trash2 } from 'lucide-react';
import {
  useAddChannel,
  useDuplicateVacancy,
  useRemoveChannel,
  useVacancy,
  useVacancyStatus,
} from '@/hooks/useRecruitment';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useCurrentRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { formatDate, formatMoney } from '@/lib/format';
import { resolveBadge } from '@/lib/statusBadge';
import { Button, IconButton } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { modelBackground } from '@/components/competencies/ModelBanner';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { StageConfig } from './StageConfig';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  CHANNEL_LABEL,
  CONTRACT_LABEL,
  PRIORITY_LABEL,
  REASON_LABEL,
  RECRUITMENT_ADMIN_ROLES,
  VACANCY_NEXT,
  VACANCY_STATUS,
  VISIBILITY_LABEL,
  WORK_MODE_LABEL,
} from './constants';
import type { ChannelType, Vacancy, VacancyStatus } from './types';

const yesNoLabel = (v: boolean | null): string =>
  v === true ? 'Sim' : v === false ? 'Não' : '';
const SALARY_PERIOD_LABEL: Record<string, string> = {
  MONTHLY: 'Mensal',
  WEEKLY: 'Semanal',
  ANNUAL: 'Anual',
};
const COMP_REGIME_LABEL: Record<string, string> = {
  FIXED: 'Fixo',
  VARIABLE: 'Variável',
  MIXED: 'Misto',
};

export interface VacancyDetailModalProps {
  id: string;
  onClose: () => void;
  onEdit: (v: Vacancy) => void;
}

// Mesmo desenho da ficha do detalhe do modelo de competências (ModelBanner).
const NAVY = '#0F1F3D';
const LABEL =
  'font-body text-[11px] font-semibold uppercase tracking-wide text-[#0F1F3D]/60';

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className={LABEL}>{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap break-words font-body text-sm text-[#374151]">
        {value || '—'}
      </dd>
    </div>
  );
}

function Stat({
  label,
  value,
  small = false,
}: {
  label: string;
  value: React.ReactNode;
  small?: boolean;
}) {
  return (
    <div className="rounded-card border border-[#0F1F3D]/10 bg-white/70 px-4 py-3">
      <dt className={LABEL}>{label}</dt>
      <dd
        className={`mt-1 break-words font-display font-extrabold leading-tight ${
          small ? 'text-base' : 'text-2xl'
        }`}
        style={{ color: NAVY }}
      >
        {value}
      </dd>
    </div>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <dl className="grid gap-x-6 gap-y-4 rounded-card border border-[#0F1F3D]/10 bg-white/60 p-4 sm:grid-cols-2 lg:grid-cols-3">
      {children}
    </dl>
  );
}

const CARD =
  'space-y-3 rounded-card border border-[#0F1F3D]/10 bg-white/60 p-4';

function Group({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h3 className="flex items-center gap-2 font-display text-base font-extrabold text-[#0F1F3D]">
        <span aria-hidden className="h-4 w-1 rounded-full bg-[#0F1F3D]" />
        {title}
      </h3>
      {children}
    </section>
  );
}

function TextBlock({ title, text }: { title: string; text: string | null }) {
  if (!text) return null;
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  return (
    <div className={CARD}>
      <h4 className={LABEL}>{title}</h4>
      {lines.length > 1 ? (
        <ul className="mt-1 list-disc space-y-0.5 pl-5 font-body text-sm text-[#374151]">
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 whitespace-pre-wrap font-body text-sm text-[#374151]">
          {text}
        </p>
      )}
    </div>
  );
}

function Chips({
  title,
  items,
  solid = false,
  plain = false,
}: {
  title: string;
  items: string[] | null;
  solid?: boolean;
  plain?: boolean;
}) {
  if (!items || items.length === 0) return null;
  if (plain)
    return (
      <div>
        <h4 className={LABEL}>{title}</h4>
        <ul className="mt-1 space-y-0.5 font-body text-sm text-[#374151]">
          {items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </div>
    );
  return (
    <div>
      <h4 className={LABEL}>{title}</h4>
      <ul className="mt-1.5 flex flex-wrap gap-1.5">
        {items.map((i) => (
          <li
            key={i}
            className={`rounded-pill px-3 py-0.5 font-body text-xs font-medium ${
              solid
                ? 'bg-[#0F1F3D] text-white'
                : 'border border-[#0F1F3D]/40 text-[#0F1F3D]'
            }`}
          >
            {i}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Body({
  v,
  onClose,
  onEdit,
}: Omit<VacancyDetailModalProps, 'id'> & { v: Vacancy }) {
  const notify = useToast();
  const { data: me } = useCurrentUser();
  const role = useCurrentRole();
  const status = useVacancyStatus(v.id);
  const duplicate = useDuplicateVacancy();
  const addChannel = useAddChannel(v.id);
  const removeChannel = useRemoveChannel(v.id);
  const [error, setError] = useState('');
  const [chType, setChType] = useState<ChannelType>('CAREERS_PORTAL');
  const [chName, setChName] = useState('');
  const [chCost, setChCost] = useState('');

  const canManage =
    (!!role && RECRUITMENT_ADMIN_ROLES.includes(role)) ||
    me?.id === v.createdById;
  const st = resolveBadge(VACANCY_STATUS, v.status);
  const salary =
    v.salaryMin || v.salaryMax
      ? `${v.salaryMin ? formatMoney(Number(v.salaryMin), v.currency) : '…'} – ${v.salaryMax ? formatMoney(Number(v.salaryMax), v.currency) : '…'}`
      : '';
  const totalCost = v.channels.reduce((sum, c) => sum + Number(c.cost), 0);

  const change = (to: VacancyStatus) => {
    setError('');
    status.mutate(to, {
      onSuccess: () =>
        notify({ title: 'Estado da vaga atualizado', intent: 'success' }),
      onError: (e) =>
        setError(e.message || 'Não foi possível alterar o estado.'),
    });
  };

  const submitChannel = () => {
    setError('');
    if (!chName.trim()) return setError('Indique o nome do canal.');
    addChannel.mutate(
      {
        type: chType,
        name: chName.trim(),
        cost: chCost.trim() === '' ? undefined : Number(chCost),
      },
      {
        onSuccess: () => {
          setChName('');
          setChCost('');
        },
        onError: (e) =>
          setError(e.message || 'Não foi possível registar o canal.'),
      },
    );
  };

  return (
    <>
      <header className="px-5 pb-6 pt-14 md:px-8 md:pt-9">
        <div className="flex flex-wrap items-center gap-2 md:pr-10">
          <span className="rounded-pill border border-[#0F1F3D]/20 bg-white/70 px-2.5 py-0.5 font-body text-xs font-semibold tracking-wide text-[#0F1F3D]">
            {v.code}
          </span>
          <span
            className={`rounded-full px-3 py-0.5 font-body text-xs font-medium ${st.cls}`}
          >
            {st.label}
          </span>
          <span className="rounded-pill bg-[#0F1F3D]/10 px-2.5 py-0.5 font-body text-xs font-medium text-[#0F1F3D]">
            Prioridade {PRIORITY_LABEL[v.priority]?.toLowerCase()}
          </span>
        </div>
        <h2 className="mt-3 break-words font-display text-[28px] font-extrabold leading-tight text-[#0F1F3D] md:pr-10 md:text-[34px]">
          {v.title.replace(/\s*\(.*\)\s*$/, '')}
        </h2>
        {v.summary && (
          <p className="mt-2 max-w-3xl whitespace-pre-wrap font-body text-[15px] leading-relaxed text-[#374151]">
            {v.summary}
          </p>
        )}
        <dl className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Candidaturas" value={v._count.applications} />
          <Stat label="Dias em aberto" value={v.daysOpen} />
          <Stat label="Posições" value={v.headcount} />
          <Stat
            label="Contrato"
            value={v.contractType ? CONTRACT_LABEL[v.contractType] : '—'}
            small
          />
        </dl>
      </header>

      <div className="space-y-7 border-t border-[#0F1F3D]/10 px-5 py-6 md:px-8">
        <Group title="Visão geral">
          <Panel>
            <Field label="Área profissional" value={v.professionalArea} />
            <Field
              label="Categoria profissional"
              value={v.professionalCategory}
            />
            <Field
              label="Visibilidade"
              value={VISIBILITY_LABEL[v.visibility]}
            />
            <Field
              label="Motivo da contratação"
              value={v.hiringReason ? REASON_LABEL[v.hiringReason] : ''}
            />
            <Field
              label="Período"
              value={
                v.openingDate || v.closingDate
                  ? `${v.openingDate ? formatDate(v.openingDate) : '…'} → ${v.closingDate ? formatDate(v.closingDate) : '…'}`
                  : ''
              }
            />
          </Panel>
        </Group>

        <Group title="Local e condições de trabalho">
          <Panel>
            <Field label="Localização" value={v.location} />
            <Field
              label="País / província / município"
              value={[v.country, v.province, v.municipality]
                .filter(Boolean)
                .join(' / ')}
            />
            <Field label="Endereço" value={v.workAddress} />
            <Field
              label="Regime"
              value={v.workMode ? WORK_MODE_LABEL[v.workMode] : ''}
            />
            <Field
              label="Regime de trabalho"
              value={
                v.workRegime === 'FULL_TIME'
                  ? 'Tempo inteiro'
                  : v.workRegime === 'PART_TIME'
                    ? 'Tempo parcial'
                    : ''
              }
            />
            <Field label="Horário de trabalho" value={v.workSchedule} />
            <Field
              label="Disponibilidade para viagens"
              value={yesNoLabel(v.travelAvailability)}
            />
            <Field
              label="Disponibilidade para deslocações"
              value={yesNoLabel(v.commuteAvailability)}
            />
            <Field
              label="Mudança de residência"
              value={yesNoLabel(v.relocationAvailability)}
            />
          </Panel>
        </Group>

        <Group title="Perfil e remuneração">
          <Panel>
            <Field label="Escolaridade mínima" value={v.education} />
            <Field label="Área de formação" value={v.educationField} />
            <Field
              label="Experiência (mín. / desejada)"
              value={
                v.minExperienceYears != null || v.desiredExperienceYears != null
                  ? `${v.minExperienceYears ?? '…'} / ${v.desiredExperienceYears ?? '…'} anos`
                  : ''
              }
            />
            <Field
              label="Regime de remuneração"
              value={COMP_REGIME_LABEL[v.compensationRegime ?? ''] ?? ''}
            />
            <Field
              label="Periodicidade"
              value={SALARY_PERIOD_LABEL[v.salaryPeriod ?? ''] ?? ''}
            />
            <Field label="Moeda" value={v.currency} />
            <Field
              label="Faixa salarial"
              value={
                salary ? `${salary}${v.salaryVisible ? '' : ' (oculta)'}` : ''
              }
            />
            <Field
              label="Salário negociável"
              value={v.salaryNegotiable ? 'Sim' : 'Não'}
            />
          </Panel>
        </Group>

        <Group title="Sobre a função">
          <div className="grid gap-3 md:grid-cols-2">
            <TextBlock title="Descrição completa" text={v.description} />
            <TextBlock
              title="Principais responsabilidades"
              text={v.responsibilities}
            />
            <TextBlock title="Atividades diárias" text={v.dailyActivities} />
            <TextBlock
              title="Objetivos e resultados esperados"
              text={v.expectedResults}
            />
            <TextBlock title="Principais desafios" text={v.challenges} />
            <TextBlock
              title="Equipa com a qual irá trabalhar"
              text={v.teamInfo}
            />
          </div>
        </Group>

        <Group title="Requisitos">
          <div className="grid gap-3 md:grid-cols-2">
            <div className={CARD}>
              <h5 className="font-body text-sm font-bold text-[#0F1F3D]">
                Obrigatórios
              </h5>
              <Chips
                plain
                title="Competências técnicas"
                items={v.technicalSkills}
              />
              <Chips
                plain
                title="Competências comportamentais"
                items={v.behavioralSkills}
              />
              <Chips plain title="Idiomas" items={v.languages} />
              <Chips plain title="Certificações" items={v.certifications} />
              <Chips
                plain
                title="Outros requisitos"
                items={v.mandatoryRequirements}
              />
            </div>
            <div className={CARD}>
              <h5 className="font-body text-sm font-bold text-[#0F1F3D]">
                Preferenciais
              </h5>
              <Chips
                plain
                title="Competências técnicas"
                items={v.preferredTechnicalSkills}
              />
              <Chips
                plain
                title="Competências comportamentais"
                items={v.preferredBehavioralSkills}
              />
              <Chips plain title="Idiomas" items={v.preferredLanguages} />
              <Chips
                plain
                title="Certificações"
                items={v.preferredCertifications}
              />
              <Chips
                plain
                title="Outros requisitos"
                items={v.desirableRequirements}
              />
            </div>
          </div>
          <Chips
            plain
            title="Conhecimentos específicos"
            items={v.specificKnowledge}
          />
        </Group>

        <Group title="O que oferecemos">
          <div className="grid gap-3 md:grid-cols-2">
            <TextBlock title="Benefícios oferecidos" text={v.benefits} />
            <TextBlock title="O que a empresa oferece" text={v.companyOffer} />
            <TextBlock
              title="Progressão na carreira"
              text={v.careerProgression}
            />
          </div>
          <Chips plain title="Subsídios" items={v.subsidies} />
          <Chips
            title="Benefícios adicionais"
            items={v.additionalBenefits}
            plain
          />
        </Group>

        {v.stages && v.stages.length > 0 && (
          <Group title="Pipeline">
            <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {v.stages.map((s) => (
                <li
                  key={s.id}
                  className="rounded-card border border-[#0F1F3D]/10 bg-white/70 px-3 py-3 text-center"
                >
                  <div className="font-display text-2xl font-extrabold text-[#0F1F3D]">
                    {s.applications ?? 0}
                  </div>
                  <div className="mt-0.5 font-body text-xs text-[#0F1F3D]/70">
                    {s.name}
                  </div>
                </li>
              ))}
            </ol>
            {canManage && <StageConfig vacancyId={v.id} stages={v.stages} />}
          </Group>
        )}

        <Group title="Canais de publicação">
          <div className="flex justify-end">
            <span className="rounded-pill bg-[#0F1F3D]/10 px-3 py-0.5 font-body text-xs font-semibold text-[#0F1F3D]">
              Custo total: {formatMoney(totalCost, v.currency)}
            </span>
          </div>
          {v.channels.length === 0 ? (
            <p className="rounded-card border border-dashed border-[#0F1F3D]/20 bg-white/40 p-4 text-center font-body text-sm text-[#0F1F3D]/60">
              Nenhum canal registado.
            </p>
          ) : (
            <ul className="space-y-2">
              {v.channels.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center gap-3 rounded-card border border-[#0F1F3D]/10 bg-white/70 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-body text-sm font-semibold text-[#0F1F3D]">
                      {c.name}
                    </span>
                    <span className="ml-2 rounded-pill bg-[#0F1F3D]/10 px-2 py-0.5 text-xs text-[#0F1F3D]/80">
                      {CHANNEL_LABEL[c.type]}
                    </span>
                  </div>
                  <span className="font-body text-sm font-semibold text-[#0F1F3D]">
                    {formatMoney(Number(c.cost), c.currency)}
                  </span>
                  {canManage && (
                    <IconButton
                      icon={Trash2}
                      label={`Remover canal ${c.name}`}
                      intent="ghostDanger"
                      size="compact"
                      type="button"
                      disabled={removeChannel.isPending}
                      onClick={() => removeChannel.mutate(c.id)}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
          {canManage && v.status !== 'FILLED' && (
            <div className="grid gap-3 rounded-card border border-[#0F1F3D]/10 bg-white/40 p-4 sm:grid-cols-[1fr_1.5fr_1fr_auto] sm:items-end">
              <FormField label="Tipo" htmlFor="ch-type">
                <NativeSelect
                  id="ch-type"
                  className="w-full"
                  value={chType}
                  onChange={(e) => setChType(e.target.value as ChannelType)}
                >
                  {Object.entries(CHANNEL_LABEL).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField label="Nome" htmlFor="ch-name">
                <Input
                  id="ch-name"
                  value={chName}
                  maxLength={120}
                  onChange={(e) => setChName(e.target.value)}
                />
              </FormField>
              <FormField label="Custo (Kz)" htmlFor="ch-cost">
                <Input
                  id="ch-cost"
                  type="number"
                  min={0}
                  value={chCost}
                  onChange={(e) => setChCost(e.target.value)}
                />
              </FormField>
              <Button
                intent="secondary"
                type="button"
                disabled={addChannel.isPending}
                onClick={submitChannel}
              >
                Adicionar
              </Button>
            </div>
          )}
        </Group>
      </div>

      {(error || canManage) && (
        <footer className="sticky bottom-0 z-10 space-y-2 border-t border-[#0F1F3D]/10 bg-white/85 px-5 py-3 backdrop-blur md:px-8">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink"
            >
              <AlertCircle size={16} strokeWidth={1.75} />
              {error}
            </div>
          )}

          {canManage && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                intent="ghost"
                type="button"
                disabled={duplicate.isPending}
                onClick={() =>
                  duplicate.mutate(v.id, {
                    onSuccess: () => {
                      notify({
                        title: 'Vaga duplicada em rascunho',
                        intent: 'success',
                      });
                      onClose();
                    },
                    onError: (e) =>
                      setError(
                        e.message || 'Não foi possível duplicar a vaga.',
                      ),
                  })
                }
              >
                <Copy size={14} strokeWidth={1.75} aria-hidden /> Duplicar
              </Button>
              {v.status !== 'FILLED' && (
                <Button
                  intent="secondary"
                  type="button"
                  onClick={() => onEdit(v)}
                >
                  Editar
                </Button>
              )}
              {VACANCY_NEXT[v.status].map((n) => (
                <Button
                  key={n.to}
                  type="button"
                  intent={n.to === 'PUBLISHED' ? 'primary' : 'secondary'}
                  disabled={status.isPending}
                  onClick={() => change(n.to)}
                >
                  {n.label}
                </Button>
              ))}
            </div>
          )}
        </footer>
      )}
    </>
  );
}

export function VacancyDetailModal({
  id,
  onClose,
  onEdit,
}: VacancyDetailModalProps) {
  const query = useVacancy(id);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={query.data ? `${query.data.code} · ${query.data.title}` : 'Vaga'}
        hideHeading
        navyClose
        className="max-h-[90vh] max-w-4xl overflow-y-auto p-0 [&>button[aria-label=Fechar]]:z-20 [&>button[aria-label=Fechar]]:rounded-full [&>button[aria-label=Fechar]]:bg-[#0F1F3D] [&>button[aria-label=Fechar]]:p-1.5 [&>button[aria-label=Fechar]]:shadow-md"
        style={
          {
            background: modelBackground(),
            '--color-brand-ink': NAVY,
            '--color-brand': NAVY,
            '--color-brand-hover': NAVY,
            '--color-brand-active': NAVY,
          } as CSSProperties
        }
      >
        <QueryBoundary
          query={query}
          errorTitle="Não foi possível carregar a vaga"
        >
          {(v) => <Body v={v} onClose={onClose} onEdit={onEdit} />}
        </QueryBoundary>
      </ModalContent>
    </Modal>
  );
}
