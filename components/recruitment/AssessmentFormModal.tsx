// components/recruitment/AssessmentFormModal.tsx
// Criar/editar teste de recrutamento (spec 2.8): dados gerais e construtor de questões
// (escolha única/múltipla, verdadeiro/falso, resposta curta, código). Só rascunhos são
// editáveis; um teste ativo muda através de «Nova versão».

'use client';

import { useState } from 'react';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import {
  useAssessment,
  useSaveAssessment,
  type AssessmentInput,
} from '@/hooks/useRecruitment';
import { useToast } from '@/providers/ToastProvider';
import { Button, IconButton } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';
import type { ExerciseType } from '@/components/ai-tutor/exerciseTypes';
import { AiExercisePanel } from './AiExercisePanel';
import { aiToDescription, aiToQuestions } from './aiQuestions';
import { ASSESSMENT_TYPE_LABEL, QUESTION_TYPE_LABEL } from './constants';
import type {
  AssessmentDetail,
  AssessmentQuestion,
  QuestionType,
} from './types';

export interface AssessmentFormModalProps {
  /** Sem id = criar novo. */
  id?: string;
  onClose: () => void;
}

const LETTERS = 'abcdefghij';
const MAX_QUESTIONS = 100;
const MAX_DESCRIPTION = 3000;

/** A questão vazia com que um teste novo começa: a IA substitui-a. */
const isBlank = (q: AssessmentQuestion) =>
  !q.text.trim() && (q.options ?? []).every((o) => !o.text.trim());

function newQuestion(n: number): AssessmentQuestion {
  return {
    id: `q${Date.now().toString(36)}${n}`,
    type: 'SINGLE',
    text: '',
    points: 1,
    options: [
      { id: 'a', text: '' },
      { id: 'b', text: '' },
    ],
    correct: [],
  };
}

function QuestionEditor({
  q,
  index,
  onChange,
  onRemove,
}: {
  q: AssessmentQuestion;
  index: number;
  onChange: (q: AssessmentQuestion) => void;
  onRemove: () => void;
}) {
  const objective = q.type === 'SINGLE' || q.type === 'MULTIPLE';
  const setType = (type: QuestionType) =>
    onChange({
      ...q,
      type,
      correct: type === 'TRUE_FALSE' ? ['true'] : [],
      options:
        type === 'SINGLE' || type === 'MULTIPLE'
          ? (q.options?.length ?? 0) >= 2
            ? q.options
            : [
                { id: 'a', text: '' },
                { id: 'b', text: '' },
              ]
          : undefined,
    });
  const toggleCorrect = (optId: string) => {
    const cur = q.correct ?? [];
    if (q.type === 'SINGLE') return onChange({ ...q, correct: [optId] });
    onChange({
      ...q,
      correct: cur.includes(optId)
        ? cur.filter((x) => x !== optId)
        : [...cur, optId],
    });
  };

  return (
    <li className="space-y-3 rounded-card border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-body text-sm font-bold text-ink">
          Questão {index + 1}
        </span>
        <IconButton
          icon={Trash2}
          label={`Remover questão ${index + 1}`}
          intent="ghostDanger"
          size="compact"
          type="button"
          onClick={onRemove}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <FormField label="Tipo" htmlFor={`qt-${q.id}`}>
          <NativeSelect
            variant="underline"
            id={`qt-${q.id}`}
            className="w-full"
            value={q.type}
            onChange={(e) => setType(e.target.value as QuestionType)}
          >
            {Object.entries(QUESTION_TYPE_LABEL).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Pontos" htmlFor={`qp-${q.id}`}>
          <Input
            variant="underline"
            id={`qp-${q.id}`}
            type="number"
            min={1}
            max={100}
            value={q.points}
            onChange={(e) => onChange({ ...q, points: Number(e.target.value) })}
          />
        </FormField>
      </div>
      <FormField label="Enunciado *" htmlFor={`qx-${q.id}`}>
        <Textarea
          variant="underline"
          id={`qx-${q.id}`}
          rows={2}
          className="w-full"
          maxLength={3000}
          value={q.text}
          onChange={(e) => onChange({ ...q, text: e.target.value })}
        />
      </FormField>

      {objective && (
        <fieldset>
          <legend className="font-body text-sm font-semibold text-ink">
            Opções (marque {q.type === 'SINGLE' ? 'a certa' : 'as certas'})
          </legend>
          <ul className="mt-2 space-y-2">
            {(q.options ?? []).map((o) => (
              <li key={o.id} className="flex items-center gap-2">
                <input
                  type={q.type === 'SINGLE' ? 'radio' : 'checkbox'}
                  name={`correct-${q.id}`}
                  aria-label={`Opção ${o.id.toUpperCase()} correta`}
                  checked={(q.correct ?? []).includes(o.id)}
                  onChange={() => toggleCorrect(o.id)}
                />
                <Input
                  variant="underline"
                  aria-label={`Texto da opção ${o.id.toUpperCase()}`}
                  value={o.text}
                  maxLength={500}
                  onChange={(e) =>
                    onChange({
                      ...q,
                      options: (q.options ?? []).map((x) =>
                        x.id === o.id ? { ...x, text: e.target.value } : x,
                      ),
                    })
                  }
                />
                {(q.options?.length ?? 0) > 2 && (
                  <IconButton
                    icon={Trash2}
                    label={`Remover opção ${o.id.toUpperCase()}`}
                    intent="ghostDanger"
                    size="compact"
                    type="button"
                    onClick={() =>
                      onChange({
                        ...q,
                        options: (q.options ?? []).filter((x) => x.id !== o.id),
                        correct: (q.correct ?? []).filter((x) => x !== o.id),
                      })
                    }
                  />
                )}
              </li>
            ))}
          </ul>
          {(q.options?.length ?? 0) < 10 && (
            <Button
              className="mt-2"
              size="xs"
              intent="secondary"
              type="button"
              onClick={() => {
                const used = new Set((q.options ?? []).map((o) => o.id));
                const id = [...LETTERS].find((l) => !used.has(l));
                if (id)
                  onChange({
                    ...q,
                    options: [...(q.options ?? []), { id, text: '' }],
                  });
              }}
            >
              <Plus size={12} aria-hidden /> Opção
            </Button>
          )}
        </fieldset>
      )}

      {q.type === 'TRUE_FALSE' && (
        <FormField label="Resposta certa" htmlFor={`qc-${q.id}`}>
          <NativeSelect
            variant="underline"
            id={`qc-${q.id}`}
            className="w-full"
            value={q.correct?.[0] ?? 'true'}
            onChange={(e) => onChange({ ...q, correct: [e.target.value] })}
          >
            <option value="true">Verdadeiro</option>
            <option value="false">Falso</option>
          </NativeSelect>
        </FormField>
      )}

      {q.type === 'SHORT' && (
        <FormField
          label="Respostas aceites"
          htmlFor={`qs-${q.id}`}
          hint="Separadas por vírgula. Vazio = correção manual."
        >
          <Input
            variant="underline"
            id={`qs-${q.id}`}
            value={(q.correct ?? []).join(', ')}
            onChange={(e) =>
              onChange({
                ...q,
                correct: e.target.value
                  .split(',')
                  .map((x) => x.trim())
                  .filter(Boolean),
              })
            }
          />
        </FormField>
      )}
      {q.type === 'CODE' && (
        <p className="font-body text-xs text-ink-muted">
          Esta questão é corrigida manualmente pelo RH.
        </p>
      )}
    </li>
  );
}

const STEPS = ['Dados do teste', 'Questões'] as const;

function Form({
  initial,
  onClose,
}: {
  initial?: AssessmentDetail;
  onClose: () => void;
}) {
  const notify = useToast();
  const save = useSaveAssessment(initial?.id);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [type, setType] = useState<string>(initial?.type ?? 'TECHNICAL');
  const [time, setTime] = useState(
    initial?.timeLimitMinutes ? String(initial.timeLimitMinutes) : '',
  );
  const [pass, setPass] = useState(
    initial?.passScore != null ? String(initial.passScore) : '',
  );
  const [randomize, setRandomize] = useState(initial?.randomize ?? false);
  const [questions, setQuestions] = useState<AssessmentQuestion[]>(
    initial?.questions?.length ? initial.questions : [newQuestion(1)],
  );
  const [error, setError] = useState('');

  const numberOrUndef = (v: string) =>
    v.trim() === '' ? undefined : Number(v);

  const validateStep = (step: number): string => {
    if (step === 0) {
      if (!title.trim()) return 'Indique o título do teste.';
      const t = numberOrUndef(time);
      const p = numberOrUndef(pass);
      if (t !== undefined && (!Number.isInteger(t) || t < 1 || t > 480))
        return 'Tempo limite entre 1 e 480 minutos.';
      if (p !== undefined && (!Number.isInteger(p) || p < 0 || p > 100))
        return 'Nota mínima entre 0 e 100.';
      return '';
    }
    for (const [i, q] of questions.entries()) {
      const n = i + 1;
      if (!q.text.trim()) return `Escreva o enunciado da questão ${n}.`;
      if (!Number.isInteger(q.points) || q.points < 1)
        return `Pontos inválidos na questão ${n}.`;
      if (q.type === 'SINGLE' || q.type === 'MULTIPLE') {
        if ((q.options ?? []).some((o) => !o.text.trim()))
          return `Preencha todas as opções da questão ${n}.`;
        if ((q.correct ?? []).length === 0)
          return `Marque a resposta certa da questão ${n}.`;
      }
    }
    return '';
  };
  const stepper = useStepper(STEPS, validateStep);

  const addFromAi = (format: ExerciseType, content: unknown) => {
    setError('');
    if (format === 'SUMMARY' || format === 'STUDY_PLAN') {
      const text = aiToDescription(content);
      if (!text) return setError('A IA não devolveu texto. Tente de novo.');
      setDescription((d) =>
        [d.trim(), text].filter(Boolean).join('\n\n').slice(0, MAX_DESCRIPTION),
      );
      notify({
        title: 'Texto adicionado à descrição do teste (1.ª etapa)',
        intent: 'success',
      });
      return;
    }
    let n = 0;
    const made = aiToQuestions(
      format,
      content,
      () => `ai${Date.now().toString(36)}${(n += 1)}`,
    );
    if (made.length === 0) {
      return setError('A IA não devolveu perguntas válidas. Tente de novo.');
    }
    setQuestions((l) =>
      [...l.filter((q) => !isBlank(q)), ...made].slice(0, MAX_QUESTIONS),
    );
    notify({
      title: `${made.length} questão(ões) adicionada(s). Reveja antes de guardar.`,
      intent: 'success',
    });
  };

  const submit = () => {
    setError('');
    const problem = stepper.steps.map((_, i) => validateStep(i)).find(Boolean);
    if (problem) return setError(problem);
    const t = numberOrUndef(time);
    const p = numberOrUndef(pass);
    const body: AssessmentInput = {
      title: title.trim(),
      description: description.trim() || undefined,
      type,
      timeLimitMinutes: t,
      passScore: p,
      randomize,
      questions,
    };
    save.mutate(body, {
      onSuccess: () => {
        notify({
          title: initial ? 'Teste atualizado' : 'Teste criado em rascunho',
          intent: 'success',
        });
        onClose();
      },
      onError: (e) =>
        setError(e.message || 'Não foi possível guardar o teste.'),
    });
  };

  return (
    <>
      <ModalSteps stepper={stepper} />
      <div className="mt-5 space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink"
          >
            <AlertCircle size={16} strokeWidth={1.75} />
            {error}
          </div>
        )}
        <StepPanel stepper={stepper} index={0}>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Título *" htmlFor="as-title">
              <Input
                variant="underline"
                id="as-title"
                value={title}
                maxLength={200}
                onChange={(e) => setTitle(e.target.value)}
              />
            </FormField>
            <FormField label="Tipo" htmlFor="as-type">
              <NativeSelect
                variant="underline"
                id="as-type"
                className="w-full"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                {Object.entries(ASSESSMENT_TYPE_LABEL).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <FormField label="Tempo limite (min)" htmlFor="as-time">
              <Input
                variant="underline"
                id="as-time"
                type="number"
                min={1}
                max={480}
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </FormField>
            <FormField label="Nota mínima (0–100)" htmlFor="as-pass">
              <Input
                variant="underline"
                id="as-pass"
                type="number"
                min={0}
                max={100}
                value={pass}
                onChange={(e) => setPass(e.target.value)}
              />
            </FormField>
          </div>
          <FormField label="Descrição / instruções" htmlFor="as-desc">
            <Textarea
              variant="underline"
              id="as-desc"
              rows={2}
              className="w-full"
              maxLength={3000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FormField>
          <label className="flex items-center gap-2 font-body text-sm text-ink">
            <input
              type="checkbox"
              checked={randomize}
              onChange={(e) => setRandomize(e.target.checked)}
            />
            Aleatorizar a ordem das questões
          </label>
        </StepPanel>

        <StepPanel stepper={stepper} index={1}>
          <AiExercisePanel onGenerated={addFromAi} />
          <ol className="space-y-3">
            {questions.map((q, i) => (
              <QuestionEditor
                key={q.id}
                q={q}
                index={i}
                onChange={(nq) =>
                  setQuestions((l) => l.map((x) => (x.id === q.id ? nq : x)))
                }
                onRemove={() =>
                  setQuestions((l) =>
                    l.length > 1 ? l.filter((x) => x.id !== q.id) : l,
                  )
                }
              />
            ))}
          </ol>
          {questions.length < MAX_QUESTIONS && (
            <Button
              intent="secondary"
              size="sm"
              type="button"
              onClick={() =>
                setQuestions((l) => [...l, newQuestion(l.length + 1)])
              }
            >
              <Plus size={14} aria-hidden /> Adicionar questão
            </Button>
          )}
        </StepPanel>

        <StepFooter stepper={stepper} onCancel={onClose}>
          <Button type="button" disabled={save.isPending} onClick={submit}>
            {save.isPending ? 'A guardar…' : 'Guardar'}
          </Button>
        </StepFooter>
      </div>
    </>
  );
}

export function AssessmentFormModal({ id, onClose }: AssessmentFormModalProps) {
  const query = useAssessment(id ?? null);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={id ? 'Editar teste' : 'Novo teste'}
        description="Teste de recrutamento enviado ao candidato por link único."
        className="max-h-[90vh] max-w-3xl overflow-y-auto"
      >
        {id ? (
          <QueryBoundary
            query={query}
            errorTitle="Não foi possível carregar o teste"
          >
            {(a) => <Form initial={a} onClose={onClose} />}
          </QueryBoundary>
        ) : (
          <Form onClose={onClose} />
        )}
      </ModalContent>
    </Modal>
  );
}
