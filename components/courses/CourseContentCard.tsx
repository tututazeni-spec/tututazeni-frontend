// components/courses/CourseContentCard.tsx
// Cartão "Conteúdo do curso" no design escuro dos cartões do curso (InfoPanel,
// info.jpeg): título + pílula com o total e linha do tempo com um bloco
// recolhível por módulo. Sem arrastar o cartão.
import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { InfoPanel } from './InfoPanel';

interface CourseContentCardProps {
  title: string;
  /** Texto da pílula ao lado do título, p.ex. "3 módulos". */
  aside?: string;
  className?: string;
  /** Altura máxima do corpo, com scroll (barra lateral da vista de aprendizagem). */
  scrollClassName?: string;
  children: ReactNode;
}

export function CourseContentCard(
  props: ComponentProps<typeof CourseContentCardBody>,
) {
  return (
    <Lift className="h-full [&>*]:h-full" draggable={false}>
      <CourseContentCardBody {...props} />
    </Lift>
  );
}

function CourseContentCardBody({
  title,
  aside,
  className,
  scrollClassName,
  children,
}: CourseContentCardProps) {
  return (
    <InfoPanel title={title} aside={aside} className={className}>
      <div
        className={`relative flex flex-col gap-2.5 pl-7 before:absolute before:bottom-6 before:left-[8px] before:top-6 before:w-0.5 before:bg-white/30 ${scrollClassName ?? ''}`}
      >
        {children}
      </div>
    </InfoPanel>
  );
}

interface ContentModuleProps {
  /** Posição do módulo na lista; define ícone e cor. */
  index: number;
  title: string;
  /** Pílula à direita do título, p.ex. "2/5 aulas" ou "5 aulas". */
  meta: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function ContentModule({
  title,
  meta,
  defaultOpen = false,
  children,
}: ContentModuleProps) {
  return (
    <details
      open={defaultOpen}
      className="group relative rounded-panel bg-white/10"
    >
      <span
        aria-hidden
        className="absolute -left-7 top-[18px] h-[18px] w-[18px] rounded-full border-[3px] border-[#22C55E] bg-[#0F1F3D]"
      />
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1 break-words text-sm font-semibold text-white">
          {title}
        </span>
        <span className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
          {meta}
        </span>
        <ChevronDown
          size={16}
          strokeWidth={1.75}
          className="shrink-0 text-white/70 transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="flex flex-col gap-1 border-t border-white/15 p-2">
        {children}
      </div>
    </details>
  );
}
