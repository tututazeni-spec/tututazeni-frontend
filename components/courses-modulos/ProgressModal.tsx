// components/courses-modulos/ProgressModal.tsx
// Modal administrativo: consulta progresso por matrícula e marca lições
// como concluídas. Extraído de app/(platform)/courses/modulos/page.tsx.

'use client';

import { BarFill } from '@/components/ui/BarFill';
import { useState } from 'react';
import { CheckCircle2, BookMarked } from 'lucide-react';
import { useApiMutation } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { apiClient } from '@/lib/apiClient';
import { CONTENT_TYPE } from './constants';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { DepartmentUserPicker } from '@/components/departments/DepartmentUserPicker';
import type { DirectoryUser } from '@/components/departments/departmentFormData';
import { useApiQuery } from '@/hooks/useApiQuery';
import { FormField } from '@/components/ui/FormField';
import { Card, CardBody } from '@/components/ui/Card';
import { useToast } from '@/providers/ToastProvider';
import type { LessonProgress } from './types';

interface ProgressModalProps {
  onClose: () => void;
  onMarked: () => void;
}

export function ProgressModal({ onClose, onMarked }: ProgressModalProps) {
  const notify = useToast();
  const [colaborador, setColaborador] = useState<DirectoryUser | null>(null);
  const [enrollmentId, setEnrollmentId] = useState('');
  const [lessonId, setLessonId] = useState('');

  // Matrículas do colaborador escolhido, mostradas pelo título do curso.
  const enrollmentsQuery = useApiQuery<{
    enrollments: Array<{ id: number; course: { title: string } }>;
  }>(
    queryKeys.enrollments.byUser(colaborador?.id ?? 0),
    `/enrollments/users/${colaborador?.id}`,
    { enabled: !!colaborador, staleTime: STALE_TIME.DYNAMIC },
  );
  const enrollmentItems = (enrollmentsQuery.data?.enrollments ?? []).map(
    (e) => ({ value: String(e.id), label: e.course.title }),
  );

  const progressQuery = useApiMutation(
    (enrId: string) =>
      apiClient.get<LessonProgress[]>(`/lessons/progress/${enrId}`),
    { onError: (e) => notify({ title: e.message, intent: 'danger' }) },
  );
  const progress = progressQuery.data ?? [];
  const loadProgress = () => {
    if (enrollmentId) progressQuery.mutate(enrollmentId);
  };

  const markCompleteMutation = useApiMutation(
    () =>
      apiClient.post('/lessons/progress', {
        enrollmentId: +enrollmentId,
        lessonId: +lessonId,
      }),
    {
      onSuccess: () => {
        onMarked();
        loadProgress();
      },
      onError: (e) => notify({ title: e.message, intent: 'danger' }),
    },
  );
  const marking = markCompleteMutation.isPending;
  const markComplete = () => {
    if (enrollmentId && lessonId) markCompleteMutation.mutate(undefined);
  };

  const completedCount = progress.filter((p) => p.completed).length;
  const pendingLessonItems = progress
    .filter((p) => !p.completed)
    .map((p) => ({ value: String(p.lessonId), label: p.lesson.title }));

  return (
    <div
      className="fixed inset-0 z-500 bg-black/45 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <Card
        className="w-full max-w-2xl max-h-[90vh] overflow-auto shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <CardBody className="flex flex-col gap-5">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-ink">
              Progresso de Matrícula
            </h2>
            <button
              onClick={onClose}
              aria-label="Fechar"
              className="text-2xl text-ink-faint hover:text-ink transition-colors"
            >
              ×
            </button>
          </div>

          {/* Marcar como concluída */}
          <div className="p-4 bg-surface-sunken rounded-control">
            <h3 className="m-0 mb-3 flex items-center gap-1.5 text-sm font-bold text-ink">
              <CheckCircle2 size={16} strokeWidth={1.75} /> Marcar Lição como
              Concluída
            </h3>
            <div className="grid grid-cols-1 gap-3 items-end sm:grid-cols-2">
              <DepartmentUserPicker
                label="Colaborador"
                htmlFor="prog-user"
                value={colaborador}
                onChange={(u) => {
                  setColaborador(u);
                  setEnrollmentId('');
                  setLessonId('');
                  progressQuery.reset();
                }}
              />
              <FormField label="Curso (matrícula)" htmlFor="prog-enrollment">
                <Select
                  items={enrollmentItems}
                  value={enrollmentId}
                  onValueChange={(v) => {
                    setEnrollmentId(v);
                    setLessonId('');
                    progressQuery.mutate(v);
                  }}
                  placeholder={
                    colaborador
                      ? 'Escolher curso…'
                      : 'Escolha primeiro o colaborador'
                  }
                  disabled={!colaborador}
                  className="w-full"
                />
              </FormField>
              <FormField label="Lição por concluir" htmlFor="prog-lesson">
                <Select
                  items={pendingLessonItems}
                  value={lessonId}
                  onValueChange={setLessonId}
                  placeholder={
                    enrollmentId
                      ? 'Escolher lição…'
                      : 'Escolha primeiro o curso'
                  }
                  disabled={!enrollmentId}
                  className="w-full"
                />
              </FormField>
              <Button
                onClick={markComplete}
                disabled={marking || !enrollmentId || !lessonId}
                intent="primary"
                loading={marking}
                className="w-full inline-flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 size={15} strokeWidth={1.75} /> Marcar
              </Button>
            </div>
          </div>

          {progress.length > 0 && (
            <div>
              <div className="flex items-center gap-3 p-3 bg-info-subtle rounded-control border border-info mb-3">
                <p className="m-0 text-sm font-bold text-info-ink">
                  {completedCount} / {progress.length} lições concluídas
                </p>
                <div className="flex-1 h-1.5 bg-info rounded-full overflow-hidden">
                  <BarFill
                    className="h-full bg-primary rounded-full"
                    percent={
                      progress.length
                        ? (completedCount / progress.length) * 100
                        : 0
                    }
                  />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                {progress.map((p) => {
                  const ct = CONTENT_TYPE[p.lesson.type] ?? {
                    icon: BookMarked,
                    color: 'var(--color-ink-muted)',
                    bg: '#f8fafc',
                    label: p.lesson.type,
                  };
                  const CtIcon = ct.icon;
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center gap-3 p-3 rounded-control border ${
                        p.completed
                          ? 'bg-success-subtle border-success'
                          : 'bg-surface-sunken border-border'
                      }`}
                    >
                      <span
                        className="text-ink-muted"
                        style={{ color: ct.color }}
                      >
                        <CtIcon size={18} strokeWidth={1.75} />
                      </span>
                      <div className="flex-1">
                        <p className="m-0 text-sm font-semibold text-ink">
                          {p.lesson.title}
                        </p>
                        <p className="m-0 mt-0.5 text-xs text-ink-faint">
                          ID: {p.lessonId} · {ct.label}
                        </p>
                      </div>
                      {p.completed ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-success">
                          <CheckCircle2 size={13} strokeWidth={1.75} />{' '}
                          {p.completedAt
                            ? new Date(p.completedAt).toLocaleDateString(
                                'pt-PT',
                              )
                            : 'Concluída'}
                        </span>
                      ) : (
                        <span className="text-xs text-ink-faint">Pendente</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
