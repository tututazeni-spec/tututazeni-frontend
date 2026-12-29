// components/executive-reports/NavyStat.tsx
// Coluna rótulo/valor dos cartões azul-marinho (NavyReportCard).

export interface NavyStatProps {
  label: string;
  value: string;
  tone?: 'good' | 'bad';
  /** Primeira coluna: encostada à esquerda, valor centrado sob o rótulo. */
  first?: boolean;
}

export function NavyStat({ label, value, tone, first }: NavyStatProps) {
  const color =
    tone === 'good' ? '#6ee7b7' : tone === 'bad' ? '#fda4b4' : '#fff';
  return (
    <div
      className={
        first ? 'flex flex-col items-start' : 'flex flex-col items-center px-2'
      }
    >
      <div className={first ? 'flex flex-col items-start' : 'contents'}>
        <dt
          className={
            first
              ? 'text-xs font-medium text-white'
              : 'text-center text-xs font-medium text-white'
          }
        >
          {label}
        </dt>
        <dd
          className="mt-0.5 min-w-full text-center text-lg font-bold"
          style={{ color }}
        >
          {value}
        </dd>
      </div>
    </div>
  );
}
