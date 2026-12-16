// components/evaluation360/ParticipantDetailModal.tsx
// "Ao abrir um colaborador" (docs/evaluation360.md §4): dados do
// colaborador, competências avaliadas, avaliadores, progresso, resultados,
// comentários e comparação entre perspectivas. Aberto a partir de uma linha
// de AvaliadosTab. `result` só vem preenchido pelo backend para ADMIN/RH
// (evaluation360.service.ts#getParticipantDetailForAdmin) — GESTOR/LIDER/
// DIRECTOR veem o resto do ecrã (perfil, competências, avaliadores,
// progresso, comentários) sem o resultado agregado.
//
// Desenho "Ficha Azul" (mesmo de DevelopmentDetailModal e CycleDetailModal):
// fundo do cartão, barra lateral, fotografia do avaliado no canto e secções.

'use client';

import type { CSSProperties, ReactNode } from 'react';
import type { ParticipantDetail } from './types';
import {
  participantStatusLabel,
  evaluatorAssignmentStatusLabel,
  evaluatorRoleLabel,
} from './colors';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Avatar } from '@/components/ui/Avatar';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { featuredVisual } from '@/components/competencies/FeaturedCompetencyCard';

const LABEL =
  'font-body text-[11px] font-semibold uppercase tracking-wide text-[#0F1F3D]/60';
const PILL =
  'rounded-full bg-[#1558B5] px-3 py-0.5 font-body text-xs font-medium text-white';
const BOX =
  'rounded-control border border-[#0F1F3D]/15 bg-white/60 px-3 py-2 text-sm text-[#374151]';

export interface ParticipantDetailModalProps {
  cycleId: string;
  userId: string;
  onClose: () => void;
}

export function ParticipantDetailModal({
  cycleId,
  userId,
  onClose,
}: ParticipantDetailModalProps) {
  const { data, isLoading } = useApiQuery<ParticipantDetail>(
    queryKeys.evaluation360.participantDetail(cycleId, userId),
    `/evaluation360/cycles/${cycleId}/participants/${userId}/detail`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

  const visual = featuredVisual('adaptability');
  const profile = data?.profile;
  const stats: Array<{ label: string; content: ReactNode }> = data
    ? [
        { label: 'Cargo', content: profile?.position || '—' },
        { label: 'Departamento', content: profile?.department || '—' },
        { label: 'Gestor', content: profile?.managerName || '—' },
        {
          label: 'Avaliadores atribuídos',
          content: data.progress.totalAssigned,
        },
        { label: 'Concluídas', content: data.progress.completed },
        { label: 'Progresso', content: `${data.progress.completionPercent}%` },
      ]
    : [];

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={profile?.fullName ?? 'Avaliado'}
        hideHeading
        navyClose
        className="max-h-[90vh] max-w-4xl overflow-y-auto p-0 [&>button[aria-label=Fechar]]:z-20 [&>button[aria-label=Fechar]]:rounded-full [&>button[aria-label=Fechar]]:bg-[#0F1F3D] [&>button[aria-label=Fechar]]:p-1.5 [&>button[aria-label=Fechar]]:shadow-md"
        style={{ background: visual.t.background } as CSSProperties}
      >
        {isLoading && (
          <div className="p-8">
            <Skeleton rows={3} />
          </div>
        )}

        {data && profile && (
          <div className="relative grid md:grid-cols-[210px_1fr]">
            {/* Barra lateral */}
            <aside className="space-y-3 px-5 pb-2 pt-14 md:py-10 md:pr-3">
              <div
                className="rounded-2xl px-4 py-3 text-white shadow-[0_6px_16px_rgba(15,42,92,0.28)]"
                style={{ background: visual.t.arrowBg }}
              >
                <div className="font-body text-[11px] font-semibold uppercase tracking-wide text-white">
                  Estado
                </div>
                <div className="mt-1 font-body text-sm font-semibold">
                  {participantStatusLabel[data.status] ?? data.status}
                </div>
              </div>
              <div className="px-4 py-2">
                <div className={LABEL}>Progresso</div>
                <div className="mt-1 font-body text-sm font-semibold text-[#0F1F3D]">
                  {data.progress.completionPercent}%
                </div>
              </div>
              <div className="px-4 py-2">
                <div className={LABEL}>Concluídas</div>
                <div className="mt-1 font-body text-sm font-semibold text-[#0F1F3D]">
                  {data.progress.completed} / {data.progress.totalAssigned}
                </div>
              </div>
              {data.result && (
                <div className="px-4 py-2">
                  <div className={LABEL}>Resultado global</div>
                  <div className="mt-1 font-body text-sm font-semibold text-[#0F1F3D]">
                    {data.result.weightedScore.toFixed(1)}
                  </div>
                </div>
              )}
            </aside>

            {/* Painel principal */}
            <div className="relative flex min-w-0 flex-col px-5 pb-6 md:px-8 md:pt-10">
              <div className="pointer-events-none absolute right-6 top-8 hidden md:block">
                <Avatar
                  name={profile.fullName}
                  url={profile.avatarUrl ?? undefined}
                  className="h-[180px] w-[180px] border-4 border-white text-5xl shadow-[0_6px_16px_rgba(15,42,92,0.28)]"
                />
              </div>

              <div className="relative z-10 md:min-h-[210px] md:max-w-[55%]">
                <h2 className="break-words font-display text-[28px] font-extrabold leading-tight text-[#0F1F3D] md:text-[34px]">
                  {profile.fullName}
                </h2>
                <p className="mt-1 font-body text-[15px] text-[#1F2937]">
                  {[profile.position, profile.department]
                    .filter(Boolean)
                    .join(' · ') || '—'}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className={PILL}>
                    {participantStatusLabel[data.status] ?? data.status}
                  </span>
                  <span className={PILL}>
                    {data.progress.completionPercent}% concluído
                  </span>
                </div>
              </div>

              <div className="relative z-10 mt-6 grid gap-5 border-t border-[#0F1F3D]/10 pt-5 md:grid-cols-3 md:gap-y-6">
                {stats.map((sec, i) => (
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

              <div className="relative z-10 mt-6 flex flex-col gap-5 border-t border-[#0F1F3D]/10 pt-5">
                <section>
                  <div className={`${LABEL} mb-2`}>Competências avaliadas</div>
                  {Object.keys(data.competencies).length === 0 ? (
                    <p className="m-0 text-sm text-[#374151]">
                      Ainda sem respostas submetidas.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      {Object.entries(data.competencies).map(([id, c]) => (
                        <div
                          key={id}
                          className={`${BOX} flex items-center justify-between`}
                        >
                          <span>{c.name}</span>
                          <span className="font-semibold text-[#0F1F3D]">
                            {c.score !== null ? c.score.toFixed(1) : '—'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section>
                  <div className={`${LABEL} mb-2`}>Avaliadores</div>
                  <div className="flex flex-col gap-1.5">
                    {data.evaluators.map((e) => (
                      <div
                        key={e.id}
                        className={`${BOX} flex items-center justify-between`}
                      >
                        <div>
                          <span className="font-medium text-[#0F1F3D]">
                            {e.evaluatorName}
                          </span>
                          <span> — {evaluatorRoleLabel[e.role] ?? e.role}</span>
                        </div>
                        <span className="text-xs font-bold text-[#0F1F3D]">
                          {evaluatorAssignmentStatusLabel[e.status] ?? e.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                {data.result ? (
                  <section>
                    <div className={`${LABEL} mb-2`}>
                      Resultado — comparação entre perspectivas
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <Stat
                        label="Global"
                        value={data.result.weightedScore.toFixed(1)}
                      />
                      <Stat
                        label="Autoavaliação"
                        value={data.result.selfScore?.toFixed(1) ?? '—'}
                      />
                      <Stat
                        label="Gestor"
                        value={data.result.managerScore?.toFixed(1) ?? '—'}
                      />
                      <Stat
                        label="Pares"
                        value={data.result.peerScore?.toFixed(1) ?? '—'}
                      />
                    </div>
                    {data.result.gaps.length > 0 && (
                      <p className="m-0 mt-3 text-xs text-[#374151]">
                        Maiores lacunas:{' '}
                        {data.result.gaps.map((g) => g.name).join(', ')}
                      </p>
                    )}
                  </section>
                ) : (
                  <p className="m-0 text-xs text-[#374151]">
                    Resultado consolidado disponível apenas para ADMIN/RH.
                  </p>
                )}

                {data.comments.length > 0 && (
                  <section>
                    <div className={`${LABEL} mb-2`}>Comentários</div>
                    <div className="flex flex-col gap-2">
                      {data.comments.map((c, i) => (
                        <div key={i} className={BOX}>
                          <div className="mb-1 text-xs">
                            {evaluatorRoleLabel[c.evaluatorRole] ??
                              c.evaluatorRole}{' '}
                            · {c.question}
                          </div>
                          <div>{c.text}</div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </div>
          </div>
        )}
      </ModalContent>
    </Modal>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-control border border-[#0F1F3D] bg-[#0F1F3D] px-3 py-2.5">
      <div className="text-xs text-white">{label}</div>
      <div className="text-base font-bold text-white">{value}</div>
    </div>
  );
}
