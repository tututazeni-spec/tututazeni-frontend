// components/ui/NumberedStepper.tsx
// Stepper numerado dos modais por etapas: pílulas "1. Nome", a ativa em navy.
// Sem lógica: quem usa decide se deixa saltar para a etapa escolhida.

interface NumberedStepperProps {
  steps: readonly string[];
  current: number;
  onSelect: (index: number) => void;
  ariaLabel: string;
}

export function NumberedStepper({
  steps,
  current,
  onSelect,
  ariaLabel,
}: NumberedStepperProps) {
  return (
    <ol className="mt-4 flex flex-wrap gap-2" aria-label={ariaLabel}>
      {steps.map((label, i) => (
        <li key={label}>
          <button
            type="button"
            aria-current={i === current ? 'step' : undefined}
            onClick={() => onSelect(i)}
            className={
              i === current
                ? 'rounded-pill border-[1.5px] border-[#0F1F3D] bg-[#0F1F3D] px-3 py-1 font-body text-xs font-medium text-white'
                : 'rounded-pill border-[1.5px] border-border px-3 py-1 font-body text-xs text-ink-muted hover:border-[#0F1F3D]'
            }
          >
            {i + 1}. {label}
          </button>
        </li>
      ))}
    </ol>
  );
}
