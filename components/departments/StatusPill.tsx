// Pílula de estado com as cores sólidas do AlertCard (solid) e letras brancas:
// Activo = success, Inactivo = danger, Arquivado = warning.
interface StatusPillProps {
  active: boolean;
  label?: string;
  /** estado explícito (ex.: ARCHIVED); sem ele usa `active` */
  status?: string;
  className?: string;
}

export function StatusPill({
  active,
  label,
  status,
  className = '',
}: StatusPillProps) {
  const bg =
    status === 'ARCHIVED'
      ? 'bg-warning'
      : active
        ? 'bg-success'
        : 'bg-danger';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${bg} ${className}`}
    >
      {label ?? (active ? 'Activo' : 'Inactivo')}
    </span>
  );
}
