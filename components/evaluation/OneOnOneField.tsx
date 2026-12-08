// components/evaluation/OneOnOneField.tsx
// Campo da acta da conversa 1:1: lista de sugestões para escolher (cada escolha
// é acrescentada ao texto) e a caixa de texto para escrever à mão ou editar.

import { CalendarClock, type LucideIcon } from 'lucide-react';
import { DetailInfoRow } from '@/components/ui/DetailCardParts';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';

export type OneOnOneFieldKey =
  | 'discussionPoints'
  | 'strengths'
  | 'developmentAreas'
  | 'commitments'
  | 'objectivesSet'
  | 'actions';

export const ONE_ON_ONE_FIELDS: {
  key: OneOnOneFieldKey;
  label: string;
  options: string[];
}[] = [
  {
    key: 'discussionPoints',
    label: 'Pontos discutidos',
    options: [
      'Desempenho no período',
      'Cumprimento de objetivos',
      'Qualidade do trabalho entregue',
      'Trabalho em equipa e comunicação',
      'Carga de trabalho e prioridades',
      'Desenvolvimento e carreira',
      'Feedback recebido de colegas e clientes',
      'Motivação e bem-estar',
    ],
  },
  {
    key: 'strengths',
    label: 'Pontos fortes',
    options: [
      'Comprometimento e responsabilidade',
      'Qualidade técnica',
      'Comunicação clara',
      'Colaboração com a equipa',
      'Iniciativa e proatividade',
      'Resolução de problemas',
      'Cumprimento de prazos',
      'Capacidade de aprendizagem',
    ],
  },
  {
    key: 'developmentAreas',
    label: 'Áreas de desenvolvimento',
    options: [
      'Gestão do tempo e prioridades',
      'Comunicação e apresentação',
      'Competências técnicas',
      'Liderança e influência',
      'Planeamento e organização',
      'Autonomia na tomada de decisão',
      'Receção e aplicação de feedback',
      'Trabalho colaborativo',
    ],
  },
  {
    key: 'commitments',
    label: 'Compromissos',
    options: [
      'Cumprir os prazos acordados',
      'Partilhar o ponto de situação com regularidade',
      'Pedir ajuda quando surgirem bloqueios',
      'Aplicar o feedback recebido',
      'Participar nas formações indicadas',
      'Documentar o trabalho realizado',
    ],
  },
  {
    key: 'objectivesSet',
    label: 'Objetivos definidos',
    options: [
      'Melhorar os resultados do próximo período',
      'Concluir a formação recomendada',
      'Assumir um projeto de maior responsabilidade',
      'Reforçar uma competência-chave',
      'Melhorar a qualidade das entregas',
      'Apoiar a integração de novos colegas',
    ],
  },
  {
    key: 'actions',
    label: 'Ações',
    options: [
      'Inscrever em formação',
      'Agendar acompanhamento mensal',
      'Atribuir mentor',
      'Rever objetivos no próximo mês',
      'Partilhar feedback com a equipa',
      'Atualizar o plano de desenvolvimento',
    ],
  },
];

interface OneOnOneFieldProps {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}

export function OneOnOneField({
  label,
  options,
  value,
  onChange,
}: OneOnOneFieldProps) {
  const add = (option: string) => {
    const lines = value.split('\n').map((l) => l.trim());
    if (lines.includes(option)) return;
    onChange(value.trim() ? `${value.trimEnd()}\n${option}` : option);
  };

  return (
    <div className="space-y-2">
      {/* `key` repõe a lista vazia depois de cada escolha. */}
      <Select
        key={value}
        items={options.map((o) => ({ value: o, label: o }))}
        placeholder={`${label} — escolher da lista`}
        onValueChange={add}
        className="w-full"
      />
      <Textarea
        placeholder={`${label} — ou escreva aqui`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

interface OneOnOneSummaryProps {
  minutes?: string | null;
  actionItems?: string | null;
  nextMeetingDate?: string | null;
}

function parseMinutes(raw?: string | null): Record<string, string> {
  if (!raw) return {};
  try {
    const v = JSON.parse(raw);
    return v && typeof v === 'object' ? v : { observations: String(raw) };
  } catch {
    return { observations: raw };
  }
}

/** Teor da conversa já registada (só leitura): fichas em duas colunas. */
export function OneOnOneSummary({
  minutes,
  actionItems,
  nextMeetingDate,
}: OneOnOneSummaryProps) {
  const m = parseMinutes(minutes);
  const rows: {
    key: string;
    label: string;
    icon?: LucideIcon;
    text?: string | null;
  }[] = [
    ...ONE_ON_ONE_FIELDS.map((f) => ({
      key: f.key,
      label: f.label,
      text: f.key === 'actions' ? actionItems : m[f.key],
    })),
    {
      key: 'observations',
      label: 'Observações',
      text: m.observations,
    },
    {
      key: 'next',
      label: 'Próxima reunião',
      icon: CalendarClock,
      text: nextMeetingDate
        ? new Date(nextMeetingDate).toLocaleDateString('pt')
        : null,
    },
  ];
  return (
    <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {rows.map((r) => {
        const lines = (r.text ?? '')
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        return r.icon ? (
          <DetailInfoRow key={r.key} icon={r.icon} label={r.label}>
            {lines.length === 0 ? (
              '—'
            ) : lines.length === 1 ? (
              lines[0]
            ) : (
              <ul className="list-disc space-y-0.5 pl-4">
                {lines.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            )}
          </DetailInfoRow>
        ) : (
          <div key={r.key} className="text-sm">
            <div className="font-semibold">{r.label}</div>
            <div className="break-words">
              {lines.length === 0 ? (
                '—'
              ) : lines.length === 1 ? (
                lines[0]
              ) : (
                <ul className="list-disc space-y-0.5 pl-4">
                  {lines.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
