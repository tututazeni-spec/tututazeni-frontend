// components/executive-reports/AlertBanner.tsx
// Faixa azul-marinho de um alerta executivo (public/images/regras2.jpeg):
// sino com contador, título, totais por gravidade, caixa do alerta e datas.
// O sino toca e mostra/oculta o texto; o ponto de exclamação expande as datas
// e o responsável; o resto da faixa abre o alerta.

'use client';

import { useId, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

import {
  Bell,
  CalendarDays,
  CircleAlert,
  Clock,
  UserRound,
  type LucideIcon,
} from 'lucide-react';

export interface AlertBannerCount {
  label: string;
  value: number;
  color: string;
}

export interface AlertBannerProps {
  counts: AlertBannerCount[];
  title: string;
  description: string;
  origin: string;
  /** Gravidade, estado e prazo ultrapassado deste alerta. */
  tags: string[];
  detectedAt: string;
  owner: string;
  dueDate: string;
  expanded: boolean;
  onToggle: () => void;
}

const RULE = 'rgba(255,255,255,0.45)';

export function AlertBanner({
  counts,
  title,
  description,
  origin,
  tags,
  detectedAt,
  owner,
  dueDate,
  expanded,
  onToggle,
}: AlertBannerProps) {
  const [showInfo, setShowInfo] = useState(true);
  const reduceMotion = useReducedMotion();
  const infoId = useId();
  const [showDates, setShowDates] = useState(false);
  const datesId = useId();
  const total = counts.reduce((sum, c) => sum + c.value, 0);

  return (
    <div
      className="relative flex flex-wrap items-center gap-x-4 gap-y-3 overflow-hidden rounded-card px-4 py-3 font-body text-white xl:flex-nowrap"
      style={{
        background:
          'linear-gradient(100deg, #001442 0%, #00205c 45%, #002a70 75%, #001a4f 100%)',
      }}
    >
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 1000 100"
        preserveAspectRatio="none"
      >
        <path d="M0 0H90L40 100H0Z" fill="#1e6bd6" opacity="0.18" />
        <path d="M600 0H690L640 100H550Z" fill="#1e6bd6" opacity="0.14" />
        <path d="M900 0H1000V60L930 100H850Z" fill="#1e8bff" opacity="0.2" />
        <path d="M955 100L1000 45V100Z" fill="#12c98a" />
      </svg>

      {/* Cobre a faixa toda: o sino fica por cima, com o seu próprio clique. */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-label={`${title}: ${expanded ? 'fechar' : 'abrir'} detalhe`}
        className="absolute inset-0 z-10 cursor-pointer rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
      />

      <button
        type="button"
        onClick={() => setShowInfo((v) => !v)}
        aria-expanded={showInfo}
        aria-controls={infoId}
        aria-label={showInfo ? 'Ocultar informação' : 'Mostrar informação'}
        className="relative z-20 flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center rounded-card border border-white/20 bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <motion.span
          className="flex"
          style={{ originY: 0 }}
          animate={
            reduceMotion ? undefined : { rotate: [0, 18, -15, 11, -7, 3, 0] }
          }
          transition={{ duration: 1.1, repeat: Infinity, repeatDelay: 2 }}
        >
          <Bell aria-hidden size={38} className="fill-white text-white" />
        </motion.span>
        {total > 0 && (
          <span
            className="absolute -right-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-bold"
            style={{ background: '#f5103c' }}
          >
            {total}
          </span>
        )}
      </button>
      <span
        aria-hidden
        className="relative hidden w-0.5 self-stretch rounded-full sm:block"
        style={{ background: '#12e07f' }}
      />

      <span className="relative block min-w-[14rem] flex-1">
        <span className="block text-lg font-bold leading-6">
          Alertas executivos
        </span>
        {/* Oculto mantém o espaço, para o resto da faixa não saltar. */}
        <motion.span
          id={infoId}
          className="block"
          initial={false}
          animate={
            showInfo
              ? { opacity: 1, x: 0, visibility: 'visible' }
              : { opacity: 0, x: -12, transitionEnd: { visibility: 'hidden' } }
          }
          transition={{ duration: reduceMotion ? 0 : 0.25 }}
        >
          <span className="block text-sm leading-5">{description}</span>
          <span className="block text-xs text-white/70">Origem: {origin}</span>
        </motion.span>
      </span>

      {counts.map((c) => (
        <span
          key={c.label}
          className="relative flex shrink-0 items-start gap-2 self-stretch border-l py-1 pl-4 pr-1"
          style={{ borderColor: RULE }}
        >
          <span
            aria-hidden
            className="mt-1.5 h-3 w-3 rounded-full"
            style={{ background: c.color }}
          />
          <span className="flex flex-col items-center text-sm">
            {c.label}
            <span className="text-base font-bold">{c.value}</span>
          </span>
        </span>
      ))}

      <span className="relative flex shrink-0 items-center gap-3 rounded-card border border-white/25 bg-white/10 px-4 py-3">
        <button
          type="button"
          onClick={() => setShowDates((v) => !v)}
          aria-expanded={showDates}
          aria-controls={datesId}
          aria-label={showDates ? 'Recolher datas' : 'Expandir datas'}
          className="relative z-20 flex shrink-0 cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <motion.span
            className="flex"
            animate={reduceMotion ? undefined : { scale: [1, 1.18, 1] }}
            transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 1.2 }}
          >
            <CircleAlert aria-hidden size={30} />
          </motion.span>
        </button>
        <span className="block">
          <span className="block text-sm font-bold">{title}</span>
          <span className="block text-xs">{tags.join(' • ')}</span>
        </span>
      </span>

      <span id={datesId} className="contents">
        <AnimatePresence initial={false}>
          {showDates && (
            <motion.span
              className="relative flex shrink-0 gap-4 overflow-hidden whitespace-nowrap"
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 'auto', opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.3 }}
            >
              <Column
                icon={CalendarDays}
                label="Detectado em"
                value={detectedAt}
              />
              <Column icon={UserRound} label="Responsável" value={owner} />
              <Column icon={Clock} label="Prazo" value={dueDate} />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </div>
  );
}

interface ColumnProps {
  icon: LucideIcon;
  label: string;
  value: string;
}

function Column({ icon: Icon, label, value }: ColumnProps) {
  return (
    <span
      className="relative flex shrink-0 flex-col items-center border-l pl-4 text-center text-xs"
      style={{ borderColor: RULE }}
    >
      <Icon
        aria-hidden
        size={22}
        className={Icon === UserRound ? 'mb-1 fill-white' : 'mb-1'}
      />
      {label}
      <span className="text-sm">{value}</span>
    </span>
  );
}
