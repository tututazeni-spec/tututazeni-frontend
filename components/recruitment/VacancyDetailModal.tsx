// components/recruitment/VacancyDetailModal.tsx
// Detalhe da vaga: dados, mudança de estado, pipeline (candidaturas por etapa),
// canais de publicação com custo e duplicação. O backend valida tudo (403/409).

'use client';

import { useState } from 'react';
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

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
        {label}
      </dt>
      <dd className="mt-0.5 font-body text-sm text-ink">{value || '—'}</dd>
    </div>
  );
}

function TextBlock({ title, text }: { title: string; text: string | null }) {
  if (!text) return null;
  return (
    <div>
      <h4 className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
        {title}
      </h4>
      <p className="mt-1 whitespace-pre-wrap font-body text-sm text-ink">
        {text}
      </p>
    </div>
  );
}

function List({ title, items }: { title: string; items: string[] | null }) {
  if (!items || items.length === 0) return null;
  return (
    <div>
      <h4 className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
        {title}
      </h4>
      <ul className="mt-1 list-disc space-y-0.5 pl-5 font-body text-sm text-ink">
        {items.map((i) => (
          <li key={i}>{i}</li>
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
    <div className="mt-4 space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-pill px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}
        >
          {st.label}
        </span>
        <span className="text-xs text-ink-muted">
          {VISIBILITY_LABEL[v.visibility]} · {v.daysOpen} dias em aberto ·{' '}
          {v._count.applications} candidatura(s)
        </span>
      </div>

      <dl className="grid gap-4 sm:grid-cols-3">
        <Field label="Localização" value={v.location} />
        <Field
          label="Regime"
          value={v.workMode ? WORK_MODE_LABEL[v.workMode] : ''}
        />
        <Field
          label="Contrato"
          value={v.contractType ? CONTRACT_LABEL[v.contractType] : ''}
        />
        <Field label="Área profissional" value={v.professionalArea} />
        <Field label="Categoria profissional" value={v.professionalCategory} />
        <Field label="Posições" value={v.headcount} />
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
          label="Motivo da contratação"
          value={v.hiringReason ? REASON_LABEL[v.hiringReason] : ''}
        />
        <Field label="Prioridade" value={PRIORITY_LABEL[v.priority]} />
        <Field
          label="País / província / município"
          value={[v.country, v.province, v.municipality]
            .filter(Boolean)
            .join(' / ')}
        />
        <Field label="Endereço" value={v.workAddress} />
        <Field label="Horário de trabalho" value={v.workSchedule} />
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
        <Field
          label="Periodicidade"
          value={SALARY_PERIOD_LABEL[v.salaryPeriod ?? ''] ?? ''}
        />
        <Field
          label="Salário negociável"
          value={v.salaryNegotiable ? 'Sim' : 'Não'}
        />
        <Field
          label="Regime de remuneração"
          value={COMP_REGIME_LABEL[v.compensationRegime ?? ''] ?? ''}
        />
        <Field label="Moeda" value={v.currency} />
        <Field
          label="Faixa salarial"
          value={salary ? `${salary}${v.salaryVisible ? '' : ' (oculta)'}` : ''}
        />
        <Field
          label="Período"
          value={
            v.openingDate || v.closingDate
              ? `${v.openingDate ? formatDate(v.openingDate) : '…'} → ${v.closingDate ? formatDate(v.closingDate) : '…'}`
              : ''
          }
        />
      </dl>

      <TextBlock title="Resumo da oportunidade" text={v.summary} />
      <TextBlock title="Descrição completa da função" text={v.description} />
      <TextBlock
        title="Principais responsabilidades"
        text={v.responsibilities}
      />
      <TextBlock title="Atividades diárias" text={v.dailyActivities} />
      <TextBlock
        title="Objetivos e resultados esperados"
        text={v.expectedResults}
      />
      <TextBlock title="Principais desafios da função" text={v.challenges} />
      <TextBlock title="Equipa com a qual irá trabalhar" text={v.teamInfo} />
      <TextBlock title="Benefícios oferecidos" text={v.benefits} />
      <TextBlock title="O que a empresa oferece" text={v.companyOffer} />
      <TextBlock
        title="Possibilidade de progressão na carreira"
        text={v.careerProgression}
      />
      <List
        title="Competências técnicas obrigatórias"
        items={v.technicalSkills}
      />
      <List
        title="Competências comportamentais obrigatórias"
        items={v.behavioralSkills}
      />
      <List title="Idiomas obrigatórios" items={v.languages} />
      <List title="Certificações obrigatórias" items={v.certifications} />
      <List
        title="Outros requisitos obrigatórios"
        items={v.mandatoryRequirements}
      />
      <List
        title="Competências técnicas preferenciais"
        items={v.preferredTechnicalSkills}
      />
      <List
        title="Competências comportamentais preferenciais"
        items={v.preferredBehavioralSkills}
      />
      <List title="Idiomas preferenciais" items={v.preferredLanguages} />
      <List
        title="Certificações preferenciais"
        items={v.preferredCertifications}
      />
      <List
        title="Outros requisitos preferenciais"
        items={v.desirableRequirements}
      />
      <List title="Conhecimentos específicos" items={v.specificKnowledge} />
      <List title="Subsídios" items={v.subsidies} />
      <List title="Benefícios adicionais" items={v.additionalBenefits} />

      {v.stages && v.stages.length > 0 && (
        <div>
          <h4 className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Pipeline
          </h4>
          <ol className="mt-2 flex flex-wrap gap-2">
            {v.stages.map((s) => (
              <li
                key={s.id}
                className="rounded-card border border-border bg-surface px-3 py-2 text-center"
              >
                <div className="font-body text-xs text-ink-muted">{s.name}</div>
                <div className="font-display text-lg font-bold text-ink">
                  {s.applications ?? 0}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {canManage && v.stages && v.stages.length > 0 && (
        <StageConfig vacancyId={v.id} stages={v.stages} />
      )}

      <div>
        <div className="flex items-baseline justify-between">
          <h4 className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Canais de publicação
          </h4>
          <span className="font-body text-xs text-ink-muted">
            Custo total: {formatMoney(totalCost, v.currency)}
          </span>
        </div>
        {v.channels.length === 0 ? (
          <p className="mt-1 font-body text-sm text-ink-muted">
            Nenhum canal registado.
          </p>
        ) : (
          <ul className="mt-2 space-y-2">
            {v.channels.map((c) => (
              <li
                key={c.id}
                className="flex items-center gap-3 rounded-card border border-border bg-surface p-3"
              >
                <div className="min-w-0 flex-1">
                  <span className="font-body text-sm font-semibold text-ink">
                    {c.name}
                  </span>
                  <span className="ml-2 text-xs text-ink-muted">
                    {CHANNEL_LABEL[c.type]}
                  </span>
                </div>
                <span className="font-body text-sm text-ink">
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
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1.5fr_1fr_auto] sm:items-end">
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
      </div>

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
        <div className="flex flex-wrap justify-end gap-2 pt-1">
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
                  setError(e.message || 'Não foi possível duplicar a vaga.'),
              })
            }
          >
            <Copy size={14} strokeWidth={1.75} aria-hidden /> Duplicar
          </Button>
          {v.status !== 'FILLED' && (
            <Button intent="secondary" type="button" onClick={() => onEdit(v)}>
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
    </div>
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
        className="max-h-[90vh] max-w-3xl overflow-y-auto"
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
