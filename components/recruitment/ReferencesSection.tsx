// components/recruitment/ReferencesSection.tsx
// Referências e validações da candidatura (spec 2.11): registar, pedir ao referente por
// e-mail (exige o consentimento do candidato, finalidade REFERENCE_CHECK), registar contacto
// telefónico e fechar com parecer. Verificações «obrigatórias» podem bloquear a proposta.

'use client';

import { useState } from 'react';
import { AlertCircle, Trash2 } from 'lucide-react';
import {
  useChecks,
  useCheckAction,
  useCreateCheck,
} from '@/hooks/useRecruitment';
import { useToast } from '@/providers/ToastProvider';
import { resolveBadge } from '@/lib/statusBadge';
import { Button, IconButton } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import {
  CHECK_KIND_LABEL,
  CHECK_STATUS,
  CHECK_VERDICT_LABEL,
} from './constants';
import type { ReferenceCheck } from './types';

function CheckRow({ c }: { c: ReferenceCheck }) {
  const notify = useToast();
  const act = useCheckAction();
  const [email, setEmail] = useState(
    c.refereeContact && c.refereeContact.includes('@') ? c.refereeContact : '',
  );
  const [verdict, setVerdict] = useState('');
  const [error, setError] = useState('');
  const st = resolveBadge(CHECK_STATUS, c.status);

  const run = (v: Parameters<typeof act.mutate>[0], ok: string) => {
    setError('');
    act.mutate(v, {
      onSuccess: () => notify({ title: ok, intent: 'success' }),
      onError: (e) =>
        setError(e.message || 'Não foi possível concluir a ação.'),
    });
  };

  return (
    <li className="rounded-card border border-border bg-surface p-3 font-body text-sm text-ink">
      <div className="flex flex-wrap items-center gap-2">
        <strong>{CHECK_KIND_LABEL[c.kind]}</strong>
        {c.refereeName && <span>· {c.refereeName}</span>}
        {c.refereeCompany && (
          <span className="text-ink-muted">({c.refereeCompany})</span>
        )}
        {c.mandatory && (
          <span className="rounded-pill bg-warning px-2 py-0.5 text-xs font-semibold text-white">
            Obrigatória
          </span>
        )}
        <span
          className={`rounded-pill px-2 py-0.5 text-xs font-semibold ${st.cls}`}
        >
          {st.label}
        </span>
        {c.verdict && (
          <span className="text-xs text-ink-muted">
            Parecer: {CHECK_VERDICT_LABEL[c.verdict]}
          </span>
        )}
        <IconButton
          className="ml-auto"
          icon={Trash2}
          label="Remover verificação"
          intent="ghostDanger"
          size="compact"
          type="button"
          onClick={() =>
            run({ id: c.id, kind: 'delete' }, 'Verificação removida')
          }
        />
      </div>

      {c.answers && (
        <dl className="mt-2 space-y-1 text-xs text-ink-muted">
          {Object.entries(c.answers).map(([k, v]) => (
            <div key={k}>
              <dt className="inline font-semibold">{k}: </dt>
              <dd className="inline">{v}</dd>
            </div>
          ))}
        </dl>
      )}

      {c.status !== 'COMPLETED' && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {c.kind === 'PROFESSIONAL_REFERENCE' && (
            <>
              <Input
                variant="underline"
                aria-label="E-mail do referente"
                type="email"
                className="w-56"
                placeholder="E-mail do referente"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button
                size="xs"
                intent="secondary"
                type="button"
                disabled={act.isPending || !email.trim()}
                onClick={() =>
                  run(
                    { id: c.id, kind: 'request', email: email.trim() },
                    'Questionário enviado ao referente',
                  )
                }
              >
                Pedir por e-mail
              </Button>
            </>
          )}
          <NativeSelect
            variant="underline"
            aria-label="Parecer"
            density="sm"
            value={verdict}
            onChange={(e) => setVerdict(e.target.value)}
          >
            <option value="">Parecer…</option>
            {Object.entries(CHECK_VERDICT_LABEL).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </NativeSelect>
          <Button
            size="xs"
            type="button"
            disabled={act.isPending || !verdict}
            onClick={() =>
              run(
                { id: c.id, kind: 'record', status: 'COMPLETED', verdict },
                'Verificação concluída',
              )
            }
          >
            Concluir
          </Button>
          <Button
            size="xs"
            intent="ghost"
            type="button"
            disabled={act.isPending}
            onClick={() =>
              run(
                { id: c.id, kind: 'record', status: 'NO_RESPONSE' },
                'Marcada sem resposta',
              )
            }
          >
            Sem resposta
          </Button>
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="mt-2 flex items-center gap-2 rounded-card bg-danger-subtle p-2 text-xs text-danger-ink"
        >
          <AlertCircle size={14} strokeWidth={1.75} />
          {error}
        </div>
      )}
    </li>
  );
}

export function ReferencesSection({
  applicationId,
}: {
  applicationId: string;
}) {
  const notify = useToast();
  const checks = useChecks(applicationId);
  const create = useCreateCheck();
  const [kind, setKind] = useState('PROFESSIONAL_REFERENCE');
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [mandatory, setMandatory] = useState(false);
  const [error, setError] = useState('');

  if (checks.isError) return null;

  return (
    <section aria-label="Referências e validações">
      <h4 className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
        Referências e validações
      </h4>
      {(checks.data?.length ?? 0) === 0 ? (
        <p className="mt-1 font-body text-sm text-ink-muted">
          Nenhuma verificação registada.
        </p>
      ) : (
        <ul className="mt-2 space-y-2">
          {checks.data?.map((c) => (
            <CheckRow key={c.id} c={c} />
          ))}
        </ul>
      )}

      <div className="mt-3 flex flex-wrap items-end gap-2">
        <NativeSelect
          variant="underline"
          aria-label="Tipo de verificação"
          density="sm"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
        >
          {Object.entries(CHECK_KIND_LABEL).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </NativeSelect>
        {kind === 'PROFESSIONAL_REFERENCE' && (
          <>
            <Input
              variant="underline"
              aria-label="Nome do referente"
              className="w-44"
              placeholder="Nome do referente"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              variant="underline"
              aria-label="Empresa"
              className="w-40"
              placeholder="Empresa"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </>
        )}
        <label className="flex items-center gap-1.5 font-body text-xs text-ink">
          <input
            type="checkbox"
            checked={mandatory}
            onChange={(e) => setMandatory(e.target.checked)}
          />
          Obrigatória
        </label>
        <Button
          size="sm"
          intent="secondary"
          type="button"
          disabled={create.isPending}
          onClick={() => {
            setError('');
            create.mutate(
              {
                applicationId,
                kind,
                refereeName: name.trim() || undefined,
                refereeCompany: company.trim() || undefined,
                mandatory,
              },
              {
                onSuccess: () => {
                  setName('');
                  setCompany('');
                  setMandatory(false);
                  notify({ title: 'Verificação registada', intent: 'success' });
                },
                onError: (e) =>
                  setError(e.message || 'Não foi possível registar.'),
              },
            );
          }}
        >
          Adicionar
        </Button>
      </div>
      {error && (
        <div
          role="alert"
          className="mt-2 flex items-center gap-2 rounded-card bg-danger-subtle p-2 text-sm text-danger-ink"
        >
          <AlertCircle size={14} strokeWidth={1.75} />
          {error}
        </div>
      )}
    </section>
  );
}
