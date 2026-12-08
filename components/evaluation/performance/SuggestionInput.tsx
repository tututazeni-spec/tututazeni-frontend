// components/evaluation/performance/SuggestionPicker.tsx
// Lista de sugestões para campos de texto livre: escolher uma opção preenche o
// campo; o texto continua editável (ou pode escrever-se tudo à mão).

'use client';

import { useState } from 'react';
import { Popover } from 'radix-ui';
import { ChevronDown } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';

export const ACTION_SUGGESTIONS = [
  'Inscrever em formação específica',
  'Atribuir um mentor ou coach',
  'Acompanhamento mensal com o gestor',
  'Atribuir um projeto de maior responsabilidade',
  'Praticar com tarefas supervisionadas',
  'Partilhar boas práticas com a equipa',
  'Rever prioridades e planeamento semanal',
  'Pedir feedback regular a colegas e clientes',
];

export const OBJECTIVE_SUGGESTIONS = [
  'Melhorar a qualidade das entregas',
  'Cumprir os prazos de forma consistente',
  'Reforçar a competência técnica',
  'Melhorar a comunicação com a equipa',
  'Aumentar a autonomia na tomada de decisão',
  'Desenvolver capacidades de liderança',
  'Aumentar a produtividade e o foco',
  'Preparar a progressão de carreira',
];

export const INDICATOR_SUGGESTIONS = [
  'Cumprimento de 100% dos prazos acordados',
  'Redução de erros ou retrabalho',
  'Formação concluída com aprovação',
  'Melhoria da avaliação na próxima revisão',
  'Feedback positivo de colegas e clientes',
  'Objetivos do trimestre atingidos',
  'Aumento do volume ou da qualidade das entregas',
  'Aplicação comprovada na prática do dia a dia',
];

interface SuggestionInputProps {
  id: string;
  value: string;
  options: string[];
  maxLength?: number;
  /** Caixa de texto de várias linhas (Ação/Objetivo); por omissão, uma linha. */
  multiline?: boolean;
  onChange: (value: string) => void;
}

/**
 * Campo que se escreve à mão (sempre visível) e que tem, por baixo, uma lista
 * de sugestões: escolher uma preenche o campo, que continua editável.
 */
export function SuggestionInput({
  id,
  value,
  options,
  maxLength = 2000,
  multiline,
  onChange,
}: SuggestionInputProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-1.5">
      {multiline ? (
        <Textarea
          id={id}
          rows={2}
          maxLength={maxLength}
          value={value}
          placeholder="Escreva aqui ou escolha da lista abaixo"
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input
          id={id}
          maxLength={maxLength}
          value={value}
          placeholder="Escreva aqui ou escolha da lista abaixo"
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <button
            type="button"
            aria-expanded={open}
            className="inline-flex cursor-pointer items-center gap-1.5 font-body text-xs font-semibold text-brand-ink"
          >
            Escolher da lista
            <ChevronDown size={14} strokeWidth={1.75} aria-hidden />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={4}
            collisionPadding={8}
            className="z-[700] max-h-64 w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-card border border-field bg-surface p-1 shadow-elevated"
          >
            <ul role="listbox" aria-label="Sugestões">
              {options.map((o) => (
                <li key={o} role="option" aria-selected={o === value}>
                  <button
                    type="button"
                    className="w-full cursor-pointer rounded-control px-3 py-2 text-left font-body text-sm text-brand-ink"
                    onClick={() => {
                      onChange(o);
                      setOpen(false);
                    }}
                  >
                    {o}
                  </button>
                </li>
              ))}
            </ul>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
