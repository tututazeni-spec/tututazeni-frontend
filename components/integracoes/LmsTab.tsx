// components/integracoes/LmsTab.tsx
// 19.9 Integração LMS: resultados recebidos de plataformas externas (REST/xAPI), identificadores
// externos por mapear e reaplicação depois de mapear. O certificado final continua a ser do INNOVA.
'use client';

import { useState } from 'react';
import { GraduationCap, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import {
  useLmsCourses,
  useLmsReapply,
  useLmsResults,
  useLmsSummary,
  useLmsUnmapped,
  useSaveMapping,
} from '@/hooks/useIntegrations';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { INT_HR_ROLES } from './constants';
import { t } from './i18n';
import {
  errMsg,
  NotConfigured,
  PagerBar,
  Panel,
  SectionTitle,
  StatCard,
  StatGrid,
  timeLabel,
} from './shared';
import type { IntTabId } from './types';

const STATUS_LABEL = {
  COMPLETED: 'Concluído',
  IN_PROGRESS: 'Em curso',
  FAILED: 'Reprovado',
} as const;

function UnmappedCourses({ connectorId }: { connectorId: string }) {
  const toast = useToast();
  const canEdit = useHasRole(INT_HR_ROLES);
  const q = useLmsUnmapped();
  const courses = useLmsCourses('');
  const save = useSaveMapping();
  const reapply = useLmsReapply();
  const [pick, setPick] = useState<Record<string, string>>({});
  const fail = (e: Error) => toast({ title: errMsg(e), intent: 'danger' });
  return (
    <QueryBoundary
      query={q}
      errorTitle={t('Não foi possível carregar os identificadores por mapear.')}
    >
      {(u) =>
        u.courses.length === 0 && u.users.length === 0 ? null : (
          <Panel className="space-y-4">
            <SectionTitle
              title={t('Por mapear')}
              hint={t(
                'Associe os cursos externos a cursos do INNOVA. Os utilizadores são reconhecidos pelo e-mail ou pelo número de colaborador.',
              )}
            />
            {u.courses.length > 0 && (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>{t('Curso externo')}</TableHeaderCell>
                    <TableHeaderCell>{t('Resultados')}</TableHeaderCell>
                    <TableHeaderCell>{t('Curso no INNOVA')}</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {u.courses.map((c) => (
                    <TableRow key={`${c.connectorId}-${c.externalId}`}>
                      <TableCell>{c.externalId}</TableCell>
                      <TableCell>{c.results}</TableCell>
                      <TableCell>
                        {canEdit && (
                          <div className="flex gap-2">
                            <NativeSelect
                              aria-label={t('Curso no INNOVA')}
                              value={pick[c.externalId] ?? ''}
                              onChange={(e) =>
                                setPick((p) => ({
                                  ...p,
                                  [c.externalId]: e.target.value,
                                }))
                              }
                            >
                              <option value="">{t('— Escolher —')}</option>
                              {(courses.data ?? []).map((k) => (
                                <option key={k.id} value={k.id}>
                                  {k.title}
                                </option>
                              ))}
                            </NativeSelect>
                            <Button
                              size="sm"
                              intent="secondary"
                              disabled={
                                !pick[c.externalId] ||
                                !(c.connectorId ?? connectorId)
                              }
                              onClick={() =>
                                save.mutate(
                                  {
                                    connectorId: c.connectorId ?? connectorId,
                                    entity: 'LMS_COURSE',
                                    internalId: pick[c.externalId],
                                    externalId: c.externalId,
                                  },
                                  { onError: fail },
                                )
                              }
                            >
                              {t('Mapear')}
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            {u.users.length > 0 && (
              <p className="font-body text-sm text-ink-muted">
                {t(
                  '{n} utilizador(es) externo(s) sem correspondência: {list}',
                  {
                    n: u.users.length,
                    list: u.users
                      .slice(0, 5)
                      .map((x) => x.externalId)
                      .join(', '),
                  },
                )}
              </p>
            )}
            {canEdit && (
              <Button
                intent="secondary"
                loading={reapply.isPending}
                onClick={() =>
                  reapply.mutate(undefined, {
                    onSuccess: (r) =>
                      toast({
                        title: t('{m} de {c} resultado(s) reaplicado(s).', {
                          m: r.matched,
                          c: r.checked,
                        }),
                        intent: 'success',
                      }),
                    onError: fail,
                  })
                }
              >
                <RefreshCw size={14} aria-hidden /> {t('Reaplicar resultados')}
              </Button>
            )}
          </Panel>
        )
      }
    </QueryBoundary>
  );
}

export function LmsTab({ goTo }: { goTo: (tab: IntTabId) => void }) {
  const summary = useLmsSummary();
  const [page, setPage] = useState(1);
  const [unmatchedOnly, setUnmatchedOnly] = useState(false);
  const results = useLmsResults(page, unmatchedOnly);
  return (
    <QueryBoundary
      query={summary}
      errorTitle={t('Não foi possível carregar o resumo do LMS.')}
    >
      {(s) =>
        !s.connector && s.total === 0 ? (
          <NotConfigured
            icon={GraduationCap}
            title={t('Sem LMS externo configurado')}
            description={t(
              'Configure o conector de resultados para receber conclusões e notas de outras plataformas.',
            )}
            onConfigure={() => goTo('connectors')}
          />
        ) : (
          <div className="space-y-6">
            <StatGrid>
              <StatCard
                icon={GraduationCap}
                label={t('Resultados recebidos')}
                value={String(s.total)}
                tone="blue"
              />
              <StatCard
                icon={GraduationCap}
                label={t('Aplicados às inscrições')}
                value={String(s.applied)}
                tone="green"
              />
              <StatCard
                icon={GraduationCap}
                label={t('Sem correspondência')}
                value={String(s.unmatched)}
                tone={s.unmatched > 0 ? 'orange' : 'green'}
              />
            </StatGrid>
            {s.connector && (
              <Panel className="font-body text-sm text-ink-muted">
                {t(
                  'Os sistemas externos enviam resultados para POST /public-api/lms/results (ou /public-api/lms/xapi) com uma chave de API com permissão de escrita.',
                )}
              </Panel>
            )}
            <UnmappedCourses connectorId={s.connector?.id ?? ''} />
            <Panel className="space-y-3">
              <SectionTitle title={t('Resultados')} />
              <label className="flex items-center gap-2 font-body text-sm text-ink">
                <Checkbox
                  checked={unmatchedOnly}
                  onChange={(e) => {
                    setUnmatchedOnly(e.target.checked);
                    setPage(1);
                  }}
                  aria-label={t('Só sem correspondência')}
                />
                {t('Só sem correspondência')}
              </label>
              <QueryBoundary
                query={results}
                errorTitle={t('Não foi possível carregar os resultados.')}
              >
                {(p) =>
                  p.data.length === 0 ? (
                    <p className="font-body text-sm text-ink-muted">
                      {t('Sem resultados.')}
                    </p>
                  ) : (
                    <>
                      <Table>
                        <TableHead>
                          <TableRow>
                            <TableHeaderCell>{t('Quando')}</TableHeaderCell>
                            <TableHeaderCell>
                              {t('Colaborador')}
                            </TableHeaderCell>
                            <TableHeaderCell>{t('Curso')}</TableHeaderCell>
                            <TableHeaderCell>{t('Resultado')}</TableHeaderCell>
                            <TableHeaderCell>{t('Aplicado')}</TableHeaderCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {p.data.map((r) => (
                            <TableRow key={r.id}>
                              <TableCell>{timeLabel(r.createdAt)}</TableCell>
                              <TableCell>
                                {r.userName ?? r.externalUserId}
                              </TableCell>
                              <TableCell>
                                {r.courseTitle ?? r.externalCourseId}
                              </TableCell>
                              <TableCell>
                                {t(STATUS_LABEL[r.status])}
                                {r.score !== null ? ` · ${r.score}` : ''}
                              </TableCell>
                              <TableCell>
                                <Badge
                                  intent={r.applied ? 'success' : 'neutral'}
                                  title={r.note ?? undefined}
                                >
                                  {r.applied
                                    ? t('Sim')
                                    : r.note
                                      ? t(r.note)
                                      : t('Não')}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      <PagerBar
                        page={p.meta.page}
                        totalPages={p.meta.totalPages}
                        onPage={setPage}
                      />
                    </>
                  )
                }
              </QueryBoundary>
            </Panel>
          </div>
        )
      }
    </QueryBoundary>
  );
}
