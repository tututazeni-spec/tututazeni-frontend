// components/live-classes/SettingsView.tsx
// Separador "Configurações" (docs/aulas-ao-vivo.md secção 14) — vista
// agregada e só de leitura sobre os enums do domínio, os valores por omissão
// reais do schema e os papéis já aplicados no controller. Mesmo padrão de
// components/evaluation/SettingsTab.tsx (não inventa um mecanismo novo de
// configuração para o que já é código).

'use client';

import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Card, CardBody } from '@/components/ui/Card';
import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/Skeleton';
import { QueryError } from '@/components/ui/QueryError';
import {
  ENROLLMENT_MODE_CFG,
  LIVE_ATTENDANCE_STATUS_CFG,
  MODALITY_CFG,
  RECURRENCE_CFG,
  STATUS_CFG,
  TYPE_CFG,
} from './constants';
import type { LiveClassesSettings } from './types';

// Tudo em azul-marinho, sem cores de realce; só o cabeçalho de cada cartão é branco.
const INK = 'text-[#0F1F3D]';

const NOTIFY_LABEL: Record<string, string> = {
  onEnroll: 'Ao inscrever',
  reminder24h: 'Lembrete 24 h antes',
  reminder1h: 'Lembrete 1 h antes',
  onStart: 'Ao iniciar',
  onReschedule: 'Ao reagendar',
  onCancel: 'Ao cancelar',
  onRecordingAvailable: 'Gravação disponível',
};

const CHANNEL_LABEL: Record<string, string> = {
  INNOVA: 'INNOVA',
  EMAIL: 'E-mail',
  PUSH: 'Notificação push',
  SMS: 'SMS',
  WHATSAPP: 'WhatsApp',
};

const ROLE_LABEL: Record<string, string> = {
  ADMIN: 'Administrador',
  RH: 'Recursos Humanos',
  LIDER: 'Líder',
  INSTRUCTOR: 'Formador',
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border bg-brand-dark px-4 py-3 text-xs font-medium uppercase tracking-wide text-white">
        {title}
      </div>
      <CardBody>{children}</CardBody>
    </Card>
  );
}

// Cores sólidas (legíveis com letra branca) por tipo / estado / presença.
const TYPE_BG: Record<string, string> = {
  AULA: '#2563EB',
  WEBINAR: '#7C3AED',
  WORKSHOP: '#0F1F3D',
  SESSAO_PRATICA: '#15803D',
  SESSAO_ESCLARECIMENTO: '#B45309',
  MENTORIA: '#9333EA',
  TUTORIA: '#6D28D9',
  SESSAO_REVISAO: '#0369A1',
};
const STATUS_BG: Record<string, string> = {
  AGENDADA: '#2563EB',
  EM_PREPARACAO: '#B45309',
  EM_CURSO: '#DC2626',
  CONCLUIDA: '#15803D',
  CANCELADA: '#6B7280',
  ADIADA: '#C2410C',
};
const ATTENDANCE_BG: Record<string, string> = {
  PRESENTE: '#15803D',
  AUSENTE: '#DC2626',
  ATRASADO: '#B45309',
  PARCIAL: '#C2410C',
  JUSTIFICADO: '#2563EB',
};
const NEUTRAL_BG = '#0F1F3D';

interface ChipItem {
  label: string;
  bg?: string;
}

function Chips({ items }: { items: (string | ChipItem)[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((it) => {
        const chip: ChipItem = typeof it === 'string' ? { label: it } : it;
        return (
          <span
            key={chip.label}
            style={{ backgroundColor: chip.bg ?? NEUTRAL_BG }}
            className="rounded-full px-3 py-1 font-body text-xs font-medium text-white"
          >
            {chip.label}
          </span>
        );
      })}
    </div>
  );
}

function Rule({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <span className={`font-body text-sm ${INK}`}>{label}</span>
      <span className={`font-body text-sm font-bold ${INK}`}>{value}</span>
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p className={`mt-3 border-t border-border pt-3 font-body text-xs ${INK}`}>
      {children}
    </p>
  );
}

export function SettingsView() {
  const { data, isLoading, error, refetch } = useApiQuery<LiveClassesSettings>(
    queryKeys.liveClasses.settings(),
    '/live-classes/settings',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );

  if (isLoading) {
    return (
      <Skeleton
        rows={4}
        wrapperClassName="space-y-3"
        itemClassName="skeleton-shimmer h-24 rounded-card"
      />
    );
  }
  if (error || !data) {
    return <QueryError error={error} onRetry={refetch} />;
  }

  const yn = (v: boolean) => (v ? 'Sim' : 'Não');
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Section title="Tipos de aula">
          <Chips
            items={data.types.map((t) => ({
              label: TYPE_CFG[t]?.label ?? t,
              bg: TYPE_BG[t],
            }))}
          />
        </Section>
        <Section title="Modalidades">
          <Chips
            items={data.modalities.map((m) => MODALITY_CFG[m]?.label ?? m)}
          />
        </Section>
        <Section title="Estados">
          <Chips
            items={data.statuses.map((s) => ({
              label: STATUS_CFG[s]?.label ?? s,
              bg: STATUS_BG[s],
            }))}
          />
        </Section>
        <Section title="Recorrência">
          <Chips
            items={data.recurrences.map((r) => RECURRENCE_CFG[r]?.label ?? r)}
          />
        </Section>
        <Section title="Inscrição">
          <Chips
            items={data.enrollmentModes.map(
              (m) => ENROLLMENT_MODE_CFG[m]?.label ?? m,
            )}
          />
        </Section>
        <Section title="Estados de presença">
          <Chips
            items={data.attendanceStatuses.map((s) => ({
              label: LIVE_ATTENDANCE_STATUS_CFG[s]?.label ?? s,
              bg: ATTENDANCE_BG[s],
            }))}
          />
        </Section>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Section title="Regras de presença (por omissão)">
          <div className="divide-y divide-border">
            <Rule
              label="Percentagem mínima de presença"
              value={`${data.attendanceDefaults.minAttendancePercent}%`}
            />
            <Rule
              label="Tolerância de atraso"
              value={`${data.attendanceDefaults.lateToleranceMinutes} min`}
            />
          </div>
          <Note>
            Valores aplicados a novas aulas — ajustáveis por aula na Etapa 6 do
            assistente.
          </Note>
        </Section>
        <Section title="Política de gravação (por omissão)">
          <div className="divide-y divide-border">
            <Rule
              label="Gravar sessão"
              value={yn(data.recordingDefaults.recordSession)}
            />
            <Rule
              label="Permitir descarregamento"
              value={yn(data.recordingDefaults.allowRecordingDownload)}
            />
          </div>
          <Note>
            As gravações vão para o armazenamento de objetos / CDN — nunca para
            o servidor da aplicação (ver docs/aulas-ao-vivo.md).
          </Note>
        </Section>
      </div>

      <Section title="Notificações">
        <p className={`mb-3 font-body text-xs ${INK}`}>
          Eventos configuráveis por aula (Etapa 9) e canais disponíveis conforme
          as integrações ativas.
        </p>
        <p className={`mb-1.5 font-body text-xs font-bold ${INK}`}>Eventos</p>
        <div className="mb-4">
          <Chips
            items={data.notifySettingsKeys.map((k) => NOTIFY_LABEL[k] ?? k)}
          />
        </div>
        <p className={`mb-1.5 font-body text-xs font-bold ${INK}`}>Canais</p>
        <Chips
          items={data.notificationChannels.map((c) => CHANNEL_LABEL[c] ?? c)}
        />
      </Section>

      <Section title="Permissões">
        <div className="divide-y divide-border">
          {data.permissions.map((p) => (
            <div
              key={p.action}
              className="grid grid-cols-1 gap-1 py-3 md:grid-cols-[2fr_3fr] md:gap-4"
            >
              <span className={`font-body text-sm font-medium ${INK}`}>
                {p.action}
              </span>
              <span className={`font-body text-sm ${INK}`}>
                {p.roles.map((r) => ROLE_LABEL[r] ?? r).join(' · ')}
              </span>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
