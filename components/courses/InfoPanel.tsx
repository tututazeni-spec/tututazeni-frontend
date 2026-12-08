// components/courses/InfoPanel.tsx
// Cartão escuro do detalhe do curso (design info.jpeg): medalhão com o ícone
// da secção à esquerda, divisória vertical, título com traço verde e o
// conteúdo à direita. Cada secção traz o seu próprio ícone.

'use client';

import { motion, useReducedMotion } from 'framer-motion';
import type { ComponentType, ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

type IconType = ComponentType<{ size?: number; strokeWidth?: number }>;

interface InfoPanelProps {
  title: string;
  /** Sem ícone, o medalhão e a divisória da esquerda não aparecem. */
  icon?: IconType;
  /** Pílula ao lado do título, p.ex. "3 módulos". */
  aside?: string;
  /** Medalhão mais pequeno, para colunas estreitas. */
  compact?: boolean;
  className?: string;
  children: ReactNode;
}

export function InfoPanel({
  title,
  icon: Icon,
  aside,
  compact = false,
  className,
  children,
}: InfoPanelProps) {
  const reduceMotion = useReducedMotion();
  return (
    <section
      className={`relative overflow-hidden rounded-panel bg-gradient-to-br from-[#0B1A3A] via-[#0F1F3D] to-[#14306B] text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)] ${className ?? ''}`}
    >
      {/* Canto verde, como no desenho */}
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-10 -left-10 h-24 w-40 -rotate-[18deg] bg-gradient-to-r from-[#16A34A] to-[#22C55E]/0"
      />
      <div
        className={`relative flex ${compact ? 'gap-4 p-4' : 'gap-5 p-5 sm:gap-6 sm:p-6'}`}
      >
        {Icon && (
          <div
            aria-hidden
            className={`hidden shrink-0 flex-col items-center justify-center border-r border-white/15 sm:flex ${compact ? 'w-[68px] pr-3' : 'w-24 pr-5'}`}
          >
            <motion.span
              initial={reduceMotion ? false : { scale: 0.4, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ amount: 0.4 }}
              transition={{ type: 'spring', stiffness: 260, damping: 14 }}
              className={`flex items-center justify-center rounded-full border-[5px] border-[#2563EB] bg-gradient-to-b from-[#1D4ED8] to-[#0F1F3D] text-white shadow-[0_0_28px_rgba(37,99,235,0.55)] ${compact ? 'h-[52px] w-[52px] border-4' : 'h-[76px] w-[76px]'}`}
            >
              <motion.span
                className="flex"
                initial={reduceMotion ? false : { rotate: -25, scale: 0.6 }}
                whileInView={{ rotate: 0, scale: 1 }}
                viewport={{ amount: 0.4 }}
                transition={{
                  type: 'spring',
                  stiffness: 220,
                  damping: 12,
                  delay: 0.15,
                }}
              >
                <Icon size={compact ? 24 : 34} strokeWidth={2} />
              </motion.span>
            </motion.span>
            <motion.span
              initial={reduceMotion ? false : { scaleX: 0.3, opacity: 0 }}
              whileInView={{ scaleX: 1, opacity: 1 }}
              viewport={{ amount: 0.4 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className={`mt-2 h-2 rounded-[50%] bg-[#2563EB]/60 blur-[1px] ${compact ? 'w-11' : 'w-16'}`}
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <h3 className="min-w-0 flex-1 break-words font-display text-xl font-bold leading-tight text-white sm:text-2xl">
              {title}
            </h3>
            {aside && (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white">
                {aside}
                <ChevronDown size={14} strokeWidth={2} />
              </span>
            )}
          </div>
          <span className="mb-4 mt-2 block h-[3px] w-20 rounded-full bg-gradient-to-r from-[#22C55E] to-[#22C55E]/0" />
          {children}
        </div>
      </div>
    </section>
  );
}

interface InfoRowProps {
  icon: IconType;
  label: string;
  value: ReactNode;
}

/** Linha "ícone · rótulo ········ valor" com divisória fina. */
export function InfoRow({ icon: Icon, label, value }: InfoRowProps) {
  return (
    <div className="flex items-center gap-3 border-b border-white/15 py-2.5 last:border-0">
      <Icon size={20} strokeWidth={1.75} />
      <dt className="min-w-0 flex-1 text-sm text-white/85">{label}</dt>
      <dd className="shrink-0 text-right text-sm font-bold text-white">
        {value}
      </dd>
    </div>
  );
}
