// components/ui/CountUp.tsx
// Efeito "números a contar": anima a parte numérica de um valor já formatado
// ("1.234", "72%", "1,5M Kz") de 0 até ao valor, sempre que entra no ecrã (repete ao subir ou descer), e
// de novo (a partir do valor anterior) quando o valor muda. Mantém prefixo,
// sufixo, separadores e casas decimais. Respeita prefers-reduced-motion.

'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { animate, useInView, useReducedMotion } from 'framer-motion';

interface Parsed {
  prefix: string;
  suffix: string;
  target: number;
  decimals: number;
  thousands: string;
  decimal: string;
}

const SEPS = /[.,\u00a0\u202f]/;

export function parseCountable(text: string): Parsed | null {
  const m = /^(\D*?)(\d[\d.,\u00a0\u202f]*\d|\d)([\s\S]*)$/.exec(text);
  if (!m) return null;
  const [, prefix, token, suffix] = m;
  // Datas, horas e fracções ("12/03", "10:30") não são contagens.
  if (/^[:/\-.]\d/.test(suffix)) return null;

  let decimal = '';
  const hasDot = token.includes('.');
  const hasComma = token.includes(',');
  if (hasDot && hasComma) {
    decimal = token.lastIndexOf('.') > token.lastIndexOf(',') ? '.' : ',';
  } else if (hasDot || hasComma) {
    const s = hasDot ? '.' : ',';
    const parts = token.split(s);
    // "1.234" (3 dígitos, 1 separador) é milhar; "1,5" / "12.34" é decimal.
    if (parts.length === 2 && parts[1].length !== 3) decimal = s;
  }
  const thousandsChar =
    [...token].find((c) => SEPS.test(c) && c !== decimal) ?? '';
  const intPart = decimal ? token.slice(0, token.lastIndexOf(decimal)) : token;
  const frac = decimal ? token.slice(token.lastIndexOf(decimal) + 1) : '';
  const target = Number(
    intPart.replace(/[^\d]/g, '') + (frac ? `.${frac}` : ''),
  );
  if (!Number.isFinite(target)) return null;
  return {
    prefix,
    suffix,
    target,
    decimals: frac.length,
    thousands: thousandsChar,
    decimal,
  };
}

function format(p: Parsed, n: number): string {
  const [int, frac] = Math.abs(n).toFixed(p.decimals).split('.');
  const grouped = p.thousands
    ? int.replace(/\B(?=(\d{3})+(?!\d))/g, p.thousands)
    : int;
  return `${p.prefix}${grouped}${frac ? p.decimal + frac : ''}${p.suffix}`;
}

export interface CountUpProps {
  value: ReactNode;
  /** Duração da contagem, em segundos. */
  duration?: number;
  className?: string;
}

export function CountUp({ value, duration = 1.1, className }: CountUpProps) {
  const isText = typeof value === 'string' || typeof value === 'number';
  const text = isText ? String(value) : '';
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { amount: 0.2 });
  const parsed = isText ? parseCountable(text) : null;
  const current = useRef(0);
  const animatable = !reduce && parsed !== null;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !animatable || !parsed) return;
    const node = el.firstChild;
    if (!node) return;
    if (!inView) {
      // Saiu do ecrã: volta a 0 para a contagem repetir quando voltar a entrar.
      current.current = 0;
      node.nodeValue = format(parsed, 0);
      return;
    }
    const controls = animate(current.current, parsed.target, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        current.current = v;
        node.nodeValue = format(parsed, v);
      },
      onComplete: () => {
        current.current = parsed.target;
        node.nodeValue = text;
      },
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, text, animatable, duration]);

  if (!isText) return <>{value}</>;
  // Sem animação: texto simples, sem elemento extra (não altera o DOM nem o layout).
  if (!animatable || !parsed) return <>{text}</>;
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden>
        {format(parsed, 0)}
      </span>
    </span>
  );
}
