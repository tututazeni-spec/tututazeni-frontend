// components/integracoes/BiTab.tsx
// 19.10 Integração BI: datasets agregados (nunca uma linha por pessoa), pré-visualização, CSV e
// instruções para Power BI / Tableau com chave de API de leitura.
'use client';

import { useState } from 'react';
import { BarChart3, Copy, Download } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import { useBiCsv, useBiData, useBiDatasets } from '@/hooks/useIntegrations';
import { useToast } from '@/providers/ToastProvider';
import { t } from './i18n';
import { downloadText, errMsg, Panel, SectionTitle } from './shared';
import type { BiDataset } from './types';

function DatasetPreview({ ds }: { ds: BiDataset }) {
  const toast = useToast();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const q = useBiData(ds.code, from, to);
  const csv = useBiCsv();
  const url = `${window.location.origin}/api/public-api/bi/${ds.code}`;
  return (
    <Panel className="space-y-4">
      <SectionTitle title={t(ds.name)} hint={t(ds.description)} />
      {ds.monthly && (
        <div className="flex flex-wrap gap-3">
          <FormField label={t('Do mês (AAAA-MM)')} htmlFor="bi-from">
            <Input
              id="bi-from"
              placeholder="2026-01"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </FormField>
          <FormField label={t('Até ao mês (AAAA-MM)')} htmlFor="bi-to">
            <Input
              id="bi-to"
              placeholder="2026-12"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </FormField>
        </div>
      )}
      <QueryBoundary
        query={q}
        errorTitle={t('Não foi possível carregar o dataset.')}
      >
        {(d) => {
          const rows = d.rows ?? [];
          return rows.length === 0 ? (
            <p className="font-body text-sm text-ink-muted">
              {t('Sem dados para este dataset.')}
            </p>
          ) : (
            <div className="max-h-96 overflow-auto">
              <Table>
                <TableHead>
                  <TableRow>
                    {ds.fields.map((f) => (
                      <TableHeaderCell key={f.key}>
                        {t(f.label)}
                      </TableHeaderCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.slice(0, 100).map((r, i) => (
                    <TableRow key={i}>
                      {ds.fields.map((f) => (
                        <TableCell key={f.key}>
                          {String(r[f.key] ?? '')}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          );
        }}
      </QueryBoundary>
      <div className="flex flex-wrap gap-2">
        <Button
          intent="secondary"
          loading={csv.isPending}
          onClick={() =>
            csv.mutate(
              { code: ds.code, from, to },
              {
                onSuccess: (r) =>
                  r.content &&
                  downloadText(r.filename ?? `${ds.code}.csv`, r.content),
                onError: (e) => toast({ title: errMsg(e), intent: 'danger' }),
              },
            )
          }
        >
          <Download size={14} aria-hidden /> {t('Descarregar CSV')}
        </Button>
        <Button
          intent="secondary"
          onClick={() =>
            void navigator.clipboard
              .writeText(url)
              .then(() =>
                toast({ title: t('URL copiado.'), intent: 'success' }),
              )
          }
        >
          <Copy size={14} aria-hidden /> {t('Copiar URL do conector')}
        </Button>
      </div>
    </Panel>
  );
}

export function BiTab() {
  const q = useBiDatasets();
  const [code, setCode] = useState<string | null>(null);
  return (
    <div className="space-y-6">
      <Panel className="space-y-2 font-body text-sm text-ink">
        <SectionTitle title={t('Ligar o Power BI ou o Tableau')} />
        <ol className="list-decimal space-y-1 pl-5 text-ink-muted">
          <li>
            {t(
              'Crie uma chave de API com permissão de leitura no separador «API Management».',
            )}
          </li>
          <li>
            {t(
              'No Power BI/Tableau escolha «Web» e cole o URL do dataset (botão «Copiar URL do conector»).',
            )}
          </li>
          <li>
            {t(
              'Envie a chave no cabeçalho X-API-Key e acrescente ?format=csv se a ferramenta preferir CSV.',
            )}
          </li>
        </ol>
        <p className="text-ink-muted">
          {t(
            'Só são expostos dados agregados da sua empresa; cada leitura fica registada na auditoria.',
          )}
        </p>
      </Panel>
      <QueryBoundary
        query={q}
        errorTitle={t('Não foi possível carregar os datasets.')}
      >
        {(list) => (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {list.map((d) => (
                // eslint-disable-next-line react/forbid-elements -- cartão clicável com estado selecionado
                <button
                  key={d.code}
                  type="button"
                  onClick={() => setCode(d.code)}
                  className={`rounded-panel border p-4 text-left transition-colors ${
                    code === d.code
                      ? 'border-brand bg-brand/5'
                      : 'border-brand-line bg-white/80 hover:bg-surface-sunken'
                  }`}
                >
                  <span className="flex items-center gap-2 font-display text-sm font-bold text-ink">
                    <BarChart3 size={16} aria-hidden /> {t(d.name)}
                    {d.sensitive && (
                      <Badge intent="warning">{t('Financeiro')}</Badge>
                    )}
                  </span>
                  <span className="mt-1 block font-body text-xs text-ink-muted">
                    {t(d.description)}
                  </span>
                </button>
              ))}
            </div>
            {code && list.find((d) => d.code === code) && (
              <DatasetPreview
                ds={list.find((d) => d.code === code) as BiDataset}
              />
            )}
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}
