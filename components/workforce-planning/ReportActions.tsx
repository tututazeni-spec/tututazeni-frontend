// components/workforce-planning/ReportActions.tsx
// Exportar (Excel/PDF) e «Resumo com IA» de um relatório do módulo 12. O ficheiro é gerado no
// backend com o perfil de quem exporta; o resumo só usa dados agregados e é desativável por tenant.
'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { useAiSummary } from '@/hooks/useWorkforcePlanning';
import { downloadFromApi } from '@/lib/download';
import { useToast } from '@/providers/ToastProvider';
import { errMsg } from './shared';
import type { ReportKind } from './types';

const List = ({ title, items }: { title: string; items?: string[] }) =>
  items && items.length > 0 ? (
    <div>
      <p className="font-body text-xs font-semibold text-ink-muted">{title}</p>
      <ul className="mt-1 list-disc space-y-1 pl-5 font-body text-sm text-ink">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  ) : null;

export function ReportActions({
  kind,
  id,
  withAi = true,
}: {
  kind: ReportKind;
  id?: string | null;
  withAi?: boolean;
}) {
  const toast = useToast();
  const summary = useAiSummary();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const needsId = kind !== 'headcount';
  const disabled = needsId && !id;

  const download = async (format: 'pdf' | 'xlsx', ai = false) => {
    setBusy(true);
    try {
      await downloadFromApi('/workforce-planning/export', {
        params: {
          kind,
          id: id ?? undefined,
          format,
          ai: ai ? 'true' : undefined,
        },
        fallbackName: `planeamento.${format}`,
        errorMessage: 'Não foi possível exportar o relatório.',
      });
    } catch (e) {
      toast({ title: errMsg(e), intent: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const ask = () => {
    setOpen(true);
    summary.mutate({ kind, id: id ?? undefined });
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <ExportMenu
          formats={['xlsx', 'pdf']}
          loading={busy}
          disabled={disabled}
          onExport={(f) => void download(f === 'pdf' ? 'pdf' : 'xlsx')}
        />
        {withAi && (
          <Button
            size="sm"
            intent="secondary"
            disabled={disabled}
            onClick={ask}
          >
            <Sparkles size={14} aria-hidden /> Resumo com IA
          </Button>
        )}
      </div>

      {open && (
        <Modal open onOpenChange={(o) => !o && setOpen(false)}>
          <ModalContent
            title="Resumo com IA"
            description="Gerado só a partir de dados agregados. Reveja antes de usar; a decisão é sempre humana."
            className="max-h-[90vh] max-w-2xl overflow-y-auto"
          >
            <div className="mt-4 space-y-4" aria-live="polite">
              {summary.isPending && (
                <p className="font-body text-sm text-ink-muted" role="status">
                  A preparar o resumo…
                </p>
              )}
              {summary.isError && (
                <AlertCard
                  variant="danger"
                  title="Não foi possível gerar o resumo"
                  message={errMsg(summary.error)}
                />
              )}
              {summary.data && !summary.data.available && (
                <AlertCard
                  variant="info"
                  title="Resumo indisponível"
                  message={
                    summary.data.message ??
                    'A IA não está disponível neste momento.'
                  }
                />
              )}
              {summary.data?.available && (
                <>
                  <p className="whitespace-pre-wrap font-body text-sm leading-relaxed text-ink">
                    {summary.data.summary}
                  </p>
                  <List
                    title="Pontos principais"
                    items={summary.data.highlights}
                  />
                  <List
                    title="Riscos a considerar"
                    items={summary.data.risks}
                  />
                  <List
                    title="Perguntas a esclarecer"
                    items={summary.data.questions}
                  />
                  <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                    <Button
                      size="sm"
                      intent="secondary"
                      loading={busy}
                      onClick={() => void download('xlsx', true)}
                    >
                      Excel com resumo
                    </Button>
                    <Button
                      size="sm"
                      intent="secondary"
                      loading={busy}
                      onClick={() => void download('pdf', true)}
                    >
                      PDF com resumo
                    </Button>
                  </div>
                </>
              )}
            </div>
          </ModalContent>
        </Modal>
      )}
    </>
  );
}
