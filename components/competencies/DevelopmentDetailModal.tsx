// components/competencies/DevelopmentDetailModal.tsx
// Detalhe de um plano de evolução (acção de desenvolvimento) do separador
// Desenvolvimento (docs/módulo_competencies.md §8). Mesmo desenho "Ficha Azul"
// do detalhe de nível de proficiência (LevelDetailModal): cor do card da
// competência, barra lateral e secções em grelha. No lugar da ilustração do
// canto superior direito (peça de xadrez) vai a fotografia do colaborador.
// Os dados vêm da própria linha da lista (GET /competencies/development), por
// isso não há pedido extra.

'use client';

import type { CSSProperties } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { ProgressBar } from '@/components/ui/ProgressBar';
import {
  CATEGORY_CFG,
  DEV_ACTION_STATUS_CFG,
  DEV_ACTION_TYPE_CFG,
  DEV_RESULT_CFG,
} from './constants';
import { featuredKeyForName, featuredVisual } from './FeaturedCompetencyCard';
import type { CompetencyDevelopmentAction } from './types';
import { formatDateNumeric } from '@/lib/format';

const LABEL =
  'font-body text-[11px] font-semibold uppercase tracking-wide text-[#0F1F3D]/60';
const PILL =
  'rounded-full bg-[#1558B5] px-3 py-0.5 font-body text-xs font-medium text-white';

export interface DevelopmentDetailModalProps {
  action: CompetencyDevelopmentAction;
  onClose: () => void;
}

export function DevelopmentDetailModal({
  action: r,
  onClose,
}: DevelopmentDetailModalProps) {
  const visual = featuredVisual(
    featuredKeyForName(r.competencia) ?? 'adaptability',
  );

  const sections: Array<{ label: string; content: React.ReactNode }> = [
    { label: 'Colaborador', content: r.colaborador },
    { label: 'Competência', content: r.competencia },
    { label: 'Acção', content: r.acao },
    {
      label: 'Tipo',
      content: DEV_ACTION_TYPE_CFG[r.tipoAcao]?.label ?? r.tipoAcao,
    },
    { label: 'Curso/Formação', content: r.cursoFormacao ?? '—' },
    { label: 'PDI', content: r.pdiAssociado.name },
    { label: 'Responsável', content: r.responsavel ?? '—' },
    {
      label: 'Início',
      content: r.dataInicio ? formatDateNumeric(r.dataInicio) : '—',
    },
    {
      label: 'Conclusão prevista',
      content: r.dataPrevistaConclusao
        ? formatDateNumeric(r.dataPrevistaConclusao)
        : '—',
    },
    {
      label: 'Resultado',
      content: DEV_RESULT_CFG[r.resultado]?.label ?? r.resultado,
    },
    { label: 'Nível após', content: r.nivelAposDesenvolvimento ?? '—' },
    {
      label: 'Progresso',
      content: (
        <div className="w-40">
          <ProgressBar value={r.progresso} />
          <span className="mt-0.5 block text-xs">{r.progresso}%</span>
        </div>
      ),
    },
  ];

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={r.acao}
        hideHeading
        navyClose
        className="max-h-[90vh] max-w-4xl overflow-y-auto p-0 [&>button[aria-label=Fechar]]:z-20 [&>button[aria-label=Fechar]]:rounded-full [&>button[aria-label=Fechar]]:bg-[#0F1F3D] [&>button[aria-label=Fechar]]:p-1.5 [&>button[aria-label=Fechar]]:shadow-md"
        style={{ background: visual.t.background } as CSSProperties}
      >
        <div className="relative grid md:grid-cols-[210px_1fr]">
          {/* Barra lateral */}
          <aside className="space-y-3 px-5 pb-2 pt-14 md:py-10 md:pr-3">
            <div
              className="rounded-2xl px-4 py-3 text-white shadow-[0_6px_16px_rgba(15,42,92,0.28)]"
              style={{ background: visual.t.arrowBg }}
            >
              <div className="font-body text-[11px] font-semibold uppercase tracking-wide text-white">
                Nível actual
              </div>
              <div className="mt-1 font-body text-sm font-semibold">
                {r.nivelAtual ?? '—'}
              </div>
            </div>
            <div className="px-4 py-2">
              <div className={LABEL}>Nível objectivo</div>
              <div className="mt-1 font-body text-sm font-semibold text-[#0F1F3D]">
                {r.nivelObjetivo ?? '—'}
              </div>
            </div>
            <div className="px-4 py-2">
              <div className={LABEL}>Lacuna</div>
              <div className="mt-1 font-body text-sm font-semibold text-[#0F1F3D]">
                {r.gap ?? '—'}
              </div>
            </div>
            <div className="px-4 py-2">
              <div className={LABEL}>Departamento</div>
              <div className="mt-1 break-words font-body text-sm font-semibold text-[#0F1F3D]">
                {r.departamento ?? '—'}
              </div>
            </div>
          </aside>

          {/* Painel principal */}
          <div className="relative flex min-w-0 flex-col px-5 pb-6 md:px-8 md:pt-10">
            {/* Fotografia do colaborador (no lugar da ilustração) */}
            <div className="pointer-events-none absolute right-6 top-8 hidden md:block">
              <Avatar
                name={r.colaborador}
                url={r.colaboradorAvatarUrl ?? undefined}
                className="h-[180px] w-[180px] border-4 border-white text-5xl shadow-[0_6px_16px_rgba(15,42,92,0.28)]"
              />
            </div>

            <div className="relative z-10 md:min-h-[210px] md:max-w-[55%]">
              <h2 className="break-words font-display text-[28px] font-extrabold leading-tight text-[#0F1F3D] md:text-[34px]">
                {r.acao}
              </h2>
              <p className="mt-1 font-body text-[15px] text-[#1F2937]">
                {r.colaborador} · {r.competencia}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className={PILL}>
                  {DEV_ACTION_STATUS_CFG[r.estado]?.label ?? r.estado}
                </span>
                <span className={PILL}>
                  {CATEGORY_CFG[r.categoria]?.label ?? r.categoria}
                </span>
              </div>
            </div>

            <div className="relative z-10 mt-6 grid gap-5 border-t border-[#0F1F3D]/10 pt-5 md:mt-6 md:grid-cols-3 md:gap-y-6">
              {sections.map((sec, i) => (
                <div
                  key={sec.label}
                  className={`min-w-0 ${i % 3 === 0 ? '' : 'md:border-l md:border-[#0F1F3D]/10 md:pl-4'} ${i % 3 === 2 ? '' : 'md:pr-4'}`}
                >
                  <div className={LABEL}>{sec.label}</div>
                  <div className="mt-1 break-words font-body text-sm text-[#374151]">
                    {sec.content}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </ModalContent>
    </Modal>
  );
}
