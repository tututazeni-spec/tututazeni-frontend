// components/executive-reports/ReportCard.tsx
// Cartão de relatório usado na lista. Extraído de
// app/(platform)/executive-reports/page.tsx.

'use client';

import { Lift } from '@/components/ui/Lift';
import { useState, type ComponentProps } from 'react';

import Image from 'next/image';
import { CalendarDays, Lock } from 'lucide-react';
import { formatDate as fmtDate } from '@/lib/format';
import { cn } from '@/lib/cn';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DeleteReportButton } from './DeleteReportButton';
import { reportTitle, STATUS_CFG, STATUS_INTENT, TYPE_CFG } from './constants';
import type { Report } from './types';

interface ReportCardProps {
  report: Report;
  onClick: () => void;
}

export function ReportCard(props: ComponentProps<typeof ReportCardBody>) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <ReportCardBody {...props} />
    </Lift>
  );
}

function ReportCardBody({ report, onClick }: ReportCardProps) {
  const typeCfg = TYPE_CFG[report.type];
  // Por predefinição o resumo está oculto; a imagem do cartão mostra-o.
  const [shown, setShown] = useState(false);
  const detailsId = `relatorio-detalhes-${report.id}`;
  const redCount = report.metrics.filter((m) => m.status === 'RED').length;

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        // Enter/Espaço num botão interior (Eliminar) não abre o relatório.
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className="relative flex cursor-pointer flex-wrap items-center gap-3 overflow-hidden rounded-panel border-brand-line bg-gradient-to-r from-surface to-brand-soft p-5 transition-shadow hover:shadow-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas sm:pl-32"
    >
      <Button
        type="button"
        intent="ghost"
        aria-expanded={shown}
        aria-controls={detailsId}
        aria-label={`${shown ? 'Ocultar' : 'Mostrar'} informações de ${reportTitle(report.title)}`}
        title={shown ? 'Ocultar informações' : 'Mostrar informações'}
        onClick={(e) => {
          e.stopPropagation();
          setShown((v) => !v);
        }}
        className="absolute inset-y-0 left-0 hidden w-28 cursor-pointer rounded-none p-0 hover:bg-transparent focus-visible:ring-inset focus-visible:ring-offset-0 active:translate-y-0 sm:block"
      >
        <Image
          src="/images/agendamento-ilustracao.png"
          alt=""
          fill
          sizes="112px"
          className="object-cover object-left"
        />
      </Button>
      <Badge
        solid
        intent={STATUS_INTENT[report.status]}
        className="absolute right-4 top-3 text-white"
      >
        {STATUS_CFG[report.status].label}
      </Badge>

      <div className="min-w-0 flex-1 border-l border-brand-muted pl-3">
        <div className="line-clamp-1 pr-24 font-body text-sm font-semibold text-brand-ink">
          {reportTitle(report.title)}
        </div>
        <p
          id={detailsId}
          className={cn(
            'mt-1 flex flex-wrap items-center gap-x-1.5 font-body text-xs text-brand-ink',
            // Em ecrãs pequenos não há imagem para clicar: fica sempre visível.
            !shown && 'sm:hidden',
          )}
        >
          <span>{typeCfg.label}</span>
          {report.period && <span>- {report.period}</span>}
          <span>- {report.metrics.length} KPIs</span>
          {report.risks.length > 0 && (
            <span>- {report.risks.length} risco(s)</span>
          )}
          {report._count && <span>- {report._count.accessLogs} acessos</span>}
          {report.confidentiality === 'CONFIDENTIAL' && (
            <span className="flex items-center gap-1">
              - <Lock size={14} strokeWidth={1.75} aria-hidden /> Confidencial
            </span>
          )}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-body text-xs text-brand-ink">
          <span className="flex items-center gap-1.5">
            <Avatar
              name={report.generatedBy.fullName}
              url={report.generatedBy.avatarUrl ?? undefined}
              size="sm"
            />
            {report.generatedBy.fullName}
          </span>
          <span aria-hidden className="h-4 w-px bg-brand-muted" />
          <span className="flex items-center gap-1.5">
            <CalendarDays size={15} strokeWidth={2} aria-hidden />
            {fmtDate(report.createdAt)}
          </span>
          {redCount > 0 && (
            <Badge solid intent="danger" className="text-white">
              {redCount} em risco
            </Badge>
          )}
        </div>
      </div>

      <div className="relative ml-auto flex gap-3 self-end">
        <DeleteReportButton
          reportId={report.id}
          status={report.status}
          className="rounded-pill border border-brand-line bg-brand-soft px-4 text-brand-ink"
        />
      </div>
    </Card>
  );
}
