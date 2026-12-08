// components/courses/CourseDetailView.tsx
// Vista apresentacional do detalhe de curso + player — sem fetch, sem
// mutações (tudo isso vem do container, hooks/useCourseDetail.ts, usado em
// CourseDetail dentro de app/(platform)/courses/page.tsx).
// Ver memory project_innova_component_separation_audit, item 3.6.
//
// Migrado para a fundação de design: área do player passa a bg-ink/
// text-canvas (mesmo padrão de components/courses-learn/ContentPlayer.tsx),
// cartões passam a Card, botões a Button, badges a Badge, avaliação por
// estrelas passa a ícone Star da lucide-react (mesmo padrão de
// components/ai-tutor/MessageBubble.tsx).

'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { SlantedCover } from '@/components/ui/SlantedCover';
import { PALETTE } from '@/components/onboarding/TemplateCard';
import {
  Fragment,
  useEffect,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import {
  ArrowLeft,
  Check,
  Star,
  Clock,
  Users,
  ClipboardList,
  Award,
  GraduationCap,
  Route,
  Download,
  Layers,
  Globe,
  User,
  BookOpen,
  BarChart3,
  Box,
  Info,
  MessageSquare,
  RotateCw,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { openFromApi } from '@/lib/download';
import { reportError } from '@/lib/errorReporting';
import { useToast } from '@/providers/ToastProvider';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Textarea } from '@/components/ui/Textarea';
import {
  COURSE_LEVEL_MAP,
  EnrollBadge,
  SOLID_COURSE_LEVEL_MAP,
  SOLID_COURSE_STATUS_MAP,
  LessonIcon,
  Skeleton,
  fmtDuration,
} from './shared';
import { CourseThumbnail } from './CourseThumbnail';
import { ContentPlayer } from '@/components/courses-learn/ContentPlayer';
import { LessonReader } from '@/components/courses-learn/LessonReader';
import { MaximizableStage } from '@/components/courses-learn/MaximizableStage';
import type {
  LessonProgress,
  ModuleProgress,
} from '@/components/courses-learn/types';
import { ContentModule, CourseContentCard } from './CourseContentCard';
import { LessonHero } from './LessonHero';
import {
  LessonMaterials,
  READER_FORMATS,
  lessonFormats,
} from './LessonMaterials';
import { CourseProgressCard } from './CourseProgressCard';
import { InfoPanel, InfoRow } from './InfoPanel';
import type { CourseDetailData, CourseProgress, Lesson } from './types';

export interface CourseDetailViewProps {
  onBack: () => void;
  course: CourseDetailData | undefined;
  loadingCourse: boolean;
  progress: CourseProgress | null;
  isEnrolled: boolean;
  progressPct: number;
  activeLesson: Lesson | null;
  /** Aula activa com conteúdo (GET /courses/:id/module-progress). */
  lessonContent: LessonProgress | null;
  lessonModule: ModuleProgress | null;
  loadingLessonContent: boolean;
  onSelectLesson: (lesson: Lesson) => void;
  rating: number;
  onRatingChange: (rating: number) => void;
  comment: string;
  onCommentChange: (comment: string) => void;
  onEnroll: () => void;
  onMarkComplete: () => void;
  onFeedback: () => void;
  enrolling: boolean;
  completing: boolean;
  feedbackLoading: boolean;
}

// Texto e PDF abrem no leitor de página; os restantes tipos no ContentPlayer
// (mesma regra da sala de aula em courses/[courseId]/learn).
function LessonContentViewer(props: {
  lesson: LessonProgress;
  currentModule: ModuleProgress | null;
  onComplete: () => void;
  completing: boolean;
  onBackToCourses: () => void;
}) {
  const Viewer =
    props.lesson.type === 'TEXT' || props.lesson.type === 'PDF'
      ? LessonReader
      : ContentPlayer;
  return Viewer === LessonReader ? (
    <LessonReader {...props} pdfInMaterials />
  ) : (
    <ContentPlayer {...props} />
  );
}

export function CourseDetailView({
  onBack,
  course,
  loadingCourse,
  progress,
  isEnrolled,
  progressPct,
  activeLesson,
  lessonContent,
  lessonModule,
  loadingLessonContent,
  onSelectLesson,
  rating,
  onRatingChange,
  comment,
  onCommentChange,
  onEnroll,
  onMarkComplete,
  onFeedback,
  enrolling,
  completing,
  feedbackLoading,
}: CourseDetailViewProps) {
  const notify = useToast();
  const reduceMotion = useReducedMotion();
  const [openingCertificate, setOpeningCertificate] = useState(false);
  // Texto/áudio/vídeo/PPTX: o leitor está oculto até clicar no cartão do material.
  const [readerOpen, setReaderOpen] = useState(false);
  useEffect(() => {
    setReaderOpen(false);
  }, [activeLesson?.id]);

  // O PDF exige sessão: vai-se buscar com ela e abre-se num separador.
  const viewCertificate = async (certificateId: number) => {
    setOpeningCertificate(true);
    try {
      await openFromApi(`/certificates/${certificateId}/pdf`, {
        fallbackName: `certificado-${certificateId}.pdf`,
        errorMessage: 'Não foi possível abrir o certificado.',
      });
    } catch (e) {
      reportError(e, { source: 'CourseDetailView.viewCertificate' });
      notify({
        title:
          e instanceof Error
            ? e.message
            : 'Não foi possível abrir o certificado.',
        intent: 'danger',
      });
    } finally {
      setOpeningCertificate(false);
    }
  };

  if (loadingCourse || !course)
    return (
      <div>
        <Skeleton rows={5} />
      </div>
    );

  // Curso exige aprovação (Course.requiresApproval) — o registo Enrollment já
  // existe (isEnrolled fica true) mas o acesso ao conteúdo só faz sentido
  // depois de RH/instrutor aprovar (courses.controller.ts:
  // PATCH /courses/enrollments/:id/approve). Ver secção "2. Botão principal"
  // de docs/06-modulo-courses.md.
  const palette = PALETTE[Math.abs(course.id) % PALETTE.length];
  // Como no cartão do PDI: a foto inteira (original) preenche o painel; cursos
  // antigos, sem original guardado, mostram o recorte que já tinham.
  const coverSrc = course.thumbnailOriginalUrl || course.thumbnailUrl;
  const pendingApproval = progress?.enrollment.status === 'PENDING_APPROVAL';
  // Curso terminado: o cabeçalho ganha a foto ao centro e o painel verde "Concluído".
  const courseCompleted =
    isEnrolled && progress?.enrollment.status === 'COMPLETED';

  const continueOrReviewLesson = () => {
    const modules = progress?.modules ?? [];
    const target =
      modules.flatMap((m) => m.lessons).find((l) => !l.completed) ??
      modules[0]?.lessons[0];
    if (target) onSelectLesson(target);
  };

  const activeModuleInfo =
    lessonModule ??
    progress?.modules?.find((m) =>
      m.lessons.some((l) => l.id === activeLesson?.id),
    ) ??
    null;
  const pdfOnly =
    !!lessonContent &&
    lessonContent.type === 'PDF' &&
    !lessonContent.textContent?.trim() &&
    lessonContent.activities.length === 0 &&
    lessonContent.resources.length === 0;
  const hasReaderCard =
    !!lessonContent &&
    lessonFormats(lessonContent).some((f) => READER_FORMATS.includes(f.key));
  const readerShown = !pdfOnly && (readerOpen || !hasReaderCard);
  const infoRows: [IconType, string, string][] = [
    [BarChart3, 'Nível', COURSE_LEVEL_MAP[course.level]?.label ?? course.level],
    ...(course.workloadHours
      ? [
          [Clock, 'Duração', fmtDuration(course.workloadHours)] as [
            IconType,
            string,
            string,
          ],
        ]
      : []),
    [Box, 'Módulos', String(course._count.modules)],
    [Globe, 'Idioma', course.language],
    [Award, 'Certificado', course.certificateEnabled ? 'Sim' : 'Não'],
    ...(course.passingScore != null
      ? [
          [Star, 'Nota mínima', `${course.passingScore}%`] as [
            IconType,
            string,
            string,
          ],
        ]
      : []),
  ];
  const completedModules = (progress?.modules ?? []).filter(
    (m) => m.totalCount > 0 && m.completedCount >= m.totalCount,
  ).length;

  return (
    <div>
      <button
        onClick={onBack}
        className="flex items-center gap-1 text-sm text-ink-muted hover:text-ink mb-5"
      >
        <ArrowLeft size={16} strokeWidth={1.75} />
        Voltar ao catálogo
      </button>

      {isEnrolled && pendingApproval && (
        <Card className="p-5 mb-6 bg-warning-subtle">
          <p className="m-0 text-sm font-medium text-ink">
            Pedido de inscrição enviado — aguarda aprovação
          </p>
          <p className="m-0 mt-1 text-xs text-ink">
            Este curso requer aprovação para inscrição. Vais poder aceder ao
            conteúdo assim que o pedido for aprovado.
          </p>
        </Card>
      )}

      {/* Player Layout: sidebar + content */}
      {isEnrolled && !pendingApproval && activeLesson ? (
        <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_440px]">
          {/* Coluna principal: faixa da aula, material e leitor real */}
          <div className="flex min-w-0 flex-col gap-5">
            <LessonHero
              moduleSeq={activeModuleInfo?.seq ?? null}
              title={activeModuleInfo?.title ?? course.title}
              lessonTitle={activeLesson.title}
              durationMinutes={activeLesson.durationMinutes}
              completedCount={activeModuleInfo?.completedCount ?? 0}
              totalCount={activeModuleInfo?.totalCount ?? 0}
              imageUrl={course.thumbnailUrl}
            />
            {lessonContent && (
              <LessonMaterials
                lesson={lessonContent}
                targetId="lesson-stage"
                onComplete={onMarkComplete}
                completing={completing}
                readerOpen={readerOpen || !hasReaderCard}
                onToggleReader={() => setReaderOpen((o) => !o)}
              />
            )}
            {/* Aula só com PDF: o cartão do material já abre o documento e tem o
                botão de concluir, por isso o leitor vazio não aparece. */}
            {readerShown && (
              <>
                {/* Leitor real (o mesmo da sala de aula): PDF, PPTX, vídeo, áudio, texto… */}
                <MaximizableStage
                  id="lesson-stage"
                  className="h-[75vh] min-h-[420px] overflow-hidden rounded-card border border-border bg-surface"
                >
                  {lessonContent ? (
                    <LessonContentViewer
                      lesson={lessonContent}
                      currentModule={lessonModule}
                      onComplete={onMarkComplete}
                      completing={completing}
                      onBackToCourses={() =>
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
                      <div className="text-5xl">
                        <LessonIcon type={activeLesson.type} />
                      </div>
                      <div className="text-sm font-semibold text-ink">
                        {activeLesson.title}
                      </div>
                      <div className="text-xs text-ink-muted">
                        {loadingLessonContent
                          ? 'A carregar o conteúdo da aula…'
                          : 'Não foi possível carregar o conteúdo desta aula. Atualize a página ou abra-a na sala de aula.'}
                      </div>
                    </div>
                  )}
                </MaximizableStage>
              </>
            )}
          </div>

          {/* Barra lateral: progresso e lista de aulas */}
          <div
            className={`min-w-0 ${readerShown ? 'flex flex-col gap-5 self-start lg:sticky lg:top-4' : 'contents'}`}
          >
            <div className="min-w-0 self-start">
              <CourseProgressCard
                pct={progressPct}
                completedModules={completedModules}
                totalModules={(progress?.modules ?? []).length}
                onContinue={continueOrReviewLesson}
              />
            </div>
            {/* Leitor oculto: só este card estica para a esquerda, em largura total. */}
            <div className={readerShown ? '' : 'min-w-0 lg:col-span-full'}>
              <CourseContentCard
                title="Conteúdo do curso"
                aside={`${(progress?.modules ?? []).length} módulos`}
                scrollClassName={
                  readerShown
                    ? 'max-h-[calc(100vh-22rem)] min-h-[200px] overflow-y-auto'
                    : undefined
                }
              >
                {(progress?.modules ?? []).map((mod, modIdx) => (
                  <ContentModule
                    key={mod.id}
                    index={modIdx}
                    title={mod.title}
                    meta={`${mod.completedCount}/${mod.totalCount} aulas`}
                  >
                    {mod.lessons.map((lesson) => (
                      <div
                        key={lesson.id}
                        onClick={() => onSelectLesson(lesson)}
                        className={`flex cursor-pointer items-center gap-3 rounded-card px-2.5 py-2 transition-colors ${
                          activeLesson?.id === lesson.id
                            ? 'bg-white/20'
                            : 'hover:bg-white/10'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div
                            className={`truncate text-xs ${activeLesson?.id === lesson.id ? 'font-bold text-white' : 'font-medium text-white/90'}`}
                          >
                            {lesson.title}
                          </div>
                          {lesson.durationMinutes && (
                            <div className="text-xs text-white/70">
                              {fmtDuration(null, lesson.durationMinutes)}
                            </div>
                          )}
                        </div>
                        {lesson.completed && (
                          <Check
                            size={14}
                            strokeWidth={2}
                            aria-label="Concluída"
                            className="shrink-0 text-[#22C55E]"
                          />
                        )}
                      </div>
                    ))}
                  </ContentModule>
                ))}
              </CourseContentCard>
            </div>
          </div>
        </div>
      ) : (
        /* Header do curso (não matriculado) — mesmo desenho do cartão de
           detalhe do evento (workshop de inovação.jpeg): cartão claro com
           etiquetas, ícone + título, dados, formador e botões de acção; a
           imagem do curso a toda a altura, com recorte inclinado. */
        <div className="mb-6 space-y-4">
          <div className="relative overflow-hidden rounded-[24px] border border-brand-line bg-surface shadow-[0_8px_24px_rgba(21,47,89,0.10)]">
            {courseCompleted ? (
              <div
                aria-hidden
                className="absolute inset-y-0 right-[14%] hidden w-[46%] items-center justify-center text-white/70 sm:flex"
                style={{
                  clipPath: 'polygon(14% 0, 100% 0, 100% 100%, 0 100%)',
                  background: coverSrc
                    ? undefined
                    : `linear-gradient(160deg, ${palette[0]} 0%, ${palette[2]} 100%)`,
                }}
              >
                {coverSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    decoding="async"
                    src={coverSrc}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <GraduationCap size={48} strokeWidth={1.25} />
                )}
              </div>
            ) : (
              <SlantedCover
                src={coverSrc}
                from={palette[0]}
                to={palette[2]}
                fallback={<GraduationCap size={64} strokeWidth={1.25} />}
              />
            )}

            {courseCompleted && (
              <div
                className="absolute inset-y-0 right-0 z-10 hidden w-[30%] flex-col items-center justify-center gap-2 bg-gradient-to-br from-success-subtle to-surface px-6 pl-[9%] text-center sm:flex"
                style={{
                  clipPath: 'polygon(55% 0, 100% 0, 100% 100%, 0 100%)',
                }}
              >
                <span className="relative flex h-[84px] w-[84px] items-center justify-center">
                  <motion.svg
                    aria-hidden
                    viewBox="0 0 84 84"
                    initial={reduceMotion ? false : { opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: [0.6, 1.15, 1] }}
                    transition={{ duration: 0.7, delay: 0.35, ease: 'easeOut' }}
                    className="absolute inset-0 text-success/40"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  >
                    <path d="M14 18l7 7M70 18l-7 7M4 42h9M71 42h9M14 66l7-7M70 66l-7-7" />
                  </motion.svg>
                  <motion.span
                    className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-success text-white"
                    initial={reduceMotion ? false : { scale: 0 }}
                    animate={{ scale: [0, 1.2, 1] }}
                    transition={{ duration: 0.55, ease: 'easeOut' }}
                  >
                    <svg
                      width={30}
                      height={30}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      <motion.path
                        d="M20 6 9 17l-5-5"
                        initial={reduceMotion ? false : { pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{
                          duration: 0.45,
                          delay: 0.3,
                          ease: 'easeOut',
                        }}
                      />
                    </svg>
                  </motion.span>
                </span>
                <p className="font-display text-2xl font-bold text-success">
                  Concluído
                </p>
                <p className="text-sm leading-snug text-success-ink/80">
                  Excelente! Você finalizou este curso.
                </p>
                <div className="mt-1 flex w-full max-w-[200px] flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={continueOrReviewLesson}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-success px-5 py-2 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(22,163,74,0.35)] transition-all hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success focus-visible:ring-offset-2 motion-reduce:hover:translate-y-0"
                  >
                    <RotateCw size={16} strokeWidth={2} />
                    Rever curso
                  </button>
                  {progress?.enrollment.certificate && (
                    <button
                      type="button"
                      disabled={openingCertificate}
                      onClick={() =>
                        void viewCertificate(
                          progress.enrollment.certificate!.id,
                        )
                      }
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0F1F3D] px-5 py-2 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(15,31,61,0.35)] transition-all hover:-translate-y-0.5 hover:bg-[#1A2F57] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F1F3D] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 motion-reduce:hover:translate-y-0"
                    >
                      <Award size={16} strokeWidth={2} />
                      {openingCertificate ? 'A abrir…' : 'Ver certificado'}
                    </button>
                  )}
                </div>
              </div>
            )}

            <div
              className={`relative space-y-5 p-6 ${courseCompleted ? 'sm:pr-[58%]' : 'sm:min-h-[320px] sm:pr-[44%]'}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  variant="pill"
                  value={course.level}
                  map={SOLID_COURSE_LEVEL_MAP}
                />
                <StatusBadge
                  variant="pill"
                  value={course.status}
                  map={SOLID_COURSE_STATUS_MAP}
                />
                {course.mandatory && (
                  <Badge
                    intent="danger"
                    dot={false}
                    className="bg-[#DC2626] text-white"
                  >
                    Obrigatório
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-4">
                <div className="min-w-0">
                  <h1 className="break-words font-display text-[28px] font-bold leading-tight text-brand">
                    {course.title}
                  </h1>
                  {course.category && (
                    <p className="mt-0.5 break-words text-base text-brand-muted">
                      {course.category}
                    </p>
                  )}
                </div>
              </div>

              {course.shortDescription && (
                <p className="max-w-[60ch] text-sm leading-relaxed text-ink-muted">
                  {course.shortDescription}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-y-3 divide-x divide-brand-line text-[15px] text-brand">
                {course.workloadHours && (
                  <span className="inline-flex items-center gap-2 px-3 first:pl-0">
                    <Clock
                      size={22}
                      strokeWidth={1.75}
                      className="shrink-0 text-brand-muted"
                    />
                    {fmtDuration(course.workloadHours)}
                  </span>
                )}
                <span className="inline-flex items-center gap-2 px-3 first:pl-0">
                  <Users
                    size={22}
                    strokeWidth={1.75}
                    className="shrink-0 text-brand-muted"
                  />
                  {course._count.enrollments} matriculados
                </span>
                <span className="inline-flex items-center gap-2 px-3 first:pl-0">
                  <ClipboardList
                    size={22}
                    strokeWidth={1.75}
                    className="shrink-0 text-brand-muted"
                  />
                  {course._count.modules} módulos
                </span>
              </div>

              <div className="border-t border-brand-line pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-3 text-[15px] text-brand-muted">
                    {course.instructors?.[0] && (
                      <>
                        <User size={22} strokeWidth={1.75} aria-hidden />
                        {course.instructors[0].user.fullName}
                      </>
                    )}
                  </span>
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    {!isEnrolled && course.status === 'PUBLISHED' && (
                      <Button onClick={onEnroll} disabled={enrolling}>
                        {enrolling
                          ? 'A processar…'
                          : course.requiresApproval
                            ? 'Solicitar inscrição'
                            : 'Inscrever-me'}
                      </Button>
                    )}
                    {!isEnrolled && course.status !== 'PUBLISHED' && (
                      <Button
                        disabled
                        className="w-full !border-brand !bg-brand !text-white !opacity-100"
                      >
                        Curso indisponível
                      </Button>
                    )}
                    {/* Curso concluído: o painel verde já diz "Concluído"; sem selo, barra nem botão. */}
                    {isEnrolled && !courseCompleted && (
                      <div className="space-y-2">
                        <EnrollBadge
                          status={progress!.enrollment.status}
                          deadline={progress!.enrollment.deadline}
                        />
                        {!pendingApproval && (
                          <>
                            <ProgressBar
                              value={progressPct}
                              className="h-2.5"
                            />
                            <div className="text-xs text-white/80 text-center mb-2">
                              {progressPct}% concluído
                            </div>
                            {/* docs/06-modulo-courses.md secção 2 — "Continuar curso" /
                        "Rever curso": o resto do CTA card só mostrava o badge
                        de estado, sem acção para entrar no conteúdo quando
                        nenhuma aula estava activa. */}
                            <Button onClick={continueOrReviewLesson}>
                              {progress?.enrollment.status === 'COMPLETED'
                                ? 'Rever curso'
                                : 'Continuar curso'}
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
          {course.learningObjectives.length > 0 && (
            <section className="rounded-panel border border-brand-line bg-surface p-5 shadow-[0_8px_24px_rgba(15,31,61,0.06)]">
              <h2 className="mb-3 font-body text-base font-extrabold text-[#0F1F3D]">
                Objectivos de aprendizagem
              </h2>
              <ul className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
                {course.learningObjectives.map((obj, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-sm leading-snug text-brand"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0F1F3D] text-white">
                      <Check size={12} strokeWidth={2.5} />
                    </span>
                    {obj}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {/* Estado pós-conclusão — docs/06-modulo-courses.md secção 16.
          Só aparece depois de "Rever curso" (aula aberta), não ao abrir o curso. */}
      {isEnrolled &&
        progress?.enrollment.status === 'COMPLETED' &&
        activeLesson && (
          <section
            aria-label="Curso concluído"
            className="relative mb-6 flex flex-wrap items-center gap-x-5 gap-y-4 overflow-hidden rounded-[20px] bg-gradient-to-r from-[#0B1A3A] via-[#0F2A5C] to-[#15803D] px-6 py-4 text-white shadow-[0_8px_24px_rgba(15,31,61,0.22)]"
          >
            {/* Riscas diagonais do lado verde */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-30"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(115deg, transparent 0 46px, rgba(255,255,255,0.14) 46px 92px)',
              }}
            />
            <span className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#22C55E] to-[#16A34A] shadow-[0_0_0_4px_rgba(255,255,255,0.15)]">
              <Check size={36} strokeWidth={3} />
            </span>
            <div className="relative">
              <p className="m-0 text-base font-medium leading-none text-white/90">
                Curso
              </p>
              <p className="m-0 font-display text-[34px] font-extrabold leading-tight">
                Concluído
              </p>
            </div>
            <span
              aria-hidden
              className="relative hidden h-14 w-px bg-white/30 lg:block"
            />
            <div className="relative min-w-[200px] flex-1">
              <p className="m-0 mb-2 text-sm text-white">
                {progress.enrollment.completedAt
                  ? `Concluído em ${new Date(progress.enrollment.completedAt).toLocaleDateString('pt')} · `
                  : ''}
                {progressPct}% do conteúdo
              </p>
              <div
                role="progressbar"
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Conteúdo concluído"
                className="h-2.5 w-full overflow-hidden rounded-full bg-white/25"
              >
                <div
                  className="h-full rounded-full bg-[#22C55E]"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
            <div className="relative flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={continueOrReviewLesson}
                className="inline-flex items-center gap-2 rounded-full border-2 border-white/90 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/15"
              >
                <RotateCw size={16} strokeWidth={2} />
                Rever curso
              </button>
              {progress.enrollment.certificate && (
                <button
                  type="button"
                  disabled={openingCertificate}
                  onClick={() =>
                    void viewCertificate(progress.enrollment.certificate!.id)
                  }
                  className="inline-flex items-center gap-2 rounded-full bg-[#0F1F3D] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1A2F57] disabled:opacity-70"
                >
                  <Award size={16} strokeWidth={2} />
                  {openingCertificate ? 'A abrir…' : 'Ver certificado'}
                </button>
              )}
              {progress.enrollment.certificate?.fileUrl && (
                <a
                  href={progress.enrollment.certificate.fileUrl}
                  download
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-white underline underline-offset-2 hover:text-white/80"
                >
                  <Download size={14} strokeWidth={1.75} /> Descarregar
                </a>
              )}
            </div>
          </section>
        )}

      {/* Corpo: coluna principal + coluna lateral */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_440px]">
        <div className="space-y-6">
          {(course.description ||
            course.targetAudience.length > 0 ||
            course.requiredCourse) && (
            <InfoPanel title="Sobre o curso" icon={BookOpen}>
              {course.description && (
                <p className="mb-4 max-w-[68ch] whitespace-pre-wrap text-sm leading-relaxed text-white/90">
                  {course.description}
                </p>
              )}
              {course.targetAudience.length > 0 && (
                <div className="mb-4">
                  <div className="mb-2 text-xs font-semibold text-white/70">
                    Para quem se destina
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {course.targetAudience.map((t, i) => (
                      <span
                        key={i}
                        className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {course.requiredCourse && (
                <div className="rounded-control bg-white/10 px-3 py-2 text-xs text-white/90">
                  <span className="font-semibold text-white">
                    Pré-requisito:
                  </span>{' '}
                  {course.requiredCourse.title}
                </div>
              )}
            </InfoPanel>
          )}

          {course.competencies.length > 0 && (
            <Section title="Competências desenvolvidas" icon={Layers}>
              <div className="flex flex-wrap gap-1.5">
                {course.competencies.map((c) => (
                  <Badge key={c.competency.id} intent="info">
                    {c.competency.name}
                  </Badge>
                ))}
              </div>
            </Section>
          )}

          {(!isEnrolled || pendingApproval) && course.modules && (
            <CourseContentCard
              title="Conteúdo do curso"
              aside={`${course.modules.length} módulos`}
            >
              {course.modules.map((mod, modIdx) => (
                <ContentModule
                  key={mod.id}
                  index={modIdx}
                  title={mod.title}
                  meta={`${mod.lessons?.length ?? 0} aulas`}
                >
                  {mod.lessons?.map((l) => (
                    <div
                      key={l.id}
                      className="flex items-center gap-2 rounded-card px-2.5 py-2 text-xs font-medium text-white/90 hover:bg-white/10"
                    >
                      <span className="flex-1">{l.title}</span>
                      {l.durationMinutes && (
                        <span className="text-white/70">
                          {fmtDuration(null, l.durationMinutes)}
                        </span>
                      )}
                      {l.isFree && (
                        <span className="font-semibold text-[#22C55E]">
                          Grátis
                        </span>
                      )}
                    </div>
                  ))}
                </ContentModule>
              ))}
            </CourseContentCard>
          )}

          {(course.relatedCourses?.length ?? 0) > 0 && (
            <Section title="Cursos relacionados">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {course.relatedCourses!.map((rc) => (
                  <div
                    key={rc.id}
                    className="overflow-hidden rounded-card border border-border"
                  >
                    <div className="aspect-video bg-surface-sunken">
                      {rc.thumbnailUrl && (
                        <CourseThumbnail src={rc.thumbnailUrl} alt={rc.title} />
                      )}
                    </div>
                    <div className="p-2">
                      <div className="truncate text-xs font-medium text-black">
                        {rc.title}
                      </div>
                      {rc.category && (
                        <div className="text-xs text-black">{rc.category}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {isEnrolled && progress?.enrollment.status === 'COMPLETED' && (
            <InfoPanel title="Avalie este curso" icon={Star}>
              <div className="mb-3 flex gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    onClick={() => onRatingChange(s)}
                    aria-label={`${s} estrelas`}
                    className="transition-transform hover:scale-110"
                  >
                    <Star
                      size={26}
                      strokeWidth={1.75}
                      className={
                        s <= rating
                          ? 'fill-current text-[#FBBF24]'
                          : 'text-white/50'
                      }
                    />
                  </button>
                ))}
              </div>
              <Textarea
                value={comment}
                onChange={(e) => onCommentChange(e.target.value)}
                rows={3}
                placeholder="Partilhe a sua experiência…"
                className="mb-3 w-full resize-none"
              />
              <Button
                onClick={onFeedback}
                disabled={!rating || feedbackLoading}
                className="!border-white !bg-white !text-[#0F1F3D] hover:!bg-white/90"
              >
                {feedbackLoading ? 'A enviar…' : 'Enviar avaliação'}
              </Button>
            </InfoPanel>
          )}

          {(course.feedbacks?.length ?? 0) > 0 && (
            <InfoPanel title="Avaliações" icon={MessageSquare}>
              <div className="space-y-3">
                {course.feedbacks?.map((f) => (
                  <div
                    key={f.id}
                    className="border-b border-white/15 pb-3 last:border-0 last:pb-0"
                  >
                    <div className="mb-1 flex items-center gap-2">
                      <span className="text-sm font-bold text-white">
                        {f.user.fullName}
                      </span>
                      <span className="flex items-center gap-0.5">
                        {Array.from({ length: f.rating }).map((_, i) => (
                          <Star
                            key={i}
                            size={14}
                            strokeWidth={1.75}
                            className="fill-current text-[#FBBF24]"
                          />
                        ))}
                      </span>
                    </div>
                    <p className="text-sm text-white/85">{f.comment}</p>
                  </div>
                ))}
              </div>
            </InfoPanel>
          )}
        </div>

        <div className="space-y-6">
          <InfoPanel title="Informações adicionais" icon={Info}>
            <dl>
              {infoRows.map(([icon, k, v]) => (
                <InfoRow key={k} icon={icon} label={k} value={v} />
              ))}
            </dl>
          </InfoPanel>

          {(course.primaryInstructor ||
            (course.instructors?.length ?? 0) > 0) && (
            <InfoPanel title="Instrutor(es)" icon={GraduationCap}>
              <div className="space-y-3">
                {course.primaryInstructor && (
                  <InstructorRow
                    name={course.primaryInstructor.fullName}
                    avatarUrl={course.primaryInstructor.avatarUrl}
                    role="Instrutor principal"
                  />
                )}
                {course.instructors
                  ?.filter((i) => i.userId !== course.primaryInstructorId)
                  .map((i) => (
                    <InstructorRow
                      key={i.id}
                      name={i.user.fullName}
                      avatarUrl={i.user.avatarUrl}
                    />
                  ))}
              </div>
            </InfoPanel>
          )}

          {course.certificateEnabled && (
            <InfoPanel title="Certificação" icon={Award}>
              {course.certificateCriteria && (
                <p className="mb-2 text-sm leading-snug text-white/90">
                  {course.certificateCriteria}
                </p>
              )}
              <dl>
                {course.passingScore != null && (
                  <InfoRow
                    icon={Star}
                    label="Nota mínima"
                    value={`${course.passingScore}%`}
                  />
                )}
                {course.minCompletionPercent != null && (
                  <InfoRow
                    icon={ClipboardList}
                    label="Conclusão mínima"
                    value={`${course.minCompletionPercent}%`}
                  />
                )}
                {course.certificateValidityDays && (
                  <InfoRow
                    icon={Clock}
                    label="Validade"
                    value={`${course.certificateValidityDays} dias`}
                  />
                )}
              </dl>
            </InfoPanel>
          )}

          {(course.learningPaths?.length ?? 0) > 0 && (
            <Section title="Percursos de aprendizagem" icon={Route}>
              {course.learningPaths!.map((lp) => (
                <p key={lp.id} className="text-sm text-black">
                  Este curso faz parte de:{' '}
                  <span className="font-medium text-black">{lp.title}</span>
                </p>
              ))}
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}

type IconType = ComponentType<{ size?: number; strokeWidth?: number }>;

interface SectionProps {
  title: string;
  icon?: ComponentType<{ size?: number; strokeWidth?: number }>;
  aside?: string;
  bare?: boolean;
  /** Faixa a 60% de opacidade. */
  soft?: boolean;
  className?: string;
  children: ReactNode;
}

/** Cartão de secção: faixa azul-marinho no topo (padrão dos cartões de
 *  evaluation360) e corpo claro. `bare` dispensa o padding do corpo. */
function Section({
  title,
  icon: Icon,
  aside,
  bare,
  soft,
  className,
  children,
}: SectionProps) {
  return (
    <Card className={`overflow-hidden ${className ?? ''}`}>
      <h3
        className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white ${
          soft ? 'bg-brand/60' : 'bg-brand'
        }`}
      >
        {Icon && <Icon size={16} strokeWidth={1.75} />}
        <span className="flex-1">{title}</span>
        {aside && (
          <span className="text-xs font-normal text-white/70">{aside}</span>
        )}
      </h3>
      <div className={bare ? '' : 'p-5'}>{children}</div>
    </Card>
  );
}

interface InstructorRowProps {
  name: string;
  avatarUrl: string | null;
  role?: string;
}

function InstructorRow({ name, avatarUrl, role }: InstructorRowProps) {
  return (
    <div className="flex items-center gap-3">
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          decoding="async"
          src={avatarUrl}
          alt={name}
          className="h-10 w-10 rounded-full object-cover"
        />
      ) : (
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-xs font-semibold text-white">
          {name.slice(0, 2).toUpperCase()}
        </div>
      )}
      <div>
        <div className="text-sm font-bold text-white">{name}</div>
        {role && <div className="text-xs text-white/70">{role}</div>}
      </div>
    </div>
  );
}
