// components/roi-impact/WalletStat.tsx
// Carteira ilustrada com dinheiro a sair, independente (sem cartão/caixa à
// volta): rótulo por cima, carteira ao centro e valor por baixo.

import { RingArc } from '@/components/ui/RingArc';
import { CountUp } from '@/components/ui/CountUp';
import { DonutSpin } from '@/components/ui/DonutSpin';
import Image from 'next/image';

type WalletTone = 'blue' | 'green' | 'orange' | 'red';
type WalletMoney = 'bills' | 'coins' | 'stack' | 'mixed' | 'fan';

// Mesmas cores do NavyStatCard (corpo, aba mais escura, texto do valor)
const TONES: Record<WalletTone, { body: string; flap: string }> = {
  blue: { body: '#1877F2', flap: '#0F55B8' },
  green: { body: '#218653', flap: '#155C39' },
  orange: { body: '#E99A16', flap: '#B3740B' },
  red: { body: '#EF4657', flap: '#B52C3B' },
};

// Azul marinho do valor quando a carteira é a imagem (carteira.png)
const NAVY = '#0F1F3D';

const ZOOM =
  'transition-transform duration-200 ease-out hover:scale-[1.06] motion-reduce:hover:scale-100';

interface BillProps {
  x: number;
  y: number;
  r: number;
}

function Bill({ x, y, r }: BillProps) {
  return (
    <g transform={`rotate(${r} ${x + 22} ${y + 12})`}>
      <rect x={x} y={y} width="44" height="24" rx="3" fill="#7BC47F" />
      <rect
        x={x + 3}
        y={y + 3}
        width="38"
        height="18"
        rx="2"
        fill="none"
        stroke="#4E9A53"
        strokeWidth="1.5"
      />
      <circle cx={x + 22} cy={y + 12} r="5" fill="#4E9A53" />
    </g>
  );
}

function Coin({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r="9"
        fill="#F2C230"
        stroke="#C99A0E"
        strokeWidth="1.5"
      />
      <circle
        cx={x}
        cy={y}
        r="5"
        fill="none"
        stroke="#C99A0E"
        strokeWidth="1.2"
      />
    </g>
  );
}

function Money({ kind }: { kind: WalletMoney }) {
  switch (kind) {
    case 'coins':
      return (
        <>
          <Coin x={30} y={26} />
          <Coin x={50} y={18} />
          <Coin x={70} y={26} />
        </>
      );
    case 'stack':
      return (
        <>
          <Bill x={28} y={24} r={0} />
          <Bill x={30} y={16} r={0} />
          <Bill x={32} y={8} r={0} />
        </>
      );
    case 'mixed':
      return (
        <>
          <Bill x={26} y={12} r={-8} />
          <Coin x={78} y={22} />
        </>
      );
    case 'fan':
      return (
        <>
          <Bill x={22} y={14} r={-18} />
          <Bill x={34} y={8} r={0} />
          <Bill x={46} y={14} r={18} />
        </>
      );
    default:
      return (
        <>
          <Bill x={24} y={14} r={-6} />
          <Bill x={44} y={10} r={6} />
        </>
      );
  }
}

export interface WalletStatProps {
  label: string;
  value: string | number;
  /** Linha secundária opcional (contexto do valor). */
  sub?: string;
  tone: WalletTone;
  money: WalletMoney;
  /** Efeito zoom ao passar o cursor (como o NavyStatCard). */
  zoom?: boolean;
  /** Imagem que substitui a carteira SVG (ex.: /images/carteira.png). */
  image?: string;
  /** Selo de visto verde sobre a carteira (ex.: pagamentos concluídos). */
  check?: boolean;
  /** Aproxima o título da carteira (título alinhado ao fundo, sem folga). */
  tight?: boolean;
  /** Valor na letra padrão da plataforma (font-body) e a preto. */
  plainValue?: boolean;
}

export function WalletStat({
  label,
  value,
  tone,
  money,
  sub,
  zoom = false,
  image,
  check = false,
  tight = false,
  plainValue = false,
}: WalletStatProps) {
  const t = TONES[tone];
  return (
    <div
      className={`flex flex-col items-center gap-1 text-center ${zoom ? ZOOM : ''}`}
    >
      <h3
        className={`min-h-[2.5rem] font-body text-sm font-semibold leading-tight text-brand-ink ${tight ? 'flex items-end justify-center' : ''}`}
      >
        {label}
      </h3>
      {image ? (
        <div className={`relative ${tight ? '-mt-1' : ''}`}>
          <Image
            src={image}
            alt={label}
            width={120}
            height={108}
            className="h-[100px] w-auto object-contain"
          />
          {check && (
            <svg
              width="36"
              height="36"
              viewBox="0 0 36 36"
              aria-hidden="true"
              className="absolute -bottom-1 -right-3 drop-shadow-md"
            >
              <circle
                cx="18"
                cy="18"
                r="16"
                fill="#218653"
                stroke="#fff"
                strokeWidth="3"
              />
              <path
                d="M10.5 18.5l5 5 10-11"
                fill="none"
                stroke="#fff"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>
      ) : (
        <svg
          width="120"
          height="100"
          viewBox="0 0 120 100"
          role="img"
          aria-label={label}
        >
          <Money kind={money} />
          <rect x="8" y="38" width="100" height="56" rx="10" fill={t.body} />
          <path
            d="M8 48a10 10 0 0 1 10-10h80a10 10 0 0 1 10 10v6H8z"
            fill={t.flap}
          />
          <rect x="78" y="58" width="42" height="24" rx="8" fill={t.flap} />
          <circle cx="92" cy="70" r="4.5" fill="#fff" />
        </svg>
      )}
      <p
        className={`text-2xl font-bold leading-none ${plainValue ? 'font-body text-black' : 'font-display'}`}
        style={plainValue ? undefined : { color: image ? NAVY : t.body }}
      >
        {value}
      </p>
      {sub && (
        <p className="font-body text-xs leading-tight text-ink-muted">{sub}</p>
      )}
    </div>
  );
}

export interface RoiDonutStatProps {
  label: string;
  roi: number | null | undefined;
  zoom?: boolean;
  /** Cor fixa do arco e do valor (omisso: azul; vermelho se negativo). */
  tone?: WalletTone;
  /** Linha secundária opcional (contexto do valor). */
  sub?: string;
  /** Aproxima o título do donut (alinha com carteiras `tight`). */
  tight?: boolean;
}

/** Donut com uma percentagem (ex.: ROI); mesmo esqueleto do WalletStat. */
export function RoiDonutStat({
  label,
  roi,
  zoom = false,
  tone,
  sub,
  tight = false,
}: RoiDonutStatProps) {
  const size = 100;
  const stroke = 14;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const has = roi != null;
  const pct = !has ? 0 : roi < 0 ? 100 : Math.min(100, roi);
  const color = !has
    ? '#9CA3AF'
    : tone
      ? TONES[tone].body
      : roi < 0
        ? '#EF4657'
        : '#1877F2';

  return (
    <div
      className={`flex flex-col items-center gap-1 text-center ${zoom ? ZOOM : ''}`}
    >
      <h3
        className={`min-h-[2.5rem] font-body text-sm font-semibold leading-tight text-brand-ink ${tight ? 'flex items-end justify-center' : ''}`}
      >
        {label}
      </h3>
      <div className="relative" style={{ width: size, height: 100 }}>
        <DonutSpin>
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label={has ? `${label}: ${roi}%` : `${label}: sem dados`}
            className="-rotate-90"
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="#E5ECF6"
              strokeWidth={stroke}
            />
            {pct > 0 && (
              <RingArc
                replay
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={color}
                strokeWidth={stroke}
                strokeLinecap="round"
                dash={`${(pct / 100) * circ} ${circ}`}
                circ={circ}
              />
            )}
          </svg>
        </DonutSpin>
      </div>
      <p
        className="font-display text-2xl font-bold leading-none"
        style={{ color }}
      >
        {has ? <CountUp value={`${roi}%`} /> : '—'}
      </p>
      {sub && (
        <p className="font-body text-xs leading-tight text-ink-muted">{sub}</p>
      )}
    </div>
  );
}
