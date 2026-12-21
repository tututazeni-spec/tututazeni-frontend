// components/health-safety/MySummaryCard.tsx
// «O meu resumo» no topo do módulo, pensado para telemóvel (2 colunas, alvos de toque grandes):
// aptidão, próximo exame, EPI, formação e políticas por ler. Só dados do próprio.
'use client';

import {
  CalendarClock,
  GraduationCap,
  HardHat,
  ScrollText,
  Stethoscope,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { useMySafetySummary } from '@/hooks/useHealthSafety';
import { formatDate } from '@/lib/format';
import { FITNESS } from './constants';
import type { HsTabId } from './types';

function Chip({
  icon: Icon,
  label,
  value,
  warn,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  warn?: boolean;
  onClick: () => void;
}) {
  return (
    <Card
      interactive
      onClick={onClick}
      aria-label={`${label}: ${value}`}
      className="min-h-[72px] h-full"
    >
      <CardBody className="flex items-center gap-3 p-3">
        <Icon
          size={20}
          aria-hidden
          className={warn ? 'text-warning-ink' : 'text-brand'}
        />
        <span className="min-w-0">
          <span className="block font-body text-xs text-ink-muted">
            {label}
          </span>
          <span className="block truncate font-body text-sm font-semibold text-ink">
            {value}
          </span>
        </span>
      </CardBody>
    </Card>
  );
}

export function MySummaryCard({ onOpen }: { onOpen: (tab: HsTabId) => void }) {
  const q = useMySafetySummary();
  const s = q.data;
  if (!s) return null;
  const next = s.upcomingExams[0];
  return (
    <div
      className="grid grid-cols-2 gap-3 lg:grid-cols-5"
      aria-label="O meu resumo de Saúde e Segurança"
    >
      <Chip
        icon={Stethoscope}
        label="A minha aptidão"
        value={
          s.fitness?.fitness
            ? FITNESS[s.fitness.fitness].label
            : 'Sem avaliação'
        }
        warn={!s.fitness?.fitness || s.fitness.fitness !== 'FIT'}
        onClick={() => onOpen('occupational')}
      />
      <Chip
        icon={CalendarClock}
        label="Próximo exame"
        value={next ? formatDate(next.scheduledAt) : 'Nenhum agendado'}
        onClick={() => onOpen('exams')}
      />
      <Chip
        icon={HardHat}
        label="EPI"
        value={
          s.ppe.missing + s.ppe.toAcknowledge === 0
            ? 'Em dia'
            : `${s.ppe.missing} em falta · ${s.ppe.toAcknowledge} por aceitar`
        }
        warn={s.ppe.missing + s.ppe.toAcknowledge > 0}
        onClick={() => onOpen('ppe')}
      />
      <Chip
        icon={GraduationCap}
        label="Formação"
        value={
          s.training.attention === 0
            ? 'Em dia'
            : `${s.training.attention} a tratar`
        }
        warn={s.training.attention > 0}
        onClick={() => onOpen('training')}
      />
      <Chip
        icon={ScrollText}
        label="Políticas"
        value={
          s.policiesToRead === 0 ? 'Todas lidas' : `${s.policiesToRead} por ler`
        }
        warn={s.policiesToRead > 0}
        onClick={() => onOpen('safety')}
      />
    </div>
  );
}
