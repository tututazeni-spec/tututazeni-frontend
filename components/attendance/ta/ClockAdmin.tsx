// components/attendance/ta/ClockAdmin.tsx
// Aba 8.1 (ADMIN/RH) — terminais com chave de API e importação de ficheiro de relógio biométrico (CSV).

'use client';

import { useState } from 'react';
import { KeyRound, Power, RefreshCw, Upload } from 'lucide-react';
import { useTa, useTaMutation } from '@/hooks/useTimeAttendance';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { FormField } from '@/components/ui/FormField';
import { EmptyState } from '@/components/ui/EmptyState';
import { Section, TaModal } from './shared';
import { dateTimeOf } from './format';
import type { ClockDevice } from './types';

interface CreatedDevice extends ClockDevice {
  apiKey: string;
}

interface ImportResult {
  imported: number;
  skipped: number;
  errorCount: number;
  errors: Array<{ line: number; error: string }>;
}

export function ClockAdmin() {
  const notify = useToast();
  const devices = useTa<ClockDevice[]>('/clock/devices');
  const create = useTaMutation<
    { name: string; kind: string; location?: string },
    CreatedDevice
  >('post', '/clock/devices');
  const rotate = useTaMutation<string, { apiKey: string }>(
    'post',
    (id) => `/clock/devices/${id}/rotate-key`,
  );
  const toggle = useTaMutation<{ id: string; active: boolean }>(
    'patch',
    (b) => `/clock/devices/${b.id}/active`,
    ({ active }) => ({ active }),
  );
  const importCsv = useTaMutation<{ csv: string }, ImportResult>(
    'post',
    '/clock/import',
  );
  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState('');
  const [kind, setKind] = useState('TERMINAL');
  const [location, setLocation] = useState('');
  const [shownKey, setShownKey] = useState<string | null>(null);
  const [csv, setCsv] = useState('');
  const [result, setResult] = useState<ImportResult | null>(null);

  return (
    <div className="space-y-4">
      <Section
        title="Terminais e QR do local"
        hint="Cada terminal tem uma chave própria (cabeçalho x-device-key) para enviar marcações por API."
        actions={
          <Button size="sm" onClick={() => setShowNew(true)}>
            <KeyRound size={14} aria-hidden /> Novo terminal
          </Button>
        }
      >
        {(devices.data ?? []).length === 0 ? (
          <EmptyState variant="inline" title="Sem terminais registados" />
        ) : (
          <ul className="divide-y divide-border">
            {(devices.data ?? []).map((d) => (
              <li
                key={d.id}
                className="flex flex-wrap items-center gap-3 py-2 font-body text-sm"
              >
                <strong className="text-ink">{d.name}</strong>
                <span className="text-xs text-ink-muted">
                  {d.kind}
                  {d.location ? ` · ${d.location}` : ''} · chave {d.keyPrefix}…
                </span>
                <Badge intent={d.active ? 'success' : 'neutral'}>
                  {d.active ? 'Activo' : 'Desactivado'}
                </Badge>
                <span className="text-xs text-ink-muted">
                  Visto: {d.lastSeenAt ? dateTimeOf(d.lastSeenAt) : 'nunca'}
                </span>
                <div className="ml-auto flex gap-2">
                  <Button
                    size="xs"
                    intent="secondary"
                    onClick={() =>
                      rotate.mutate(d.id, {
                        onSuccess: (r) => setShownKey(r.apiKey),
                      })
                    }
                  >
                    <RefreshCw size={12} aria-hidden /> Nova chave
                  </Button>
                  <Button
                    size="xs"
                    intent="ghost"
                    onClick={() =>
                      toggle.mutate({ id: d.id, active: !d.active })
                    }
                  >
                    <Power size={12} aria-hidden />{' '}
                    {d.active ? 'Desactivar' : 'Activar'}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section
        title="Importar ficheiro do relógio biométrico"
        hint="CSV com «número de colaborador, data/hora[, tipo]». Duplicados são ignorados."
      >
        <div className="space-y-3">
          <input
            type="file"
            accept=".csv,text/csv,text/plain"
            aria-label="Ficheiro CSV"
            className="block font-body text-sm"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void f.text().then(setCsv);
            }}
          />
          <Textarea
            aria-label="Conteúdo do CSV"
            rows={5}
            placeholder={'1906,2027-02-10 08:02\n1906,2027-02-10 17:05'}
            value={csv}
            onChange={(e) => setCsv(e.target.value)}
          />
          <Button
            size="sm"
            disabled={!csv.trim()}
            loading={importCsv.isPending}
            onClick={() =>
              importCsv.mutate(
                { csv },
                {
                  onSuccess: (r) => {
                    setResult(r);
                    notify({
                      title: `${r.imported} marcações importadas`,
                      intent: 'success',
                    });
                  },
                },
              )
            }
          >
            <Upload size={14} aria-hidden /> Importar
          </Button>
          {result && (
            <div className="rounded-control bg-surface-sunken p-3 font-body text-sm text-ink">
              <p>
                Importadas: <strong>{result.imported}</strong> · Duplicadas
                ignoradas: <strong>{result.skipped}</strong> · Erros:{' '}
                <strong>{result.errorCount}</strong>
              </p>
              {result.errors.slice(0, 8).map((e) => (
                <p
                  key={`${e.line}-${e.error}`}
                  className="text-xs text-danger-ink"
                >
                  Linha {e.line}: {e.error}
                </p>
              ))}
            </div>
          )}
        </div>
      </Section>

      {showNew && (
        <TaModal
          open
          onClose={() => setShowNew(false)}
          title="Novo terminal"
          submitLabel="Criar terminal"
          disabled={name.trim().length < 2}
          loading={create.isPending}
          onSubmit={() =>
            create.mutate(
              {
                name: name.trim(),
                kind,
                location: location.trim() || undefined,
              },
              {
                onSuccess: (r) => {
                  setShownKey(r.apiKey);
                  setShowNew(false);
                  setName('');
                  setLocation('');
                },
              },
            )
          }
        >
          <FormField label="Nome" htmlFor="ta-dev-name">
            <Input
              id="ta-dev-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>
          <FormField label="Tipo" htmlFor="ta-dev-kind">
            <NativeSelect
              id="ta-dev-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              <option value="TERMINAL">Terminal de ponto</option>
              <option value="BIOMETRIC">Relógio biométrico</option>
              <option value="QR">QR do local</option>
            </NativeSelect>
          </FormField>
          <FormField label="Local" htmlFor="ta-dev-loc">
            <Input
              id="ta-dev-loc"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </FormField>
        </TaModal>
      )}

      {shownKey && (
        <TaModal
          open
          onClose={() => setShownKey(null)}
          title="Chave do terminal"
          description="Copie-a agora: por segurança, não voltará a ser mostrada."
        >
          <code className="block break-all rounded-control bg-surface-sunken p-3 font-mono text-sm text-ink">
            {shownKey}
          </code>
          <Button
            size="sm"
            intent="secondary"
            onClick={() => {
              void navigator.clipboard.writeText(shownKey);
              notify({ title: 'Chave copiada', intent: 'success' });
            }}
          >
            Copiar
          </Button>
        </TaModal>
      )}
    </div>
  );
}
