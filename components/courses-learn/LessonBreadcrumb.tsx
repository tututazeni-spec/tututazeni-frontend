// components/courses-learn/LessonBreadcrumb.tsx
// "Módulo › Lição" no topo do leitor. O nome do módulo é um botão que volta à
// página anterior (history.back, sem hook de router para funcionar em qualquer
// contexto de render). Quem tem a sua própria navegação passa `onBack`.

'use client';

import {
  useStageMaximized,
  useStageMinimize,
} from '@/components/viewers/StageMaximizedContext';

interface LessonBreadcrumbProps {
  moduleTitle: string;
  lessonTitle: string;
  /** Corre depois de sair do ecrã inteiro. Omisso: volta à página anterior do
   *  browser (a menos que se tenha estado em ecrã inteiro, onde só minimiza). */
  onBack?: () => void;
}

export function LessonBreadcrumb({
  moduleTitle,
  lessonTitle,
  onBack,
}: LessonBreadcrumbProps) {
  const maximized = useStageMaximized();
  const minimize = useStageMinimize();
  const handleClick = () => {
    if (maximized) minimize?.();
    if (onBack) onBack();
    else if (!maximized) window.history.back();
  };
  return (
    <div className="relative flex flex-wrap items-center gap-2 overflow-hidden bg-gradient-to-br from-[#0B1A3A] via-[#0F1F3D] to-[#14306B] px-4 pb-5 pt-9 font-body text-sm text-white/80 sm:px-6">
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-10 -left-10 h-24 w-40 -rotate-[18deg] bg-gradient-to-r from-[#16A34A] to-[#22C55E]/0"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-4 h-[3px] w-20 rounded-full bg-gradient-to-r from-[#22C55E] to-[#22C55E]/0 sm:left-6"
      />
      <button
        type="button"
        onClick={handleClick}
        title={maximized ? 'Sair do ecrã inteiro' : 'Voltar'}
        className="relative text-base font-bold text-white underline-offset-2 hover:underline"
      >
        {moduleTitle}
      </button>
      <span className="relative text-white/60">›</span>
      <span className="relative text-base font-semibold text-white/90">
        {lessonTitle}
      </span>
    </div>
  );
}
