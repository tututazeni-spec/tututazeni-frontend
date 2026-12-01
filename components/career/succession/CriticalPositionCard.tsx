// components/career/succession/CriticalPositionCard.tsx
// Card de uma posição crítica na lista de Sucessão — desenho fiel a
// public/images/sucess.jpeg: painel azul-marinho com diagonal luminosa,
// pessoas ao fundo à direita, ícone de coroa, risco com ponto, titular e
// nº de sucessores, cobertura e faixa branca de alerta. Mostra toda a
// informação da posição sem truncar (texto quebra em várias linhas).

import {
  AlertTriangle,
  Crown,
  User,
  Users,
  UsersRound,
} from 'lucide-react';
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

export function CriticalPositionCard({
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
          <span
            aria-hidden="true"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br from-[#2F7BF5] to-[#1457D6] shadow-[0_6px_16px_rgba(37,99,235,0.4)]"
          >
            <Crown size={28} strokeWidth={1.75} fill="#FFFFFF" stroke="#FFFFFF" />
          </span>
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

        {/* Restante informação da posição crítica */}
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 font-body text-xs">
          <div>
            <dt className="text-white/60">Impacto no negócio</dt>
            <dd className="font-semibold">
              {BUSINESS_IMPACT_LABEL[cp.businessImpact]}
            </dd>
          </div>
          <div>
            <dt className="text-white/60">Tempo de substituição</dt>
            <dd className="font-semibold">
              {REPLACEMENT_TIME_LABEL[cp.replacementTime]}
            </dd>
          </div>
          {cp.expectedExitDate && (
            <div>
              <dt className="text-white/60">Saída prevista</dt>
              <dd className="font-semibold">
                {new Date(cp.expectedExitDate).toLocaleDateString('pt-AO')}
                {cp.daysUntilExit !== null && ` (${cp.daysUntilExit} dias)`}
              </dd>
            </div>
          )}
          <div>
            <dt className="text-white/60">Mínimo de sucessores</dt>
            <dd className="font-semibold">{cp.minSuccessorsRequired}</dd>
          </div>
          {cp.keyPersonRisk && (
            <div className="col-span-2 font-semibold">Risco de pessoa-chave</div>
          )}
        </dl>
        {cp.criticalReason && (
          <p className="mt-2 break-words font-body text-xs text-white/80">
            {cp.criticalReason}
          </p>
        )}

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
