'use client';

// Realização do teste pelo candidato (por link único). O servidor controla tempo,
// tentativas e validade; aqui há só o temporizador visual e o envio das respostas.
// As respostas certas nunca chegam ao browser.

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Timer } from 'lucide-react';
import { careersFetch } from '@/lib/careersApi';
import { PublicShell } from '@/components/recruitment/public/PublicShell';
import type { PublicAssessment } from '@/components/recruitment/types';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';

type Answers = Record<string, string | string[]>;

export default function CandidateAssessmentPage() {
  const { token } = useParams<{ token: string }>();
  const path = `/assessments/${encodeURIComponent(token)}`;
  const [test, setTest] = useState<PublicAssessment | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [left, setLeft] = useState<number | null>(null);

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await careersFetch(`${path}/submit`, {
        method: 'POST',
        body: { answers },
      });
      setDone(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const start = async () => {
    setBusy(true);
    setError('');
    try {
      setTest(
        await careersFetch<PublicAssessment>(`${path}/start`, {
          method: 'POST',
          body: {},
        }),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  // Temporizador: só apresentação; o servidor recusa submissões fora do tempo.
  useEffect(() => {
    if (!test?.timeLimitMinutes || done) return;
    const end =
      new Date(test.startedAt).getTime() + test.timeLimitMinutes * 60_000;
    const tick = () =>
      setLeft(Math.max(0, Math.floor((end - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [test, done]);

  const set = (id: string, v: string | string[]) =>
    setAnswers((a) => ({ ...a, [id]: v }));

  if (done) {
    return (
      <PublicShell>
        <div
          role="status"
          className="rounded-card border border-border bg-surface p-6 text-center"
        >
          <CheckCircle2
            className="mx-auto text-success"
            size={36}
            aria-hidden
          />
          <h1 className="mt-3 font-display text-xl font-bold text-ink">
            Teste submetido
          </h1>
          <p className="mt-2 font-body text-sm text-ink-muted">
            Obrigado. A equipa de recrutamento irá analisar as suas respostas e
            contactá-lo.
          </p>
        </div>
      </PublicShell>
    );
  }

  return (
    <PublicShell>
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink"
        >
          <AlertCircle size={16} strokeWidth={1.75} />
          {error}
        </div>
      )}

      {!test ? (
        <div className="rounded-card border border-border bg-surface p-6">
          <h1 className="font-display text-2xl font-bold text-ink">
            Teste de recrutamento
          </h1>
          <p className="mt-2 font-body text-sm text-ink-muted">
            Ao iniciar, o tempo começa a contar e só tem uma tentativa. Reserve
            um local tranquilo e não feche a página.
          </p>
          <Button
            className="mt-4"
            type="button"
            disabled={busy}
            onClick={() => void start()}
          >
            {busy ? 'A iniciar…' : 'Iniciar teste'}
          </Button>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
          className="space-y-6"
        >
          <div className="sticky top-0 z-10 flex items-center justify-between rounded-card border border-border bg-surface p-3">
            <h1 className="font-display text-lg font-bold text-ink">
              {test.title}
            </h1>
            {left !== null && (
              <span
                role="timer"
                aria-live="off"
                className={`inline-flex items-center gap-1 font-body text-sm font-semibold ${left < 60 ? 'text-danger' : 'text-ink'}`}
              >
                <Timer size={16} aria-hidden />
                {String(Math.floor(left / 60)).padStart(2, '0')}:
                {String(left % 60).padStart(2, '0')}
              </span>
            )}
          </div>
          {test.description && (
            <p className="font-body text-sm text-ink-muted">
              {test.description}
            </p>
          )}

          <ol className="space-y-5">
            {test.questions.map((q, idx) => (
              <li key={q.id}>
                <fieldset className="rounded-card border border-border bg-surface p-4">
                  <legend className="px-1 font-body text-sm font-semibold text-ink">
                    {idx + 1}. {q.text}{' '}
                    <span className="text-xs text-ink-muted">
                      ({q.points} pt)
                    </span>
                  </legend>
                  {q.type === 'SINGLE' && (
                    <div className="mt-2 space-y-2">
                      {q.options?.map((o) => (
                        <label
                          key={o.id}
                          className="flex items-center gap-2 font-body text-sm text-ink"
                        >
                          <input
                            type="radio"
                            name={q.id}
                            checked={answers[q.id] === o.id}
                            onChange={() => set(q.id, o.id)}
                          />
                          {o.text}
                        </label>
                      ))}
                    </div>
                  )}
                  {q.type === 'MULTIPLE' && (
                    <div className="mt-2 space-y-2">
                      {q.options?.map((o) => {
                        const cur =
                          (answers[q.id] as string[] | undefined) ?? [];
                        return (
                          <label
                            key={o.id}
                            className="flex items-center gap-2 font-body text-sm text-ink"
                          >
                            <input
                              type="checkbox"
                              checked={cur.includes(o.id)}
                              onChange={() =>
                                set(
                                  q.id,
                                  cur.includes(o.id)
                                    ? cur.filter((x) => x !== o.id)
                                    : [...cur, o.id],
                                )
                              }
                            />
                            {o.text}
                          </label>
                        );
                      })}
                    </div>
                  )}
                  {q.type === 'TRUE_FALSE' && (
                    <div className="mt-2 flex gap-4">
                      {(['true', 'false'] as const).map((v) => (
                        <label
                          key={v}
                          className="flex items-center gap-2 font-body text-sm text-ink"
                        >
                          <input
                            type="radio"
                            name={q.id}
                            checked={answers[q.id] === v}
                            onChange={() => set(q.id, v)}
                          />
                          {v === 'true' ? 'Verdadeiro' : 'Falso'}
                        </label>
                      ))}
                    </div>
                  )}
                  {(q.type === 'SHORT' || q.type === 'CODE') && (
                    <Textarea
                      aria-label={`Resposta à questão ${idx + 1}`}
                      rows={q.type === 'CODE' ? 8 : 2}
                      className={`mt-2 w-full ${q.type === 'CODE' ? 'font-mono' : ''}`}
                      maxLength={q.type === 'CODE' ? 20000 : 2000}
                      value={(answers[q.id] as string | undefined) ?? ''}
                      onChange={(e) => set(q.id, e.target.value)}
                    />
                  )}
                </fieldset>
              </li>
            ))}
          </ol>

          <Button type="submit" disabled={busy}>
            {busy ? 'A submeter…' : 'Submeter teste'}
          </Button>
        </form>
      )}
    </PublicShell>
  );
}
