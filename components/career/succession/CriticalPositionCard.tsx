// components/career/succession/CriticalPositionCard.tsx
// Card de uma posição crítica na lista de Sucessão — desenho fiel a
// public/images/sucess.jpeg: painel azul-marinho com diagonal luminosa,
// pessoas ao fundo à direita, risco com ponto, titular e
// nº de sucessores, cobertura e faixa branca de alerta. Mostra toda a
// informação da posição sem truncar (texto quebra em várias linhas).
import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import { AlertTriangle, User, Users, UsersRound } from 'lucide-react';
import { cn } from '@/lib/cn';
import {
  BUSINESS_IMPACT_LABEL,
  COVERAGE_LABEL,
  REPLACEMENT_TIME_LABEL,
  RISK_LABEL,
} from './constants';
import type { CriticalPositionEntry } from './types';

// Cor do ponto de risco (verde / âmbar / vermelho).
const RISK_DOT: Record<string, string> = {
  LOW: '#34D399',
  MEDIUM: '#FBBF24',
  HIGH: '#F04438',
  CRITICAL: '#F04438',
};

export interface CriticalPositionCardProps {
  position: CriticalPositionEntry;
  selected: boolean;
  onSelect: () => void;
}

export function CriticalPositionCard(
  props: ComponentProps<typeof CriticalPositionCardBody>,
) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <CriticalPositionCardBody {...props} />
    </Lift>
  );
}

function CriticalPositionCardBody({
  position: cp,
  selected,
  onSelect,
}: CriticalPositionCardProps) {
  const titular = cp.position.users?.[0]?.fullName;
  const successors = cp._count.successionPlans;

  return (
    <div
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        'relative cursor-pointer overflow-hidden rounded-[22px] bg-[#071433] text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6EFD]/50',
        selected && 'ring-2 ring-[#0D6EFD] ring-offset-2',
      )}
    >
      {/* Fundo: pessoas à direita, separadas do painel por uma diagonal luminosa */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-0 w-[40%] bg-cover bg-center"
        style={{ backgroundImage: 'url(/images/succession-people.jpg)' }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#3B82F6]"
        style={{ clipPath: 'polygon(0 0, 78% 0, 63.5% 100%, 0 100%)' }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-[#0A1B3F] via-[#0B2352] to-[#071433]"
        style={{ clipPath: 'polygon(0 0, 77.4% 0, 62.9% 100%, 0 100%)' }}
      />

      <div className="relative w-[68%] py-5 pl-5">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1 break-words font-body text-xl font-extrabold leading-tight">
            {cp.position.name}
          </div>
          <span className="flex shrink-0 items-center gap-1.5 pt-1 font-body text-sm font-bold">
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 rounded-full"
              style={{ backgroundColor: RISK_DOT[cp.exitRisk] }}
            />
            {RISK_LABEL[cp.exitRisk]}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-body text-sm text-white/90">
          <span className="inline-flex min-w-0 items-center gap-2">
            <User size={16} strokeWidth={1.75} className="shrink-0" />
            <span className="break-words">{titular ?? 'Sem titular'}</span>
          </span>
          <span aria-hidden="true" className="h-5 w-px bg-white/30" />
          <span className="inline-flex items-center gap-2">
            <Users size={16} strokeWidth={1.75} className="shrink-0" />
            {successors} sucessor(es)
          </span>
        </div>

        <div className="mt-3 h-px bg-[#2F7BF5]/80" />

        <div className="mt-3 flex items-center gap-3 rounded-[14px] bg-white/[0.07] px-4 py-2.5 font-body text-sm">
          <UsersRound size={20} strokeWidth={1.5} className="shrink-0" />
          {COVERAGE_LABEL[cp.coverageStatus]}
        </div>

        {/* Restante informação da posição crítica, em pares rótulo/valor */}
        <dl className="mt-3 divide-y divide-white/10 rounded-[14px] bg-white/[0.05] px-4 font-body text-xs">
          <div className="grid grid-cols-2 gap-x-4 py-2.5">
            <InfoItem
              label="Impacto no negócio"
              value={BUSINESS_IMPACT_LABEL[cp.businessImpact]}
            />
            <InfoItem
              label="Tempo de substituição"
              value={REPLACEMENT_TIME_LABEL[cp.replacementTime]}
            />
          </div>
          <div className="grid grid-cols-2 gap-x-4 py-2.5">
            <InfoItem
              label="Mínimo de sucessores"
              value={String(cp.minSuccessorsRequired)}
            />
            {cp.expectedExitDate && (
              <InfoItem
                label="Saída prevista"
                value={`${new Date(cp.expectedExitDate).toLocaleDateString('pt-AO')}${
                  cp.daysUntilExit !== null ? ` (${cp.daysUntilExit} dias)` : ''
                }`}
              />
            )}
          </div>
          {(cp.keyPersonRisk || cp.criticalReason) && (
            <div className="py-2.5">
              <InfoItem
                label={
                  cp.keyPersonRisk
                    ? 'Risco de pessoa-chave'
                    : 'Motivo da criticidade'
                }
                value={cp.criticalReason ?? 'Sim'}
              />
            </div>
          )}
        </dl>

        {cp.alert && (
          <div
            className="-ml-5 mt-4 flex items-center gap-3 bg-white py-3 pl-5 pr-6 font-body text-base font-bold text-[#A11A1A]"
            style={{
              clipPath: 'polygon(0 0, 100% 0, calc(100% - 14px) 100%, 0 100%)',
            }}
          >
            <AlertTriangle
              size={24}
              strokeWidth={2}
              className="shrink-0 text-[#D32027]"
            />
            <span className="break-words">{cp.alert}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-white/60">{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-semibold">{value}</dd>
    </div>
  );
}
